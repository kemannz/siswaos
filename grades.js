/* ==========================================================================
   SiswaOS - Result semester lepas, CGPA, trend dan sasaran
   appState.grades    = subjek semester semasa (macam asal)
   appState.pastSems  = { "1": { gpa, credits, subjects? }, ... }
   appState.carry     = { cgpa, credits }  (pilihan isi CGPA terkumpul)
   CGPA = jumlah (mata gred x jam kredit) / jumlah jam kredit
   ========================================================================== */
const currentSem = () => Number((appState.profile && appState.profile.semester) || appState.currentSem) || 0;
const subjectTotals = (list) => list.reduce((t, g) => { const c = Number(g.credit) || 0; return { credits: t.credits + c, points: t.points + c * (Number(g.point) || 0) }; }, { credits: 0, points: 0 });
const validPair = (gpa, credits, max) => gpa !== '' && credits !== '' && Number(gpa) >= 0 && Number(gpa) <= 4 && Number(credits) > 0 && Number(credits) <= max;

/* Bila nombor semester berubah, subjek lama disimpan ke semesternya (tiada data dibuang). */
function syncSemester() {
  const now = currentSem();
  if (!now || appState.gradeSem === now) return;
  if (appState.gradeSem) {
    const past = appState.pastSems || (appState.pastSems = {});
    if ((appState.grades || []).length) {
      const t = subjectTotals(appState.grades);
      past[appState.gradeSem] = { gpa: t.credits ? (t.points / t.credits).toFixed(2) : '', credits: String(t.credits), subjects: appState.grades };
    }
    appState.grades = (past[now] && past[now].subjects) || [];
    if (past[now] && past[now].subjects) delete past[now];
    appState.currentFinal = false;
  }
  appState.gradeSem = now;
  saveUserState();
}
syncSemester();

function cgpaSummary() {
  const now = currentSem(), mode = appState.pastMode === 'total' ? 'total' : 'sem';
  const past = { credits: 0, points: 0 }, trend = [];
  let filled = 0;
  if (now > 1 && mode === 'total') {
    const c = appState.carry || {};
    if (validPair(c.cgpa ?? '', c.credits ?? '', 300)) { past.credits = Number(c.credits); past.points = c.cgpa * c.credits; filled = now - 1; trend.push({ label: L('Previous', 'Sem lepas'), gpa: Number(c.cgpa) }); }
  } else {
    for (let i = 1; i < now; i += 1) {
      const x = (appState.pastSems || {})[i];
      if (!x || !validPair(x.gpa ?? '', x.credits ?? '', 40)) continue;
      past.credits += Number(x.credits); past.points += x.gpa * x.credits; filled += 1;
      trend.push({ label: 'Sem ' + i, gpa: Number(x.gpa) });
    }
  }
  const cur = subjectTotals(appState.grades || []);
  const all = { credits: past.credits + cur.credits, points: past.points + cur.points };
  const of = (t) => (t.credits ? t.points / t.credits : null);
  if (cur.credits) trend.push({ label: (now ? 'Sem ' + now : L('Now', 'Kini')) + (appState.currentFinal ? '' : L(' (expected)', ' (jangkaan)')), gpa: of(cur) });
  return { now, mode, past, cur, filled, trend, actual: of(appState.currentFinal ? all : past), projected: appState.currentFinal || !cur.credits ? null : of(all), actualCredits: appState.currentFinal ? all.credits : past.credits, missing: Math.max(0, now - 1 - filled) };
}

let trendChart = null;
function updateCgpa() {
  const hub = document.getElementById('cgpa-hub');
  if (!hub) return;
  const s = cgpaSummary(), $ = (id) => document.getElementById(id);
  const show = (v) => (v === null ? '–' : v.toFixed(2));
  $('cg-actual').textContent = show(s.actual);
  $('cg-actual-note').textContent = s.actual === null ? L('Fill in a result to start.', 'Isi result untuk mula.') : L(`${s.actualCredits} credit hours`, `${s.actualCredits} jam kredit`) + (s.missing ? L(` · incomplete, ${s.missing} semester(s) missing`, ` · belum lengkap, ${s.missing} semester tiada`) : '');
  $('cg-projected').textContent = show(s.projected);
  $('cg-projected-box').hidden = s.projected === null;
  $('cg-final-wrap').hidden = !s.cur.credits;

  const target = Number(appState.profile?.target || appState.targetCgpa) || 0;
  const credits = s.cur.credits || Number($('cg-plan').value) || 0;
  $('cg-plan-wrap').hidden = Boolean(s.cur.credits);
  let text = L('Enter a target CGPA.', 'Masukkan sasaran CGPA.');
  if (target && appState.currentFinal) text = s.actual === null ? text : s.actual >= target ? L('Target reached.', 'Sasaran dah dicapai.') : L(`${(target - s.actual).toFixed(2)} below your target.`, `Kurang ${(target - s.actual).toFixed(2)} daripada sasaran.`);
  else if (target && !credits) text = L('Enter this semester’s credit hours.', 'Masukkan jam kredit semester ini.');
  else if (target && s.now > 1 && !s.past.credits) text = L('Fill in your previous results first.', 'Isi result semester lepas dulu.');
  else if (target) {
    const need = (target * (s.past.credits + credits) - s.past.points) / credits;
    text = need > 4 ? L(`Not reachable this semester (needs ${need.toFixed(2)}). Spread it over later semesters.`, `Tak tercapai semester ini (perlu ${need.toFixed(2)}). Kejar dalam semester seterusnya.`)
      : need <= 0 ? L('Any result this semester keeps you above target.', 'Apa pun result semester ini, kau kekal atas sasaran.')
      : L(`You need a GPA of at least ${(Math.ceil(need * 100 - 1e-9) / 100).toFixed(2)} this semester.`, `Kau perlu GPA sekurang-kurangnya ${(Math.ceil(need * 100 - 1e-9) / 100).toFixed(2)} semester ini.`);
  }
  $('cg-need').textContent = text;

  const noChart = typeof Chart === 'undefined';
  $('cg-chart-empty').hidden = s.trend.length > 0 && !noChart;
  if (noChart) $('cg-chart-empty').textContent = L('The chart needs an internet connection.', 'Carta perlukan sambungan internet.');
  if (trendChart) { trendChart.destroy(); trendChart = null; }
  if (typeof Chart !== 'undefined' && s.trend.length) {
    const color = document.documentElement.classList.contains('dark') ? '#C9C4B5' : '#575347';
    const sets = [{ label: 'GPA', data: s.trend.map((x) => Number(x.gpa.toFixed(2))), borderColor: '#4C7A5E', backgroundColor: '#4C7A5E', pointRadius: 5, tension: 0.25 }];
    if (target) sets.push({ label: L('Target CGPA', 'Sasaran CGPA'), data: s.trend.map(() => target), borderColor: '#B4533A', borderDash: [6, 5], pointRadius: 0 });
    trendChart = new Chart($('cg-chart'), { type: 'line', data: { labels: s.trend.map((x) => x.label), datasets: sets }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { suggestedMin: 2, max: 4, ticks: { color } }, x: { ticks: { color } } }, plugins: { legend: { labels: { color } } } } });
  }
}

function buildPastInputs() {
  const box = document.getElementById('cg-past'), s = cgpaSummary();
  const field = (key, label, value, max, step) => `<label>${label}<input type="number" inputmode="decimal" data-key="${key}" min="0" max="${max}" step="${step}" value="${escapeHTML(String(value ?? ''))}"></label>`;
  document.getElementById('cg-mode-wrap').hidden = s.now < 2;
  if (!s.now) box.innerHTML = `<p class="cg-note">${L('Choose your current semester first.', 'Pilih semester semasa dulu.')}</p>`;
  else if (s.now === 1) box.innerHTML = `<p class="cg-note">${L('First semester: no previous results yet.', 'Semester pertama: belum ada result lepas.')}</p>`;
  else if (s.mode === 'total') box.innerHTML = `<div class="cg-row" data-sem="carry"><strong>${L('Up to Sem ', 'Hingga Sem ') + (s.now - 1)}</strong>${field('cgpa', 'CGPA', appState.carry?.cgpa, 4, 0.01)}${field('credits', L('Total credits', 'Jumlah kredit'), appState.carry?.credits, 300, 1)}</div>`;
  else box.innerHTML = Array.from({ length: s.now - 1 }, (_, i) => { const x = (appState.pastSems || {})[i + 1] || {}; return `<div class="cg-row" data-sem="${i + 1}"><strong>Sem ${i + 1}</strong>${field('gpa', 'GPA', x.gpa, 4, 0.01)}${field('credits', L('Credit hours', 'Jam kredit'), x.credits, 40, 1)}</div>`; }).join('');
  box.querySelectorAll('input').forEach((input) => input.addEventListener('input', () => {
    const sem = input.closest('.cg-row').dataset.sem;
    const bad = input.value !== '' && !input.checkValidity();
    input.setAttribute('aria-invalid', String(bad));
    document.getElementById('cg-error').textContent = box.querySelector('[aria-invalid="true"]') ? L('GPA must be 0 to 4, and credit hours within range. Invalid values are not counted.', 'GPA mesti 0 hingga 4, dan jam kredit dalam julat. Nilai tak sah tidak dikira.') : '';
    if (sem === 'carry') appState.carry = { ...appState.carry, [input.dataset.key]: input.value };
    else { appState.pastSems = appState.pastSems || {}; appState.pastSems[sem] = { ...appState.pastSems[sem], [input.dataset.key]: input.value }; delete appState.pastSems[sem].subjects; }
    saveUserState(); updateCgpa();
  }));
}

function initCgpaHub() {
  const hub = document.getElementById('cgpa-hub');
  if (!hub) return;
  const now = currentSem();
  hub.innerHTML = `
    <div class="cg-card cg-score">
      <div><span>${L('Actual CGPA', 'CGPA sebenar')}</span><b id="cg-actual">–</b><p id="cg-actual-note" class="cg-note"></p></div>
      <div id="cg-projected-box"><span>${L('Expected with this semester', 'Jangkaan termasuk semester ini')}</span><b id="cg-projected">–</b></div>
      <label class="cg-check" id="cg-final-wrap"><input type="checkbox" id="cg-final"> ${L('This semester’s results are out', 'Result semester ini dah keluar')}</label>
    </div>
    <div class="cg-card">
      <h3>${L('Previous results', 'Result semester lepas')}</h3>
      <label>${L('Current semester', 'Semester semasa')}<select id="cg-sem"><option value="">${L('Choose', 'Pilih')}</option>${Array.from({ length: Math.max(14, now) }, (_, i) => `<option value="${i + 1}">Sem ${i + 1}</option>`).join('')}</select></label>
      <label id="cg-mode-wrap">${L('How to fill', 'Cara isi')}<select id="cg-mode"><option value="sem">${L('Semester by semester', 'Satu per satu semester')}</option><option value="total">${L('Total CGPA so far', 'CGPA terkumpul sahaja')}</option></select></label>
      <div id="cg-past"></div><p id="cg-error" class="cg-error" role="alert"></p>
    </div>
    <div class="cg-card">
      <h3>${L('GPA trend', 'Trend GPA')}</h3>
      <div class="cg-chart"><canvas id="cg-chart" aria-label="${L('GPA by semester', 'GPA ikut semester')}"></canvas><p id="cg-chart-empty" class="cg-note">${L('Your results will appear here.', 'Result kau akan muncul di sini.')}</p></div>
      <label>${L('Target CGPA', 'Sasaran CGPA')}<input type="number" id="cg-target" min="0" max="4" step="0.01"></label>
      <label id="cg-plan-wrap">${L('Credit hours this semester', 'Jam kredit semester ini')}<input type="number" id="cg-plan" min="1" max="40"></label>
      <p id="cg-need" class="cg-need"></p>
    </div>`;
  const $ = (id) => document.getElementById(id);
  $('cg-sem').value = now || '';
  $('cg-mode').value = appState.pastMode === 'total' ? 'total' : 'sem';
  $('cg-final').checked = Boolean(appState.currentFinal);
  $('cg-target').value = appState.profile?.target || appState.targetCgpa || '';
  $('cg-plan').value = appState.planCredits || '';
  $('cg-sem').addEventListener('change', (e) => {
    if (!e.target.value) { e.target.value = currentSem() || ''; return; }
    if (appState.profile) appState.profile.semester = e.target.value; else appState.currentSem = e.target.value;
    syncSemester(); saveUserState(); window.location.reload();
  });
  $('cg-mode').addEventListener('change', (e) => { appState.pastMode = e.target.value; saveUserState(); $('cg-error').textContent = ''; buildPastInputs(); updateCgpa(); });
  $('cg-final').addEventListener('change', (e) => { appState.currentFinal = e.target.checked; saveUserState(); updateCgpa(); });
  $('cg-target').addEventListener('input', (e) => { if (!e.target.checkValidity()) return; if (appState.profile) appState.profile.target = e.target.value; else appState.targetCgpa = e.target.value; saveUserState(); updateCgpa(); });
  $('cg-plan').addEventListener('input', (e) => { appState.planCredits = e.target.value; saveUserState(); updateCgpa(); });
  buildPastInputs(); updateCgpa();
}
document.addEventListener('DOMContentLoaded', initCgpaHub);
