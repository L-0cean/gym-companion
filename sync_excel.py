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
import http.client
import json
import os
import re
import shutil
import ssl
import subprocess
import sys
import time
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
RULES_JSON_PATH = os.path.join(APP_DIR, "progression_rules.json")
BACKUP_DIR = os.path.join(APP_DIR, "backups")

WORKOUT_SHEETS = ["1 上肢A", "2 下肢A", "3 上肢B", "4 下肢B"]
VALID_SET_TYPES = {"热身", "轻试", "正式", "可选"}

# Maps historical 历史训练实录 exercise titles -> canonical EXERCISES_DB keys
HISTORY_NAME_ALIASES = {
    "杠铃卧推": ["杠铃卧推"],
    "胸托划船": ["胸托划船"],
    "哑铃侧平举": ["哑铃侧平举"],
    "哑铃侧平举（调至划船后）": ["哑铃侧平举"],
    "高位下拉": ["高位下拉（中立／宽握）", "高位下拉／辅助引体（二选一）"],
    "高位下拉（宽握正握）": ["高位下拉（中立／宽握）", "高位下拉／辅助引体（二选一）"],
    "高位下拉（二选一）": ["高位下拉／辅助引体（二选一）", "高位下拉（中立／宽握）"],
    "高位下拉（中立握／宽握）": ["高位下拉（中立／宽握）", "高位下拉／辅助引体（二选一）"],
    "高位下拉（中立／宽握）": ["高位下拉（中立／宽握）", "高位下拉／辅助引体（二选一）"],
    "高位下拉／辅助引体（二选一）": ["高位下拉／辅助引体（二选一）", "高位下拉（中立／宽握）"],
    "中立握高位下拉": ["高位下拉（中立／宽握）", "高位下拉／辅助引体（二选一）"],
    "辅助引体向上": ["辅助引体向上"],
    "辅助引体向上（额外试做）": ["辅助引体向上"],
    "绳索三头下压": ["绳索三头下压（双手绳索）"],
    "绳索三头下压（双手绳索）": ["绳索三头下压（双手绳索）"],
    "普通哑铃弯举": ["普通哑铃弯举"],
    "Pallof Press 抗旋转": ["Pallof Press"],
    "杠铃深蹲": ["杠铃深蹲"],
    "原地分腿蹲": ["原地分腿蹲（私教版）"],
    "原地分腿蹲（私教版）": ["原地分腿蹲（私教版）"],
    "保加利亚分腿蹲": ["保加利亚分腿蹲"],
    "俯卧腿弯举": ["俯卧腿弯举"],
    "腿弯举": ["俯卧腿弯举"],
    "坐姿腿弯举": ["坐姿腿弯举"],
    "坐姿腿弯举（机器替代）": ["坐姿腿弯举"],
    "史密斯机单腿提踵（垫高）": ["史密斯机单腿提踵（垫高）／替代提踵"],
    "史密斯机单腿提踵（垫高）／替代提踵": ["史密斯机单腿提踵（垫高）／替代提踵"],
    "哑铃单腿提踵（平地）": ["单手哑铃垫片单腿提踵"],
    "提踵（腿举机双腿）": ["腿举机提踵"],
    "下斜板卷腹": ["下斜板卷腹"],
    "下斜板卷腹（前2组）": ["下斜板卷腹"],
    "平板支撑": ["平板支撑"],
    "器械肩推（私教版）": ["器械肩推（私教版）"],
    "前置中立握推举（圆筒／哑铃）": ["前置中立握双哑铃推举"],
    "中立握轻哑铃肩推": ["前置中立握双哑铃推举"],
    "绳索水平划船（私教版）": ["绳索水平划船（私教版）"],
    "器械推胸（私教版）": ["器械推胸（私教版）"],
    "器械推胸": ["器械推胸（私教版）"],
    "史密斯机上斜卧推": ["史密斯机上斜卧推"],
    "哑铃反向飞鸟": ["哑铃反向飞鸟"],
    "哑铃锤式弯举": ["哑铃锤式弯举"],
    "死虫式（手臂身侧）": ["死虫式（手臂身侧）"],
    "俯卧撑（可选）": ["俯卧撑（可选）"],
    "俯卧撑": ["俯卧撑（可选）"],
    "杠铃罗马尼亚硬拉": ["杠铃罗马尼亚硬拉"],
    "股四头辅助（哈克深蹲）": ["股四头辅助（三选一）", "哈克深蹲"],
    "股四头辅助（三选一）": ["股四头辅助（三选一）", "哈克深蹲"],
    "腿举机": ["倒蹬腿举机"],
    "前臂支撑罗马椅举膝": ["前臂支撑罗马椅举膝"],
    "侧平板支撑": ["侧平板支撑"],
}


def parse_last_numeric_weight(w_str: str):
    s = str(w_str or "").strip()
    if not s or "未" in s:
        return None
    m_lvl = re.search(r"(\d+)\s*格", s)
    if m_lvl:
        return f"{m_lvl.group(1)}格"
    if "自重" in s and "kg" not in s.lower():
        return "自重"
    # Extract numbers before kg or plain numbers (take last working weight if e.g. '2kg试 / 6kg正式' or '25 / 27.5 kg')
    if "正式" in s and "/" in s:
        s = s.split("/")[-1]
    m_tot = re.search(r"^(\d+(?:\.\d+)?)\s*kg", s, flags=re.IGNORECASE)
    if m_tot:
        return clean_num(float(m_tot.group(1)))
    nums = re.findall(r"\d+(?:\.\d+)?", s)
    if nums:
        return clean_num(float(nums[-1]))
    return None


def parse_last_numeric_reps(r_str: str):
    s = str(r_str or "").strip()
    if not s or "未" in s:
        return None
    parts = [p.strip() for p in s.split("/") if p.strip()]
    # Skip leading light trial count if 4 parts like '12 / 12 / 12 / 12'
    target = parts[1] if len(parts) >= 4 else parts[0]
    m = re.search(r"\d+", target)
    return int(m.group(0)) if m else None


def short_date_tag(raw_dt: str) -> str:
    s = str(raw_dt or "").strip()
    m = re.match(r"^202\d-(\d{2}-\d{2})｜?(.*)$", s)
    if m:
        tail = m.group(2).replace("自主", "").strip()
        return f"{m.group(1)} {tail}".strip()
    return s[:16]


def extract_sub_name(text: str):
    """Extract substitute exercise name from [替:XXX] or 替：XXX tag if present."""
    if not text:
        return None
    m = re.search(r"(?:\[替:([^\]]+)\]|替[：:]\s*([^|，,\s；;\]]+))", str(text))
    if m:
        return (m.group(1) or m.group(2)).strip()
    return None


def extract_historical_records(wb) -> dict:
    """Scan 历史训练实录 from top to bottom to get the latest archived record per actual exercise key."""
    hist = {}
    if "历史训练实录" not in wb.sheetnames:
        return hist
    ws = wb["历史训练实录"]
    for r in range(5, ws.max_row + 1):
        dt = ws.cell(r, 1).value
        ex_raw = ws.cell(r, 3).value
        st = str(ws.cell(r, 4).value or "").strip()
        w_raw = ws.cell(r, 8).value
        reps_raw = ws.cell(r, 9).value
        note_11 = ws.cell(r, 11).value
        note_12 = ws.cell(r, 12).value
        status = str(ws.cell(r, 13).value or "").strip()
        if not ex_raw or st in ("热身", "轻试") or status == "未填写":
            continue
        ex_key = str(ex_raw).strip()
        # Check if a substitute was actually performed!
        sub_actual = extract_sub_name(f"{note_11 or ''} {note_12 or ''} {ex_key}")
        if sub_actual:
            targets = HISTORY_NAME_ALIASES.get(sub_actual, [sub_actual])
        else:
            targets = HISTORY_NAME_ALIASES.get(ex_key, [ex_key])
        if not targets:
            continue
        w_str = str(w_raw or "").strip()
        r_str = str(reps_raw or "").strip()
        if (not w_str or "未" in w_str) and (not r_str or "未" in r_str):
            continue
        # Clean light-trial prefix if e.g. '2kg试 / 6kg正式' with 4 rep numbers
        if "正式" in w_str and "/" in w_str:
            w_disp = w_str.split("/")[-1].replace("正式", "").strip()
            r_parts = [p.strip() for p in r_str.split("/")]
            r_disp = " / ".join(r_parts[1:]) if len(r_parts) >= 4 else r_str
        else:
            w_disp = w_str
            r_disp = r_str

        summary = f"{w_disp} × {r_disp}".strip(" ×") if w_disp and r_disp else (w_disp or r_disp)
        rec = {
            "dateLabel": short_date_tag(dt),
            "summary": summary,
            "lastWeight": parse_last_numeric_weight(w_str),
            "lastReps": parse_last_numeric_reps(r_str),
        }
        for t_id in targets:
            hist[t_id] = rec
    return hist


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


def find_routine_rows(ws):
    warmup_r = None
    stretch_r = None
    timing_r = None
    for r in range(30, ws.max_row + 1):
        val = str(ws.cell(r, 1).value or "").strip()
        if val == "练前热身实录":
            warmup_r = r
        elif val == "练后拉伸实录":
            stretch_r = r
        elif val == "训练时长与组休实录":
            timing_r = r
    return warmup_r, stretch_r, timing_r


TRACKED_SERIES_LIFTS = [
    ("杠铃卧推", "卧推", {"杠铃卧推"}),
    ("杠铃深蹲", "深蹲", {"杠铃深蹲"}),
    ("杠铃罗马尼亚硬拉", "RDL", {"杠铃罗马尼亚硬拉"}),
    ("胸托划船", "胸托划船", {"胸托划船"}),
    ("器械肩推（私教版）", "器械肩推", {"器械肩推（私教版）"}),
    ("绳索水平划船（私教版）", "绳索划船", {"绳索水平划船（私教版）"}),
]


def extract_progress_series(wb, current_cycle: int) -> list:
    """Build multi-cycle progression curves from 历史训练实录 + completed sheets in current cycle."""
    series_map = {key: [] for key, _, _ in TRACKED_SERIES_LIFTS}
    if "历史训练实录" in wb.sheetnames:
        ws = wb["历史训练实录"]
        for r in range(5, ws.max_row + 1):
            dt_raw = str(ws.cell(r, 1).value or "").strip()
            ex_raw = str(ws.cell(r, 3).value or "").strip()
            st = str(ws.cell(r, 4).value or "").strip()
            if st != "正式" or not ex_raw:
                continue
            # Skip private-trainer forced-rep sessions when labeled 私教
            if "私教" in dt_raw:
                continue
            sub_used = extract_sub_name(f"{ws.cell(r, 11).value or ''} {ws.cell(r, 12).value or ''}")
            if sub_used:
                continue
            matched_key = None
            for key, _, aliases in TRACKED_SERIES_LIFTS:
                if ex_raw in aliases:
                    matched_key = key
                    break
            if not matched_key:
                continue
            w_num = parse_last_numeric_weight(str(ws.cell(r, 8).value or ""))
            r_raw = str(ws.cell(r, 9).value or "").strip()
            rep_nums = [int(x) for x in re.findall(r"\d+", r_raw)]
            if not isinstance(w_num, (int, float)) or w_num <= 0 or not rep_nums:
                continue
            lbl = short_date_tag(dt_raw)
            pts = series_map[matched_key]
            # Merge multi-row single-session logs (early weeks logged 1 row per set)
            if pts and pts[-1]["label"] == lbl:
                pts[-1]["weight"] = max(pts[-1]["weight"], float(w_num))
                pts[-1]["maxReps"] = max(pts[-1]["maxReps"], max(rep_nums))
                pts[-1]["repsList"].extend(rep_nums)
                pts[-1]["reps"] = "/".join(str(x) for x in pts[-1]["repsList"])
                pts[-1]["e1rm"] = round(pts[-1]["weight"] * (1.0 + pts[-1]["maxReps"] / 30.0), 1)
            else:
                mx_r = max(rep_nums)
                pts.append({
                    "label": lbl,
                    "weight": clean_num(float(w_num)),
                    "maxReps": mx_r,
                    "repsList": list(rep_nums),
                    "reps": "/".join(str(x) for x in rep_nums),
                    "e1rm": round(float(w_num) * (1.0 + mx_r / 30.0), 1),
                })

    # Also append already-completed sheets in current active cycle!
    for sheet_name in WORKOUT_SHEETS:
        if sheet_name not in wb.sheetnames:
            continue
        ws = wb[sheet_name]
        for key, _, aliases in TRACKED_SERIES_LIFTS:
            ks = []
            ls = []
            p_tags = []
            for r in range(8, 33):
                ex_a = str(ws.cell(r, 1).value or "").strip()
                st_d = str(ws.cell(r, 4).value or "").strip()
                if ex_a in aliases and st_d == "正式":
                    kv = ws.cell(r, 11).value
                    lv = ws.cell(r, 12).value
                    pv = ws.cell(r, 16).value
                    if kv is not None and str(kv).strip() != "" and lv is not None and str(lv).strip() != "":
                        wn = parse_last_numeric_weight(str(kv))
                        rn = parse_last_numeric_reps(str(lv))
                        if isinstance(wn, (int, float)) and isinstance(rn, int):
                            ks.append(float(wn))
                            ls.append(rn)
                            if pv:
                                p_tags.append(str(pv))
            if ks and ls and not extract_sub_name(" ".join(p_tags)):
                mx_w = clean_num(max(ks))
                mx_r = max(ls)
                short_s = sheet_name.split()[-1]
                series_map[key].append({
                    "label": f"轮{current_cycle}·{short_s}",
                    "weight": mx_w,
                    "maxReps": mx_r,
                    "reps": "/".join(str(x) for x in ls),
                    "e1rm": round(float(mx_w) * (1.0 + mx_r / 30.0), 1),
                    "isCurrentCycle": True,
                })

    out = []
    for key, short_lbl, _ in TRACKED_SERIES_LIFTS:
        cleaned_pts = []
        for pt in series_map[key]:
            pt.pop("repsList", None)
            pt["weight"] = clean_num(float(pt["weight"]))
            cleaned_pts.append(pt)
        if cleaned_pts:
            out.append({
                "id": key,
                "shortName": short_lbl,
                "points": cleaned_pts[-10:],
            })
    return out


def export_plan_from_excel(xlsx_path: str = MASTER_XLSX) -> dict:
    wb = openpyxl.load_workbook(xlsx_path, data_only=False)
    cycle = detect_cycle(wb)
    archived_hist = extract_historical_records(wb)
    live_hist = dict(archived_hist)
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

        # Attach last performance snapshot to each block, then update live_hist if this sheet is already completed!
        for blk in exercises:
            cname = blk["canonicalName"]
            # For an already-completed sheet in this cycle, show archived previous cycle record;
            # for an upcoming sheet in this cycle, show live_hist (which includes earlier half-cycle breakthroughs!)
            ref_rec = archived_hist.get(cname) if completed else live_hist.get(cname)
            blk["lastRecord"] = ref_rec

            if completed:
                done_work = [
                    s for s in blk["sets"]
                    if s["setType"] in ("正式", "可选")
                    and ((s["excelK"] is not None and str(s["excelK"]).strip() != "") or (s["excelL"] is not None and str(s["excelL"]).strip() != ""))
                ]
                if done_work:
                    ks = [str(s["excelK"]) for s in done_work if s["excelK"] is not None and str(s["excelK"]).strip() != ""]
                    ls = [str(s["excelL"]) for s in done_work if s["excelL"] is not None and str(s["excelL"]).strip() != ""]
                    uniq_k = ks[0] if len(set(ks)) == 1 else (" / ".join(ks) if ks else "")
                    if uniq_k and re.match(r"^\d+(\.\d+)?$", uniq_k):
                        uniq_k = f"{uniq_k} kg"
                    rep_join = " / ".join(ls) if ls else "已完成"
                    ver = done_work[0].get("excelP") or ""
                    sum_txt = f"{uniq_k} × {rep_join}".strip(" ×") if uniq_k else f"{rep_join}秒"
                    if ver:
                        sum_txt = f"{sum_txt} [{ver}]"
                    new_rec = {
                        "dateLabel": f"第{cycle}轮 {sheet_name}",
                        "summary": sum_txt,
                        "lastWeight": done_work[-1]["excelK"],
                        "lastReps": done_work[0]["excelL"],
                    }
                    sub_actual = extract_sub_name(ver)
                    if sub_actual:
                        # Route substitute performance to the substitute exercise ONLY, never polluting canonical!
                        live_hist[sub_actual] = new_rec
                    else:
                        live_hist[cname] = new_rec
                        if cname == "高位下拉（中立／宽握）":
                            live_hist["高位下拉／辅助引体（二选一）"] = new_rec

        warmup_r, stretch_r, timing_r = find_routine_rows(ws)
        excel_warmup = ""
        if warmup_r and ws.cell(warmup_r, 2).value is not None:
            excel_warmup = str(ws.cell(warmup_r, 2).value).strip()
        excel_stretch = ""
        if stretch_r and ws.cell(stretch_r, 2).value is not None:
            excel_stretch = str(ws.cell(stretch_r, 2).value).strip()
        excel_timing = ""
        if timing_r and ws.cell(timing_r, 2).value is not None:
            excel_timing = str(ws.cell(timing_r, 2).value).strip()

        days.append(
            {
                "id": sheet_name,
                "shortLabel": sheet_name,
                "title": raw_title,
                "isUpper": ("上肢" in sheet_name),
                "warmupTips": warmup_tips,
                "excelWarmupNote": excel_warmup,
                "excelStretchNote": excel_stretch,
                "excelTimingNote": excel_timing,
                "completedInExcel": completed,
                "formalTotal": formal_total,
                "exercises": exercises,
            }
        )

    rotation_order = "cross_lower_first" if cycle >= 7 else "standard"
    if rotation_order == "cross_lower_first":
        order_ids = ["2 下肢A", "3 上肢B", "4 下肢B", "1 上肢A"]
        by_id = {d["id"]: d for d in days}
        ordered_days = [by_id[i] for i in order_ids if i in by_id] + [d for d in days if d["id"] not in order_ids]
    else:
        ordered_days = days
    rec_day = next((d["id"] for d in ordered_days if not d["completedInExcel"]), ordered_days[0]["id"])
    progress_series = extract_progress_series(wb, cycle)

    cardio_slots = [
        {
            "slotId": "cardio_1",
            "label": "穿插有氧 1（推荐上肢 A 后）",
            "cue": "甜点节奏：热身 3分(0→2%) → 主段 15–20分(5–6% · RPE 4–5) → 冷身 3分(0–1%)",
            "stages": [
                {"stageId": "warmup", "label": "热身", "row": 5, "defaultMin": 3, "defaultSpeed": "4.5", "defaultIncline": "2%"},
                {"stageId": "main", "label": "主段", "row": 6, "defaultMin": 18, "defaultSpeed": "5.0", "defaultIncline": "5%"},
                {"stageId": "cooldown", "label": "冷身", "row": 7, "defaultMin": 3, "defaultSpeed": "3.8", "defaultIncline": "0%"},
            ],
        },
        {
            "slotId": "cardio_2",
            "label": "穿插有氧 2（推荐上肢 B 后从轻）",
            "cue": "隔日还有下肢 B：热身 3分(0→2%) → 主段 15分(5% · RPE 4) → 冷身 3分(0–1%)",
            "stages": [
                {"stageId": "warmup", "label": "热身", "row": 9, "defaultMin": 3, "defaultSpeed": "4.5", "defaultIncline": "2%"},
                {"stageId": "main", "label": "主段", "row": 10, "defaultMin": 15, "defaultSpeed": "5.0", "defaultIncline": "5%"},
                {"stageId": "cooldown", "label": "冷身", "row": 11, "defaultMin": 3, "defaultSpeed": "3.8", "defaultIncline": "0%"},
            ],
        },
    ]
    if "穿插 爬坡有氧" in wb.sheetnames:
        ws_c = wb["穿插 爬坡有氧"]
        for sl in cardio_slots:
            main_r = sl["stages"][1]["row"]
            sl["excelRpe"] = str(ws_c.cell(main_r, 10).value or "").strip()
            sl["excelNote"] = str(ws_c.cell(main_r, 11).value or "").strip()
            for stg in sl["stages"]:
                r_c = stg["row"]
                g_v = clean_num(ws_c.cell(r_c, 7).value)
                h_v = ws_c.cell(r_c, 8).value
                i_v = ws_c.cell(r_c, 9).value
                has_done = any(v is not None and str(v).strip() != "" for v in (g_v, h_v, i_v))
                stg["doneInExcel"] = has_done
                stg["excelMin"] = g_v if g_v is not None and str(g_v).strip() != "" else None
                stg["excelSpeed"] = str(h_v).strip() if h_v is not None and str(h_v).strip() != "" else None
                stg["excelIncline"] = str(i_v).strip() if i_v is not None and str(i_v).strip() != "" else None

    plan_obj = {
        "schemaVersion": 4,
        "cycle": cycle,
        "rotationOrder": rotation_order,
        "generatedAt": datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec="seconds"),
        "recommendedDay": rec_day,
        "exerciseHistory": live_hist,
        "progressSeries": progress_series,
        "days": days,
        "cardioTemplate": {
            "sheetName": "穿插 爬坡有氧",
            "title": "穿插 · 爬坡有氧（推荐上肢后，休息日纯休息）",
            "tips": [
                "黄金位置：仅在「上肢 A / 上肢 B」练完顺手加（每周 1–2 次足够），休息日彻底休息不进馆",
                "三段甜点：热身 3分(4.5km/h·2%) → 主段 15–20分(5.0km/h·5–6%，RPE 4–5) → 冷身 3分(3.8km/h·0%)",
                "独立有氧上限可做 25–30 分钟主段（坡度 5–8%）；冷身务必降到 0–1%，不要踩 5% 冷身",
            ],
            "slots": cardio_slots,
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
            expected_ex = str(r_data.get("ex") or "").strip()
            actual_ex = str(ws.cell(r_idx, 1).value or "").strip()
            # Anti-row-shift guard: verify Column A exercise name before writing!
            if expected_ex and actual_ex != expected_ex:
                exp_type = str(r_data.get("setType") or "").strip()
                exp_num = r_data.get("setNum")
                relocated = None
                for cand_r in range(8, 35):
                    c_ex = str(ws.cell(cand_r, 1).value or "").strip()
                    c_st = str(ws.cell(cand_r, 4).value or "").strip()
                    c_nm = ws.cell(cand_r, 5).value
                    if c_ex == expected_ex and (not exp_type or c_st == exp_type):
                        if exp_num is None or str(clean_num(c_nm)) == str(clean_num(exp_num)):
                            relocated = cand_r
                            break
                if relocated is None:
                    print(f"[WARN] Row-shift guard blocked write on {sheet_name} R{r_idx}: expected '{expected_ex}', found '{actual_ex}'")
                    continue
                print(f"[INFO] Row-shift guard relocated {sheet_name} '{expected_ex}' ({exp_type}#{exp_num}) R{r_idx} -> R{relocated}")
                r_idx = relocated

            for col_idx, field in [(11, "k"), (12, "l"), (13, "m"), (14, "n"), (16, "p")]:
                val = r_data.get(field)
                if val is not None and str(val).strip() != "":
                    val_clean = clean_num(val)
                    if ws.cell(r_idx, col_idx).value != val_clean:
                        ws.cell(r_idx, col_idx).value = val_clean
                        updated_cells += 1
                        sheet_changed = True

        warmup_r, stretch_r, timing_r = find_routine_rows(ws)
        for target_r, note_key in [(warmup_r, "warmupNote"), (stretch_r, "stretchNote")]:
            if target_r:
                note_val = str(sess.get(note_key) or "").strip()
                if note_val and ws.cell(target_r, 2).value != note_val:
                    ws.cell(target_r, 2).value = note_val
                    updated_cells += 1
                    sheet_changed = True

        if timing_r:
            dur_s = int(sess.get("durationSec") or 0)
            rest_s = int(sess.get("totalRestSec") or 0)
            rec_mode = bool(sess.get("recoveryMode"))
            dur_src = str(sess.get("durationSource") or "")
            t_parts = []
            if dur_s > 0:
                dm, ds = divmod(dur_s, 60)
                src_tag = "（首末组自动估算）" if dur_src == "auto" else ""
                t_parts.append(f"总耗时 {dm}分{ds:02d}秒{src_tag}")
            if rest_s > 0:
                rm, rs = divmod(rest_s, 60)
                t_parts.append(f"累计组休 {rm}分{rs:02d}秒")
            if rec_mode:
                t_parts.append("[恢复保护模式]")
            if sess.get("date"):
                t_parts.append(f"日期 {sess.get('date')}")
            if t_parts:
                timing_str = " ｜ ".join(t_parts)
                if ws.cell(timing_r, 2).value != timing_str:
                    ws.cell(timing_r, 2).value = timing_str
                    updated_cells += 1
                    sheet_changed = True

        if sheet_changed and sheet_name not in touched_sheets:
            touched_sheets.append(sheet_name)

    # Cardio logs writeback (supports 3 stages: warmup / main / cooldown + legacy fields)
    cardio_logs = logs_obj.get("cardioLogs", {})
    if "穿插 爬坡有氧" in wb.sheetnames:
        ws_c = wb["穿插 爬坡有氧"]
        slot_stage_rows = {
            "cardio_1": {"warmup": 5, "main": 6, "cooldown": 7},
            "cardio_2": {"warmup": 9, "main": 10, "cooldown": 11},
        }
        for c_key, c_data in cardio_logs.items():
            if not c_data:
                continue
            if int(c_data.get("cycle", current_cycle)) != current_cycle:
                continue
            stage_rows = slot_stage_rows.get(c_data.get("slotId"))
            if not stage_rows:
                continue

            stages_obj = c_data.get("stages")
            if isinstance(stages_obj, dict) and stages_obj:
                for stg_id, target_row in stage_rows.items():
                    stg = stages_obj.get(stg_id) or {}
                    if not stg.get("done"):
                        continue
                    mapping = [
                        (7, clean_num(stg.get("minutes"))),
                        (8, stg.get("speed")),
                        (9, stg.get("incline")),
                    ]
                    if stg_id == "main":
                        mapping.extend([
                            (10, c_data.get("mainRpe")),
                            (11, c_data.get("note")),
                        ])
                    for col_idx, val in mapping:
                        if val is not None and str(val).strip() != "":
                            if ws_c.cell(target_row, col_idx).value != val:
                                ws_c.cell(target_row, col_idx).value = val
                                updated_cells += 1
                                if "穿插 爬坡有氧" not in touched_sheets:
                                    touched_sheets.append("穿插 爬坡有氧")
            elif c_data.get("done"):
                target_row = stage_rows["main"]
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
    data_str = json.dumps(payload, ensure_ascii=False) if payload is not None else None
    curl_exe = shutil.which("curl.exe") or shutil.which("curl")
    if curl_exe:
        cmd = [
            curl_exe,
            "-sS",
            "--retry",
            "2",
            "--max-time",
            "30",
            "-X",
            method,
            "-K",
            "-",
            "-w",
            "\n__HTTP_CODE__:%{http_code}",
        ]
        if data_str is not None:
            cmd.extend(["--data-binary", "@-"])
        cfg_lines = [
            f'url = "{url}"',
            'header = "Accept: application/vnd.github+json"',
            f'header = "Authorization: Bearer {token}"',
            'header = "User-Agent: gym-companion-sync/1.0"',
        ]
        if data_str is not None:
            cfg_lines.append('header = "Content-Type: application/json"')
        # Wait: -K - and --data-binary @- cannot both read stdin! Pass config via a temp file or pass payload via temp file.
        import tempfile
        tmp_cfg = None
        try:
            with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".curl", delete=False) as tf:
                tf.write("\n".join(cfg_lines) + "\n")
                tmp_cfg = tf.name
            cmd[cmd.index("-K") + 1] = tmp_cfg
            cp = subprocess.run(
                cmd,
                input=data_str,
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
        finally:
            if tmp_cfg and os.path.exists(tmp_cfg):
                os.remove(tmp_cfg)

        if cp.returncode == 0 and "\n__HTTP_CODE__:" in cp.stdout:
            body_part, code_part = cp.stdout.rsplit("\n__HTTP_CODE__:", 1)
            code = int(code_part.strip() or "0")
            if 200 <= code < 300:
                return json.loads(body_part)
            raise urllib.error.HTTPError(url, code, f"HTTP {code}: {body_part[:300]}", None, None)

    data = data_str.encode("utf-8") if data_str is not None else None
    try:
        import certifi
        ssl_ctx = ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        ssl_ctx = ssl.create_default_context()

    last_err = None
    for attempt in range(1, 4):
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("User-Agent", "gym-companion-sync/1.0")
        req.add_header("Connection", "close")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=30, context=ssl_ctx) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError, OSError) as err:
            last_err = err
            if isinstance(err, urllib.error.HTTPError) and err.code < 500:
                raise
            if attempt < 3:
                time.sleep(1.5 * attempt)
    raise last_err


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


def count_recent_stagnant_cycles(wb, ex_name: str, cur_weight_num) -> int:
    """Count how many consecutive recent archived records of ex_name stayed at cur_weight_num without advancing."""
    if cur_weight_num is None or "历史训练实录" not in wb.sheetnames:
        return 0
    ws = wb["历史训练实录"]
    weights = []
    for r in range(5, ws.max_row + 1):
        ex_raw = str(ws.cell(r, 3).value or "").strip()
        st = str(ws.cell(r, 4).value or "").strip()
        note_11 = str(ws.cell(r, 11).value or "")
        if not ex_raw or st in ("热身", "轻试") or extract_sub_name(note_11):
            continue
        targets = HISTORY_NAME_ALIASES.get(ex_raw, [])
        if ex_name in targets:
            w = parse_last_numeric_weight(ws.cell(r, 8).value)
            if isinstance(w, (int, float)):
                weights.append(float(w))
    streak = 0
    for w in reversed(weights):
        if abs(w - float(cur_weight_num)) < 1e-4:
            streak += 1
        else:
            break
    return streak


def compute_close_round_plan(xlsx_path: str = MASTER_XLSX, deload: bool = False) -> dict:
    with open(RULES_JSON_PATH, "r", encoding="utf-8") as f:
        rules_cfg = json.load(f)
    slot_rules = rules_cfg.get("slots", {})
    max_jump = float(rules_cfg.get("maxJumpRatioForFullSets", 0.15))
    deload_interval = int(rules_cfg.get("deloadCycleInterval", 6))

    wb = openpyxl.load_workbook(xlsx_path, data_only=False)
    plan = export_plan_from_excel(xlsx_path)
    cycle = plan["cycle"]
    next_cycle = cycle + 1

    incomplete_days = [d["id"] for d in plan["days"] if not d["completedInExcel"]]
    proposals = []
    warnings = []
    stalled_main_count = 0

    for d in plan["days"]:
        sheet_name = d["id"]
        for blk in d["exercises"]:
            cname = blk["canonicalName"]
            rule = slot_rules.get(cname, {"unitType": "kg", "sets": 3, "repRange": [8, 12], "stepKg": 2.5})
            work_sets = [s for s in blk["sets"] if s["setType"] in ("正式", "可选")]
            if not work_sets:
                continue
            first_row = work_sets[0]["row"]
            old_f = work_sets[0]["recWeightText"]

            done_sets = [
                s for s in work_sets
                if (s["excelK"] is not None and str(s["excelK"]).strip() != "")
                or (s["excelL"] is not None and str(s["excelL"]).strip() != "")
            ]
            p_tags = " ".join(str(s.get("excelP") or "") for s in done_sets).strip()
            notes = "；".join(str(s.get("excelN") or "") for s in done_sets if s.get("excelN")).strip()
            rirs = [str(s.get("excelM") or "").strip() for s in done_sets if s.get("excelM")]
            rir_val = rirs[-1] if rirs else ""
            sub_used = extract_sub_name(p_tags)

            ks = [s["excelK"] for s in done_sets if s["excelK"] is not None and str(s["excelK"]).strip() != ""]
            ls = []
            for s in done_sets:
                if s["excelL"] is not None and str(s["excelL"]).strip() != "":
                    m_n = re.search(r"\d+", str(s["excelL"]))
                    if m_n:
                        ls.append(int(m_n.group(0)))

            perf_str = f"{ks[-1] if ks else '自重'} × {'/'.join(str(x) for x in ls)}" if done_sets else "未做/跳过"
            if sub_used:
                perf_str += f" [替:{sub_used}]"

            u_type = rule.get("unitType", "kg")
            low_r, high_r = rule.get("repRange", [8, 12])
            target_sets = rule.get("sets", len(work_sets))
            step_kg = float(rule.get("stepKg", 2.5))
            cue_tail = rule.get("note", "")

            has_pain_or_grip_warn = bool(re.search(r"痛|不适|拉扯|抓不住|受伤|不标准|变形|借力", notes))
            is_zero_rir = rir_val in ("0", "0/勉强")

            warn_tag = ""
            if deload:
                if u_type == "kg" and ks:
                    cur_num = parse_last_numeric_weight(str(ks[-1]))
                    dl_w = clean_num(round((float(cur_num) * 0.85) / 2.5) * 2.5) if isinstance(cur_num, (int, float)) else ks[-1]
                    new_f = f"【减载恢复】{dl_w} kg × {max(1, target_sets - 1)}×{low_r}（减载轮留 RIR 4+ 恢复中枢精力；{cue_tail}）"
                else:
                    new_f = f"【减载恢复】轻松完成 1–2 组留足余力（{cue_tail}）"
            elif not done_sets or rule.get("isOptional"):
                new_f = old_f
            elif sub_used:
                new_f = old_f
                warn_tag = f"本轮使用平替({sub_used})，主项处方保留不误升"
            else:
                all_hit_upper = len(ls) >= target_sets and all(x >= high_r for x in ls)
                if u_type == "kg":
                    cur_num = parse_last_numeric_weight(str(ks[-1])) if ks else parse_default_weight(cname, "正式", old_f, 20)
                    cur_num = clean_num(float(cur_num)) if isinstance(cur_num, (int, float)) else 20
                    stagnant = count_recent_stagnant_cycles(wb, cname, cur_num)

                    if has_pain_or_grip_warn or is_zero_rir:
                        reason = "RIR=0极限" if is_zero_rir else "备注含握力/不适反馈"
                        new_f = f"【巩固】{cur_num} kg × {target_sets}×{low_r}–{high_r}（上轮{perf_str}但{reason}，先稳住质量；{cue_tail}）"
                        warn_tag = f"⚠️ {reason}自动转巩固"
                    elif all_hit_upper:
                        nxt_w = clean_num(cur_num + step_kg)
                        jump_ratio = (step_kg / float(cur_num)) if float(cur_num) > 0 else 0
                        if jump_ratio > max_jump:
                            pct = int(round(jump_ratio * 100))
                            new_f = f"【阶梯突破/试重】首组试 {nxt_w} kg，后组稳 {cur_num} kg × {low_r}–{high_r}（单档跨度+{pct}%防代偿；{cue_tail}）"
                            warn_tag = f"🪜 大跨度(+{pct}%)启用首组阶梯升重"
                        else:
                            new_f = f"【突破】{nxt_w} kg × {target_sets}×{low_r}–{high_r}（上轮{cur_num}×{high_r}×{target_sets}打满；{cue_tail}）"
                    else:
                        new_f = f"【巩固】{cur_num} kg × {target_sets}×{low_r}–{high_r}（上轮{perf_str}，打满{target_sets}×{high_r}再升；{cue_tail}）"
                        if stagnant >= 2:
                            warn_tag = f"🧊 已连续{stagnant + 1}轮停留{cur_num}kg（可考虑首组阶梯微冲或换平替变式）"
                            if rule.get("isMainLift"):
                                stalled_main_count += 1
                elif u_type == "level":
                    cur_lvl_m = re.search(r"(\d+)", str(ks[-1])) if ks else None
                    cur_lvl = int(cur_lvl_m.group(1)) if cur_lvl_m else 5
                    if all_hit_upper and not is_zero_rir:
                        new_f = f"【突破】调至 {cur_lvl + 1}格（或{cur_lvl}格抱2.5kg片）× {target_sets}×{low_r}–{high_r}（上轮{cur_lvl}格打满；{cue_tail}）"
                    else:
                        new_f = f"【巩固】{cur_lvl}格 × {target_sets}×{low_r}–{high_r}（上轮{perf_str}，稳满{target_sets}×{high_r}再升；{cue_tail}）"
                elif u_type == "sec":
                    cur_s = min(ls) if ls else low_r
                    if len(ls) >= 1 and cur_s >= low_r and not has_pain_or_grip_warn:
                        nxt_s = min(high_r, cur_s + int(rule.get("stepSec", 5)))
                        tag = "【突破】" if nxt_s > cur_s else "【巩固】"
                        new_f = f"{tag}自重 {nxt_s}秒 × {target_sets}（上轮{perf_str}；{cue_tail}）"
                    else:
                        new_f = f"【巩固】自重 {cur_s}秒 × {target_sets}（{cue_tail}）"
                else:
                    new_f = old_f

            if warn_tag:
                warnings.append(f"[{sheet_name} · {cname}] {warn_tag}")

            proposals.append(
                {
                    "sheetName": sheet_name,
                    "row": first_row,
                    "canonicalName": cname,
                    "lastPerf": perf_str,
                    "rir": rir_val or "—",
                    "oldF": old_f,
                    "newF": new_f,
                    "warning": warn_tag,
                }
            )

    deload_recommended = (cycle % deload_interval == 0) or (stalled_main_count >= 2)
    if deload_recommended and not deload:
        warnings.append(
            f"🔔 周期疲劳提醒：当前已完成第 {cycle} 轮（或有 ≥2 个主项连固），若近期下午学习犯困/关节发紧，可加 --deload 生成下一轮减载恢复处方。"
        )

    return {
        "currentCycle": cycle,
        "nextCycle": next_cycle,
        "incompleteDays": incomplete_days,
        "deloadMode": deload,
        "deloadRecommended": deload_recommended,
        "proposals": proposals,
        "warnings": warnings,
    }


def apply_close_round(xlsx_path: str = MASTER_XLSX, deload: bool = False, force: bool = False, mirror_paths=None) -> dict:
    if mirror_paths is None:
        mirror_paths = MIRROR_XLSX_PATHS

    lock_file = os.path.join(os.path.dirname(xlsx_path), "~$" + os.path.basename(xlsx_path))
    if os.path.exists(lock_file):
        raise RuntimeError(f"检测到 Excel 文件正处于打开锁定状态 ({lock_file})，请先关闭 Excel/WPS 后再归档。")

    summary = compute_close_round_plan(xlsx_path=xlsx_path, deload=deload)
    if summary["incompleteDays"] and not force:
        raise RuntimeError(f"本轮尚有未完成单页 {summary['incompleteDays']}，如需强制归档请加 --force。")

    os.makedirs(BACKUP_DIR, exist_ok=True)
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_path = os.path.join(BACKUP_DIR, f"训练计划_第{summary['currentCycle']}轮归档前备份_{ts}.xlsx")
    shutil.copy2(xlsx_path, backup_path)

    wb = openpyxl.load_workbook(xlsx_path, data_only=False)
    formal_before = sum(1 for name in WORKOUT_SHEETS for r in range(8, 35) if wb[name].cell(r, 4).value == "正式")
    plan = export_plan_from_excel(xlsx_path)
    ws_hist = wb["历史训练实录"]
    cur_r = ws_hist.max_row
    today_d = datetime.date.today().isoformat()

    # 1. Append all 4 workouts to 历史训练实录
    appended_rows = 0
    for idx, d in enumerate(plan["days"], start=1):
        sheet_name = d["id"]
        short_s = sheet_name.split()[-1]
        cur_r += 2  # leave 1 blank separator row
        ws_hist.cell(cur_r, 1).value = f"自主训练实录｜{today_d} 第{summary['currentCycle']}轮第{idx}练·{short_s}（自动归档）"
        appended_rows += 1

        for blk in d["exercises"]:
            for grp_type, pred in [("热身/轻试", lambda x: x in ("热身", "轻试")), ("正式/可选", lambda x: x in ("正式", "可选"))]:
                sub_sets = [
                    s for s in blk["sets"]
                    if pred(s["setType"])
                    and ((s["excelK"] is not None and str(s["excelK"]).strip() != "") or (s["excelL"] is not None and str(s["excelL"]).strip() != ""))
                ]
                if not sub_sets:
                    continue
                cur_r += 1
                s0 = sub_sets[0]
                nums = [str(s["setNum"]) for s in sub_sets]
                num_span = nums[0] if len(nums) == 1 else f"{nums[0]}–{nums[-1]}"
                ks = [str(s["excelK"]) for s in sub_sets if s["excelK"] is not None and str(s["excelK"]).strip() != ""]
                ls = [str(s["excelL"]) for s in sub_sets if s["excelL"] is not None and str(s["excelL"]).strip() != ""]
                ms = [str(s["excelM"]) for s in sub_sets if s.get("excelM")]
                ns = [str(s["excelN"]) for s in sub_sets if s.get("excelN")]
                ps = [str(s["excelP"]) for s in sub_sets if s.get("excelP")]

                w_str = (ks[0] if len(set(ks)) == 1 else " / ".join(ks)) if ks else "自重"
                if w_str and re.match(r"^\d+(\.\d+)?$", w_str):
                    w_str += " kg"
                r_str = " / ".join(ls) if ls else "已完成"

                ws_hist.cell(cur_r, 1).value = f"{today_d}｜自主{short_s}(轮{summary['currentCycle']})"
                ws_hist.cell(cur_r, 2).value = s0["row"]
                ws_hist.cell(cur_r, 3).value = blk["canonicalName"] + ("（热身）" if grp_type == "热身/轻试" else "")
                ws_hist.cell(cur_r, 4).value = s0["setType"]
                ws_hist.cell(cur_r, 5).value = num_span
                ws_hist.cell(cur_r, 6).value = s0["recWeightText"]
                ws_hist.cell(cur_r, 7).value = s0["recRepsText"]
                ws_hist.cell(cur_r, 8).value = w_str
                ws_hist.cell(cur_r, 9).value = r_str
                ws_hist.cell(cur_r, 10).value = ms[-1] if ms else None
                ws_hist.cell(cur_r, 11).value = ps[0] if ps else None
                ws_hist.cell(cur_r, 12).value = "；".join(ns) if ns else None
                ws_hist.cell(cur_r, 13).value = "已记录"
                appended_rows += 1

        w_note = str(d.get("excelWarmupNote") or "").strip()
        s_note = str(d.get("excelStretchNote") or "").strip()
        t_note = str(d.get("excelTimingNote") or "").strip()
        if w_note or s_note or t_note:
            cur_r += 1
            parts = []
            if t_note:
                parts.append(t_note)
            if w_note:
                parts.append(f"热身：{w_note}")
            if s_note:
                parts.append(f"拉伸：{s_note}")
            ws_hist.cell(cur_r, 1).value = f"{today_d}｜自主{short_s}(轮{summary['currentCycle']})"
            ws_hist.cell(cur_r, 3).value = "训练时长 / 热身与拉伸"
            ws_hist.cell(cur_r, 4).value = "热身/拉伸"
            ws_hist.cell(cur_r, 12).value = " ｜ ".join(parts)
            ws_hist.cell(cur_r, 13).value = "已记录"
            appended_rows += 1

    # 2. Clear K-P on 4 workout sheets, update Row 6 banner & write new F-column prescriptions
    prop_map = {(p["sheetName"], p["row"]): p["newF"] for p in summary["proposals"]}
    for sheet_name in WORKOUT_SHEETS:
        ws = wb[sheet_name]
        ws.cell(6, 1).value = f"第{summary['nextCycle']}轮已清空开启：F列已标明【巩固】或【突破】；日常用手机PWA记录同步（自动回写K–P列）。"
        for r in range(8, 32):
            if (sheet_name, r) in prop_map:
                ws.cell(r, 6).value = prop_map[(sheet_name, r)]
            # Only clear K-P on exercise rows or overflow note rows, never merged footer banners!
            row_type = ws.cell(r, 4).value
            col_a = ws.cell(r, 1).value
            if row_type in VALID_SET_TYPES or (col_a is None and not isinstance(ws.cell(r, 14), openpyxl.cell.cell.MergedCell)):
                for c in range(11, 17):
                    cell = ws.cell(r, c)
                    if not isinstance(cell, openpyxl.cell.cell.MergedCell):
                        cell.value = None
        warmup_r, stretch_r, timing_r = find_routine_rows(ws)
        for target_r in (warmup_r, stretch_r, timing_r):
            if target_r:
                ws.cell(target_r, 2).value = None

    if "穿插 爬坡有氧" in wb.sheetnames:
        ws_c = wb["穿插 爬坡有氧"]
        # Archive any logged cardio stages into 历史训练实录 before clearing
        cardio_blocks = [
            ("穿插有氧1", [("热身", 5), ("正式爬坡", 6), ("冷身", 7)]),
            ("穿插有氧2", [("热身", 9), ("正式爬坡", 10), ("冷身", 11)]),
        ]
        for c_title, stage_rows in cardio_blocks:
            stage_strs = []
            c_rpe = ws_c.cell(stage_rows[1][1], 10).value
            c_note = ws_c.cell(stage_rows[1][1], 11).value
            for s_lbl, r_c in stage_rows:
                g_v = ws_c.cell(r_c, 7).value
                h_v = ws_c.cell(r_c, 8).value
                i_v = ws_c.cell(r_c, 9).value
                if any(v is not None and str(v).strip() != "" for v in (g_v, h_v, i_v)):
                    stage_strs.append(f"{s_lbl}:{g_v or ''}分@{h_v or ''}/{i_v or ''}")
            if stage_strs:
                cur_r += 1
                ws_hist.cell(cur_r, 1).value = f"{today_d}｜自主有氧(轮{summary['currentCycle']})"
                ws_hist.cell(cur_r, 3).value = c_title
                ws_hist.cell(cur_r, 4).value = "有氧"
                ws_hist.cell(cur_r, 8).value = " → ".join(stage_strs)
                ws_hist.cell(cur_r, 10).value = c_rpe
                ws_hist.cell(cur_r, 12).value = c_note
                ws_hist.cell(cur_r, 13).value = "已记录"
                appended_rows += 1

        for r in range(5, 13):
            for c in range(7, 12):
                cell = ws_c.cell(r, c)
                if not isinstance(cell, openpyxl.cell.cell.MergedCell):
                    cell.value = None

    formal_sum = sum(1 for name in WORKOUT_SHEETS for r in range(8, 35) if wb[name].cell(r, 4).value == "正式")
    if formal_sum != formal_before:
        raise RuntimeError(f"Formal set count integrity check failed: expected {formal_before}, got {formal_sum}")

    wb.save(xlsx_path)

    synced = [xlsx_path]
    for mp in mirror_paths:
        if os.path.exists(os.path.dirname(mp)):
            shutil.copy2(xlsx_path, mp)
            synced.append(mp)

    return {
        "archivedCycle": summary["currentCycle"],
        "nextCycle": summary["nextCycle"],
        "backupPath": backup_path,
        "appendedHistoryRows": appended_rows,
        "syncedPaths": synced,
    }


def cmd_close_round(args):
    target_xlsx = args.xlsx or MASTER_XLSX
    summary = compute_close_round_plan(xlsx_path=target_xlsx, deload=args.deload)
    print(f"=== 第 {summary['currentCycle']} 轮收官审查 -> 第 {summary['nextCycle']} 轮处方预览 ({'减载模式' if args.deload else '标准双渐进'}) ===")
    if summary["incompleteDays"]:
        print(f"[提示] 本轮尚待完成的训练日: {summary['incompleteDays']} (以下未练日暂保持原目标预览)")
    for i, p in enumerate(summary["proposals"], 1):
        w_str = f"  {p['warning']}" if p["warning"] else ""
        print(f"{i:02d}. [{p['sheetName']}] {p['canonicalName']} | 本轮: {p['lastPerf']} (RIR:{p['rir']})")
        print(f"    -> 下轮: {p['newF']}{w_str}")
    if summary["warnings"]:
        print("\n--- 科学护栏与预警汇总 ---")
        for w in summary["warnings"]:
            print(" •", w)

    if not args.apply:
        print("\n[DRY-RUN 预览完毕] 原 Excel 未做任何修改。确认无误后加 --apply (及 --push) 即可正式归档并开启下一轮。")
        return

    mirrors = [] if args.xlsx else MIRROR_XLSX_PATHS
    res = apply_close_round(xlsx_path=target_xlsx, deload=args.deload, force=args.force, mirror_paths=mirrors)
    print("\n[OK] 已完成自动备份、历史归档与新轮次初始化:")
    print(json.dumps(res, ensure_ascii=False, indent=2))

    if args.push and not args.xlsx:
        cfg = load_local_cfg()
        new_plan = export_plan_from_excel(MASTER_XLSX)
        write_plan_json(new_plan, PLAN_JSON_PATH)
        empty_logs = {"schemaVersion": 1, "updatedAt": new_plan["generatedAt"], "sessions": {}, "cardioLogs": {}}
        github_api(
            "PATCH",
            f"https://api.github.com/gists/{cfg['gistId']}",
            cfg["token"],
            {
                "files": {
                    "plan_state.json": {"content": json.dumps(new_plan, ensure_ascii=False, indent=2)},
                    "workout_logs.json": {"content": json.dumps(empty_logs, ensure_ascii=False, indent=2)},
                }
            },
        )
        print(f"[OK] 已将第 {new_plan['cycle']} 轮全新处方推送至手机云端！")


def cmd_doctor(_args):
    print("=== Gym Companion & Excel Ledger Health Doctor ===")
    paths = [MASTER_XLSX] + [p for p in MIRROR_XLSX_PATHS if os.path.exists(os.path.dirname(p))]
    hashes = {}
    for p in paths:
        if os.path.exists(p):
            hashes[p] = hashlib.sha256(open(p, "rb").read()).hexdigest()[:12]
        else:
            hashes[p] = "MISSING"
    uniq = set(hashes.values())
    print(f"[1/5] Mirror SHA-256 parity ({len(paths)} files): {'OK' if len(uniq) == 1 and 'MISSING' not in uniq else 'MISMATCH!'} -> {hashes}")

    wb = openpyxl.load_workbook(MASTER_XLSX, data_only=False)
    cyc = detect_cycle(wb)
    formal_sum = sum(1 for s in WORKOUT_SHEETS for r in range(8, 35) if wb[s].cell(r, 4).value == "正式")
    c16_formula = wb["肌群覆盖统计"].cell(16, 3).value if "肌群覆盖统计" in wb.sheetnames else None
    print(f"[2/5] Cycle={cyc} | Formal sets={formal_sum} | C16 formula={c16_formula}")

    dv_1a = [str(dv.sqref) for dv in wb["1 上肢A"].data_validations.dataValidation]
    dv_3b = [str(dv.sqref) for dv in wb["3 上肢B"].data_validations.dataValidation]
    r_rows = {s: find_routine_rows(wb[s]) for s in WORKOUT_SHEETS}
    print(f"[3/5] DataValidations: 1A={dv_1a}, 3B={dv_3b} | RoutineRows={r_rows}")

    plan = export_plan_from_excel(MASTER_XLSX)
    print(f"[4/5] Exported schemaVersion={plan['schemaVersion']} | recommendedDay={plan['recommendedDay']} | progressSeries={[s['shortName'] + ':' + str(len(s['points'])) for s in plan.get('progressSeries', [])]}")

    try:
        cfg = load_local_cfg()
        gist = github_api("GET", f"https://api.github.com/gists/{cfg['gistId']}", cfg["token"])
        files = list(gist.get("files", {}).keys())
        print(f"[5/5] Private Gist ({cfg['gistId'][:8]}...) reachable: OK | files={files}")
    except Exception as e:
        print(f"[5/5] Private Gist check failed: {e}")


def main():
    parser = argparse.ArgumentParser(description="Excel <-> Gym PWA Sync Bridge")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("export")
    sub.add_parser("doctor")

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

    p_close = sub.add_parser("close-round")
    p_close.add_argument("--apply", action="store_true", help="真正执行备份、归档与清空开启下一轮（默认仅Dry-Run预览）")
    p_close.add_argument("--deload", action="store_true", help="生成减载恢复轮处方")
    p_close.add_argument("--force", action="store_true", help="即使有未完成日也强制归档")
    p_close.add_argument("--push", action="store_true", help="归档后同步刷新私密Gist")
    p_close.add_argument("--xlsx", default="", help="指定测试用xlsx路径")

    args = parser.parse_args()
    if args.cmd == "export":
        cmd_export(args)
    elif args.cmd == "doctor":
        cmd_doctor(args)
    elif args.cmd == "deploy-github":
        cmd_deploy_github(args)
    elif args.cmd == "init-gist":
        cmd_init_gist(args)
    elif args.cmd == "push":
        cmd_push(args)
    elif args.cmd == "pull":
        cmd_pull(args)
    elif args.cmd == "close-round":
        cmd_close_round(args)


if __name__ == "__main__":
    main()
