'use strict';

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
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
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

function renderChart(result) {
  const svg = el('lemburSvg');
  if (!svg) return;
  const W = 640;
  const H = 164;
  const pad = { top: 20, right: 16, bottom: 26, left: 36 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const blocks = result.hourBlocks;
  const count = blocks.length;
  const maxRate = 4;
  const slotW = plotW / count;
  const barGap = Math.min(6, Math.max(2, slotW * 0.16));
  const barW = Math.max(6, slotW - barGap);

  const nodes = [];

  // Horizontal multiplier gridlines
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

    // Outline slot up to tier height
    nodes.push(svgEl('rect', {
      x, y, width: barW, height: h, rx: 4,
      fill: b.isOverCap ? '#faf0ee' : '#f1efe6',
      stroke: b.isOverCap ? '#d8a69f' : '#d8d5c8',
      'stroke-width': 1,
      'stroke-dasharray': b.isOverCap ? '3 2' : 'none'
    }));

    // Filled fraction
    if (b.filledFraction > 0) {
      const fillW = barW * b.filledFraction;
      nodes.push(svgEl('rect', {
        x, y, width: fillW, height: h, rx: 3,
        fill: color
      }));
    }

    // Hour label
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

function render() {
  const t = messages[currentLang()];
  const result = computeLembur(state);
  state = result.config;

  const pill = el('statusPill');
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
  el('totalPointsText').textContent = t.pointsApprox
    .replace('{pts}', formatHoursNum(result.totalPoints))
    .replace('{hrs}', formatHoursNum(state.overtimeHours));
  el('hourlyBaseValue').textContent = formatRupiah(result.hourlyBase);
  el('wageShareText').textContent = t.wageShareLabel.replace('{pct}', result.wageSharePct.toFixed(1));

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
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.preset) === state.overtimeHours));
  }

  const wageInput = el('wage');
  if (document.activeElement !== wageInput) wageInput.value = String(state.monthlyWage);
  const hoursInput = el('hours');
  if (document.activeElement !== hoursInput) hoursInput.value = String(state.overtimeHours);
  el('hoursRange').value = String(Math.min(12, state.overtimeHours));

  renderChart(result);
  renderTiers(result, t);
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
    state = normalizeConfig({ ...state, overtimeHours: Number(btn.dataset.preset) });
    saveState();
    render();
  };
}

function updateWage(next) {
  state = normalizeConfig({ ...state, monthlyWage: next });
  saveState();
  render();
}

el('wageDown').onclick = () => updateWage(state.monthlyWage - 250000);
el('wageUp').onclick = () => updateWage(state.monthlyWage + 250000);
el('wage').oninput = () => {
  const v = Number(el('wage').value);
  if (Number.isFinite(v) && v >= MIN_WAGE) updateWage(v);
};
el('wage').onblur = () => { el('wage').value = String(state.monthlyWage); };

function updateHours(next) {
  state = normalizeConfig({ ...state, overtimeHours: next });
  saveState();
  render();
}

el('hoursDown').onclick = () => updateHours(state.overtimeHours - 0.5);
el('hoursUp').onclick = () => updateHours(state.overtimeHours + 0.5);
el('hours').oninput = () => {
  const v = Number(el('hours').value);
  if (Number.isFinite(v) && v >= 0) updateHours(v);
};
el('hours').onblur = () => { el('hours').value = String(state.overtimeHours); };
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
  const res = computeLembur(state);
  const schedLabel = state.schedule === '5day' ? t.sched5day : t.sched6day;
  const dayLabel = state.dayType === 'workday'
    ? t.dayWorkday
    : state.dayType === 'shortest' ? t.dayShortest : t.dayHoliday;
  const basisLabel = state.wageBasis === '75' ? '75%' : '100%';
  const text = t.summaryTemplate
    .replace('{schedule}', schedLabel)
    .replace('{day}', dayLabel)
    .replace('{basis}', basisLabel)
    .replace('{wage}', Math.round(state.monthlyWage).toLocaleString('id-ID'))
    .replace('{base}', Math.round(res.hourlyBase).toLocaleString('id-ID'))
    .replace('{hrs}', formatHoursNum(state.overtimeHours))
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
    showToast(ok ? t.copied : t.copyFallback);
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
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
