/* ─────────────────────────────────────────────────────
   Dexamethasone Tracker — app.js
   ───────────────────────────────────────────────────── */

const CYCLES = [
  {
    id: 1, label: 'Cycle 1', interval: '6 jam', dose: '1 biji', cls: 'c1',
    doses: [
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '4:00 AM',  h:  4, m: 0 },
      { t: '10:00 AM', h: 10, m: 0 },
      { t: '4:00 PM',  h: 16, m: 0 }
    ]
  },
  {
    id: 2, label: 'Cycle 2', interval: '8 jam', dose: '1 biji', cls: 'c2',
    doses: [
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 },
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 },
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 }
    ]
  },
  {
    id: 3, label: 'Cycle 3', interval: '8 jam', dose: '½ biji', cls: 'c3',
    doses: [
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 },
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 },
      { t: '10:00 PM', h: 22, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '2:00 PM',  h: 14, m: 0 },
      { t: '10:00 PM', h: 22, m: 0 }
    ]
  },
  {
    id: 4, label: 'Cycle 4', interval: '12 jam', dose: '½ biji', cls: 'c4',
    doses: [
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '6:00 PM',  h: 18, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '6:00 PM',  h: 18, m: 0 },
      { t: '6:00 AM',  h:  6, m: 0 },
      { t: '6:00 PM',  h: 18, m: 0 }
    ]
  },
  {
    id: 5, label: 'Cycle 5', interval: '24 jam', dose: '½ biji', cls: 'c5',
    doses: [
      { t: '10:00 AM', h: 10, m: 0 },
      { t: '10:00 AM', h: 10, m: 0 },
      { t: '10:00 AM', h: 10, m: 0 },
      { t: '10:00 AM', h: 10, m: 0 }
    ]
  }
];

/* ─── State ────────────────────────────────────────── */
let state    = JSON.parse(localStorage.getItem('dex_state')  || '{}');
let alarmOn  = JSON.parse(localStorage.getItem('dex_alarm')  || 'false');
let timers   = [];

function save() {
  localStorage.setItem('dex_state', JSON.stringify(state));
  localStorage.setItem('dex_alarm', JSON.stringify(alarmOn));
}

/* ─── Render ───────────────────────────────────────── */
function render() {
  const container = document.getElementById('cycles-container');
  container.innerHTML = '';

  CYCLES.forEach(cy => {
    const card = document.createElement('div');
    card.className = `cycle-card ${cy.cls}`;

    const doneCount = cy.doses.filter((_, i) => state[`${cy.id}-${i}`]).length;
    const pct = cy.doses.length ? Math.round((doneCount / cy.doses.length) * 100) : 0;

    const rows = cy.doses.map((d, i) => {
      const key  = `${cy.id}-${i}`;
      const done = !!state[key];
      return `
        <div class="dose-row ${done ? 'done' : ''}">
          <div class="dose-info">
            <span class="dose-time">${d.t}</span>
            <span class="dose-num">#${i + 1}</span>
          </div>
          <button
            class="check-btn ${done ? 'done' : ''}"
            onclick="toggle('${key}')"
            title="${done ? 'Tandakan belum ambil' : 'Tandakan sudah ambil'}"
            aria-label="${done ? 'Batal dos ' : 'Selesai dos '}${i + 1}"
          >
            <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
        </div>`;
    }).join('');

    card.innerHTML = `
      <div class="cycle-head">
        <span class="cycle-name">${cy.label}</span>
        <div class="cycle-meta">
          <span class="meta-chip">Setiap ${cy.interval}</span>
          <span class="dose-chip">${cy.dose} selepas makan</span>
        </div>
      </div>
      <div class="cycle-body">
        ${rows}
        <div class="cycle-footer">
          <span class="cycle-progress-text">${doneCount}/${cy.doses.length}</span>
          <div class="cycle-mini-bar">
            <div class="cycle-mini-fill" style="width:${pct}%"></div>
          </div>
          <span class="cycle-progress-text">${pct}%</span>
        </div>
      </div>`;

    container.appendChild(card);
  });

  updateOverallProgress();
  updateNextDose();
}

/* ─── Toggle dose ──────────────────────────────────── */
function toggle(key) {
  state[key] = !state[key];
  save();
  render();
  showToast(state[key] ? '✓ Dos direkod' : '↩ Dos dibatalkan');
  if (alarmOn) { clearAlarms(); scheduleAlarms(); }
}

/* ─── Overall progress ─────────────────────────────── */
function updateOverallProgress() {
  let total = 0, done = 0;
  CYCLES.forEach(cy => {
    total += cy.doses.length;
    cy.doses.forEach((_, i) => { if (state[`${cy.id}-${i}`]) done++; });
  });
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progress-text').textContent = `${done} / ${total} dos`;
  document.getElementById('progress-fill').style.width = pct + '%';
}

/* ─── Next dose info ───────────────────────────────── */
function updateNextDose() {
  const now  = new Date();
  let next   = null;
  let label  = '';

  CYCLES.forEach(cy => {
    cy.doses.forEach((d, i) => {
      if (!state[`${cy.id}-${i}`]) {
        const t = new Date();
        t.setHours(d.h, d.m, 0, 0);
        const diff = t - now;
        if (diff > 0 && diff < 86400000 && (!next || t < next)) {
          next  = t;
          label = `${cy.label} — ${d.t}`;
        }
      }
    });
  });

  const el = document.getElementById('next-dose-text');
  if (!alarmOn) {
    el.textContent = 'Klik untuk aktifkan notifikasi';
  } else if (next) {
    const mins = Math.round((next - now) / 60000);
    const hh   = Math.floor(mins / 60);
    const mm   = mins % 60;
    const countdown = hh > 0 ? `${hh}j ${mm}m lagi` : `${mm} minit lagi`;
    el.textContent = `${label} · ${countdown}`;
  } else {
    el.textContent = 'Tiada dos dalam 24 jam akan datang';
  }
}

/* ─── Alarm ────────────────────────────────────────── */
function toggleAlarm() {
  if (!alarmOn) {
    if (!('Notification' in window)) {
      showToast('Browser ini tidak sokong notifikasi');
      return;
    }
    if (Notification.permission === 'granted') {
      enableAlarm();
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') enableAlarm();
        else showToast('Notifikasi tidak dibenarkan');
      });
    } else {
      showToast('Sila benarkan notifikasi dalam tetapan browser');
    }
  } else {
    alarmOn = false;
    clearAlarms();
    save();
    updateAlarmUI();
    showToast('Peringatan dimatikan');
  }
}

function enableAlarm() {
  alarmOn = true;
  save();
  scheduleAlarms();
  updateAlarmUI();
  showToast('Peringatan diaktifkan 🔔');
}

function updateAlarmUI() {
  const btn = document.getElementById('alarm-btn');
  const lbl = document.getElementById('alarm-btn-label');
  if (alarmOn) {
    btn.classList.add('active');
    lbl.textContent = 'Matikan';
  } else {
    btn.classList.remove('active');
    lbl.textContent = 'Aktifkan';
  }
  updateNextDose();
}

function scheduleAlarms() {
  clearAlarms();
  const now = new Date();
  CYCLES.forEach(cy => {
    cy.doses.forEach((d, i) => {
      const key  = `${cy.id}-${i}`;
      if (!state[key]) {
        const t    = new Date();
        t.setHours(d.h, d.m, 0, 0);
        const diff = t - now;
        if (diff > 0 && diff < 86400000) {
          const tid = setTimeout(() => {
            if (alarmOn && !state[key]) {
              new Notification('💊 Masa ubat!', {
                body: `${cy.label}: ${d.t}\nDexamethasone ${cy.dose} — selepas makan`,
                requireInteraction: true
              });
            }
          }, diff);
          timers.push(tid);
        }
      }
    });
  });
}

function clearAlarms() {
  timers.forEach(clearTimeout);
  timers = [];
}

/* ─── Rutin harian state ───────────────────────────── */
const RUTIN_KEYS = [
  'r-pagi-sv','r-pagi-met','r-pagi-per',
  'r-mlm-sv','r-mlm-met','r-mlm-ato','r-mlm-aml','r-mlm-ins',
  'r-ins-pagi','r-ins-tengah','r-ins-petang'
];

let rutinState = JSON.parse(localStorage.getItem('dex_rutin') || '{}');

function saveRutin() {
  localStorage.setItem('dex_rutin', JSON.stringify(rutinState));
}

function toggleRutin(key) {
  rutinState[key] = !rutinState[key];
  saveRutin();
  const btn = document.getElementById(key);
  if (!btn) return;
  btn.classList.toggle('done', !!rutinState[key]);
  const row = btn.closest('.rutin-row');
  if (row) row.classList.toggle('done', !!rutinState[key]);
  showToast(rutinState[key] ? '✓ Ubat direkod' : '↩ Dibatalkan');
}

function applyRutinState() {
  RUTIN_KEYS.forEach(key => {
    const btn = document.getElementById(key);
    if (!btn) return;
    const done = !!rutinState[key];
    btn.classList.toggle('done', done);
    const row = btn.closest('.rutin-row');
    if (row) row.classList.toggle('done', done);
  });
}

/* ─── Reset ────────────────────────────────────────── */
function resetDex() {
  if (confirm('Reset semua dos Dexamethasone? Rekod yang ditanda akan dipadam.')) {
    state = {};
    save();
    render();
    if (alarmOn) { clearAlarms(); scheduleAlarms(); }
    showToast('Dexamethasone direset');
  }
}

function resetRutin() {
  if (confirm('Reset ubat rutin hari ini?')) {
    rutinState = {};
    saveRutin();
    applyRutinState();
    showToast('Ubat rutin hari ini direset');
  }
}

/* ─── Toast ────────────────────────────────────────── */
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ─── Init ─────────────────────────────────────────── */
if (alarmOn) scheduleAlarms();
updateAlarmUI();
render();
applyRutinState();
setInterval(updateNextDose, 60000);
