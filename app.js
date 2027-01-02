'use strict';

const {
  DEFAULT_WAGE,
  MIN_WAGE,
  MAX_WAGE,
  MAX_HOURS,
  LAW_META,
  normalizeConfig,
  rateForHourIndex,
  checkReviewNotice,
  evaluateStrict,
  computeLembur
} = globalThis.IdLemburCalc;

const el = id => document.getElementById(id);
const storageKey = 'id-lembur-calc.language';
const stateKey = 'id-lembur-calc.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  monthlyWage: DEFAULT_WAGE,
  overtimeHours: 3,
  schedule: '5day',
  dayType: 'workday',
  wageBasis: '100'
});

let state = loadState();
let draft = {
  wage: String(state.monthlyWage),
  hours: String(state.overtimeHours)
};
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatRupiah(amount) {
  return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
}

function formatHoursNum(hours) {
  return Number.isInteger(hours) ? String(hours) : String(+hours.toFixed(2));
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'id-lembur-calc', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

const RATE_COLORS = {
  1.5: '#5c7c6c',
  2: '#2f5746',
  3: '#b67622',
  4: '#a63429'
};

function buildChartBlocks(config, hoursValue, statutoryDailyCap) {
  const baseMaxChart = config.dayType === 'workday'
    ? 6
    : config.dayType === 'shortest'
      ? 9
      : config.schedule === '5day' ? 12 : 11;
  const chartHours = Math.min(MAX_HOURS, Math.max(baseMaxChart, Math.ceil(hoursValue || 0)));
  const blocks = [];
  for (let i = 1; i <= chartHours; i++) {
    const rate = rateForHourIndex(i, config);
    const filledFraction = Math.min(1, Math.max(0, hoursValue - (i - 1)));
    blocks.push({
      hour: i,
      rate,
      filledFraction,
      isOverCap: i > statutoryDailyCap
    });
  }
  return blocks;
}

function renderChart(blocks) {
  const svg = el('lemburSvg');
  if (!svg) return;
  const W = 640;
  const H = 164;
  const pad = { top: 20, right: 16, bottom: 26, left: 36 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const count = blocks.length;
  const maxRate = 4;
  const slotW = plotW / count;
  const barGap = Math.min(6, Math.max(2, slotW * 0.16));
  const barW = Math.max(6, slotW - barGap);

  const nodes = [];

  for (const r of [1, 2, 3, 4]) {
    const y = pad.top + (1 - r / maxRate) * plotH;
    nodes.push(svgEl('line', {
      x1: pad.left, y1: y, x2: W - pad.right, y2: y,
      stroke: '#e2e0d5', 'stroke-width': 1
    }));
    nodes.push(svgEl('text', {
      x: pad.left - 6, y: y + 4,
      'text-anchor': 'end', fill: '#5b665e', 'font-size': 11
    }, r + '×'));
  }

  for (let i = 0; i < count; i++) {
    const b = blocks[i];
    const x = pad.left + i * slotW + barGap / 2;
    const h = (b.rate / maxRate) * plotH;
    const y = pad.top + plotH - h;
    const color = RATE_COLORS[b.rate] || '#2f5746';

    nodes.push(svgEl('rect', {
      x, y, width: barW, height: h, rx: 4,
      fill: b.isOverCap ? '#faf0ee' : '#f1efe6',
      stroke: b.isOverCap ? '#d8a69f' : '#d8d5c8',
      'stroke-width': 1,
      'stroke-dasharray': b.isOverCap ? '3 2' : 'none'
    }));

    if (b.filledFraction > 0) {
      const fillW = barW * b.filledFraction;
      nodes.push(svgEl('rect', {
        x, y, width: fillW, height: h, rx: 3,
        fill: color
      }));
    }

    if (count <= 14 || b.hour === 1 || b.hour % 2 === 0 || b.hour === count) {
      nodes.push(svgEl('text', {
        x: x + barW / 2, y: H - 7,
        'text-anchor': 'middle', fill: '#5b665e', 'font-size': 10.5
      }, String(b.hour)));
    }
  }

  svg.replaceChildren(...nodes);
}

function renderTiers(result, t) {
  const grid = el('tierGrid');
  if (!grid) return;
  if (!result) {
    grid.replaceChildren();
    return;
  }
  const cells = [];
  for (const tier of result.tiers) {
    const cell = document.createElement('div');
    cell.className = 'bd-cell';
    const label = document.createElement('span');
    label.textContent = t.tierHourLabel.replace('{range}', tier.range) + ' · ' + tier.rate + '×';
    const val = document.createElement('strong');
    val.className = 'num';
    val.dir = 'ltr';
    val.textContent = formatRupiah(tier.amount);
    const sub = document.createElement('small');
    sub.className = 'num';
    sub.textContent = formatHoursNum(tier.hours) + ' ' + t.tierUnit + ' (' + formatHoursNum(tier.points) + '×)';
    cell.append(label, val, sub);
    cells.push(cell);
  }
  grid.replaceChildren(...cells);
}

function renderReviewBanner(reviewNotice, t) {
  const banner = el('lawReviewNotice');
  if (!banner) return;
  if (reviewNotice && reviewNotice.due) {
    banner.textContent = t.lawReviewBanner.replace('{date}', LAW_META.reviewDue);
    banner.hidden = false;
  } else {
    banner.textContent = '';
    banner.hidden = true;
  }
}

function setFieldError(inputId, errorId, message) {
  const input = el(inputId);
  const errEl = el(errorId);
  const field = input ? input.closest('.field') : null;
  if (errEl) {
    errEl.textContent = message || '';
    errEl.hidden = !message;
  }
  if (field) {
    field.classList.toggle('has-error', Boolean(message));
  }
  if (input) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function render() {
  const t = messages[currentLang()];
  const reviewNotice = checkReviewNotice(new Date());
  renderReviewBanner(reviewNotice, t);

  const strict = evaluateStrict({
    monthlyWageIdr: draft.wage,
    dayType: state.dayType,
    workWeekDays: state.schedule === '6day' ? '6' : '5',
    wageBasis: state.wageBasis,
    hours: draft.hours
  });

  const copyBtn = el('copySummary');
  const pill = el('statusPill');

  if (!strict.ok) {
    setFieldError('wage', 'wageError', strict.errorField === 'monthlyWageIdr' ? t.wageInvalid : '');
    setFieldError('hours', 'hoursError', strict.errorField === 'hours' ? t.hoursInvalid : '');
    pill.dataset.status = 'warn';
    pill.textContent = t.invalidStatus;
    el('totalPayValue').textContent = '—';
    el('totalPayValue').dataset.retracted = 'true';
    el('totalPointsText').textContent = t.retractedNote;
    el('hourlyBaseValue').textContent = '—';
    el('wageShareText').textContent = '—';
    if (copyBtn) copyBtn.disabled = true;
    renderChart(buildChartBlocks(state, 0, state.dayType === 'workday' ? 4 : state.dayType === 'shortest' ? 9 : state.schedule === '5day' ? 12 : 11));
    renderTiers(null, t);
  } else {
    setFieldError('wage', 'wageError', '');
    setFieldError('hours', 'hoursError', '');
    const wageNum = Number(draft.wage);
    const hoursNum = Number(draft.hours);
    const result = computeLembur({
      monthlyWage: wageNum,
      overtimeHours: hoursNum,
      schedule: strict.outputs.effectiveSchedule,
      dayType: state.dayType,
      wageBasis: state.wageBasis
    });
    if (wageNum >= MIN_WAGE) {
      state = result.config;
    } else {
      state = {
        ...state,
        overtimeHours: Math.round(Math.min(MAX_HOURS, Math.max(0, hoursNum)) * 100) / 100,
        schedule: strict.outputs.effectiveSchedule
      };
    }

    if (result.overCap) {
      pill.dataset.status = 'warn';
      pill.textContent = t.statusOverCap.replace('{cap}', String(result.statutoryDailyCap));
    } else {
      pill.dataset.status = 'normal';
      pill.textContent = state.dayType === 'workday'
        ? t.statusWorkday
        : state.dayType === 'shortest'
          ? t.statusShortest
          : t.statusHoliday;
    }

    el('totalPayValue').textContent = formatRupiah(result.totalPay);
    delete el('totalPayValue').dataset.retracted;
    el('totalPointsText').textContent = t.pointsApprox
      .replace('{pts}', formatHoursNum(result.totalPoints))
      .replace('{hrs}', formatHoursNum(hoursNum));
    el('hourlyBaseValue').textContent = formatRupiah(result.hourlyBase);
    el('wageShareText').textContent = t.wageShareLabel.replace('{pct}', result.wageSharePct.toFixed(1));
    if (copyBtn) copyBtn.disabled = false;

    syncAmountRange(el('hoursRange'), Math.min(MAX_HOURS, Math.max(0, hoursNum)), 0, 12, 0.5);
    renderChart(result.hourBlocks);
    renderTiers(result, t);
  }

  const basisNote = el('wageBasisNote');
  if (basisNote) {
    basisNote.dataset.text = state.wageBasis === '75' ? 'basisNote75' : 'basisNote100';
    basisNote.textContent = t[basisNote.dataset.text];
  }

  for (const btn of document.querySelectorAll('[data-schedule]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.schedule === state.schedule));
  }
  for (const btn of document.querySelectorAll('[data-day]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.day === state.dayType));
  }
  for (const btn of document.querySelectorAll('[data-basis]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.basis === state.wageBasis));
  }
  for (const btn of document.querySelectorAll('[data-preset]')) {
    btn.setAttribute('aria-pressed', String(strict.ok && Number(btn.dataset.preset) === Number(draft.hours)));
  }

  const wageInput = el('wage');
  if (document.activeElement !== wageInput) wageInput.value = draft.wage;
  const hoursInput = el('hours');
  if (document.activeElement !== hoursInput) hoursInput.value = draft.hours;
}

for (const btn of document.querySelectorAll('[data-schedule]')) {
  btn.onclick = () => {
    const schedule = btn.dataset.schedule;
    const dayType = schedule === '5day' && state.dayType === 'shortest' ? 'holiday' : state.dayType;
    state = normalizeConfig({ ...state, schedule, dayType });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-day]')) {
  btn.onclick = () => {
    const dayType = btn.dataset.day;
    const schedule = dayType === 'shortest' ? '6day' : state.schedule;
    state = normalizeConfig({ ...state, dayType, schedule });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-basis]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, wageBasis: btn.dataset.basis });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    const next = Number(btn.dataset.preset);
    state = normalizeConfig({ ...state, overtimeHours: next });
    draft.hours = String(state.overtimeHours);
    saveState();
    render();
  };
}

function updateWage(next) {
  const clamped = Math.round(Math.min(MAX_WAGE, Math.max(0, next)));
  draft.wage = String(clamped);
  if (clamped >= MIN_WAGE) {
    state = normalizeConfig({ ...state, monthlyWage: clamped });
    saveState();
  }
  render();
}

el('wageDown').onclick = () => {
  const cur = Number.isFinite(Number(draft.wage)) && draft.wage.trim() !== '' ? Number(draft.wage) : state.monthlyWage;
  updateWage(Math.max(MIN_WAGE, cur - 250000));
};
el('wageUp').onclick = () => {
  const cur = Number.isFinite(Number(draft.wage)) && draft.wage.trim() !== '' ? Number(draft.wage) : state.monthlyWage;
  updateWage(Math.min(MAX_WAGE, cur + 250000));
};
el('wage').oninput = () => {
  draft.wage = el('wage').value;
  const check = evaluateStrict({
    monthlyWageIdr: draft.wage,
    dayType: state.dayType,
    workWeekDays: state.schedule === '6day' ? '6' : '5',
    wageBasis: state.wageBasis,
    hours: String(state.overtimeHours)
  });
  if (check.ok && Number(draft.wage) >= MIN_WAGE) {
    state = normalizeConfig({ ...state, monthlyWage: Number(draft.wage) });
    saveState();
  }
  render();
};
el('wage').onblur = () => {
  el('wage').value = draft.wage;
};

function updateHours(next) {
  state = normalizeConfig({ ...state, overtimeHours: next });
  draft.hours = String(state.overtimeHours);
  saveState();
  render();
}

el('hoursDown').onclick = () => {
  const cur = Number.isFinite(Number(draft.hours)) && draft.hours.trim() !== '' ? Number(draft.hours) : state.overtimeHours;
  updateHours(cur - 0.5);
};
el('hoursUp').onclick = () => {
  const cur = Number.isFinite(Number(draft.hours)) && draft.hours.trim() !== '' ? Number(draft.hours) : state.overtimeHours;
  updateHours(cur + 0.5);
};
el('hours').oninput = () => {
  draft.hours = el('hours').value;
  const check = evaluateStrict({
    monthlyWageIdr: String(state.monthlyWage),
    dayType: state.dayType,
    workWeekDays: state.schedule === '6day' ? '6' : '5',
    wageBasis: state.wageBasis,
    hours: draft.hours
  });
  if (check.ok) {
    state = normalizeConfig({ ...state, overtimeHours: Number(draft.hours) });
    saveState();
  }
  render();
};
el('hours').onblur = () => {
  el('hours').value = draft.hours;
};
el('hoursRange').oninput = () => updateHours(Number(el('hoursRange').value));

el('lemburSvg').addEventListener('pointerdown', e => {
  const svg = el('lemburSvg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const result = computeLembur(state);
  const count = result.hourBlocks.length;
  const svgX = ((e.clientX - rect.left) / rect.width) * 640;
  const t = Math.max(0, Math.min(1, (svgX - 36) / (640 - 36 - 16)));
  const picked = Math.max(1, Math.min(count, Math.ceil(t * count)));
  updateHours(picked);
});

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const strict = evaluateStrict({
    monthlyWageIdr: draft.wage,
    dayType: state.dayType,
    workWeekDays: state.schedule === '6day' ? '6' : '5',
    wageBasis: state.wageBasis,
    hours: draft.hours
  });
  if (!strict.ok) return;
  const res = computeLembur({
    monthlyWage: Number(draft.wage),
    overtimeHours: Number(draft.hours),
    schedule: strict.outputs.effectiveSchedule,
    dayType: state.dayType,
    wageBasis: state.wageBasis
  });
  const schedLabel = state.schedule === '5day' ? t.sched5day : t.sched6day;
  const dayLabel = state.dayType === 'workday'
    ? t.dayWorkday
    : state.dayType === 'shortest' ? t.dayShortest : t.dayHoliday;
  const basisLabel = state.wageBasis === '75' ? '75%' : '100%';
  const text = t.summaryTemplate
    .replace('{schedule}', schedLabel)
    .replace('{day}', dayLabel)
    .replace('{basis}', basisLabel)
    .replace('{wage}', Math.round(Number(draft.wage)).toLocaleString('id-ID'))
    .replace('{base}', Math.round(res.hourlyBase).toLocaleString('id-ID'))
    .replace('{hrs}', formatHoursNum(Number(draft.hours)))
    .replace('{pts}', formatHoursNum(res.totalPoints))
    .replace('{total}', Math.round(res.totalPay).toLocaleString('id-ID'));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
      return;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t.copied : t.copyFailed);
  } catch {
    showToast(t.copyFailed);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  draft.wage = String(state.monthlyWage);
  draft.hours = String(state.overtimeHours);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  draft.wage = String(state.monthlyWage);
  draft.hours = String(state.overtimeHours);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();

// Anchor the original step at the accepted amount. Keep the window while
// dragging so the opposite arrow can return to the starting amount.
function syncAmountRange(range, value, low, high, step) {
  const ticks = n => Math.floor(n / step + 1e-8);
  const offset = (value - Number(range.min)) / step;
  if (Number(range.step) !== step || value < Number(range.min) ||
      value > Number(range.max) || Math.abs(offset - Math.round(offset)) > 1e-8) {
    range.step = String(step);
    range.min = String(+(value - Math.max(0, ticks(value - low)) * step).toFixed(8));
    range.max = String(+(value + Math.max(0, ticks(high - value)) * step).toFixed(8));
  }
  range.value = String(value);
}

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
