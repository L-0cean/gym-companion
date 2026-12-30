/* 四练轮转 · 随身训练助手 Core Application */
(function () {
  'use strict';

  const LS_PLAN_KEY = 'gym_pwa_plan_v1';
  const LS_LOGS_KEY = 'gym_pwa_logs_v1';
  const LS_CFG_KEY = 'gym_pwa_sync_cfg_v1';
  const LS_UI_KEY = 'gym_pwa_ui_v1';

  const ROUTINE_PRESETS = {
    upper: {
      warmup: ['2kg哑铃招财猫 20–30次', '肩部绕环/动态活动', '快走/单车 3–5分钟'],
      stretch: ['胸/肩/背/手臂静态拉伸 5–10min', '胸＋肩前束拉伸', '背＋三头/二头拉伸'],
      warmupPlaceholder: '点上方快捷填，或手写（如：2kg招财猫×25、空杆热身...）',
      stretchPlaceholder: '点上方快捷填，或手写练后拉伸了哪些部位...'
    },
    lower: {
      warmup: ['自重深蹲热身', '徒手髋铰链/摆腿/踝前移', '快走/单车 4–5分钟'],
      stretch: ['跟视频腿部静态拉伸（跑步版）5–10min', '股四＋腘绳肌＋臀拉伸', '小腿＋髋屈肌拉伸'],
      warmupPlaceholder: '点上方快捷填，或手写（如：自重深蹲×15、摆腿...）',
      stretchPlaceholder: '点上方快捷填，或手写跟练视频/重点拉伸部位...'
    }
  };

  function toggleRoutineTag(currentText, tag) {
    const sep = ' ＋ ';
    const parts = String(currentText || '')
      .split(/\s*[＋+]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    const idx = parts.indexOf(tag);
    if (idx >= 0) {
      parts.splice(idx, 1);
    } else {
      parts.push(tag);
    }
    return parts.join(sep);
  }

  function hasRoutineTag(currentText, tag) {
    return String(currentText || '')
      .split(/\s*[＋+]\s*/)
      .map((s) => s.trim())
      .includes(tag);
  }

  let planState = null;
  let logsState = { schemaVersion: 1, updatedAt: null, sessions: {}, cardioLogs: {}, bodyweightLogs: [] };
  let syncCfg = { gistId: '', token: '', lastSyncAt: null, dirty: false };
  let uiState = {
    currentDayId: null,
    expandedCards: {},
    openGuides: {},
    openSwaps: {},
    openNotes: {},
    showWarmupBanner: false,
    openWarmupBox: false,
    rotationOrder: 'standard',
    selectedProgressLift: '杠铃卧推',
    stopwatchStartMs: null,
    stopwatchAccumSec: 0,
    stopwatchRunning: false
  };

  // Timer state (timestamp-based so screen lock / backgrounding never loses seconds)
  let timerState = {
    active: false,
    mode: 'rest', // 'rest' | 'prep' | 'hold'
    label: '',
    totalSec: 120,
    endTimeMs: 0,
    onCompleteHold: null // callback when isometric hold finishes
  };
  let skippedTimerBackup = null;
  let timerIntervalId = null;
  let stopwatchIntervalId = null;
  let wakeLockSentinel = null;
  let audioCtx = null;

  // ---------- Utilities ----------
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function showToast(msg, durationMs = 2400) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => el.classList.add('hidden'), durationMs);
  }

  function showToastWithAction(msg, btnLabel, onAction, durationMs = 4500) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = `<span>${esc(msg)}</span><button class="toast-undo-btn" id="toastActionBtn">${esc(btnLabel)}</button>`;
    el.classList.remove('hidden');
    const btn = document.getElementById('toastActionBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        clearTimeout(showToast._tid);
        el.classList.add('hidden');
        if (typeof onAction === 'function') onAction();
      });
    }
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => el.classList.add('hidden'), durationMs);
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('网络超时(8s)');
      }
      throw err;
    } finally {
      clearTimeout(tid);
    }
  }

  function getExInfo(exName) {
    const db = window.EXERCISES_DB || {};
    if (db[exName]) return db[exName];
    return {
      shortName: exName,
      muscleGroup: '',
      unitType: 'kg',
      weightStep: 2.5,
      repStep: 1,
      repUnit: '次',
      restWarmupSec: 60,
      restWorkSec: 120,
      holdTimerSec: null,
      barWeight: null,
      barLabel: null,
      flashCue: '控制离心节奏，全程无痛优先',
      myInsights: ['按目标 RIR 2–3 控制动作质量，不强行借力'],
      coreBiomechanics: ['保持核心稳定与关节中立位，出现刺痛立即停组'],
      quickTags: [],
      substitutes: []
    };
  }

  // Barbell / Smith / Plate-Loaded Machine Single-Side Plate Calculator
  function calcPlateHint(weightVal, exInfo) {
    if (!exInfo || exInfo.barWeight === null || exInfo.barWeight === undefined) return '';
    const total = parseNumericLevelOrWeight(weightVal, NaN);
    if (!Number.isFinite(total) || total <= 0) return '';
    const bar = Number(exInfo.barWeight) || 0;
    const barLbl = exInfo.barLabel || (bar > 0 ? `空杆${bar}` : '纯挂片');
    if (bar > 0 && total < bar) return `🔩 小于${barLbl}kg（可用固定小杠铃或哑铃）`;
    if (bar > 0 && total === bar) return `🔩 ${barLbl}kg（空杆不加片）`;
    const perSide = Math.round(((total - bar) / 2) * 100) / 100;
    const plates = [20, 15, 10, 5, 2.5, 1.25];
    let rem = perSide;
    const picked = [];
    for (const p of plates) {
      while (rem >= p - 1e-6) {
        picked.push(p);
        rem = Math.round((rem - p) * 100) / 100;
      }
    }
    if (rem > 0.01) picked.push(`${rem}`);
    if (bar === 0) {
      return `🔩 ${barLbl} · 单边 ${perSide}kg [${picked.join(' + ')}]`;
    }
    return `🔩 ${barLbl} ＋ 单边 ${perSide}kg [${picked.join(' + ')}]`;
  }

  function activeIsCanonical(exId, block) {
    return !exId || exId === block.canonicalName;
  }

  function getHistoryRecordFor(exId, block) {
    if (block && activeIsCanonical(exId, block) && block.lastRecord) {
      return block.lastRecord;
    }
    const histMap = (planState && planState.exerciseHistory) || {};
    return histMap[exId] || null;
  }

  function formatLastRecordBanner(exId, block, exInfo) {
    const rec = getHistoryRecordFor(exId, block);
    if (rec && rec.summary) {
      return `📊 上次实绩：${rec.dateLabel ? rec.dateLabel + ' · ' : ''}${rec.summary}`;
    }
    if (exInfo && exInfo.fallbackHint) {
      return `📊 历史参考：${exInfo.fallbackHint}`;
    }
    return '';
  }

  function formatSubHistoryPreview(subId) {
    const histMap = (planState && planState.exerciseHistory) || {};
    const rec = histMap[subId];
    if (rec && rec.summary) {
      return `上次 (${rec.dateLabel})：${rec.summary}`;
    }
    const info = getExInfo(subId);
    if (info && info.fallbackHint) return info.fallbackHint;
    return '';
  }

  // ---------- Background Web Notification via Service Worker ----------
  function updateNotifBtnVisibility() {
    const btn = document.getElementById('btnEnableNotif');
    if (!btn) return;
    if ('Notification' in window && Notification.permission === 'default') {
      btn.classList.remove('hidden');
    } else {
      btn.classList.add('hidden');
    }
  }

  async function ensureNotificationPermission(explicitClick = false) {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') {
      if (explicitClick) showToast('浏览器通知权限已关闭，可在手机系统/浏览器设置里开启');
      return false;
    }
    try {
      const perm = await Notification.requestPermission();
      updateNotifBtnVisibility();
      if (perm === 'granted' && explicitClick) {
        showToast('🔔 已开启切后台到点横幅通知！');
      }
      return perm === 'granted';
    } catch (_) {
      return false;
    }
  }

  function scheduleSwNotification(delayMs, title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SCHEDULE_TIMER_NOTIFICATION',
        delayMs,
        title,
        body
      });
    }
  }

  function cancelSwNotification() {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'CANCEL_TIMER_NOTIFICATION' });
    }
  }

  // ---------- Audio, Vibration & WakeLock ----------
  function playChime(kind) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const notes = kind === 'go' ? [660, 880] : kind === 'done' ? [587.33, 783.99, 1046.5] : [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.13);
        gain.gain.setValueAtTime(0.001, now + idx * 0.13);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.13 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.13);
        osc.stop(now + idx * 0.13 + 0.24);
      });
    } catch (_) {}
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockSentinel && document.visibilityState === 'visible') {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      cancelSwNotification();
      if (timerState.active) {
        const rem = timerState.endTimeMs - Date.now();
        if (rem > 500) {
          scheduleSwNotification(rem, '⚡ 计时到点！', `${timerState.label} 已结束，准备下一组`);
        }
      }
      if (timerState.active || uiState.stopwatchRunning) requestWakeLock();
      if (timerState.active) tickTimer();
      updateStopwatchDisplay();
    }
  });

  // ---------- Local Storage Persistence ----------
  function loadLocalState() {
    try {
      const savedCfg = localStorage.getItem(LS_CFG_KEY);
      if (savedCfg) Object.assign(syncCfg, JSON.parse(savedCfg));
      const savedLogs = localStorage.getItem(LS_LOGS_KEY);
      if (savedLogs) Object.assign(logsState, JSON.parse(savedLogs));
      const savedUi = localStorage.getItem(LS_UI_KEY);
      if (savedUi) Object.assign(uiState, JSON.parse(savedUi));
      const savedPlan = localStorage.getItem(LS_PLAN_KEY);
      if (savedPlan) planState = JSON.parse(savedPlan);
    } catch (_) {}
  }

  function saveLogs(markDirty = true) {
    if (markDirty) {
      logsState.updatedAt = nowIso();
      syncCfg.dirty = true;
      saveSyncCfg();
    }
    try {
      localStorage.setItem(LS_LOGS_KEY, JSON.stringify(logsState));
    } catch (_) {}
    updateSyncStatusPill();
  }

  function saveSyncCfg() {
    try {
      localStorage.setItem(LS_CFG_KEY, JSON.stringify(syncCfg));
    } catch (_) {}
  }

  function saveUiState() {
    try {
      localStorage.setItem(LS_UI_KEY, JSON.stringify(uiState));
    } catch (_) {}
  }

  function savePlanLocal(plan) {
    planState = plan;
    try {
      localStorage.setItem(LS_PLAN_KEY, JSON.stringify(plan));
    } catch (_) {}
  }

  // ---------- URL Hash Pairing (#gist=...&token=...) ----------
  function checkUrlPairing() {
    if (!location.hash || location.hash.length < 5) return false;
    const params = new URLSearchParams(location.hash.slice(1));
    const gist = params.get('gist');
    const token = params.get('token');
    if (gist && token) {
      syncCfg.gistId = gist.trim();
      syncCfg.token = token.trim();
      saveSyncCfg();
      history.replaceState(null, '', location.pathname + location.search);
      showToast('🎉 云同步配对成功！正在拉取最新计划...');
      return true;
    }
    return false;
  }

  // ---------- Session Data Helpers ----------
  function sessionKeyFor(dayId) {
    const cyc = planState ? planState.cycle : 5;
    return `c${cyc}__${dayId}`;
  }

  function ensureDaySession(dayObj) {
    const key = sessionKeyFor(dayObj.id);
    if (!logsState.sessions[key]) {
      logsState.sessions[key] = {
        cycle: planState.cycle,
        sheetName: dayObj.id,
        date: '',
        durationSec: 0,
        durationSource: '',
        totalRestSec: 0,
        firstCheckMs: null,
        lastCheckMs: null,
        recoveryMode: false,
        updatedAt: null,
        warmupNote: dayObj.excelWarmupNote || '',
        stretchNote: dayObj.excelStretchNote || '',
        blocks: {},
        rows: {}
      };
    }
    const sess = logsState.sessions[key];
    if (sess.totalRestSec === undefined) sess.totalRestSec = 0;
    if (sess.recoveryMode === undefined) sess.recoveryMode = false;
    if (sess.warmupNote === undefined) sess.warmupNote = dayObj.excelWarmupNote || '';
    else if (!sess.warmupNote && dayObj.excelWarmupNote) sess.warmupNote = dayObj.excelWarmupNote;
    if (sess.stretchNote === undefined) sess.stretchNote = dayObj.excelStretchNote || '';
    else if (!sess.stretchNote && dayObj.excelStretchNote) sess.stretchNote = dayObj.excelStretchNote;
    if (!Array.isArray(sess.blockOrder) || sess.blockOrder.length !== dayObj.exercises.length) {
      sess.blockOrder = dayObj.exercises.map((b) => b.blockId);
    }

    // Hydrate from Excel snapshot for rows not yet touched locally
    dayObj.exercises.forEach((block) => {
      if (!sess.blocks[block.blockId]) {
        sess.blocks[block.blockId] = {
          activeExerciseId: block.canonicalName,
          versionTag: '',
          rir: '',
          note: ''
        };
      }
      const bState = sess.blocks[block.blockId];
      if (bState.rir === undefined) bState.rir = '';
      const existingNotes = [];

      block.sets.forEach((s) => {
        const rKey = String(s.row);
        const hasExcelData =
          (s.excelK !== null && s.excelK !== undefined && String(s.excelK).trim() !== '') ||
          (s.excelL !== null && s.excelL !== undefined && String(s.excelL).trim() !== '');

        if (!sess.rows[rKey]) {
          let initK = hasExcelData ? s.excelK : s.defaultWeight;
          let initL = hasExcelData ? s.excelL : s.defaultReps;
          sess.rows[rKey] = {
            done: hasExcelData,
            touchedWeight: hasExcelData,
            ex: block.canonicalName,
            setType: s.setType,
            setNum: s.setNum,
            k: initK,
            l: initL,
            m: s.excelM || null,
            n: s.excelN || null,
            p: s.excelP || null
          };
        } else {
          sess.rows[rKey].ex = block.canonicalName;
          sess.rows[rKey].setType = s.setType;
          sess.rows[rKey].setNum = s.setNum;
        }
        if (s.excelM && !bState.rir) {
          bState.rir = String(s.excelM);
        }
        if (s.excelN && !existingNotes.includes(s.excelN)) {
          existingNotes.push(s.excelN);
        }
        if (s.excelP && !bState.versionTag) {
          const pStr = String(s.excelP);
          const mSub = pStr.match(/(?:\[替:([^\]]+)\]|替[：:]\s*([^|，,\s]+))/);
          if (mSub) {
            const parsedSub = (mSub[1] || mSub[2]).trim();
            if (window.EXERCISES_DB && window.EXERCISES_DB[parsedSub]) {
              bState.activeExerciseId = parsedSub;
            }
          }
          bState.versionTag = pStr;
        }
      });

      if (!bState.note && existingNotes.length > 0) {
        bState.note = existingNotes.join('；');
      }
    });

    return sess;
  }

  function getOrderedBlocks(dayObj, sess) {
    const map = {};
    dayObj.exercises.forEach((b) => { map[b.blockId] = b; });
    const ordered = [];
    (sess.blockOrder || []).forEach((id) => {
      if (map[id]) {
        ordered.push(map[id]);
        delete map[id];
      }
    });
    dayObj.exercises.forEach((b) => {
      if (map[b.blockId]) ordered.push(b);
    });
    return ordered;
  }

  function isDefaultBlockOrder(dayObj, sess) {
    if (!sess.blockOrder) return true;
    return dayObj.exercises.every((b, i) => sess.blockOrder[i] === b.blockId);
  }

  function parseNumericLevelOrWeight(val, fallback = 0) {
    if (val === null || val === undefined || val === '') return fallback;
    if (typeof val === 'number') return val;
    const m = String(val).match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : fallback;
  }

  function formatWeightForExcel(rawVal, unitType) {
    if (unitType === 'sec') return null;
    if (unitType === 'level') {
      const n = parseNumericLevelOrWeight(rawVal, 5);
      return `${n}格`;
    }
    if (unitType === 'bodyweight') {
      if (!rawVal || rawVal === '自重' || rawVal === 0 || rawVal === '0') return '自重';
      return rawVal;
    }
    if (unitType === 'band') {
      return rawVal || '黄弹力带';
    }
    const num = Number(rawVal);
    return Number.isFinite(num) ? num : rawVal;
  }

  // Sync block-level note, RIR & standardized [替:XXX] versionTag into per-row records for clean Excel writeback
  function buildStandardizedPValue(block, bState) {
    const activeId = bState.activeExerciseId || block.canonicalName;
    const isSwapped = activeId !== block.canonicalName;
    const rawTag = (bState.versionTag || '').trim();
    if (!isSwapped) {
      return rawTag || null;
    }
    const subPrefix = `[替:${activeId}]`;
    if (!rawTag || rawTag === subPrefix || rawTag.startsWith('替：') || rawTag.startsWith('[替:')) {
      return subPrefix;
    }
    return `${subPrefix} | ${rawTag}`;
  }

  function syncBlockMetaToRows(dayObj, block, sess) {
    const bState = sess.blocks[block.blockId];
    bState.slotExerciseId = block.canonicalName;
    const formalSets = block.sets.filter((s) => s.setType !== '热身' && s.setType !== '轻试');
    const targetSets = formalSets.length > 0 ? formalSets : block.sets;
    const pValue = buildStandardizedPValue(block, bState);

    // P-column version tag goes to completed formal sets (or all formal sets)
    targetSets.forEach((s) => {
      const r = sess.rows[String(s.row)];
      if (r) {
        r.p = pValue;
      }
    });

    // N-column note & M-column RIR go to the last completed formal set (or last formal set) to avoid 3x duplication
    const doneFormal = targetSets.filter((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done);
    const holder = doneFormal.length > 0 ? doneFormal[doneFormal.length - 1] : targetSets[targetSets.length - 1];
    targetSets.forEach((s) => {
      const r = sess.rows[String(s.row)];
      if (!r) return;
      if (holder && s.row === holder.row) {
        r.n = bState.note ? bState.note.trim() : null;
        r.m = bState.rir ? bState.rir : null;
      } else {
        if (r.n === bState.note) r.n = null;
        r.m = null;
      }
    });
  }

  // ---------- Stopwatch (Manual start/pause/reset; auto-stops on finish sync) ----------
  function resetStopwatch(silent = false) {
    uiState.stopwatchAccumSec = 0;
    uiState.stopwatchRunning = false;
    uiState.stopwatchStartMs = null;
    saveUiState();
    updateStopwatchDisplay();
    if (!silent) showToast('↺ 训练计时器已清零（已填记录不受影响）');
  }

  function toggleStopwatch() {
    if (uiState.stopwatchRunning) {
      const elapsed = Math.floor((Date.now() - uiState.stopwatchStartMs) / 1000);
      uiState.stopwatchAccumSec += Math.max(0, elapsed);
      uiState.stopwatchRunning = false;
      uiState.stopwatchStartMs = null;
      showToast('⏸ 已暂停计时（点左侧继续，点 ↺ 清零）');
    } else {
      const wasZero = (uiState.stopwatchAccumSec || 0) === 0;
      uiState.stopwatchRunning = true;
      uiState.stopwatchStartMs = Date.now();
      requestWakeLock();
      showToast(wasZero ? '▶ 开始本次训练计时！' : '▶ 继续训练计时');
    }
    saveUiState();
    updateStopwatchDisplay();
  }

  function getTotalStopwatchSec() {
    let total = uiState.stopwatchAccumSec || 0;
    if (uiState.stopwatchRunning && uiState.stopwatchStartMs) {
      total += Math.max(0, Math.floor((Date.now() - uiState.stopwatchStartMs) / 1000));
    }
    return total;
  }

  function estimateRemainingSecForCurrentDay() {
    if (!planState || !uiState.currentDayId || uiState.currentDayId === 'cardio') return 0;
    const dayObj = planState.days.find((d) => d.id === uiState.currentDayId);
    if (!dayObj || dayObj.completedInExcel) return 0;
    const sess = logsState.sessions[sessionKeyFor(dayObj.id)];
    let rem = 0;
    dayObj.exercises.forEach((b) => {
      const activeId = (sess && sess.blocks && sess.blocks[b.blockId] && sess.blocks[b.blockId].activeExerciseId) || b.canonicalName;
      const info = getExInfo(activeId);
      b.sets.forEach((s) => {
        if (s.setType === '可选') return; // optional sets excluded from core budget
        const isDone = sess && sess.rows && sess.rows[String(s.row)] && sess.rows[String(s.row)].done;
        if (!isDone) {
          const isWarm = s.setType === '热身' || s.setType === '轻试';
          const restS = isWarm ? (info.restWarmupSec || 55) : (info.restWorkSec || 110);
          const execS = isWarm ? 25 : 40;
          rem += execS + restS;
        }
      });
    });
    // Account for currently running rest timer rather than double-counting full rest of finished set
    return Math.max(0, rem - 90);
  }

  function updateStopwatchDisplay() {
    const el = document.getElementById('sessionStopwatch');
    const resetBtn = document.getElementById('btnResetStopwatch');
    if (!el) return;
    const sec = getTotalStopwatchSec();
    const remSec = estimateRemainingSecForCurrentDay();
    el.classList.remove('pace-warn');

    // Auto-clear stale running stopwatch if forgotten > 3 hours
    if (uiState.stopwatchRunning && sec > 3 * 3600) {
      resetStopwatch(true);
      return;
    }

    if (resetBtn) {
      resetBtn.classList.toggle('hidden', sec === 0 && !uiState.stopwatchRunning);
    }

    if (sec === 0 && !uiState.stopwatchRunning) {
      if (remSec > 0) {
        el.textContent = `▶ 开练 · 预计~${Math.round(remSec / 60)}m`;
      } else {
        el.textContent = '▶ 开练计时';
      }
      el.classList.remove('running');
      return;
    }
    const elapsedMin = Math.floor(sec / 60);
    const totalEstMin = Math.round((sec + remSec) / 60);
    const icon = uiState.stopwatchRunning ? '⏱' : '⏸';
    if (remSec <= 60) {
      el.textContent = `${icon} ${elapsedMin}m`;
      el.classList.toggle('running', uiState.stopwatchRunning);
    } else if (totalEstMin > 75) {
      el.textContent = `${icon} ${elapsedMin}m · 预计 ${totalEstMin}m ⚠️`;
      el.classList.remove('running');
      el.classList.add('pace-warn');
    } else {
      el.textContent = `${icon} ${elapsedMin}m · 预计 ${totalEstMin}m`;
      el.classList.toggle('running', uiState.stopwatchRunning);
    }
  }

  function formatShortDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m === 0) return `${r}秒`;
    if (r === 0) return `${m}分`;
    return `${m}分${String(r).padStart(2, '0')}秒`;
  }

  function computeEffectiveDuration(sess) {
    const sw = getTotalStopwatchSec();
    if (sw > 0) return { sec: sw, source: 'manual' };
    if (sess && sess.durationSec > 0) return { sec: sess.durationSec, source: sess.durationSource || 'saved' };
    if (sess && sess.firstCheckMs && sess.lastCheckMs && sess.lastCheckMs >= sess.firstCheckMs) {
      const spanSec = Math.round((sess.lastCheckMs - sess.firstCheckMs) / 1000);
      if (spanSec >= 60 && spanSec <= 4 * 3600) {
        return { sec: spanSec + 180, source: 'auto' };
      }
    }
    return { sec: 0, source: '' };
  }

  function computeNextSetPreview(dayObj, sess, currentBlockId) {
    if (!dayObj || !sess) return { hintText: '', focusBlockId: currentBlockId || null };
    const ordered = getOrderedBlocks(dayObj, sess);
    const startIdx = Math.max(0, ordered.findIndex((b) => b.blockId === currentBlockId));
    const scanOrder = ordered.slice(startIdx).concat(ordered.slice(0, startIdx));

    for (const blk of scanOrder) {
      const bSt = sess.blocks[blk.blockId] || {};
      const actId = bSt.activeExerciseId || blk.canonicalName;
      const info = getExInfo(actId);
      for (const s of blk.sets) {
        if (s.setType === '可选') continue;
        const r = sess.rows[String(s.row)];
        if (r && !r.done) {
          const setLbl = s.setType === '轻试' ? '轻试' : s.setType === '热身' ? `热${s.setNum}` : `第${s.setNum}组`;
          let loadTxt = '';
          if (info.unitType === 'sec') {
            loadTxt = `${r.l ?? s.defaultReps}s`;
          } else if (info.unitType === 'level') {
            loadTxt = `${r.k ?? s.defaultWeight}格×${r.l ?? s.defaultReps}`;
          } else if (info.unitType === 'bodyweight' || info.unitType === 'band') {
            loadTxt = `${r.l ?? s.defaultReps}次`;
          } else {
            const wv = r.k ?? s.defaultWeight;
            loadTxt = `${wv}kg×${r.l ?? s.defaultReps}`;
            if (info.barWeight !== null && info.barWeight !== undefined) {
              const tot = parseNumericLevelOrWeight(wv, NaN);
              const bar = Number(info.barWeight) || 0;
              if (Number.isFinite(tot) && tot > bar) {
                const side = Math.round(((tot - bar) / 2) * 100) / 100;
                loadTxt += ` [单边${side}]`;
              }
            }
          }
          return {
            hintText: `👉 下组：${info.shortName || actId} ${setLbl} · ${loadTxt}`,
            focusBlockId: blk.blockId
          };
        }
      }
    }
    return { hintText: '🎉 本练正式组已全部打完，准备拉伸收尾！', focusBlockId: currentBlockId || null };
  }

  // ---------- Rest & Isometric Hold Timer ----------
  function startRestTimer(seconds, contextLabel, nextHintObj = null) {
    clearInterval(timerIntervalId);
    const nowMs = Date.now();
    timerState = {
      active: true,
      mode: 'rest',
      label: contextLabel || '组间休息',
      nextHint: (nextHintObj && nextHintObj.hintText) || '',
      focusBlockId: (nextHintObj && nextHintObj.focusBlockId) || null,
      totalSec: seconds,
      startedAtMs: nowMs,
      endTimeMs: nowMs + seconds * 1000,
      dayId: uiState.currentDayId,
      onCompleteHold: null
    };
    scheduleSwNotification(seconds * 1000, '⚡ 休息结束！', `${timerState.nextHint || timerState.label}，准备开练`);
    requestWakeLock();
    renderTimerDock();
    timerIntervalId = setInterval(tickTimer, 200);
  }

  function startIsometricHoldTimer(holdSec, exTitle, onDoneCallback, perSide = false) {
    clearInterval(timerIntervalId);
    // 3-second get-ready countdown first! For perSide (e.g. side plank): 3s prep -> Side 1 -> 10s flip -> Side 2 -> done!
    const totalNotifSec = perSide ? (3 + holdSec + 10 + holdSec) : (3 + holdSec);
    timerState = {
      active: true,
      mode: 'prep',
      label: perSide ? `准备就位（第1侧）· ${exTitle}` : `准备就位 · ${exTitle}`,
      totalSec: 3,
      endTimeMs: Date.now() + 3000,
      nextHoldSec: holdSec,
      holdTitle: exTitle,
      perSide: !!perSide,
      sideStage: 1,
      onCompleteHold: onDoneCallback
    };
    scheduleSwNotification(totalNotifSec * 1000, '🔥 支撑到点！', perSide ? `${exTitle} 左右两侧各 ${holdSec}秒已完成` : `${exTitle} ${holdSec}秒已完成`);
    vibrate(40);
    requestWakeLock();
    renderTimerDock();
    timerIntervalId = setInterval(tickTimer, 150);
  }

  function startCardioStageTimer(minutes, stageTitle, onDoneCallback) {
    const sec = Math.max(10, Math.round(Number(minutes) * 60));
    clearInterval(timerIntervalId);
    timerState = {
      active: true,
      mode: 'cardio',
      label: `🏃 ${stageTitle}进行中`,
      totalSec: sec,
      endTimeMs: Date.now() + sec * 1000,
      onCompleteHold: onDoneCallback
    };
    scheduleSwNotification(sec * 1000, '🏃 有氧分段完成！', `${stageTitle}（${minutes}分钟）已完成`);
    vibrate(40);
    requestWakeLock();
    renderTimerDock();
    timerIntervalId = setInterval(tickTimer, 200);
  }

  function adjustTimer(deltaSec) {
    if (!timerState.active) return;
    timerState.endTimeMs += deltaSec * 1000;
    timerState.totalSec = Math.max(timerState.totalSec, Math.ceil((timerState.endTimeMs - Date.now()) / 1000));
    const remMs = timerState.endTimeMs - Date.now();
    if (remMs <= 0) {
      stopTimer(false);
    } else {
      scheduleSwNotification(remMs, '⚡ 休息结束！', `${timerState.label} 已到点，准备下一组`);
      tickTimer();
    }
  }

  function commitElapsedRestIfAny() {
    if (timerState.mode !== 'rest' || !timerState.startedAtMs || !planState) return { addedSec: 0, totalSec: 0, dayKey: null };
    const elapsed = Math.min(900, Math.max(1, Math.round((Date.now() - timerState.startedAtMs) / 1000)));
    const targetDayId = timerState.dayId || uiState.currentDayId;
    if (!targetDayId || targetDayId === 'cardio') return { addedSec: elapsed, totalSec: elapsed, dayKey: null };
    const sKey = sessionKeyFor(targetDayId);
    const sess = logsState.sessions[sKey];
    if (!sess) return { addedSec: elapsed, totalSec: elapsed, dayKey: null };
    sess.totalRestSec = (sess.totalRestSec || 0) + elapsed;
    saveLogs(true);
    return { addedSec: elapsed, totalSec: sess.totalRestSec, dayKey: sKey };
  }

  function skipTimerWithUndo() {
    if (!timerState.active) return;
    const backup = { ...timerState };
    const restCommit = timerState.mode === 'rest' ? commitElapsedRestIfAny() : { addedSec: 0, totalSec: 0, dayKey: null };
    skippedTimerBackup = { ...backup, restCommit };
    stopTimer(false, false);
    if (backup.mode === 'rest') {
      const msg = restCommit.dayKey
        ? `✓ 本组实歇 ${formatShortDuration(restCommit.addedSec)}（累计组休 ${formatShortDuration(restCommit.totalSec)}）`
        : `✓ 本段实歇 ${formatShortDuration(restCommit.addedSec)}`;
      updateBannerRestDisplay();
      showToastWithAction(msg, '↩ 撤销', () => {
        if (skippedTimerBackup && skippedTimerBackup.endTimeMs > Date.now()) {
          if (skippedTimerBackup.restCommit && skippedTimerBackup.restCommit.dayKey && logsState.sessions[skippedTimerBackup.restCommit.dayKey]) {
            const s = logsState.sessions[skippedTimerBackup.restCommit.dayKey];
            s.totalRestSec = Math.max(0, (s.totalRestSec || 0) - skippedTimerBackup.restCommit.addedSec);
            saveLogs(true);
            updateBannerRestDisplay();
          }
          timerState = { ...skippedTimerBackup };
          skippedTimerBackup = null;
          const remMs = timerState.endTimeMs - Date.now();
          scheduleSwNotification(remMs, '⚡ 休息结束！', `${timerState.label} 已到点，准备下一组`);
          renderTimerDock();
          clearInterval(timerIntervalId);
          timerIntervalId = setInterval(tickTimer, 200);
        } else {
          showToast('原倒计时已自然到点');
        }
      });
    } else {
      showToast('已结束本段计时');
    }
  }

  function stopTimer(playAlert = false, recordRest = true) {
    clearInterval(timerIntervalId);
    cancelSwNotification();
    const finishedMode = timerState.mode;
    const cb = timerState.onCompleteHold;
    let restInfo = null;
    if (playAlert && recordRest && finishedMode === 'rest') {
      restInfo = commitElapsedRestIfAny();
    }
    timerState.active = false;
    document.getElementById('timerDock').classList.add('hidden');

    if (playAlert) {
      if (finishedMode === 'hold') {
        vibrate([180, 90, 220]);
        playChime('done');
        showToast('🔥 支撑到点！已自动勾选本组');
        if (typeof cb === 'function') cb();
      } else if (finishedMode === 'cardio') {
        vibrate([180, 90, 220]);
        playChime('done');
        showToast('✅ 本段有氧完成，已自动勾选！');
        if (typeof cb === 'function') cb();
      } else {
        vibrate([120, 70, 120]);
        playChime('rest');
        const tail = restInfo && restInfo.dayKey ? `（累计组休 ${formatShortDuration(restInfo.totalSec)}）` : '';
        showToast(`⚡ 休息结束，准备下一组！${tail}`);
        updateBannerRestDisplay();
      }
    }
  }

  function updateBannerRestDisplay() {
    const el = document.getElementById('bannerRestBadge');
    if (!el || !planState || !uiState.currentDayId || uiState.currentDayId === 'cardio') return;
    const sess = logsState.sessions[sessionKeyFor(uiState.currentDayId)];
    const sec = (sess && sess.totalRestSec) || 0;
    el.textContent = sec > 0 ? `累计组休 ${formatShortDuration(sec)}` : '';
    el.classList.toggle('hidden', sec <= 0);
  }

  function tickTimer() {
    if (!timerState.active) return;
    const remMs = timerState.endTimeMs - Date.now();
    if (remMs <= 0) {
      if (timerState.mode === 'prep') {
        // Transition seamlessly from 3s prep -> actual isometric hold!
        vibrate(150);
        playChime('go');
        timerState.mode = 'hold';
        timerState.label = timerState.perSide
          ? `🔥 第1侧保持中 · ${timerState.holdTitle}`
          : `🔥 支撑保持中 · ${timerState.holdTitle}`;
        timerState.totalSec = timerState.nextHoldSec;
        timerState.endTimeMs = Date.now() + timerState.nextHoldSec * 1000;
        renderTimerDock();
        return;
      }
      if (timerState.mode === 'hold' && timerState.perSide && timerState.sideStage === 1) {
        // Side 1 complete -> 10s flip countdown before Side 2!
        vibrate([120, 70, 120]);
        playChime('rest');
        showToast('🔄 第1侧完成！10秒内翻身换另一侧', 2800);
        timerState.mode = 'switch';
        timerState.sideStage = 2;
        timerState.label = `🔄 翻身换另一侧 · ${timerState.holdTitle}`;
        timerState.totalSec = 10;
        timerState.endTimeMs = Date.now() + 10000;
        renderTimerDock();
        return;
      }
      if (timerState.mode === 'switch') {
        // 10s flip done -> Side 2 hold!
        vibrate(150);
        playChime('go');
        timerState.mode = 'hold';
        timerState.label = `🔥 第2侧保持中 · ${timerState.holdTitle}`;
        timerState.totalSec = timerState.nextHoldSec;
        timerState.endTimeMs = Date.now() + timerState.nextHoldSec * 1000;
        renderTimerDock();
        return;
      }
      stopTimer(true);
      return;
    }
    const remSec = remMs / 1000;
    const digitsEl = document.getElementById('timerDigits');
    const fillEl = document.getElementById('timerProgressFill');
    const subEl = document.getElementById('timerSubMeta');
    if (digitsEl) digitsEl.textContent = formatMMSS(remSec);
    if (fillEl) {
      const pct = Math.max(0, Math.min(100, (remSec / Math.max(1, timerState.totalSec)) * 100));
      fillEl.style.width = `${pct}%`;
    }
    if (subEl) {
      if (timerState.mode === 'rest' && timerState.startedAtMs) {
        const elapsed = Math.max(0, Math.floor((Date.now() - timerState.startedAtMs) / 1000));
        const sKey = sessionKeyFor(timerState.dayId || uiState.currentDayId);
        const sess = logsState.sessions[sKey];
        const prevRest = (sess && sess.totalRestSec) || 0;
        subEl.textContent = `已歇 ${formatMMSS(elapsed)} · 累计组休 ${formatShortDuration(prevRest + elapsed)}`;
      } else {
        subEl.textContent = '';
      }
    }
  }

  function renderTimerDock() {
    const dock = document.getElementById('timerDock');
    const labelEl = document.getElementById('timerLabel');
    const nextEl = document.getElementById('timerNextHint');
    if (!dock || !timerState.active) return;
    dock.classList.remove('hidden');
    dock.classList.toggle('hold-mode', timerState.mode === 'hold' || timerState.mode === 'prep' || timerState.mode === 'switch');
    labelEl.textContent = timerState.label;
    if (nextEl) {
      const nh = timerState.mode === 'rest' ? (timerState.nextHint || '') : '';
      nextEl.textContent = nh;
      nextEl.classList.toggle('hidden', !nh);
    }
    tickTimer();
  }

  // ---------- GitHub Private Gist Sync ----------
  function updateSyncStatusPill() {
    const dot = document.getElementById('syncDot');
    const txt = document.getElementById('syncStatusText');
    if (!dot || !txt) return;
    dot.className = 'dot';
    if (!syncCfg.gistId || !syncCfg.token) {
      txt.textContent = '未配对云端';
      return;
    }
    if (syncCfg.dirty) {
      dot.classList.add('dirty');
      txt.textContent = '待同步';
    } else {
      dot.classList.add('ok');
      txt.textContent = '云端已同步';
    }
  }

  async function pullFromCloud(silent = false) {
    if (!syncCfg.gistId || !syncCfg.token) {
      if (!silent) openSettingsModal();
      return false;
    }
    try {
      if (!silent) showToast('🔄 正在从 GitHub 拉取最新处方...');
      const res = await fetchWithTimeout(`https://api.github.com/gists/${encodeURIComponent(syncCfg.gistId)}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${syncCfg.token}`
        },
        cache: 'no-store'
      }, 8000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.files && data.files['plan_state.json'] && data.files['plan_state.json'].content) {
        const remotePlan = JSON.parse(data.files['plan_state.json'].content);
        const prevCycle = planState ? planState.cycle : null;
        savePlanLocal(remotePlan);
        // Switch automatically to recommendedDay and plan rotationOrder if cycle advanced or initial load
        if (!uiState.currentDayId || (prevCycle && remotePlan.cycle !== prevCycle)) {
          if (remotePlan.rotationOrder) {
            uiState.rotationOrder = remotePlan.rotationOrder;
          }
          uiState.currentDayId = remotePlan.recommendedDay || remotePlan.days[0].id;
          uiState.expandedCards = {};
          saveUiState();
        }
      }
      if (data.files && data.files['workout_logs.json'] && data.files['workout_logs.json'].content && !syncCfg.dirty) {
        const remoteLogs = JSON.parse(data.files['workout_logs.json'].content);
        if (remoteLogs && remoteLogs.sessions) {
          const localBw = Array.isArray(logsState.bodyweightLogs) ? logsState.bodyweightLogs : [];
          const remoteBw = Array.isArray(remoteLogs.bodyweightLogs) ? remoteLogs.bodyweightLogs : [];
          const bwMap = {};
          localBw.concat(remoteBw).forEach((item) => {
            if (item && item.date && item.kg) bwMap[item.date] = item;
          });
          remoteLogs.bodyweightLogs = Object.values(bwMap).sort((a, b) => (a.date < b.date ? -1 : 1));
          logsState = remoteLogs;
          saveLogs(false);
        }
      }
      renderAll();
      if (!silent) showToast('✅ 已同步最新训练处方');
      return true;
    } catch (err) {
      if (!silent) showToast(`⚠️ 拉取失败 (${err.message})，已使用本地离线缓存`);
      return false;
    }
  }

  async function pushLogsToCloud(isBackgroundRetry = false) {
    // Record current stopwatch duration (or first-to-last check timestamp fallback!) into current day session
    let syncedDayObj = null;
    let syncedSess = null;
    if (planState && uiState.currentDayId && uiState.currentDayId !== 'cardio') {
      syncedDayObj = planState.days.find((d) => d.id === uiState.currentDayId) || null;
      const sKey = sessionKeyFor(uiState.currentDayId);
      if (logsState.sessions[sKey]) {
        syncedSess = logsState.sessions[sKey];
        const eff = computeEffectiveDuration(syncedSess);
        if (eff.sec > 0) {
          syncedSess.durationSec = eff.sec;
          syncedSess.durationSource = eff.source;
        }
        syncedSess.date = syncedSess.date || todayStr();
        syncedSess.updatedAt = nowIso();
      }
    }
    saveLogs(true);

    if (!syncCfg.gistId || !syncCfg.token) {
      openSettingsModal('请先配对一次 GitHub Private Gist（或点底部「复制今日战报」发给电脑端）');
      return;
    }

    const btn = document.getElementById('btnPrimarySync');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '☁️ 正在加密上传至 Private Gist...';
    }

    try {
      const payload = {
        files: {
          'workout_logs.json': {
            content: JSON.stringify(logsState, null, 2)
          }
        }
      };
      const res = await fetchWithTimeout(`https://api.github.com/gists/${encodeURIComponent(syncCfg.gistId)}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${syncCfg.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      }, 8000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      syncCfg.dirty = false;
      syncCfg.lastSyncAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      saveSyncCfg();
      // Auto-stop & reset stopwatch cleanly once today's workout is synced!
      resetStopwatch(true);
      updateSyncStatusPill();
      renderFinishPanel();
      vibrate([80, 50, 120]);
      if (!isBackgroundRetry && syncedDayObj && syncedSess) {
        openWorkoutReportModal(syncedDayObj, syncedSess, true);
      } else {
        showToast('🎉 云同步成功，计时已自动结束！');
      }
    } catch (err) {
      if (!isBackgroundRetry && syncedDayObj && syncedSess) {
        openWorkoutReportModal(syncedDayObj, syncedSess, false, err.message);
      } else {
        showToast(`✅ 已安全保存在手机本地（${err.message}，联网后自动补传）`, 3600);
      }
      renderFinishPanel();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function buildTextSummaryForCurrentDay() {
    if (!planState) return '';
    if (uiState.currentDayId === 'cardio') {
      const lines = [`【第${planState.cycle}轮 · 爬坡有氧实录】(${todayStr()})`];
      Object.values(logsState.cardioLogs || {}).forEach((c) => {
        if (!c || c.cycle !== planState.cycle) return;
        if (c.stages) {
          const stgTexts = ['warmup', 'main', 'cooldown']
            .filter((sid) => c.stages[sid] && c.stages[sid].done)
            .map((sid) => {
              const s = c.stages[sid];
              const lbl = sid === 'warmup' ? '热身' : sid === 'main' ? '主段' : '冷身';
              return `${lbl} ${s.minutes}分@${s.speed}/${s.incline}`;
            });
          if (stgTexts.length > 0 || c.note) {
            lines.push(`- ${c.label}: ${stgTexts.join(' → ')} | RPE ${c.mainRpe || ''}${c.note ? ' ｜' + c.note : ''}`);
          }
        } else if (c.done) {
          lines.push(`- ${c.label}: ${c.mainMinutes}min | 速度 ${c.mainSpeed} | 坡度 ${c.mainIncline} | RPE ${c.mainRpe} ${c.note ? '｜' + c.note : ''}`);
        }
      });
      return lines.join('\n');
    }
    const dayObj = planState.days.find((d) => d.id === uiState.currentDayId);
    if (!dayObj) return '';
    const sess = ensureDaySession(dayObj);
    const eff = computeEffectiveDuration(sess);
    const min = Math.round((eff.sec || 0) / 60);
    const restMin = Math.round((sess.totalRestSec || 0) / 60);
    const recFlag = sess.recoveryMode ? ' · 恢复保护模式' : '';
    const timeMeta = `${min ? ` · 总耗时约${min}min` : ''}${restMin ? ` · 累计组休${restMin}min` : ''}${recFlag}`;
    const lines = [`【第${planState.cycle}轮 · ${dayObj.id}】(${sess.date || todayStr()}${timeMeta})`];
    if (sess.warmupNote && sess.warmupNote.trim()) {
      lines.push(`- 🔥 练前热身：${sess.warmupNote.trim()}`);
    }

    dayObj.exercises.forEach((block) => {
      const bState = sess.blocks[block.blockId];
      const doneSets = block.sets.filter((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done);
      if (doneSets.length === 0 && !bState.note) return;
      const formalDone = doneSets.filter((s) => s.setType !== '热身' && s.setType !== '轻试');
      const warmDone = doneSets.filter((s) => s.setType === '热身' || s.setType === '轻试');
      const parts = [];
      if (warmDone.length > 0) {
        parts.push('热身 ' + warmDone.map((s) => {
          const r = sess.rows[String(s.row)];
          return `${r.k ?? ''}×${r.l ?? ''}`;
        }).join('/'));
      }
      if (formalDone.length > 0) {
        parts.push('正式 ' + formalDone.map((s) => {
          const r = sess.rows[String(s.row)];
          return r.k !== null && r.k !== '' && r.k !== undefined ? `${r.k}×${r.l}` : `${r.l}s`;
        }).join(' / '));
      }
      const ver = bState.versionTag ? ` [${bState.versionTag}]` : '';
      const note = bState.note ? ` （备注：${bState.note}）` : '';
      lines.push(`- ${block.canonicalName}${ver}：${parts.join('；')}${note}`);
    });
    if (sess.stretchNote && sess.stretchNote.trim()) {
      lines.push(`- 🧘 练后拉伸：${sess.stretchNote.trim()}`);
    }
    return lines.join('\n');
  }

  async function copySummaryToClipboard() {
    const text = buildTextSummaryForCurrentDay();
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 今日战报已复制，可直接粘贴发到对话窗口！');
    } catch (_) {
      prompt('长按全选复制今日训练记录：', text);
    }
  }

  // ---------- Rendering ----------
  function isDayCompleted(dayObj) {
    const sess = ensureDaySession(dayObj);
    const formalSets = [];
    dayObj.exercises.forEach((b) => {
      b.sets.forEach((s) => {
        if (s.setType === '正式') formalSets.push(s);
      });
    });
    if (formalSets.length === 0) return false;
    const doneCount = formalSets.filter((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done).length;
    return dayObj.completedInExcel || doneCount >= formalSets.length;
  }

  function computeActiveCardFocus(dayObj, sess) {
    const ordered = getOrderedBlocks(dayObj, sess);
    for (const block of ordered) {
      const formal = block.sets.filter((s) => s.setType === '正式');
      const target = formal.length > 0 ? formal : block.sets;
      const allDone = target.every((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done);
      if (!allDone) return block.blockId;
    }
    return ordered[0] ? ordered[0].blockId : null;
  }

  function getOrderedDays() {
    if (!planState || !Array.isArray(planState.days)) return [];
    if (uiState.rotationOrder === 'cross_lower_first') {
      const orderIds = ['2 下肢A', '3 上肢B', '4 下肢B', '1 上肢A'];
      const byId = {};
      planState.days.forEach((d) => { byId[d.id] = d; });
      const res = orderIds.map((id) => byId[id]).filter(Boolean);
      planState.days.forEach((d) => {
        if (!res.includes(d)) res.push(d);
      });
      return res;
    }
    return planState.days;
  }

  function renderTabs() {
    const nav = document.getElementById('dayTabs');
    const badge = document.getElementById('cycleBadge');
    if (!nav || !planState) return;
    badge.textContent = `第 ${planState.cycle} 轮`;

    const orderedDays = getOrderedDays();
    // Determine dynamic recommended day (first uncompleted workout day in selected rotation order)
    let recDayId = planState.recommendedDay;
    const firstUnfinished = orderedDays.find((d) => !isDayCompleted(d));
    if (firstUnfinished) recDayId = firstUnfinished.id;

    let html = '';
    orderedDays.forEach((d) => {
      const done = isDayCompleted(d);
      const isRec = d.id === recDayId && !done;
      const isActive = uiState.currentDayId === d.id;
      let mark = '';
      if (done) mark = `<span class="tab-mark done">✓</span>`;
      else if (isRec) mark = `<span class="tab-mark rec">今日</span>`;

      html += `<button class="day-tab ${isActive ? 'active' : ''} ${isRec ? 'recommended' : ''}" data-day="${esc(d.id)}">
        <span>${esc(d.shortLabel)}</span>${mark}
      </button>`;
    });

    const isCardio = uiState.currentDayId === 'cardio';
    html += `<button class="day-tab ${isCardio ? 'active' : ''}" data-day="cardio">🏃 爬坡有氧</button>`;
    nav.innerHTML = html;

    nav.querySelectorAll('.day-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.currentDayId = btn.getAttribute('data-day');
        saveUiState();
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function ensureCardioSlotLog(slot) {
    const cKey = `c${planState.cycle}__${slot.slotId}`;
    const defaultStages = (slot.stages && slot.stages.length === 3) ? slot.stages : [
      { stageId: 'warmup', label: '热身', defaultMin: 3, defaultSpeed: '4.5', defaultIncline: '2%' },
      { stageId: 'main', label: '主段', defaultMin: 18, defaultSpeed: '5.0', defaultIncline: '5%' },
      { stageId: 'cooldown', label: '冷身', defaultMin: 3, defaultSpeed: '3.8', defaultIncline: '0%' }
    ];

    if (!logsState.cardioLogs[cKey]) {
      const stagesObj = {};
      defaultStages.forEach((ds) => {
        stagesObj[ds.stageId] = {
          done: !!ds.doneInExcel,
          minutes: ds.excelMin !== undefined && ds.excelMin !== null ? String(ds.excelMin) : String(ds.defaultMin),
          speed: ds.excelSpeed || ds.defaultSpeed,
          incline: ds.excelIncline || ds.defaultIncline
        };
      });
      logsState.cardioLogs[cKey] = {
        cycle: planState.cycle,
        slotId: slot.slotId,
        label: slot.label,
        date: todayStr(),
        done: stagesObj.main.done,
        stages: stagesObj,
        mainMinutes: stagesObj.main.minutes,
        mainSpeed: stagesObj.main.speed,
        mainIncline: stagesObj.main.incline,
        mainRpe: slot.excelRpe || '4',
        note: slot.excelNote || ''
      };
    } else {
      const cLog = logsState.cardioLogs[cKey];
      cLog.label = slot.label;
      if (!cLog.stages) {
        cLog.stages = {};
        defaultStages.forEach((ds) => {
          const isMain = ds.stageId === 'main';
          cLog.stages[ds.stageId] = {
            done: isMain ? (!!cLog.done || !!ds.doneInExcel) : !!ds.doneInExcel,
            minutes: isMain ? String(cLog.mainMinutes || ds.excelMin || ds.defaultMin) : String(ds.excelMin || ds.defaultMin),
            speed: isMain ? String(cLog.mainSpeed || ds.excelSpeed || ds.defaultSpeed) : String(ds.excelSpeed || ds.defaultSpeed),
            incline: isMain ? String(cLog.mainIncline || ds.excelIncline || ds.defaultIncline) : String(ds.excelIncline || ds.defaultIncline)
          };
        });
      }
    }
    return { cKey, cLog: logsState.cardioLogs[cKey], slotStages: defaultStages };
  }

  function renderCardioView() {
    const banner = document.getElementById('dayBanner');
    const container = document.getElementById('cardsContainer');
    const stretchEl = document.getElementById('stretchCard');
    if (stretchEl) {
      stretchEl.classList.add('hidden');
      stretchEl.innerHTML = '';
    }
    const tpl = planState.cardioTemplate;

    banner.innerHTML = `
      <div class="day-banner-top">
        <h1>${esc(tpl.title)}</h1>
        <span class="day-progress-text">RPE 4–5 甜点区间</span>
      </div>
      <div class="warmup-details" style="border-top:none;margin-top:2px;padding-top:0;">
        ${tpl.tips.map((t) => `<div>• ${esc(t)}</div>`).join('')}
      </div>
    `;

    let html = '';
    tpl.slots.forEach((slot, idx) => {
      const { cKey, cLog, slotStages } = ensureCardioSlotLog(slot);
      const doneStages = slotStages.filter((ds) => cLog.stages[ds.stageId] && cLog.stages[ds.stageId].done).length;
      const allDone = doneStages === slotStages.length;

      html += `
        <article class="ex-card ${allDone ? 'card-done' : 'card-active'}">
          <div class="ex-card-header">
            <div class="ex-title-group">
              <div class="ex-title-row">
                <span class="ex-index">${allDone ? '✓' : idx + 1}</span>
                <h2 class="ex-name">${esc(slot.label)}</h2>
                <span class="muscle-tag">${doneStages} / 3 段</span>
              </div>
            </div>
          </div>
          <div class="ex-card-body">
            <div class="flash-cue">⚡ ${esc(slot.cue || '热身 3分(0→2%) → 主段 15–20分(5–6%) → 冷身 3分(0–1%)')}</div>
            <div class="sets-container">
              ${slotStages.map((ds) => {
                const st = cLog.stages[ds.stageId];
                const isWarmOrCool = ds.stageId !== 'main';
                return `
                  <div class="set-block ${isWarmOrCool ? 'set-warmup' : ''} ${st.done ? 'set-done' : ''}">
                    <div class="set-row">
                      <div class="set-label">${esc(ds.label)}</div>
                      <div class="set-inputs">
                        <div class="stepper">
                          <div class="step-val-wrap">
                            <input class="step-input cardio-stage-field" data-ckey="${esc(cKey)}" data-stage="${esc(ds.stageId)}" data-field="minutes" inputmode="numeric" value="${esc(st.minutes)}" />
                            <span class="step-unit">分</span>
                          </div>
                        </div>
                        <div class="stepper">
                          <div class="step-val-wrap">
                            <input class="step-input cardio-stage-field" data-ckey="${esc(cKey)}" data-stage="${esc(ds.stageId)}" data-field="speed" inputmode="decimal" value="${esc(st.speed)}" />
                            <span class="step-unit">km/h</span>
                          </div>
                        </div>
                        <div class="stepper">
                          <div class="step-val-wrap">
                            <input class="step-input cardio-stage-field" data-ckey="${esc(cKey)}" data-stage="${esc(ds.stageId)}" data-field="incline" value="${esc(st.incline)}" />
                            <span class="step-unit">坡度</span>
                          </div>
                        </div>
                      </div>
                      <button class="check-btn cardio-stage-done" data-ckey="${esc(cKey)}" data-stage="${esc(ds.stageId)}" aria-label="完成本段">✓</button>
                    </div>
                    <div class="cardio-timer-bar">
                      <button type="button" class="cardio-timer-btn" data-ckey="${esc(cKey)}" data-stage="${esc(ds.stageId)}" data-label="${esc(ds.label)}">
                        ⏱ 启动 ${esc(st.minutes)} 分钟${esc(ds.label)}倒计时
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="rir-row" style="margin-top:10px;">
              <span class="rir-label">体感 RPE</span>
              ${[
                { val: '3', txt: '3 轻松' },
                { val: '4', txt: '4 舒服' },
                { val: '5', txt: '5 微喘' },
                { val: '6', txt: '6 偏累' }
              ].map((opt) => `
                <button type="button" class="rir-pill cardio-rpe-btn ${String(cLog.mainRpe) === opt.val ? 'selected' : ''}" data-ckey="${esc(cKey)}" data-rpe="${esc(opt.val)}">${esc(opt.txt)}</button>
              `).join('')}
            </div>

            <div class="note-area">
              <input class="note-input cardio-field" style="min-height:38px" data-ckey="${esc(cKey)}" data-field="note" placeholder="平均心率 / 最高心率 / 体感备注..." value="${esc(cLog.note)}" />
            </div>
          </div>
        </article>
      `;
    });

    container.innerHTML = html;

    container.querySelectorAll('.cardio-stage-field').forEach((inp) => {
      inp.addEventListener('change', () => {
        const ck = inp.getAttribute('data-ckey');
        const stgId = inp.getAttribute('data-stage');
        const fd = inp.getAttribute('data-field');
        const cLog = logsState.cardioLogs[ck];
        cLog.stages[stgId][fd] = inp.value;
        if (stgId === 'main') {
          if (fd === 'minutes') cLog.mainMinutes = inp.value;
          if (fd === 'speed') cLog.mainSpeed = inp.value;
          if (fd === 'incline') cLog.mainIncline = inp.value;
        }
        cLog.date = todayStr();
        saveLogs(true);
        if (fd === 'minutes') renderCardioView();
      });
    });

    container.querySelectorAll('.cardio-stage-done').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ck = btn.getAttribute('data-ckey');
        const stgId = btn.getAttribute('data-stage');
        const cLog = logsState.cardioLogs[ck];
        cLog.stages[stgId].done = !cLog.stages[stgId].done;
        if (stgId === 'main') cLog.done = cLog.stages[stgId].done;
        cLog.date = todayStr();
        vibrate(25);
        saveLogs(true);
        renderAll();
      });
    });

    container.querySelectorAll('.cardio-timer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ck = btn.getAttribute('data-ckey');
        const stgId = btn.getAttribute('data-stage');
        const lbl = btn.getAttribute('data-label');
        const cLog = logsState.cardioLogs[ck];
        const mins = parseNumericLevelOrWeight(cLog.stages[stgId].minutes, stgId === 'main' ? 18 : 3);
        startCardioStageTimer(mins, `${lbl}（${cLog.stages[stgId].speed}km/h · ${cLog.stages[stgId].incline}）`, () => {
          cLog.stages[stgId].done = true;
          if (stgId === 'main') cLog.done = true;
          cLog.date = todayStr();
          saveLogs(true);
          renderAll();
        });
      });
    });

    container.querySelectorAll('.cardio-rpe-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ck = btn.getAttribute('data-ckey');
        const rpe = btn.getAttribute('data-rpe');
        logsState.cardioLogs[ck].mainRpe = rpe;
        logsState.cardioLogs[ck].date = todayStr();
        vibrate(15);
        saveLogs(true);
        renderCardioView();
      });
    });

    container.querySelectorAll('.cardio-field').forEach((inp) => {
      inp.addEventListener('change', () => {
        const ck = inp.getAttribute('data-ckey');
        const fd = inp.getAttribute('data-field');
        logsState.cardioLogs[ck][fd] = inp.value;
        logsState.cardioLogs[ck].date = todayStr();
        saveLogs(true);
      });
    });
  }

  function renderWorkoutDay(dayObj) {
    const sess = ensureDaySession(dayObj);
    const banner = document.getElementById('dayBanner');
    const container = document.getElementById('cardsContainer');

    // Count formal working sets completed
    let formalDone = 0;
    let formalTotal = 0;
    dayObj.exercises.forEach((b) => {
      b.sets.forEach((s) => {
        if (s.setType === '正式') {
          formalTotal++;
          if (sess.rows[String(s.row)] && sess.rows[String(s.row)].done) formalDone++;
        }
      });
    });
    const pct = formalTotal > 0 ? Math.round((formalDone / formalTotal) * 100) : 0;
    const orderChanged = !isDefaultBlockOrder(dayObj, sess);
    const isUpper = dayObj.isUpper !== undefined ? dayObj.isUpper : dayObj.id.includes('上肢');
    const rPreset = isUpper ? ROUTINE_PRESETS.upper : ROUTINE_PRESETS.lower;
    const warmText = sess.warmupNote || '';
    const warmFilled = warmText.trim().length > 0;

    banner.innerHTML = `
      <div class="day-banner-top">
        <h1>${esc(dayObj.title)}</h1>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
          ${orderChanged ? `<button class="reset-order-link" id="btnResetOrder">↺ 恢复原顺序</button>` : ''}
          <span class="day-progress-text ${sess.totalRestSec > 0 ? '' : 'hidden'}" id="bannerRestBadge" style="color:#34d399;font-size:12px;">${sess.totalRestSec > 0 ? `累计组休 ${formatShortDuration(sess.totalRestSec)}` : ''}</span>
          <span class="day-progress-text">正式组 ${formalDone} / ${formalTotal}</span>
        </div>
      </div>
      <div class="progress-bar-outer">
        <div class="progress-bar-inner" style="width:${pct}%"></div>
      </div>
      <div class="banner-tools-row">
        <div class="warmup-toggle" id="warmupToggle" style="flex:1;">
          <span>📋 本练原则与参考建议 ${uiState.showWarmupBanner ? '▲' : '▼'}</span>
        </div>
        <button type="button" class="recovery-toggle-chip ${sess.recoveryMode ? 'active' : ''}" id="btnToggleRecovery">
          🛡️ ${sess.recoveryMode ? '恢复保护中' : '刚愈/疲惫降档'}
        </button>
      </div>
      <div class="warmup-details ${uiState.showWarmupBanner ? '' : 'hidden'}">
        ${dayObj.warmupTips.map((t) => `<div>• ${esc(t)}</div>`).join('')}
      </div>
      ${sess.recoveryMode ? `
        <div class="recovery-banner">
          🛡️ <strong>恢复保护模式已开启</strong>：刚愈复练或睡眠不足时，今日每组建议留 <strong>RIR 3+</strong>（不必强冲新突破重量，找回动作顺畅感即胜利）。
        </div>
      ` : ''}
      <div class="routine-compact-bar ${warmFilled ? 'filled' : ''}" id="warmupCompactBar">
        <span class="routine-compact-text" id="warmupCompactText">${warmFilled ? `🔥 热身：${esc(warmText)}` : '🔥 记练前热身（选填）'}</span>
        <span class="routine-status ${warmFilled ? 'filled' : ''}" id="warmupStatusBadge">${uiState.openWarmupBox ? '收起 ▲' : (warmFilled ? '✓ 已记 · 改' : '＋ 记录')}</span>
      </div>
      <div class="routine-box ${uiState.openWarmupBox ? '' : 'hidden'}" id="warmupExpandBox">
        <div class="routine-chips" id="warmupChips">
          ${rPreset.warmup.map((tag) => `<button type="button" class="routine-chip ${hasRoutineTag(warmText, tag) ? 'active' : ''}" data-tag="${esc(tag)}">${esc(tag)}</button>`).join('')}
        </div>
        <textarea class="routine-input" id="inputWarmupNote" rows="1" placeholder="${esc(rPreset.warmupPlaceholder)}">${esc(warmText)}</textarea>
      </div>
    `;

    function syncRoutineUiState(val, badgeEl, chipsWrap, cardEl, compactBarEl, compactTxtEl, isOpenBox) {
      const cleanVal = String(val || '').trim();
      const filled = cleanVal.length > 0;
      if (badgeEl) {
        if (compactBarEl) {
          badgeEl.textContent = isOpenBox ? '收起 ▲' : (filled ? '✓ 已记 · 改' : '＋ 记录');
        } else {
          badgeEl.textContent = filled ? '✓ 已记' : '选填';
        }
        badgeEl.classList.toggle('filled', filled);
      }
      if (compactBarEl) compactBarEl.classList.toggle('filled', filled);
      if (compactTxtEl) compactTxtEl.textContent = filled ? `🔥 热身：${cleanVal}` : '🔥 记练前热身（选填）';
      if (cardEl) cardEl.classList.toggle('routine-filled', filled);
      if (chipsWrap) {
        chipsWrap.querySelectorAll('.routine-chip').forEach((btn) => {
          btn.classList.toggle('active', hasRoutineTag(val, btn.getAttribute('data-tag')));
        });
      }
    }

    const warmCompactBar = document.getElementById('warmupCompactBar');
    const warmCompactTxt = document.getElementById('warmupCompactText');
    const warmExpandBox = document.getElementById('warmupExpandBox');
    const warmInput = document.getElementById('inputWarmupNote');
    const warmBadge = document.getElementById('warmupStatusBadge');
    const warmChips = document.getElementById('warmupChips');
    warmCompactBar.addEventListener('click', () => {
      uiState.openWarmupBox = !uiState.openWarmupBox;
      saveUiState();
      warmExpandBox.classList.toggle('hidden', !uiState.openWarmupBox);
      syncRoutineUiState(sess.warmupNote, warmBadge, warmChips, null, warmCompactBar, warmCompactTxt, uiState.openWarmupBox);
    });
    document.getElementById('btnToggleRecovery').addEventListener('click', () => {
      sess.recoveryMode = !sess.recoveryMode;
      saveLogs(true);
      vibrate(20);
      renderWorkoutDay(dayObj);
    });
    warmInput.addEventListener('input', () => {
      sess.warmupNote = warmInput.value;
      sess.date = sess.date || todayStr();
      sess.updatedAt = nowIso();
      syncRoutineUiState(warmInput.value, warmBadge, warmChips, null, warmCompactBar, warmCompactTxt, uiState.openWarmupBox);
      saveLogs(true);
    });
    warmChips.querySelectorAll('.routine-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-tag');
        const nextVal = toggleRoutineTag(sess.warmupNote, tag);
        sess.warmupNote = nextVal;
        sess.date = sess.date || todayStr();
        sess.updatedAt = nowIso();
        warmInput.value = nextVal;
        syncRoutineUiState(nextVal, warmBadge, warmChips, null, warmCompactBar, warmCompactTxt, uiState.openWarmupBox);
        vibrate(15);
        saveLogs(true);
      });
    });

    // Render Post-workout Stretch Card below all exercises
    const stretchCard = document.getElementById('stretchCard');
    if (stretchCard) {
      const stretchText = sess.stretchNote || '';
      const stretchFilled = stretchText.trim().length > 0;
      stretchCard.classList.remove('hidden');
      stretchCard.classList.toggle('routine-filled', stretchFilled);
      stretchCard.innerHTML = `
        <div class="routine-header">
          <span class="routine-title">🧘 练后拉伸记录</span>
          <span class="routine-status ${stretchFilled ? 'filled' : ''}" id="stretchStatusBadge">${stretchFilled ? '✓ 已记' : '选填'}</span>
        </div>
        <div class="routine-chips" id="stretchChips">
          ${rPreset.stretch.map((tag) => `<button type="button" class="routine-chip ${hasRoutineTag(stretchText, tag) ? 'active' : ''}" data-tag="${esc(tag)}">${esc(tag)}</button>`).join('')}
        </div>
        <textarea class="routine-input" id="inputStretchNote" rows="1" placeholder="${esc(rPreset.stretchPlaceholder)}">${esc(stretchText)}</textarea>
      `;
      const strInput = document.getElementById('inputStretchNote');
      const strBadge = document.getElementById('stretchStatusBadge');
      const strChips = document.getElementById('stretchChips');
      strInput.addEventListener('input', () => {
        sess.stretchNote = strInput.value;
        sess.date = sess.date || todayStr();
        sess.updatedAt = nowIso();
        syncRoutineUiState(strInput.value, strBadge, strChips, stretchCard);
        saveLogs(true);
      });
      strChips.querySelectorAll('.routine-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tag = btn.getAttribute('data-tag');
          const nextVal = toggleRoutineTag(sess.stretchNote, tag);
          sess.stretchNote = nextVal;
          sess.date = sess.date || todayStr();
          sess.updatedAt = nowIso();
          strInput.value = nextVal;
          syncRoutineUiState(nextVal, strBadge, strChips, stretchCard);
          vibrate(15);
          saveLogs(true);
        });
      });
    }

    document.getElementById('warmupToggle').addEventListener('click', () => {
      uiState.showWarmupBanner = !uiState.showWarmupBanner;
      saveUiState();
      renderWorkoutDay(dayObj);
    });
    const resetOrderBtn = document.getElementById('btnResetOrder');
    if (resetOrderBtn) {
      resetOrderBtn.addEventListener('click', () => {
        sess.blockOrder = dayObj.exercises.map((b) => b.blockId);
        uiState.expandedCards = {};
        saveLogs(false);
        saveUiState();
        showToast('↺ 已恢复默认动作顺序');
        renderWorkoutDay(dayObj);
      });
    }

    const orderedBlocks = getOrderedBlocks(dayObj, sess);
    const autoFocusId = computeActiveCardFocus(dayObj, sess);

    let cardsHtml = '';
    orderedBlocks.forEach((block, idx) => {
      const bState = sess.blocks[block.blockId];
      const activeId = bState.activeExerciseId || block.canonicalName;
      const isSwapped = activeId !== block.canonicalName;
      const exInfo = getExInfo(activeId);
      const baseExInfo = getExInfo(block.canonicalName);

      const workSets = block.sets.filter((s) => s.setType !== '热身' && s.setType !== '轻试');
      const checkTarget = workSets.length > 0 ? workSets : block.sets;
      const allWorkDone = checkTarget.every((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done);

      // Determine expanded state: explicit user toggle wins; otherwise collapse completed cards & expand remaining
      let isExpanded;
      if (uiState.expandedCards[block.blockId] !== undefined) {
        isExpanded = uiState.expandedCards[block.blockId];
      } else {
        isExpanded = !allWorkDone;
      }
      const isFocused = block.blockId === autoFocusId && !allWorkDone;

      // Summary line when collapsed
      const summaryParts = checkTarget
        .filter((s) => sess.rows[String(s.row)] && sess.rows[String(s.row)].done)
        .map((s) => {
          const r = sess.rows[String(s.row)];
          return exInfo.unitType === 'sec' ? `${r.l}s` : `${r.k ?? ''}×${r.l ?? ''}`;
        });
      const summaryLine = summaryParts.length > 0
        ? `✓ 已完成：${summaryParts.join(' / ')}${bState.versionTag ? ' · ' + bState.versionTag : ''}`
        : '';

      // Mode badge & semantic left accent stripe
      let modeClass = 'mode-opt';
      let cardAccentClass = '';
      if (block.modeBadge && block.modeBadge.includes('阶梯')) {
        modeClass = 'mode-break';
        cardAccentClass = 'accent-ladder';
      } else if (block.modeBadge && block.modeBadge.includes('突破')) {
        modeClass = 'mode-break';
        cardAccentClass = 'accent-break';
      } else if (block.modeBadge && block.modeBadge.includes('巩固')) {
        modeClass = 'mode-hold';
        cardAccentClass = 'accent-hold';
      }

      const guideOpen = !!uiState.openGuides[block.blockId];
      const swapOpen = !!uiState.openSwaps[block.blockId];
      const noteOpen = !!uiState.openNotes[block.blockId] || !!bState.note;

      // Merge substitutes list from canonical exercise
      const subsList = baseExInfo.substitutes || [];

      // Quick tags from active exercise
      const tagsList = exInfo.quickTags || [];

      cardsHtml += `
        <article class="ex-card ${cardAccentClass} ${allWorkDone ? 'card-done' : ''} ${isFocused ? 'card-active' : ''}" data-block="${esc(block.blockId)}">
          <div class="ex-card-header" data-action="toggle-card" data-block="${esc(block.blockId)}">
            <div class="ex-title-group">
              <div class="ex-title-row">
                <span class="ex-index">${allWorkDone ? '✓' : idx + 1}</span>
                <h2 class="ex-name">${esc(exInfo.shortName || activeId)}</h2>
                <span class="muscle-tag">${esc(exInfo.muscleGroup || block.primaryMuscle)}</span>
                ${isSwapped ? `<span class="swapped-badge">已换平替</span>` : ''}
              </div>
              ${!isExpanded && summaryLine ? `<div class="ex-collapsed-summary">${esc(summaryLine)}</div>` : ''}
            </div>
            <div class="ex-header-btns">
              ${subsList.length > 0 || isSwapped ? `<button class="mini-btn ${swapOpen ? 'active' : ''}" data-action="toggle-swap" data-block="${esc(block.blockId)}">⇄ 换动作</button>` : ''}
              <button class="mini-btn ${guideOpen ? 'active' : ''}" data-action="toggle-guide" data-block="${esc(block.blockId)}">📖 要点</button>
            </div>
          </div>

          <div class="ex-card-body ${isExpanded ? '' : 'hidden'}">
            <div class="rx-box">
              <div class="rx-line">
                ${block.modeBadge ? `<span class="mode-badge ${modeClass}">${esc(block.modeBadge)}</span>` : ''}
                <span>${esc(isSwapped ? `原计划：${block.canonicalName}｜已切换为 ${exInfo.shortName}（按目标 RIR ${block.targetRir} 控制）` : block.prescription)}</span>
              </div>
              ${formatLastRecordBanner(activeId, block, exInfo) ? `<div class="rx-last-record">${esc(formatLastRecordBanner(activeId, block, exInfo))}</div>` : ''}
              <div class="rx-meta">
                <div class="rx-meta-left">
                  <span>🎯 RIR ${esc(block.targetRir)}</span>
                  <span>⏱ 休 ${exInfo.restWorkSec}s</span>
                </div>
                <div class="reorder-btns">
                  ${idx > 0 ? `<button class="reorder-btn" data-action="move-card" data-block="${esc(block.blockId)}" data-dir="-1" title="上移此动作">↑ 上移</button>` : ''}
                  ${idx < orderedBlocks.length - 1 ? `<button class="reorder-btn" data-action="move-card" data-block="${esc(block.blockId)}" data-dir="1" title="器械排队时暂跳排后">↓ 暂后移</button>` : ''}
                </div>
              </div>
            </div>

            <div class="flash-cue">⚡ ${esc(exInfo.flashCue)}</div>

            <!-- 动作指南双层抽屉 -->
            <div class="drawer ${guideOpen ? '' : 'hidden'}">
              <div class="drawer-section">
                <div class="drawer-title">🎯 你的私教原话 & 实战踩坑心得</div>
                <ul class="guide-list">
                  ${(exInfo.myInsights || []).map((li) => `<li>${esc(li)}</li>`).join('')}
                </ul>
              </div>
              <div class="drawer-section">
                <div class="drawer-title bio">🔬 公认核心铁律 & 安全止损线</div>
                <ul class="guide-list">
                  ${(exInfo.coreBiomechanics || []).map((li) => `<li>${esc(li)}</li>`).join('')}
                </ul>
              </div>
            </div>

            <!-- 人多一键换动作抽屉 -->
            <div class="drawer ${swapOpen ? '' : 'hidden'}">
              <div class="drawer-title">⇄ 器械排队？一键切换等效平替（自动记入 Excel P列）</div>
              <div class="sub-options">
                ${isSwapped ? `
                  <button class="sub-option-btn" data-action="pick-sub" data-block="${esc(block.blockId)}" data-subid="${esc(block.canonicalName)}" data-subtag="">
                    <div>
                      <div class="sub-opt-name">↩ 换回原计划：${esc(block.canonicalName)}</div>
                      <div class="sub-opt-reason">恢复原处方追踪</div>
                    </div>
                  </button>
                ` : ''}
                ${subsList.map((sub) => {
                  const subHistLine = formatSubHistoryPreview(sub.id);
                  return `
                  <button class="sub-option-btn ${activeId === sub.id ? 'selected' : ''}" data-action="pick-sub" data-block="${esc(block.blockId)}" data-subid="${esc(sub.id)}" data-subtag="${esc(sub.tagValue)}">
                    <div>
                      <div class="sub-opt-name">${esc(sub.label)}</div>
                      <div class="sub-opt-reason">${esc(sub.reason)}${subHistLine ? ' · ' + esc(subHistLine) : ''}</div>
                    </div>
                    <span>切换 →</span>
                  </button>
                `;
                }).join('')}
              </div>
            </div>

            <!-- 快捷握法/机台标签（直通 Excel P列） -->
            ${tagsList.length > 0 || bState.versionTag ? `
              <div class="chips-row">
                ${tagsList.map((tag) => `
                  <button class="chip ${bState.versionTag === tag ? 'selected' : ''}" data-action="toggle-tag" data-block="${esc(block.blockId)}" data-tag="${esc(tag)}">
                    ${esc(tag)}
                  </button>
                `).join('')}
                ${bState.versionTag && !tagsList.includes(bState.versionTag) ? `
                  <span class="chip selected">${esc(bState.versionTag)}</span>
                ` : ''}
              </div>
            ` : ''}

            <!-- 逐组录入行 -->
            <div class="sets-container">
              ${block.sets.map((s) => renderSetRowHtml(block, s, sess.rows[String(s.row)], exInfo)).join('')}
            </div>

            <!-- 零负担动作级 4 档 RIR 胶囊（直通 Excel M列，可不选） -->
            <div class="rir-row">
              <span class="rir-label">余力 RIR</span>
              ${[
                { val: '4+', txt: '4+ 轻松' },
                { val: '2-3', txt: '2–3 刚好' },
                { val: '1', txt: '1 偏紧' },
                { val: '0', txt: '0/勉强' }
              ].map((opt) => `
                <button class="rir-pill ${bState.rir === opt.val ? 'selected' : ''}" data-action="pick-rir" data-block="${esc(block.blockId)}" data-rir="${esc(opt.val)}">${esc(opt.txt)}</button>
              `).join('')}
            </div>

            <!-- 体感/疑问备注（直通 Excel N列） -->
            <div class="note-area">
              <button class="note-toggle-btn" data-action="toggle-note" data-block="${esc(block.blockId)}">
                💬 ${bState.note ? '已记体感/疑问（点击收起）' : '记体感 / 留疑问（同步至 Excel N列）'}
              </button>
              <textarea class="note-input ${noteOpen ? '' : 'hidden'}" data-action="edit-note" data-block="${esc(block.blockId)}" placeholder="例如：最后2个左手吃力 / 某角度发力疑问...">${esc(bState.note)}</textarea>
            </div>
          </div>
        </article>
      `;
    });

    container.innerHTML = cardsHtml;
    bindWorkoutCardEvents(dayObj, sess);
  }

  function renderSetRowHtml(block, s, rState, exInfo) {
    const isWarm = s.setType === '热身' || s.setType === '轻试';
    const labelText = isWarm
      ? (s.setType === '轻试' ? '轻试' : `热${s.setNum}`)
      : (s.setType === '可选' ? `选${s.setNum}` : `${s.setNum}组`);

    const uType = isWarm && exInfo.unitType === 'kg' ? 'kg' : exInfo.unitType;
    let inputsHtml = '';

    if (uType === 'sec') {
      const secVal = parseNumericLevelOrWeight(rState.l, exInfo.holdTimerSec || 40);
      const holdBtnText = exInfo.perSideHold ? `⏱ 左+右各 ${secVal}s` : `⏱ ${secVal}s 跟练`;
      inputsHtml = `
        <button class="hold-timer-trigger" data-action="start-hold" data-block="${esc(block.blockId)}" data-row="${s.row}">
          ${holdBtnText}
        </button>
        <div class="stepper">
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="-5">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="numeric" value="${esc(secVal)}" />
            <span class="step-unit">${esc(exInfo.repUnit || '秒')}</span>
          </div>
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="5">+</button>
        </div>
      `;
    } else if (uType === 'level') {
      const lvlNum = parseNumericLevelOrWeight(rState.k, 5);
      const repNum = parseNumericLevelOrWeight(rState.l, 15);
      inputsHtml = `
        <div class="stepper">
          <button class="step-btn" data-action="step-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="-1">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="numeric" value="${esc(lvlNum)}" />
            <span class="step-unit">格</span>
          </div>
          <button class="step-btn" data-action="step-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="1">+</button>
        </div>
        <div class="stepper">
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="-1">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="numeric" value="${esc(repNum)}" />
            <span class="step-unit">次</span>
          </div>
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="1">+</button>
        </div>
      `;
    } else if (uType === 'bodyweight' || uType === 'band') {
      const wLabel = rState.k || (uType === 'band' ? '弹力带' : '自重');
      const repNum = parseNumericLevelOrWeight(rState.l, 10);
      inputsHtml = `
        <div class="stepper" style="flex:0.85">
          <div class="step-val-wrap">
            <input class="step-input" style="font-size:13.5px" data-action="input-weight-text" data-row="${s.row}" data-block="${esc(block.blockId)}" value="${esc(wLabel)}" />
          </div>
        </div>
        <div class="stepper">
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="-1">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="numeric" value="${esc(repNum)}" />
            <span class="step-unit">${esc(exInfo.repUnit || '次')}</span>
          </div>
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="1">+</button>
        </div>
      `;
    } else {
      // Standard kg + reps
      const wVal = parseNumericLevelOrWeight(rState.k, s.defaultWeight || 20);
      const repVal = parseNumericLevelOrWeight(rState.l, s.defaultReps || 10);
      const wStep = exInfo.weightStep || 2.5;
      inputsHtml = `
        <div class="stepper">
          <button class="step-btn" data-action="step-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="${-wStep}">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="decimal" value="${esc(wVal)}" />
            <span class="step-unit">kg</span>
          </div>
          <button class="step-btn" data-action="step-weight" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="${wStep}">+</button>
        </div>
        <div class="stepper">
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="-1">−</button>
          <div class="step-val-wrap">
            <input class="step-input" data-action="input-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" inputmode="numeric" value="${esc(repVal)}" />
            <span class="step-unit">${esc(exInfo.repUnit || '次')}</span>
          </div>
          <button class="step-btn" data-action="step-rep" data-row="${s.row}" data-block="${esc(block.blockId)}" data-delta="1">+</button>
        </div>
      `;
    }

    const plateLine = uType === 'kg' ? calcPlateHint(rState.k ?? s.defaultWeight, exInfo) : '';

    return `
      <div class="set-block ${isWarm ? 'set-warmup' : ''} ${rState.done ? 'set-done' : ''}" data-row="${s.row}">
        <div class="set-row">
          <div class="set-label">${esc(labelText)}</div>
          <div class="set-inputs">${inputsHtml}</div>
          <button class="check-btn" data-action="toggle-done" data-block="${esc(block.blockId)}" data-row="${s.row}" aria-label="完成本组">✓</button>
        </div>
        ${plateLine ? `<div class="plate-hint">${esc(plateLine)}</div>` : ''}
      </div>
    `;
  }

  // Per-set weight is kept 100% independent so user can freely adjust any individual set (e.g. drop-set or lighter technique set).

  function bindWorkoutCardEvents(dayObj, sess) {
    const container = document.getElementById('cardsContainer');

    // Header & button clicks via delegation
    container.querySelectorAll('[data-action]').forEach((el) => {
      const action = el.getAttribute('data-action');
      const blockId = el.getAttribute('data-block');
      const rowStr = el.getAttribute('data-row');
      const block = dayObj.exercises.find((b) => b.blockId === blockId);
      if (!block) return;
      const bState = sess.blocks[blockId];
      const exInfo = getExInfo(bState.activeExerciseId || block.canonicalName);

      if (action === 'toggle-card') {
        el.addEventListener('click', (e) => {
          if (e.target.closest('.ex-header-btns')) return;
          const workSets = block.sets.filter((s) => s.setType !== '热身' && s.setType !== '轻试');
          const allDone = (workSets.length ? workSets : block.sets).every((s) => sess.rows[String(s.row)].done);
          const cur = uiState.expandedCards[blockId] !== undefined ? uiState.expandedCards[blockId] : !allDone;
          uiState.expandedCards[blockId] = !cur;
          saveUiState();
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'toggle-guide') {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          uiState.openGuides[blockId] = !uiState.openGuides[blockId];
          uiState.expandedCards[blockId] = true;
          saveUiState();
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'toggle-swap') {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          uiState.openSwaps[blockId] = !uiState.openSwaps[blockId];
          uiState.expandedCards[blockId] = true;
          saveUiState();
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'move-card') {
        el.addEventListener('click', () => {
          const dir = parseInt(el.getAttribute('data-dir'), 10);
          const order = sess.blockOrder || dayObj.exercises.map((b) => b.blockId);
          const curIdx = order.indexOf(blockId);
          const nextIdx = curIdx + dir;
          if (curIdx >= 0 && nextIdx >= 0 && nextIdx < order.length) {
            const tmp = order[curIdx];
            order[curIdx] = order[nextIdx];
            order[nextIdx] = tmp;
            sess.blockOrder = order;
            if (dir > 0) {
              // Moving crowded machine down: collapse it and focus the new upper card
              uiState.expandedCards[blockId] = false;
              uiState.expandedCards[order[curIdx]] = true;
            }
            saveLogs(false);
            saveUiState();
            showToast(dir > 0 ? '↓ 已暂移到下一项之后（不影响 Excel 行号）' : '↑ 已上移此动作');
            renderWorkoutDay(dayObj);
          }
        });
      } else if (action === 'pick-sub') {
        el.addEventListener('click', () => {
          const subId = el.getAttribute('data-subid');
          const subTag = el.getAttribute('data-subtag');
          const wasCanonical = activeIsCanonical(bState.activeExerciseId, block);

          // Save canonical draft before first swap away
          if (wasCanonical && subId !== block.canonicalName) {
            bState.canonicalDraft = {};
            block.sets.forEach((s) => {
              const r = sess.rows[String(s.row)];
              if (r && !r.done) {
                bState.canonicalDraft[String(s.row)] = { k: r.k, l: r.l };
              }
            });
          }

          bState.activeExerciseId = subId;
          bState.versionTag = subId === block.canonicalName ? '' : `[替:${subId}]`;

          // Auto-switch uncompleted set weights/reps to substitute's last history or fallback!
          if (subId === block.canonicalName && bState.canonicalDraft) {
            block.sets.forEach((s) => {
              const r = sess.rows[String(s.row)];
              const saved = bState.canonicalDraft[String(s.row)];
              if (r && !r.done && saved) {
                r.k = saved.k;
                r.l = saved.l;
              }
            });
          } else if (subId !== block.canonicalName) {
            const subInfo = getExInfo(subId);
            const subHist = ((planState && planState.exerciseHistory) || {})[subId];
            const targetW = (subHist && subHist.lastWeight !== null && subHist.lastWeight !== undefined)
              ? subHist.lastWeight
              : (subInfo.fallbackWeight !== undefined ? subInfo.fallbackWeight : 15);
            const targetR = (subHist && subHist.lastReps !== null && subHist.lastReps !== undefined)
              ? subHist.lastReps
              : (subInfo.fallbackReps || 10);

            block.sets.forEach((s) => {
              const r = sess.rows[String(s.row)];
              if (!r || r.done) return;
              const isWarm = s.setType === '热身' || s.setType === '轻试';
              if (subInfo.unitType === 'sec') {
                r.k = null;
                r.l = subInfo.holdTimerSec || targetR || 35;
              } else if (subInfo.unitType === 'bodyweight') {
                r.k = '自重';
                r.l = targetR;
              } else if (isWarm && typeof targetW === 'number') {
                r.k = Math.max(2, Math.round((targetW * 0.5) / 2) * 2);
                r.l = 8;
              } else {
                r.k = targetW;
                r.l = targetR;
              }
            });
          }

          uiState.openSwaps[blockId] = false;
          uiState.openGuides[blockId] = true; // Auto-show the new exercise's guide!
          syncBlockMetaToRows(dayObj, block, sess);
          saveLogs(true);
          saveUiState();
          showToast(subTag ? `⇄ 已切换为 ${subId}（已载入对应参考重量）` : `↩ 已恢复原计划：${subId}`);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'pick-rir') {
        el.addEventListener('click', () => {
          const rVal = el.getAttribute('data-rir');
          bState.rir = bState.rir === rVal ? '' : rVal;
          vibrate(15);
          syncBlockMetaToRows(dayObj, block, sess);
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'toggle-tag') {
        el.addEventListener('click', () => {
          const tag = el.getAttribute('data-tag');
          bState.versionTag = bState.versionTag === tag ? '' : tag;
          syncBlockMetaToRows(dayObj, block, sess);
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'step-weight') {
        el.addEventListener('click', () => {
          const delta = parseFloat(el.getAttribute('data-delta'));
          const sObj = block.sets.find((s) => String(s.row) === rowStr);
          const r = sess.rows[rowStr];
          const curNum = parseNumericLevelOrWeight(r.k, sObj.defaultWeight || 0);
          const nextNum = Math.max(0, Math.round((curNum + delta) * 100) / 100);
          const uType = (sObj.setType === '热身' || sObj.setType === '轻试') && exInfo.unitType === 'kg' ? 'kg' : exInfo.unitType;
          r.k = formatWeightForExcel(nextNum, uType);
          r.touchedWeight = true;
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'step-rep') {
        el.addEventListener('click', () => {
          const delta = parseInt(el.getAttribute('data-delta'), 10);
          const sObj = block.sets.find((s) => String(s.row) === rowStr);
          const r = sess.rows[rowStr];
          const curNum = parseNumericLevelOrWeight(r.l, sObj.defaultReps || 10);
          r.l = Math.max(1, curNum + delta);
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'input-weight') {
        el.addEventListener('change', () => {
          const sObj = block.sets.find((s) => String(s.row) === rowStr);
          const r = sess.rows[rowStr];
          const uType = (sObj.setType === '热身' || sObj.setType === '轻试') && exInfo.unitType === 'kg' ? 'kg' : exInfo.unitType;
          r.k = formatWeightForExcel(parseNumericLevelOrWeight(el.value, 0), uType);
          r.touchedWeight = true;
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'input-weight-text') {
        el.addEventListener('change', () => {
          sess.rows[rowStr].k = el.value.trim() || '自重';
          saveLogs(true);
        });
      } else if (action === 'input-rep') {
        el.addEventListener('change', () => {
          sess.rows[rowStr].l = Math.max(0, parseNumericLevelOrWeight(el.value, 0));
          saveLogs(true);
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'start-hold') {
        el.addEventListener('click', () => {
          const r = sess.rows[rowStr];
          const sec = parseNumericLevelOrWeight(r.l, exInfo.holdTimerSec || 40);
          startIsometricHoldTimer(sec, exInfo.shortName || block.canonicalName, () => {
            r.done = true;
            r.k = null;
            r.l = sec;
            const nowT = Date.now();
            if (!sess.firstCheckMs) sess.firstCheckMs = nowT;
            sess.lastCheckMs = nowT;
            sess.date = sess.date || todayStr();
            uiState.expandedCards[blockId] = true;
            saveUiState();
            syncBlockMetaToRows(dayObj, block, sess);
            saveLogs(true);
            renderAllAnchored(blockId);
            const nextHintObj = computeNextSetPreview(dayObj, sess, blockId);
            startRestTimer(exInfo.restWorkSec || 60, `休息 · ${exInfo.shortName}`, nextHintObj);
          }, !!exInfo.perSideHold);
        });
      } else if (action === 'toggle-done') {
        el.addEventListener('click', () => {
          const sObj = block.sets.find((s) => String(s.row) === rowStr);
          const r = sess.rows[rowStr];
          const uType = (sObj.setType === '热身' || sObj.setType === '轻试') && exInfo.unitType === 'kg' ? 'kg' : exInfo.unitType;

          r.done = !r.done;
          // Keep current card expanded (never auto-collapse or jump to next card when checking off sets)
          uiState.expandedCards[blockId] = true;
          saveUiState();
          if (r.done) {
            r.k = formatWeightForExcel(r.k, uType);
            r.l = parseNumericLevelOrWeight(r.l, sObj.defaultReps || 10);
            const nowT = Date.now();
            if (!sess.firstCheckMs) sess.firstCheckMs = nowT;
            sess.lastCheckMs = nowT;
            sess.date = sess.date || todayStr();
            vibrate(25);
            if ('Notification' in window && Notification.permission === 'default') {
              ensureNotificationPermission(false);
            }

            // Launch zero-switch linked rest timer with next-set & plate preview!
            const isWarm = sObj.setType === '热身' || sObj.setType === '轻试';
            const restSec = isWarm ? (exInfo.restWarmupSec || 60) : (exInfo.restWorkSec || 120);
            const tagLabel = isWarm ? `${exInfo.shortName} 热身` : `${exInfo.shortName} 第${sObj.setNum}组后`;
            const nextHintObj = computeNextSetPreview(dayObj, sess, blockId);
            startRestTimer(restSec, `休息 · ${tagLabel}`, nextHintObj);
          }
          syncBlockMetaToRows(dayObj, block, sess);
          saveLogs(true);
          renderAllAnchored(blockId);
        });
      } else if (action === 'toggle-note') {
        el.addEventListener('click', () => {
          uiState.openNotes[blockId] = !uiState.openNotes[blockId];
          saveUiState();
          renderWorkoutDay(dayObj);
        });
      } else if (action === 'edit-note') {
        el.addEventListener('input', () => {
          bState.note = el.value;
          syncBlockMetaToRows(dayObj, block, sess);
          saveLogs(true);
        });
      }
    });
  }

  function exportLogsJsonFile() {
    const blob = new Blob([JSON.stringify(logsState, null, 2)], { type: 'application/json' });
    const fname = `workout_logs_c${planState ? planState.cycle : 5}_${todayStr()}.json`;
    const file = new File([blob], fname, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: fname }).catch(() => {});
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('📤 已导出 JSON 备份文件');
  }

  function renderFinishPanel() {
    const panel = document.getElementById('finishPanel');
    if (!panel) return;
    const syncHint = syncCfg.lastSyncAt
      ? `上次云端同步：今日 ${syncCfg.lastSyncAt}${syncCfg.dirty ? '（有新修改待上传）' : ' ✓'}`
      : '每填一组均已实时保存在手机本地，弱网自动排队补传';

    panel.innerHTML = `
      <button class="primary-sync-btn" id="btnPrimarySync">☁️ 完成今日训练 · 云端同步</button>
      <div class="secondary-row">
        <button class="secondary-btn" id="btnCopySummary">📋 复制文字战报</button>
        <button class="secondary-btn" id="btnExportJson">📤 导出 JSON备份</button>
      </div>
      <div class="sync-meta-text">${esc(syncHint)}</div>
    `;

    document.getElementById('btnPrimarySync').addEventListener('click', () => pushLogsToCloud(false));
    document.getElementById('btnCopySummary').addEventListener('click', copySummaryToClipboard);
    document.getElementById('btnExportJson').addEventListener('click', exportLogsJsonFile);
  }

  // ---------- Workout Completion Report Modal ----------
  function openWorkoutReportModal(dayObj, sess, cloudOk = true, errMsg = '') {
    const modal = document.getElementById('reportModal');
    const body = document.getElementById('reportModalBody');
    if (!modal || !body || !dayObj || !sess) return;

    const eff = computeEffectiveDuration(sess);
    const durTxt = eff.sec > 0 ? `${Math.round(eff.sec / 60)} 分钟` : '未计时';
    const restTxt = sess.totalRestSec > 0 ? formatShortDuration(sess.totalRestSec) : '—';

    let formalDone = 0;
    let formalTot = 0;
    const exRowsHtml = [];
    dayObj.exercises.forEach((blk) => {
      const bSt = sess.blocks[blk.blockId] || {};
      const actId = bSt.activeExerciseId || blk.canonicalName;
      const info = getExInfo(actId);
      const workDone = blk.sets.filter((s) => {
        if (s.setType === '正式') formalTot++;
        const dn = sess.rows[String(s.row)] && sess.rows[String(s.row)].done;
        if (s.setType === '正式' && dn) formalDone++;
        return s.setType !== '热身' && s.setType !== '轻试' && dn;
      });
      if (workDone.length > 0) {
        const perf = workDone.map((s) => {
          const r = sess.rows[String(s.row)];
          return info.unitType === 'sec' ? `${r.l}s` : `${r.k ?? ''}×${r.l ?? ''}`;
        }).join(' / ');
        const isBreak = blk.modeBadge && (blk.modeBadge.includes('突破') || blk.modeBadge.includes('阶梯')) && actId === blk.canonicalName;
        exRowsHtml.push(`
          <div class="report-ex-item">
            <div style="min-width:0;">
              <div style="font-weight:700;">${esc(info.shortName || actId)}</div>
              <div style="color:var(--text-muted);font-size:12px;">${esc(perf)}</div>
            </div>
            ${isBreak ? '<span class="report-break-pill">🔥 突破项</span>' : ''}
          </div>
        `);
      }
    });

    const syncBanner = cloudOk
      ? '<div style="color:#34d399;font-size:12.5px;font-weight:700;margin-bottom:10px;">☁️ 已加密同步至 GitHub Private Gist（计时已自动收尾）</div>'
      : `<div style="color:#fcd34d;font-size:12.5px;font-weight:600;margin-bottom:10px;">📦 已安全保存在本机（${esc(errMsg)}，联网后自动补传）</div>`;

    body.innerHTML = `
      ${syncBanner}
      <div class="report-stats-grid">
        <div class="report-stat-tile">
          <div class="report-stat-val">${esc(durTxt)}</div>
          <div class="report-stat-lbl">训练总耗时${eff.source === 'auto' ? '(自动估算)' : ''}</div>
        </div>
        <div class="report-stat-tile">
          <div class="report-stat-val">${esc(restTxt)}</div>
          <div class="report-stat-lbl">累计组间休息</div>
        </div>
        <div class="report-stat-tile">
          <div class="report-stat-val">${formalDone}/${formalTot}</div>
          <div class="report-stat-lbl">完成正式组</div>
        </div>
      </div>
      <div class="report-ex-list">${exRowsHtml.join('') || '<div style="color:var(--text-muted);font-size:12.5px;">今日暂无已勾选正式组</div>'}</div>
      <div class="modal-btn-row">
        <button class="primary-btn" id="btnReportCopy">📋 复制文字战报</button>
        <button class="ghost-btn" id="btnReportDone">完成收工 ✓</button>
      </div>
    `;
    modal.classList.remove('hidden');
    document.getElementById('btnReportCopy').addEventListener('click', copySummaryToClipboard);
    document.getElementById('btnReportDone').addEventListener('click', () => modal.classList.add('hidden'));
  }

  // ---------- Progress SVG Chart & Bodyweight Modal ----------
  function buildSvgLineChart(points) {
    if (!points || points.length === 0) {
      return '<div style="color:var(--text-muted);font-size:12.5px;padding:16px;text-align:center;">暂无历史正式组曲线数据</div>';
    }
    const W = 360;
    const H = 152;
    const padL = 34;
    const padR = 18;
    const padT = 22;
    const padB = 28;
    const vals = points.map((p) => Number(p.weight) || 0);
    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    if (maxV - minV < 5) {
      minV = Math.max(0, minV - 2.5);
      maxV = maxV + 2.5;
    } else {
      minV = Math.max(0, minV - 2);
      maxV = maxV + 2;
    }
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const xAt = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
    const yAt = (v) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH;

    const polyPts = points.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.weight).toFixed(1)}`).join(' ');
    const areaPts = `${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${polyPts} ${xAt(points.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`;
    const midV = Math.round(((minV + maxV) / 2) * 2) / 2;

    const circles = points.map((p, i) => {
      const cx = xAt(i).toFixed(1);
      const cy = yAt(p.weight).toFixed(1);
      const showLbl = points.length <= 7 || i === 0 || i === points.length - 1 || i % 2 === 0;
      const shortX = String(p.label || '').replace(/^.*轮/, 'R').slice(0, 6);
      return `
        <circle cx="${cx}" cy="${cy}" r="4" fill="${p.isCurrentCycle ? '#f97316' : '#38bdf8'}" stroke="#0b1120" stroke-width="1.5" />
        ${showLbl ? `<text x="${cx}" y="${(Number(cy) - 7).toFixed(1)}" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">${esc(p.weight)}</text>` : ''}
        ${showLbl ? `<text x="${cx}" y="${H - 8}" text-anchor="middle" fill="#64748b" font-size="9.5">${esc(shortX)}</text>` : ''}
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="auto" style="display:block;">
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="#1e293b" stroke-dasharray="3 3" />
        <line x1="${padL}" y1="${yAt(midV).toFixed(1)}" x2="${W - padR}" y2="${yAt(midV).toFixed(1)}" stroke="#1e293b" stroke-dasharray="3 3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#263449" />
        <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="#64748b" font-size="9.5">${Math.round(maxV)}</text>
        <text x="${padL - 5}" y="${yAt(midV) + 3}" text-anchor="end" fill="#64748b" font-size="9.5">${midV}</text>
        <text x="${padL - 5}" y="${padT + plotH + 3}" text-anchor="end" fill="#64748b" font-size="9.5">${Math.round(minV)}</text>
        ${points.length > 1 ? `<polygon points="${areaPts}" fill="url(#chartGrad)" />` : ''}
        ${points.length > 1 ? `<polyline points="${polyPts}" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${circles}
      </svg>
    `;
  }

  function renderProgressModal() {
    const body = document.getElementById('progressModalBody');
    if (!body || !planState) return;
    const seriesList = planState.progressSeries || [];
    if (!Array.isArray(logsState.bodyweightLogs)) logsState.bodyweightLogs = [];

    const curLift = seriesList.find((s) => s.id === uiState.selectedProgressLift) || seriesList[0] || null;
    if (curLift) uiState.selectedProgressLift = curLift.id;

    let gainHtml = '';
    if (curLift && curLift.points.length >= 1) {
      const first = curLift.points[0];
      const last = curLift.points[curLift.points.length - 1];
      const diff = Math.round((last.weight - first.weight) * 100) / 100;
      const sign = diff >= 0 ? `+${diff}` : `${diff}`;
      gainHtml = `
        <div class="prog-summary-strip">
          <div>
            <span style="color:var(--text-muted);">起点</span> <strong>${esc(first.weight)}kg</strong>
            <span style="color:var(--text-dim);margin:0 4px;">→</span>
            <span style="color:var(--text-muted);">当前</span> <strong style="color:#38bdf8;">${esc(last.weight)}kg</strong>
            <span style="color:var(--text-dim);font-size:11.5px;">(估算1RM ~${esc(last.e1rm)}kg)</span>
          </div>
          <span class="prog-gain-badge">${esc(sign)} kg</span>
        </div>
      `;
    }

    const histRows = curLift
      ? curLift.points.slice().reverse().map((p) => `
          <div class="prog-hist-row">
            <span>${esc(p.label)}</span>
            <span style="color:var(--text);font-weight:700;">${esc(p.weight)} kg × ${esc(p.reps)}</span>
          </div>
        `).join('')
      : '';

    const bwLogs = logsState.bodyweightLogs.slice(-6).reverse();
    const lastBw = bwLogs.length > 0 ? bwLogs[0].kg : '';

    body.innerHTML = `
      <div class="prog-tabs">
        ${seriesList.map((s) => `<button type="button" class="prog-tab ${curLift && s.id === curLift.id ? 'active' : ''}" data-lift="${esc(s.id)}">${esc(s.shortName)}</button>`).join('')}
      </div>
      ${gainHtml}
      <div class="svg-chart-box">
        ${curLift ? buildSvgLineChart(curLift.points) : '<div style="padding:14px;color:var(--text-muted);text-align:center;">运行一次 sync_excel.py push 后即可查看完整历史曲线</div>'}
      </div>
      <div class="prog-history-mini">${histRows}</div>

      <div class="bw-section">
        <div class="routine-header">
          <span class="routine-title">⚖️ 晨重趋势记录（每周记 1–2 次即可，随云端同步）</span>
        </div>
        <div class="bw-input-row">
          <input class="text-input" id="inputBodyweight" type="number" step="0.1" inputmode="decimal" placeholder="输入空腹晨重 kg（如 69.5）" value="${esc(lastBw)}" style="margin:0;flex:1;" />
          <button type="button" class="primary-btn" id="btnSaveBodyweight" style="width:auto;padding:0 14px;margin:0;">记录</button>
        </div>
        <div class="bw-tags">
          ${bwLogs.length > 0 ? bwLogs.map((b) => `<span class="bw-tag">${esc(b.date.slice(5))} · <strong>${esc(b.kg)}kg</strong></span>`).join('') : '<span style="font-size:12px;color:var(--text-dim);">暂未记录晨重</span>'}
        </div>
      </div>
    `;

    body.querySelectorAll('.prog-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.selectedProgressLift = btn.getAttribute('data-lift');
        saveUiState();
        renderProgressModal();
      });
    });

    document.getElementById('btnSaveBodyweight').addEventListener('click', () => {
      const val = parseFloat(document.getElementById('inputBodyweight').value);
      if (!Number.isFinite(val) || val < 35 || val > 180) {
        showToast('请输入合理的体重数值（kg）');
        return;
      }
      const d = todayStr();
      const rounded = Math.round(val * 10) / 10;
      const existingIdx = logsState.bodyweightLogs.findIndex((x) => x.date === d);
      if (existingIdx >= 0) logsState.bodyweightLogs[existingIdx].kg = rounded;
      else logsState.bodyweightLogs.push({ date: d, kg: rounded });
      logsState.bodyweightLogs.sort((a, b) => (a.date < b.date ? -1 : 1));
      saveLogs(true);
      vibrate(20);
      showToast(`⚖️ 已记录今日晨重 ${rounded} kg`);
      renderProgressModal();
    });
  }

  function openProgressModal() {
    renderProgressModal();
    document.getElementById('progressModal').classList.remove('hidden');
  }

  function renderAllAnchored(anchorBlockId) {
    const findCard = (id) => {
      if (!id) return null;
      return Array.from(document.querySelectorAll('.ex-card[data-block]')).find((c) => c.getAttribute('data-block') === id) || null;
    };
    const beforeCard = findCard(anchorBlockId);
    const beforeTop = beforeCard ? beforeCard.getBoundingClientRect().top : null;
    renderAll();
    if (beforeTop !== null) {
      const afterCard = findCard(anchorBlockId);
      if (afterCard) {
        const delta = afterCard.getBoundingClientRect().top - beforeTop;
        if (Math.abs(delta) > 1) window.scrollBy(0, delta);
      }
    }
  }

  function renderAll() {
    if (!planState) return;
    const orderedDays = getOrderedDays();
    if (!uiState.currentDayId) {
      const firstUnfinished = orderedDays.find((d) => !d.completedInExcel);
      uiState.currentDayId = firstUnfinished ? firstUnfinished.id : (planState.recommendedDay || orderedDays[0].id);
    }
    renderTabs();
    if (uiState.currentDayId === 'cardio') {
      renderCardioView();
    } else {
      const dayObj = planState.days.find((d) => d.id === uiState.currentDayId) || planState.days[0];
      renderWorkoutDay(dayObj);
    }
    renderFinishPanel();
    updateSyncStatusPill();
    updateStopwatchDisplay();
  }

  // ---------- Settings Modal ----------
  function openSettingsModal(feedbackMsg = '') {
    document.getElementById('inputGistId').value = syncCfg.gistId || '';
    document.getElementById('inputGithubToken').value = syncCfg.token || '';
    const rotSel = document.getElementById('selectRotationOrder');
    if (rotSel) rotSel.value = uiState.rotationOrder || 'standard';
    document.getElementById('syncFeedback').textContent = feedbackMsg;
    document.getElementById('settingsModal').classList.remove('hidden');
  }

  function closeSettingsModal() {
    document.getElementById('settingsModal').classList.add('hidden');
  }

  // ---------- Bootstrapping ----------
  async function init() {
    loadLocalState();
    const justPaired = checkUrlPairing();

    // Load bundled plan_state.json first if localStorage doesn't have one yet (or newer generatedAt)
    try {
      const res = await fetch('./plan_state.json', { cache: 'no-cache' });
      if (res.ok) {
        const bundled = await res.json();
        if (!planState || (bundled.generatedAt && (!planState.generatedAt || bundled.generatedAt > planState.generatedAt))) {
          savePlanLocal(bundled);
        }
      }
    } catch (_) {}

    renderAll();

    // If cloud paired, silently check for newer plan in background
    if (syncCfg.gistId && syncCfg.token) {
      pullFromCloud(!justPaired);
    }

    // Global timer & topbar listeners
    document.getElementById('btnTimerMinus').addEventListener('click', () => adjustTimer(-10));
    document.getElementById('btnTimerPlus').addEventListener('click', () => adjustTimer(10));
    document.getElementById('btnTimerSkip').addEventListener('click', () => skipTimerWithUndo());
    const timerInfoJump = document.getElementById('timerInfoJump');
    if (timerInfoJump) {
      timerInfoJump.addEventListener('click', () => {
        if (!timerState.focusBlockId) return;
        const card = Array.from(document.querySelectorAll('.ex-card[data-block]')).find(
          (c) => c.getAttribute('data-block') === timerState.focusBlockId
        );
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    window.addEventListener('online', () => {
      if (syncCfg.dirty && syncCfg.gistId && syncCfg.token) {
        pushLogsToCloud(true);
      }
    });
    const btnOpenProg = document.getElementById('btnOpenProgress');
    if (btnOpenProg) btnOpenProg.addEventListener('click', openProgressModal);
    const btnCloseProg = document.getElementById('btnCloseProgress');
    if (btnCloseProg) btnCloseProg.addEventListener('click', () => document.getElementById('progressModal').classList.add('hidden'));
    const btnCloseRep = document.getElementById('btnCloseReport');
    if (btnCloseRep) btnCloseRep.addEventListener('click', () => document.getElementById('reportModal').classList.add('hidden'));
    const rotSel = document.getElementById('selectRotationOrder');
    if (rotSel) {
      rotSel.addEventListener('change', () => {
        uiState.rotationOrder = rotSel.value;
        saveUiState();
        renderAll();
        showToast(rotSel.value === 'cross_lower_first' ? '🔄 已切换为交叉护腰顺序（下A→上B→下B→上A）' : '🔄 已恢复现行顺序');
      });
    }
    document.getElementById('sessionStopwatch').addEventListener('click', toggleStopwatch);
    const btnResetSw = document.getElementById('btnResetStopwatch');
    if (btnResetSw) {
      btnResetSw.addEventListener('click', () => resetStopwatch(false));
    }
    updateNotifBtnVisibility();
    const btnNotif = document.getElementById('btnEnableNotif');
    if (btnNotif) {
      btnNotif.addEventListener('click', () => ensureNotificationPermission(true));
    }
    document.getElementById('btnRefreshCloud').addEventListener('click', async () => {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        regs.forEach((r) => r.update());
      }
      pullFromCloud(false);
    });
    document.getElementById('btnOpenSettings').addEventListener('click', () => openSettingsModal());
    document.getElementById('btnCloseSettings').addEventListener('click', closeSettingsModal);

    document.getElementById('btnSaveSyncConfig').addEventListener('click', async () => {
      syncCfg.gistId = document.getElementById('inputGistId').value.trim();
      syncCfg.token = document.getElementById('inputGithubToken').value.trim();
      saveSyncCfg();
      const fb = document.getElementById('syncFeedback');
      fb.textContent = '正在验证 GitHub Gist 连接...';
      const ok = await pullFromCloud(true);
      if (ok) {
        fb.textContent = '✅ 连接成功！已同步最新训练计划。';
        setTimeout(closeSettingsModal, 900);
      } else {
        fb.textContent = '❌ 连接失败，请检查 Gist ID 和 Token（需勾选 gist 权限）。';
      }
      updateSyncStatusPill();
    });

    document.getElementById('btnResetLocalDay').addEventListener('click', () => {
      if (!planState || !uiState.currentDayId) return;
      if (!confirm(`确定要重置「${uiState.currentDayId}」在手机上的未同步改动，恢复为 Excel 初始状态吗？`)) return;
      const sKey = sessionKeyFor(uiState.currentDayId);
      delete logsState.sessions[sKey];
      uiState.stopwatchAccumSec = 0;
      uiState.stopwatchRunning = false;
      saveLogs(false);
      saveUiState();
      closeSettingsModal();
      renderAll();
      showToast('已恢复该训练日初始处方');
    });

    stopwatchIntervalId = setInterval(updateStopwatchDisplay, 1000);

    // Register Service Worker for offline PWA & auto-reload when a new version activates
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
