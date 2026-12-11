/* Kalendar akademik UiTM 2026/2027.
   Sumber: https://hea.uitm.edu.my/index.php/calendars/academic-calendar (disemak 5 Dis 2026).
   Sahkan dengan PDF rasmi. Tarikh boleh dipinda oleh UiTM. */
const b = (type, from, to) => ({ type, from, to });
const UITM_CALENDARS = {
  A: [
    { id: 'A-20264', label: 'Jun – Okt 2026 (20264)', start: '2026-06-15', weeks: 14, end: '2026-10-25',
      breaks: [b('test', '2026-08-03', '2026-08-09'), b('break', '2026-08-10', '2026-08-16'), b('revision', '2026-10-05', '2026-10-11'), b('exam', '2026-10-12', '2026-10-25')] },
    { id: 'A-20272', label: 'Nov 2026 – Mei 2027 (20272)', start: '2026-11-23', weeks: 14, end: '2027-04-11',
      breaks: [b('test', '2027-01-11', '2027-01-17'), b('break', '2027-01-18', '2027-01-24'), b('break', '2027-03-08', '2027-03-14'), b('revision', '2027-03-22', '2027-03-28'), b('exam', '2027-03-29', '2027-04-11')] }
  ],
  B: [
    { id: 'B-20264', label: 'Sep 2026 – Feb 2027 (20264)', start: '2026-09-28', weeks: 14, end: '2027-02-07',
      breaks: [b('break', '2026-12-21', '2026-12-27'), b('revision', '2027-01-11', '2027-01-17'), b('exam', '2027-01-18', '2027-02-07')] },
    { id: 'B-20272', label: 'Mac – Jul 2027 (20272)', start: '2027-03-15', weeks: 14, end: '2027-07-25',
      breaks: [b('break', '2027-05-31', '2027-06-06'), b('revision', '2027-06-28', '2027-07-04'), b('exam', '2027-07-05', '2027-07-25')] }
  ]
};
const UITM_CAMPUSES = ['Shah Alam', 'Puncak Alam', 'Puncak Perdana', 'Sungai Buloh', 'Selayang', 'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang', 'Sabah', 'Sarawak', 'Terengganu'];
const dayDate = (v) => new Date(v + 'T00:00:00');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/* Pecahkan semester kepada blok 7 hari. Cuti tidak dikira sebagai minggu kuliah. */
function buildSemester(start, weeks, breaks) {
  const blocks = [];
  if (!start) return blocks;
  const last = breaks.reduce((m, x) => (x.to > m ? x.to : m), '');
  let n = 0;
  for (let i = 0; i < 60; i += 1) {
    const from = addDays(dayDate(start), i * 7), to = addDays(from, 6), mid = addDays(from, 3);
    if (n >= weeks && (!last || from > dayDate(last))) break;
    const hit = breaks.find((x) => mid >= dayDate(x.from) && mid <= dayDate(x.to));
    if (hit) blocks.push({ type: hit.type, from, to });
    else if (n < weeks) { n += 1; blocks.push({ type: 'lecture', n, from, to }); }
    else blocks.push({ type: 'gap', from, to });
  }
  return blocks;
}

/* ---------------- Konteks minggu semester untuk setiap page ---------------- */
const shortDay = (v) => v.toLocaleDateString(L('en-GB', 'ms-MY'), { day: 'numeric', month: 'short' });
const blockName = (x) => ({ lecture: L('Week ', 'Minggu ') + x.n, break: L('Break', 'Cuti'), test: L('Mid-sem test', 'Ujian pertengahan'), revision: L('Revision week', 'Minggu ulang kaji'), exam: L('Final exam', 'Peperiksaan akhir'), gap: L('Gap week', 'Minggu kosong') })[x.type];
function semesterBlocks() { return buildSemester(appState.semesterStart || '', Number(appState.semesterWeeks) || 14, appState.semesterBreaks || []); }
function blockIndex(blocks, day) { return blocks.findIndex((x) => day >= x.from && day < addDays(x.to, 1)); }

// Jalur kecil di bawah tajuk: minggu semasa + satu nasihat ikut halaman
function weekStrip() {
  const page = location.pathname.split('/').pop().replace('.html', '');
  if (!['jadual', 'tugasan', 'cgpa', 'bajet', 'fokus'].includes(page)) return;
  const section = document.querySelector('main section');
  if (!section) return;
  let el = document.getElementById('week-strip');
  if (!el) { el = document.createElement('div'); el.id = 'week-strip'; el.className = 'week-strip no-print'; el.dataset.own = ''; section.firstElementChild.after(el); }
  const blocks = semesterBlocks();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const i = blockIndex(blocks, today);
  const days = (d) => Math.round((d - today) / 86400000);
  const open = (appState.tasks || []).filter((t) => !t.completed);
  let head = L('Semester dates not set', 'Tarikh semester belum ditetapkan'), note = L('Set them to see which week you are in.', 'Tetapkan untuk tahu kau di minggu berapa.');
  if (blocks.length && i < 0) {
    const before = today < blocks[0].from;
    head = before ? L('Semester not started', 'Semester belum bermula') : L('Semester ended', 'Semester dah tamat');
    note = before ? L(`${days(blocks[0].from)} days to go.`, `${days(blocks[0].from)} hari lagi.`) : L('Update your dates for the new session.', 'Kemas kini tarikh untuk sesi baharu.');
  } else if (i >= 0) {
    const now = blocks[i];
    head = `${blockName(now)} · ${shortDay(now.from)} – ${shortDay(now.to)}`;
    const nextOf = (types) => blocks.find((x, n) => n > i && types.includes(x.type));
    const pause = nextOf(['break', 'exam']), exam = nextOf(['exam']);
    const until = (x) => L(`${days(x.from)} days until ${blockName(x).toLowerCase()}.`, `${days(x.from)} hari lagi sebelum ${blockName(x).toLowerCase()}.`);
    note = pause ? until(pause) : L('Keep going.', 'Teruskan.');
    if (page === 'jadual' && now.type !== 'lecture') note = now.type === 'break' ? L('Break week. Enjoy the rest.', 'Minggu cuti. Rehat puas-puas.') : L('Check your timetable, this is not a normal lecture week.', 'Ini bukan minggu kuliah biasa. Semak jadual kau.');
    if (page === 'tugasan') { const n = open.filter((t) => t.due && blockIndex(blocks, dayDate(t.due)) === i).length; note = n ? L(`${n} unfinished this week.`, `${n} belum siap minggu ini.`) : L('Nothing left due this week.', 'Tiada baki tugasan minggu ini.'); }
    if (page === 'cgpa') note = now.type === 'exam' ? L('Finals are on. You got this.', 'Final tengah berjalan. Kau boleh.') : exam ? until(exam) : note;
    if (page === 'bajet' && pause) {
      const balance = (appState.budgets || []).reduce((s, x) => s + (x.type === 'income' ? 1 : -1) * (Number(x.amount) || 0), 0);
      if (balance > 0) note = L(`About RM ${(balance / days(pause.from)).toFixed(2)} a day until ${blockName(pause).toLowerCase()}.`, `Lebih kurang RM ${(balance / days(pause.from)).toFixed(2)} sehari sampai ${blockName(pause).toLowerCase()}.`);
    }
    if (page === 'fokus') { const t = open.filter((x) => x.due && dayDate(x.due) >= today).sort((a, b) => a.due.localeCompare(b.due))[0]; if (t) note = L('Next to focus on: ', 'Fokus seterusnya: ') + t.title; }
  }
  el.innerHTML = `<div><strong>${head}</strong><p>${escapeHTML(note)}</p></div>
    <div class="week-bar" aria-hidden="true">${blocks.map((x, n) => `<i class="${x.type}${n < i ? ' done' : ''}${n === i ? ' now' : ''}"></i>`).join('')}</div>
    <button type="button" class="btn">${blocks.length ? L('Edit dates', 'Ubah tarikh') : L('Set dates', 'Tetapkan tarikh')}</button>`;
  el.querySelector('button').addEventListener('click', () => window.openStudyDetails(2));
}

/* Letak tajuk minggu dalam senarai tugasan bila disusun ikut tarikh. */
function groupTasksByWeek(list, tasks, sortBy) {
  const blocks = semesterBlocks();
  if (!blocks.length || !sortBy.startsWith('due')) return;
  const cards = [...list.children];
  let last = null;
  tasks.forEach((t, n) => {
    const i = t.due ? blockIndex(blocks, dayDate(t.due)) : -1;
    const label = i < 0 ? L('Outside this semester', 'Di luar semester ini') : `${blockName(blocks[i])} · ${shortDay(blocks[i].from)} – ${shortDay(blocks[i].to)}`;
    if (label === last) return;
    last = label;
    const h = document.createElement('h3');
    h.className = 'week-head'; h.dataset.own = ''; h.textContent = label;
    if (i >= 0 && i === blockIndex(blocks, new Date())) h.textContent += L(' · this week', ' · minggu ini');
    list.insertBefore(h, cards[n]);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const save = window.saveUserState;
  window.saveUserState = (...a) => { const r = save(...a); weekStrip(); return r; };
  const remove = window.deleteItem;
  window.deleteItem = (...a) => { const r = remove(...a); weekStrip(); return r; };
  weekStrip();
});
