/* ==========================================================================
   SiswaOS - Data contoh untuk akaun demo (student@uitm.edu.my)
   Diisi sekali sahaja, dan hanya jika akaun demo masih kosong.
   Akaun lain dan mod tetamu tidak disentuh. Semua data di sini rekaan.
   ========================================================================== */
(function seedDemoData() {
  // Result semester lepas (rekaan) untuk akaun demo, termasuk yang sudah diisi data contoh lama
  const addPast = () => { appState.pastSems = { 1: { gpa: '3.20', credits: '18' }, 2: { gpa: '3.35', credits: '17' }, 3: { gpa: '3.28', credits: '19' }, 4: { gpa: '3.48', credits: '18' } }; appState.gradeSem = 5; if (appState.profile && appState.profile.target === '3.50') appState.profile.target = '3.35'; };
  const user = getActiveUser();
  if (!user || user.isGuest || user.email !== 'student@uitm.edu.my') return;
  if (appState.demoSeeded && !appState.pastSems && String(appState.profile?.semester) === '5') { addPast(); saveUserState(); }
  const empty = ['tasks', 'classes', 'grades', 'budgets'].every((k) => !(appState[k] || []).length);
  if (appState.demoSeeded || !empty) return;

  // Tarikh dikira dari hari ini supaya demo sentiasa nampak "hidup"
  const dayFromNow = (n) => {
    const d = new Date(); d.setDate(d.getDate() + n);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const rows = (prefix, list) => list.map((x, i) => ({ id: `demo_${prefix}_${i}`, ...x }));

  appState.tasks = rows('tsk', [
    { title: 'IMS566 Individual Project', type: 'Project', due: dayFromNow(3), completed: false },
    { title: 'Database Quiz 2', type: 'Exam / Quiz', due: dayFromNow(9), completed: false },
    { title: 'Group Presentation', type: 'Presentation', due: dayFromNow(11), completed: false },
    { title: 'Reflective Journal', type: 'Assignment', due: dayFromNow(18), completed: false },
    { title: 'Proposal Draft', type: 'Assignment', due: dayFromNow(-6), completed: true },
    { title: 'Lab Exercise 4', type: 'Assignment', due: dayFromNow(-13), completed: true }
  ]);
  appState.classes = rows('cls', [
    { subject: 'IMS566', day: 'Monday', time: '08:00 - 10:00 AM', venue: 'Computer Lab 2' },
    { subject: 'IMS560', day: 'Tuesday', time: '10:00 - 12:00 PM', venue: 'Lecture Hall 1' },
    { subject: 'IMS564', day: 'Wednesday', time: '02:00 - 04:00 PM', venue: 'Online' },
    { subject: 'IMS555', day: 'Thursday', time: '09:00 - 11:00 AM', venue: 'Room 3.4' }
  ]);
  appState.grades = rows('grd', [
    { subject: 'IMS501', credit: 3, point: 4.0 },
    { subject: 'IMS502', credit: 3, point: 3.67 },
    { subject: 'IMS503', credit: 3, point: 3.33 },
    { subject: 'IMS504', credit: 2, point: 3.0 }
  ]);
  appState.budgets = rows('bdg', [
    { desc: 'PTPTN Allowance', type: 'income', amount: 750, date: dayFromNow(-20) },
    { desc: 'Hostel Fee', type: 'expense', amount: 250, date: dayFromNow(-18) },
    { desc: 'Groceries', type: 'expense', amount: 68.5, date: dayFromNow(-6) },
    { desc: 'Chicken Rice', type: 'expense', amount: 7.5, date: dayFromNow(-2) },
    { desc: 'Printing', type: 'expense', amount: 12, date: dayFromNow(-1) }
  ]);
  appState.notes = 'Sample note: revise responsive layout and Chart.js before the project demo.';

  // Kalendar UiTM Kumpulan B yang sedang berjalan (atau yang terakhir)
  const calendar = UITM_CALENDARS.B.find((c) => addDays(dayDate(c.end), 1) > new Date()) || UITM_CALENDARS.B[UITM_CALENDARS.B.length - 1];
  appState.semesterStart = calendar.start;
  appState.semesterWeeks = calendar.weeks;
  appState.semesterBreaks = calendar.breaks;
  appState.semesterSource = 'uitm:' + calendar.id;
  appState.profile = { university: 'Universiti Teknologi MARA (UiTM)', campus: 'Puncak Perdana', program: 'Bachelor of Information Management', semester: '5', target: '3.35' };
  addPast();
  appState.demoSeeded = true;
  saveUserState();
})();
