#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
双向桥接脚本：训练计划_自主轮转执行版.xlsx <-> 手机 PWA (plan_state.json & GitHub Private Gist)

用法：
  python sync_excel.py export                     # 从主表导出最新 plan_state.json
  python sync_excel.py init-gist --token <TOKEN>  # 首次创建私密 Gist 并保存本地配置（被 .gitignore 保护）
  python sync_excel.py push                       # 导出最新主表处方并推送至私密 Gist
  python sync_excel.py pull                       # 从私密 Gist 拉取手机训练记录并同步写回三处 Excel
  python sync_excel.py pull --from-file <path>    # 从本地 JSON 文件回写 Excel（离线/测试用）
"""

import argparse
import base64
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request

import openpyxl

APP_DIR = os.path.dirname(os.path.abspath(__file__))
MASTER_XLSX = r"d:\锻炼\训练计划_自主轮转执行版.xlsx"
MIRROR_XLSX_PATHS = [
    r"C:\Users\12605\Desktop\锻炼\训练计划_自主轮转执行版.xlsx",
    r"E:\我的云端硬盘\DriveSyncFiles\锻炼\训练计划_自主轮转执行版.xlsx",
]
PLAN_JSON_PATH = os.path.join(APP_DIR, "plan_state.json")
LOCAL_CFG_PATH = os.path.join(APP_DIR, "sync_config.local.json")

WORKOUT_SHEETS = ["1 上肢A", "2 下肢A", "3 上肢B", "4 下肢B"]
VALID_SET_TYPES = {"热身", "轻试", "正式", "可选"}


def clean_num(v):
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def detect_cycle(wb) -> int:
    for name in WORKOUT_SHEETS:
        ws = wb[name]
        banner = str(ws.cell(6, 1).value or "")
        m = re.search(r"第\s*(\d+)\s*轮", banner)
        if m:
            return int(m.group(1))
    return 5


def parse_mode_and_rx(f_text: str):
    if not f_text:
        return "", ""
    s = str(f_text).strip()
    m = re.match(r"^(【[^】]+】)\s*(.*)$", s)
    if m:
        return m.group(1), m.group(2).strip()
    return "", s


def parse_default_weight(ex_name: str, set_type: str, f_text: str, prev_weight):
    s = str(f_text or "").strip()
    if not s or s.startswith("同") or s.startswith("按"):
        if prev_weight is not None:
            return prev_weight

    if "平板支撑" in ex_name:
        return None

    if "卷腹" in ex_name:
        if "调陡一格" in s:
            m_prev = re.search(r"上轮\s*(\d+)\s*格", s)
            if m_prev:
                return f"{int(m_prev.group(1)) + 1}格"
        m_lvl = re.search(r"(\d+)\s*格", s)
        return f"{m_lvl.group(1)}格" if m_lvl else "5格"

    if "弹力带" in s:
        return "黄弹力带"

    if s.startswith("自重") or "自重" in s and "kg" not in s.lower():
        return "自重"

    s_head = s.split("（")[0].split("(")[0]
    # Prefer explicit total weight like (总30kg) / (总32.5kg) for Smith calf raise
    m_tot = re.search(r"总\s*(\d+(?:\.\d+)?)\s*kg", s, flags=re.IGNORECASE)
    if m_tot:
        return clean_num(float(m_tot.group(1)))

    # Standard kg pattern in primary prescription head first, fallback to full string
    m_kg = re.search(r"(\d+(?:\.\d+)?)(?:\s*[–\-~]\s*(\d+(?:\.\d+)?))?\s*kg", s_head, flags=re.IGNORECASE)
    if not m_kg:
        m_kg = re.search(r"(\d+(?:\.\d+)?)(?:\s*[–\-~]\s*(\d+(?:\.\d+)?))?\s*kg", s, flags=re.IGNORECASE)
    if m_kg:
        # For light试 1–2kg use upper (2kg); for breakthrough range e.g. 37.5–40 use lower safe start (37.5)
        w1 = float(m_kg.group(1))
        w2 = float(m_kg.group(2)) if m_kg.group(2) else None
        if set_type == "轻试" and w2 is not None:
            return clean_num(w2)
        return clean_num(w1)

    if "空手" in s:
        return 5

    return prev_weight if prev_weight is not None else 20


def parse_default_reps(ex_name: str, set_type: str, f_text: str, g_text: str) -> int:
    fs = str(f_text or "").strip()
    gs = str(g_text or "").strip()

    # Timed holds (seconds)
    if "平板" in ex_name:
        m_f = re.search(r"(\d+)\s*秒", fs)
        if m_f:
            return int(m_f.group(1))
        m_g = re.search(r"(\d+)(?:\s*[–\-]\s*(\d+))?\s*秒", gs)
        if m_g:
            return int(m_g.group(1))
        return 40

    fs_head = fs.split("（")[0].split("(")[0]
    # Check explicit sets x reps in F primary prescription head first (ignore parenthetical history/remarks)
    if set_type in ("正式", "可选"):
        m_rx = re.search(r"\d+\s*[×xX]\s*(?:(\d+)\s*[–\-~]\s*)?(\d+)", fs_head)
        if m_rx:
            return int(m_rx.group(2))

    # Otherwise parse G-column target (e.g. "8" -> 8, "5–6" -> 6, "8–12" -> 12, "下拉8–12／辅助5–8" -> 12)
    nums = [int(x) for x in re.findall(r"\d+", gs)]
    if nums:
        if set_type in ("热身", "轻试"):
            return nums[0]
        # For formal sets with slash alternatives like "下拉8–12／辅助5–8", take max of first pair
        first_part = gs.split("／")[0].split("/")[0]
        p_nums = [int(x) for x in re.findall(r"\d+", first_part)]
        return p_nums[-1] if p_nums else nums[-1]

    return 10


def export_plan_from_excel(xlsx_path: str = MASTER_XLSX) -> dict:
    wb = openpyxl.load_workbook(xlsx_path, data_only=False)
    cycle = detect_cycle(wb)
    days = []

    for sheet_name in WORKOUT_SHEETS:
        ws = wb[sheet_name]
        raw_title = str(ws.cell(1, 1).value or sheet_name).split("·")[0].strip()
        warmup_tips = []
        for r in (2, 3, 4, 5):
            v = ws.cell(r, 1).value
            if v:
                warmup_tips.append(str(v).strip())

        exercises = []
        cur_block = None
        formal_total = 0
        formal_done_in_excel = 0

        for r in range(8, 32):
            ex_name = ws.cell(r, 1).value
            set_type = ws.cell(r, 4).value
            if not ex_name or set_type not in VALID_SET_TYPES:
                continue
            ex_name = str(ex_name).strip()
            set_type = str(set_type).strip()
            set_num = int(float(ws.cell(r, 5).value or 1))
            f_val = ws.cell(r, 6).value
            g_val = ws.cell(r, 7).value
            h_val = ws.cell(r, 8).value
            i_val = ws.cell(r, 9).value
            j_val = ws.cell(r, 10).value

            k_val = clean_num(ws.cell(r, 11).value)
            l_val = clean_num(ws.cell(r, 12).value)
            m_val = clean_num(ws.cell(r, 13).value)
            n_val = ws.cell(r, 14).value
            p_val = ws.cell(r, 16).value

            # Also check overflow row note like R25 on 2 下肢A where Col A is empty
            if r + 1 <= 31 and not ws.cell(r + 1, 1).value and ws.cell(r + 1, 14).value:
                extra_n = str(ws.cell(r + 1, 14).value).strip()
                n_val = f"{n_val} {extra_n}".strip() if n_val else extra_n

            if cur_block is None or cur_block["canonicalName"] != ex_name:
                cur_block = {
                    "blockId": f"{sheet_name}__{ex_name}__{r}",
                    "canonicalName": ex_name,
                    "primaryMuscle": str(ws.cell(r, 2).value or "").strip(),
                    "secondaryMuscle": str(ws.cell(r, 3).value or "").strip(),
                    "modeBadge": "",
                    "prescription": "",
                    "targetRir": str(h_val or "2–3").strip(),
                    "restHint": str(i_val or "90–120秒").strip(),
                    "excelCue": str(j_val or "").strip(),
                    "sets": [],
                }
                exercises.append(cur_block)

            if j_val and not cur_block["excelCue"]:
                cur_block["excelCue"] = str(j_val).strip()

            if set_type in ("正式", "可选") and not cur_block["prescription"]:
                badge, rx = parse_mode_and_rx(f_val)
                if not badge and set_type == "可选":
                    badge = "【可选】"
                cur_block["modeBadge"] = badge
                cur_block["prescription"] = rx or f"{f_val or ''} × {g_val or ''}".strip(" ×")
                cur_block["targetRir"] = str(h_val or cur_block["targetRir"]).strip()
                cur_block["restHint"] = str(i_val or cur_block["restHint"]).strip()

            prev_formal_w = None
            for prev_s in reversed(cur_block["sets"]):
                if prev_s["setType"] == set_type and prev_s["defaultWeight"] is not None:
                    prev_formal_w = prev_s["defaultWeight"]
                    break

            def_w = parse_default_weight(ex_name, set_type, f_val, prev_formal_w)
            def_r = parse_default_reps(ex_name, set_type, cur_block["prescription"] if set_type in ("正式", "可选") else f_val, g_val)

            if set_type == "正式":
                formal_total += 1
                if (k_val is not None and str(k_val).strip() != "") or (l_val is not None and str(l_val).strip() != ""):
                    formal_done_in_excel += 1

            cur_block["sets"].append(
                {
                    "row": r,
                    "setType": set_type,
                    "setNum": set_num,
                    "recWeightText": str(f_val or "").strip(),
                    "recRepsText": str(g_val or "").strip(),
                    "defaultWeight": def_w,
                    "defaultReps": def_r,
                    "excelK": k_val,
                    "excelL": l_val,
                    "excelM": m_val,
                    "excelN": str(n_val).strip() if n_val is not None and str(n_val).strip() != "" else None,
                    "excelP": str(p_val).strip() if p_val is not None and str(p_val).strip() != "" else None,
                }
            )

        completed = formal_total > 0 and formal_done_in_excel >= max(1, formal_total // 2)
        days.append(
            {
                "id": sheet_name,
                "shortLabel": sheet_name,
                "title": raw_title,
                "warmupTips": warmup_tips,
                "completedInExcel": completed,
                "formalTotal": formal_total,
                "exercises": exercises,
            }
        )

    rec_day = next((d["id"] for d in days if not d["completedInExcel"]), WORKOUT_SHEETS[0])

    plan_obj = {
        "schemaVersion": 1,
        "cycle": cycle,
        "generatedAt": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec="seconds"),
        "recommendedDay": rec_day,
        "days": days,
        "cardioTemplate": {
            "sheetName": "穿插 爬坡有氧",
            "title": "穿插 · 爬坡有氧（非腿日灵活穿插）",
            "tips": [
                "热身 5 分钟：速度 4.0→4.8 km/h，坡度 0→2%（RPE 2–3）",
                "正式爬坡 25–30 分钟：速度 4.8–5.5 km/h，坡度 5–8%（RPE 4–6）",
                "冷身 5 分钟：减速至 3.5–4.5 km/h，坡度降至 0–1%（勿用 5% 冷身）",
                "熟悉拉伸 5–10 分钟：舒适牵拉即可，冬季太冷或忙可跳过有氧",
            ],
            "slots": [
                {"slotId": "cardio_1", "label": "穿插有氧 1（上A/下A后）", "mainRow": 6},
                {"slotId": "cardio_2", "label": "穿插有氧 2（下肢B前从轻）", "mainRow": 10},
            ],
        },
    }
    return plan_obj


def write_plan_json(plan_obj: dict, out_path: str = PLAN_JSON_PATH):
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(plan_obj, f, ensure_ascii=False, indent=2)


def apply_logs_to_excel(logs_obj: dict, xlsx_path: str = MASTER_XLSX, mirror_paths=None) -> dict:
    if mirror_paths is None:
        mirror_paths = MIRROR_XLSX_PATHS

    wb = openpyxl.load_workbook(xlsx_path, data_only=False)
    current_cycle = detect_cycle(wb)
    sessions = logs_obj.get("sessions", {})
    updated_cells = 0
    touched_sheets = []

    for s_key, sess in sessions.items():
        if int(sess.get("cycle", current_cycle)) != current_cycle:
            continue
        sheet_name = sess.get("sheetName")
        if sheet_name not in wb.sheetnames:
            continue
        ws = wb[sheet_name]
        rows_map = sess.get("rows", {})
        sheet_changed = False

        for r_str, r_data in rows_map.items():
            if not r_data or not r_data.get("done"):
                continue
            r_idx = int(r_str)
            for col_idx, field in [(11, "k"), (12, "l"), (13, "m"), (14, "n"), (16, "p")]:
                val = r_data.get(field)
                if val is not None and str(val).strip() != "":
                    val_clean = clean_num(val)
                    if ws.cell(r_idx, col_idx).value != val_clean:
                        ws.cell(r_idx, col_idx).value = val_clean
                        updated_cells += 1
                        sheet_changed = True

        if sheet_changed and sheet_name not in touched_sheets:
            touched_sheets.append(sheet_name)

    # Cardio logs writeback
    cardio_logs = logs_obj.get("cardioLogs", {})
    if "穿插 爬坡有氧" in wb.sheetnames:
        ws_c = wb["穿插 爬坡有氧"]
        slot_row_map = {"cardio_1": 6, "cardio_2": 10}
        for c_key, c_data in cardio_logs.items():
            if not c_data or not c_data.get("done"):
                continue
            if int(c_data.get("cycle", current_cycle)) != current_cycle:
                continue
            target_row = slot_row_map.get(c_data.get("slotId"))
            if not target_row:
                continue
            mapping = [
                (7, clean_num(c_data.get("mainMinutes"))),
                (8, c_data.get("mainSpeed")),
                (9, c_data.get("mainIncline")),
                (10, c_data.get("mainRpe")),
                (11, c_data.get("note")),
            ]
            for col_idx, val in mapping:
                if val is not None and str(val).strip() != "":
                    if ws_c.cell(target_row, col_idx).value != val:
                        ws_c.cell(target_row, col_idx).value = val
                        updated_cells += 1
                        if "穿插 爬坡有氧" not in touched_sheets:
                            touched_sheets.append("穿插 爬坡有氧")

    # Integrity checks before saving
    formal_sum = sum(
        1
        for name in WORKOUT_SHEETS
        for r in range(8, 32)
        if wb[name].cell(r, 4).value == "正式"
    )
    if formal_sum != 61:
        raise RuntimeError(f"Formal set count integrity check failed: expected 61, got {formal_sum}")

    wb.save(xlsx_path)

    synced_mirrors = [xlsx_path]
    for mp in mirror_paths:
        parent = os.path.dirname(mp)
        if os.path.exists(parent):
            shutil.copy2(xlsx_path, mp)
            synced_mirrors.append(mp)

    hashes = {}
    for p in synced_mirrors:
        with open(p, "rb") as f:
            hashes[p] = hashlib.sha256(f.read()).hexdigest()[:12]

    if len(set(hashes.values())) != 1:
        raise RuntimeError(f"SHA-256 mismatch across mirrors: {hashes}")

    return {
        "cycle": current_cycle,
        "updatedCells": updated_cells,
        "touchedSheets": touched_sheets,
        "sha256Prefix": next(iter(hashes.values())),
        "syncedPaths": synced_mirrors,
    }


# ---------- GitHub Gist HTTP Helpers ----------
def load_local_cfg() -> dict:
    if not os.path.exists(LOCAL_CFG_PATH):
        raise RuntimeError(f"未找到本地云同步配置 {LOCAL_CFG_PATH}，请先运行 init-gist。")
    with open(LOCAL_CFG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def github_api(method: str, url: str, token: str, payload=None) -> dict:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("User-Agent", "gym-companion-sync/1.0")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def cmd_export(_args):
    plan = export_plan_from_excel(MASTER_XLSX)
    write_plan_json(plan, PLAN_JSON_PATH)
    print(f"[OK] Exported Cycle {plan['cycle']} plan -> {PLAN_JSON_PATH}")
    print(f"     Recommended next day: {plan['recommendedDay']}")
    for d in plan["days"]:
        print(f"     - {d['id']}: completedInExcel={d['completedInExcel']}, formalSets={d['formalTotal']}, blocks={len(d['exercises'])}")


def cmd_init_gist(args):
    token = args.token.strip()
    plan = export_plan_from_excel(MASTER_XLSX)
    write_plan_json(plan, PLAN_JSON_PATH)
    init_logs = {"schemaVersion": 1, "updatedAt": plan["generatedAt"], "sessions": {}, "cardioLogs": {}}
    payload = {
        "description": "四练轮转随身训练助手 · 私密同步数据 (Private)",
        "public": False,
        "files": {
            "plan_state.json": {"content": json.dumps(plan, ensure_ascii=False, indent=2)},
            "workout_logs.json": {"content": json.dumps(init_logs, ensure_ascii=False, indent=2)},
        },
    }
    res = github_api("POST", "https://api.github.com/gists", token, payload)
    gist_id = res["id"]
    cfg = {"gistId": gist_id, "token": token, "pagesUrl": args.pages_url or ""}
    with open(LOCAL_CFG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    print(f"[OK] Created Private Gist: {gist_id}")
    print(f"[OK] Saved local config (gitignored): {LOCAL_CFG_PATH}")
    if args.pages_url:
        pair_url = f"{args.pages_url.rstrip('/')}/#gist={gist_id}&token={token}"
        print(f"[PAIR_URL] {pair_url}")


def cmd_push(_args):
    cfg = load_local_cfg()
    plan = export_plan_from_excel(MASTER_XLSX)
    write_plan_json(plan, PLAN_JSON_PATH)
    payload = {
        "files": {
            "plan_state.json": {"content": json.dumps(plan, ensure_ascii=False, indent=2)}
        }
    }
    github_api("PATCH", f"https://api.github.com/gists/{cfg['gistId']}", cfg["token"], payload)
    print(f"[OK] Pushed Cycle {plan['cycle']} plan (recommended: {plan['recommendedDay']}) to Private Gist {cfg['gistId']}")


def cmd_pull(args):
    if args.from_file:
        with open(args.from_file, "r", encoding="utf-8") as f:
            logs_obj = json.load(f)
        target_xlsx = args.xlsx or MASTER_XLSX
        mirrors = [] if args.xlsx else MIRROR_XLSX_PATHS
        result = apply_logs_to_excel(logs_obj, xlsx_path=target_xlsx, mirror_paths=mirrors)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return

    cfg = load_local_cfg()
    gist = github_api("GET", f"https://api.github.com/gists/{cfg['gistId']}", cfg["token"])
    files = gist.get("files", {})
    if "workout_logs.json" not in files or not files["workout_logs.json"].get("content"):
        print("[INFO] Private Gist 中尚无新的 workout_logs.json 记录。")
        return
    logs_obj = json.loads(files["workout_logs.json"]["content"])
    result = apply_logs_to_excel(logs_obj, xlsx_path=MASTER_XLSX, mirror_paths=MIRROR_XLSX_PATHS)
    print("[OK] Pulled workout logs and updated Excel mirrors:")
    print(json.dumps(result, ensure_ascii=False, indent=2))

    # Re-export updated plan_state.json back to local & Gist so phone reflects synced completion state
    plan = export_plan_from_excel(MASTER_XLSX)
    write_plan_json(plan, PLAN_JSON_PATH)
    github_api(
        "PATCH",
        f"https://api.github.com/gists/{cfg['gistId']}",
        cfg["token"],
        {"files": {"plan_state.json": {"content": json.dumps(plan, ensure_ascii=False, indent=2)}}},
    )
    print(f"[OK] Refreshed cloud plan_state.json (next recommended: {plan['recommendedDay']})")


def cmd_deploy_github(args):
    token = (args.token or "").strip()
    token_file = os.path.join(APP_DIR, "token.txt")
    if not token and os.path.exists(token_file):
        with open(token_file, "r", encoding="utf-8") as f:
            token = f.read().strip()
    if not token:
        raise RuntimeError("请提供 --token 或将 Token 存入 d:\\锻炼\\gym-app\\token.txt")

    user = github_api("GET", "https://api.github.com/user", token)
    login = user["login"]
    repo_name = args.repo or "gym-companion"
    pages_url = f"https://{login}.github.io/{repo_name}/"
    print(f"[1/5] Authenticated GitHub user: {login}")

    # Create public repo if not exists (GitHub Free requires public repo for GitHub Pages)
    try:
        github_api("GET", f"https://api.github.com/repos/{login}/{repo_name}", token)
        print(f"[2/5] Repository {login}/{repo_name} already exists.")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            github_api(
                "POST",
                "https://api.github.com/user/repos",
                token,
                {"name": repo_name, "private": False, "description": "Mobile PWA Workout Companion"},
            )
            print(f"[2/5] Created repository: {login}/{repo_name}")
        else:
            raise

    # Push main branch without storing token in .git/config
    remote_url = f"https://github.com/{login}/{repo_name}.git"
    subprocess.run(["git", "remote", "remove", "origin"], cwd=APP_DIR, capture_output=True)
    subprocess.run(["git", "remote", "add", "origin", remote_url], cwd=APP_DIR, check=True)
    basic = base64.b64encode(f"x-access-token:{token}".encode("utf-8")).decode("ascii")
    subprocess.run(
        ["git", "-c", f"http.extraheader=AUTHORIZATION: basic {basic}", "push", "-u", "origin", "main", "--force"],
        cwd=APP_DIR,
        check=True,
    )
    print(f"[3/5] Pushed PWA code to {remote_url}")

    # Enable GitHub Pages on main branch root
    try:
        github_api(
            "POST",
            f"https://api.github.com/repos/{login}/{repo_name}/pages",
            token,
            {"source": {"branch": "main", "path": "/"}},
        )
        print(f"[4/5] Enabled GitHub Pages -> {pages_url}")
    except urllib.error.HTTPError as e:
        if e.code in (409, 422):
            print(f"[4/5] GitHub Pages already active -> {pages_url}")
        else:
            print(f"[WARN] Pages API returned HTTP {e.code}; can enable manually in Settings -> Pages.")

    # Create or reuse Private Gist
    existing_gist_id = ""
    if os.path.exists(LOCAL_CFG_PATH):
        try:
            with open(LOCAL_CFG_PATH, "r", encoding="utf-8") as f:
                existing_gist_id = json.load(f).get("gistId", "")
        except Exception:
            pass

    plan = export_plan_from_excel(MASTER_XLSX)
    write_plan_json(plan, PLAN_JSON_PATH)
    if existing_gist_id:
        github_api(
            "PATCH",
            f"https://api.github.com/gists/{existing_gist_id}",
            token,
            {"files": {"plan_state.json": {"content": json.dumps(plan, ensure_ascii=False, indent=2)}}},
        )
        gist_id = existing_gist_id
    else:
        init_logs = {"schemaVersion": 1, "updatedAt": plan["generatedAt"], "sessions": {}, "cardioLogs": {}}
        res = github_api(
            "POST",
            "https://api.github.com/gists",
            token,
            {
                "description": "四练轮转随身训练助手 · 私密同步数据 (Private)",
                "public": False,
                "files": {
                    "plan_state.json": {"content": json.dumps(plan, ensure_ascii=False, indent=2)},
                    "workout_logs.json": {"content": json.dumps(init_logs, ensure_ascii=False, indent=2)},
                },
            },
        )
        gist_id = res["id"]

    cfg = {"username": login, "repo": repo_name, "pagesUrl": pages_url, "gistId": gist_id, "token": token}
    with open(LOCAL_CFG_PATH, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    print(f"[5/5] Private Gist ready: {gist_id}")

    pair_url = f"{pages_url}#gist={gist_id}&token={token}"
    qr_html_path = os.path.join(APP_DIR, "pair_qr.local.html")
    qr_img_api = f"https://api.qrserver.com/v1/create-qr-code/?size=280x280&data={urllib.parse.quote(pair_url, safe='')}"
    with open(qr_html_path, "w", encoding="utf-8") as f:
        f.write(
            f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>手机扫码一键配对</title>
            <style>body{{background:#0f172a;color:#f1f5f9;font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:95vh;text-align:center;padding:20px}}
            .box{{background:#1e293b;padding:28px;border-radius:20px;max-width:460px;border:1px solid #334155}}
            img{{background:#fff;padding:12px;border-radius:12px;margin:16px 0}}
            a{{color:#38bdf8;word-break:break-all;font-size:13px}}</style></head>
            <body><div class="box"><h2>📱 手机相机/微信/浏览器扫码配对</h2>
            <p>注意：GitHub Pages 首次部署约需等待 <b>40–60 秒</b> 生效。<br>用手机 Chrome 打开后，点右上角菜单 <b>「添加到主屏幕 / 安装应用」</b> 即可！</p>
            <img src="{qr_img_api}" width="260" height="260" alt="QR"/>
            <p>或直接发到手机点开专属配对链接：<br><a href="{pair_url}">{pages_url}#gist=...</a></p></div></body></html>"""
        )
    print(f"[READY] App URL: {pages_url}")
    print(f"[READY] Local QR Pairing Page: {qr_html_path}")


def main():
    parser = argparse.ArgumentParser(description="Excel <-> Gym PWA Sync Bridge")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("export")

    p_deploy = sub.add_parser("deploy-github")
    p_deploy.add_argument("--token", default="")
    p_deploy.add_argument("--repo", default="gym-companion")

    p_init = sub.add_parser("init-gist")
    p_init.add_argument("--token", required=True)
    p_init.add_argument("--pages-url", default="")

    sub.add_parser("push")

    p_pull = sub.add_parser("pull")
    p_pull.add_argument("--from-file", default="")
    p_pull.add_argument("--xlsx", default="")

    args = parser.parse_args()
    if args.cmd == "export":
        cmd_export(args)
    elif args.cmd == "deploy-github":
        cmd_deploy_github(args)
    elif args.cmd == "init-gist":
        cmd_init_gist(args)
    elif args.cmd == "push":
        cmd_push(args)
    elif args.cmd == "pull":
        cmd_pull(args)


if __name__ == "__main__":
    main()
