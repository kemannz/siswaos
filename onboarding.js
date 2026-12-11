/* ==========================================================================
   SiswaOS - Borang butiran pengajian (dialog 3 langkah)
   Langkah 1: universiti dan kampus
   Langkah 2: program, semester, sasaran CGPA
   Langkah 3: tarikh semester, cuti dan peperiksaan (diisi automatik untuk UiTM)
   Data disimpan dalam appState (localStorage) milik pengguna semasa.
   ========================================================================== */

/* Butiran pengajian: 3 langkah, boleh dilangkau, boleh diedit */
(function () {
  const UNIS = ['Universiti Teknologi MARA (UiTM)', 'Universiti Malaya (UM)', 'Universiti Kebangsaan Malaysia (UKM)', 'Universiti Putra Malaysia (UPM)', 'Universiti Sains Malaysia (USM)', 'Universiti Teknologi Malaysia (UTM)', 'Universiti Utara Malaysia (UUM)', 'Universiti Islam Antarabangsa Malaysia (UIAM)', 'Multimedia University (MMU)'];
  const profile = () => (appState.profile || {});
  const summary = () => { const p = profile(); return [p.university, p.campus, p.program, p.semester ? 'Semester ' + p.semester : ''].filter(Boolean).join(' · '); };

  // Bina dan buka dialog. isEdit = sunting semula, firstStep = langkah permulaan
  function open(isEdit, firstStep = 0) {
    document.getElementById('onboard')?.remove();
    const p = profile(), d = document.createElement('dialog');
    d.id = 'onboard'; d.className = 'ob';
    d.innerHTML = `<form novalidate>
      <div class="ob-bar"><i></i><i></i><i></i></div>
      <fieldset><h3>${L('Where do you study?', 'Kau study kat mana?')}</h3>
        <label>${L('University', 'Universiti')}<select id="ob-uni"><option value="">${L('Choose one', 'Pilih satu')}</option>${UNIS.map((u) => `<option>${u}</option>`).join('')}<option value="other">${L('Other', 'Lain-lain')}</option></select></label>
        <label id="ob-other-wrap" hidden>${L('University name', 'Nama universiti')}<input id="ob-other" maxlength="80"></label>
        <label>${L('Campus / branch (optional)', 'Kampus / cawangan (pilihan)')}<input id="ob-campus" maxlength="60" list="ob-campuses"><datalist id="ob-campuses">${UITM_CAMPUSES.map((c) => `<option value="${c}">`).join('')}</datalist></label></fieldset>
      <fieldset hidden><h3>${L('What are you studying?', 'Program dan semester kau?')}</h3>
        <label>${L('Programme', 'Program')}<input id="ob-program" maxlength="90" placeholder="${L('e.g. Bachelor of Information Management', 'cth. Sarjana Muda Pengurusan Maklumat')}"></label>
        <label>${L('Current semester', 'Semester semasa')}<input id="ob-sem" type="number" min="1" max="20"></label>
        <label>${L('Target CGPA (optional)', 'Sasaran CGPA (pilihan)')}<input id="ob-target" type="number" min="0" max="4" step="0.01"></label></fieldset>
      <fieldset hidden><h3>${L('Your semester dates', 'Tarikh semester kau')}</h3>
        <div id="ob-uitm" class="ob-box">
          <label>${L('Level of study', 'Peringkat pengajian')}<select id="ob-level"><option value="">${L('Choose one', 'Pilih satu')}</option><option value="A">${L('Foundation / Professional', 'Asasi / Profesional')}</option><option value="B">${L('Pre-Diploma, Diploma, Degree, Postgraduate', 'Pra-Diploma, Diploma, Ijazah, Pascasiswazah')}</option></select></label>
          <label>${L('Session', 'Sesi')}<select id="ob-session"></select></label>
          <p class="ob-note" id="ob-info"></p>
        </div>
        <label>${L('Week 1 start date', 'Tarikh mula minggu 1')}<input id="ob-start" type="date"></label>
        <label>${L('Number of lecture weeks', 'Bilangan minggu kuliah')}<input id="ob-weeks" type="number" min="1" max="30"></label>
        <div id="ob-breaks" class="ob-breaks"></div>
        <button type="button" class="btn" id="ob-add">+ ${L('Add break or exam', 'Tambah cuti atau exam')}</button></fieldset>
      <p class="ob-error" role="alert"></p>
      <p class="ob-note">${L('Saved in this browser only.', 'Disimpan dalam pelayar ini sahaja.')}</p>
      <div class="ob-foot"><button type="button" class="btn" id="ob-skip">${isEdit ? L('Cancel', 'Batal') : L('Skip', 'Langkau')}</button><span></span>
        <button type="button" class="btn" id="ob-back">${L('Back', 'Kembali')}</button><button type="submit" class="btn btn-primary" id="ob-next"></button></div>
    </form>`;
    document.body.appendChild(d);
    const $ = (id) => d.querySelector('#' + id), steps = d.querySelectorAll('fieldset'), bars = d.querySelectorAll('.ob-bar i');
    // --- Isi semula borang dengan data tersimpan ---
    const known = UNIS.includes(p.university);
    $('ob-uni').value = known ? p.university : p.university ? 'other' : '';
    $('ob-other').value = known ? '' : p.university || '';
    $('ob-campus').value = p.campus || '';
    $('ob-program').value = p.program || '';
    $('ob-sem').value = p.semester || '';
    $('ob-target').value = p.target || '';
    $('ob-start').value = appState.semesterStart || '';
    $('ob-weeks').value = appState.semesterWeeks || 14;
    const other = () => { $('ob-other-wrap').hidden = $('ob-uni').value !== 'other'; };
    $('ob-uni').addEventListener('change', other); other();

    // --- Senarai cuti / ujian / peperiksaan (boleh tambah dan buang) ---
    const TYPES = { break: L('Break', 'Cuti'), test: L('Mid-sem test', 'Ujian pertengahan'), revision: L('Revision week', 'Minggu ulang kaji'), exam: L('Final exam', 'Peperiksaan akhir') };
    let source = appState.semesterSource || '';
    const addRow = (x = { type: 'break', from: '', to: '' }) => {
      const row = document.createElement('div');
      row.className = 'ob-row';
      row.innerHTML = `<select aria-label="${L('Type', 'Jenis')}">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
        <input type="date" aria-label="${L('From', 'Dari')}"><input type="date" aria-label="${L('To', 'Hingga')}">
        <button type="button" aria-label="${L('Remove', 'Buang')}">✕</button>`;
      const [from, to] = row.querySelectorAll('input');
      row.querySelector('select').value = x.type; from.value = x.from; to.value = x.to;
      row.querySelector('button').addEventListener('click', () => row.remove());
      $('ob-breaks').appendChild(row);
    };
    const readRows = () => [...$('ob-breaks').children].map((r) => { const [f, t] = r.querySelectorAll('input'); return { type: r.querySelector('select').value, from: f.value, to: t.value || f.value }; });
    (appState.semesterBreaks || []).forEach(addRow);
    $('ob-add').addEventListener('click', () => addRow());

    // --- Kalendar UiTM: peringkat -> sesi -> tarikh terisi ---
    const isUitm = () => $('ob-uni').value.includes('UiTM');
    const campusNote = () => (/kedah|kelantan|terengganu|merbok|machang|dungun|petani|bukit besi|kota bharu/i.test($('ob-campus').value)
      ? ' ' + L('Classes at your campus may start on Sunday. Please check.', 'Kelas di cawangan kau mungkin bermula hari Ahad. Sila semak.') : '');
    const info = () => { $('ob-info').textContent = source.startsWith('uitm') ? L('Filled from the UiTM HEA calendar page (checked 5 Dec 2026). Confirm with the official PDF.', 'Diisi dari laman kalendar HEA UiTM (disemak 5 Dis 2026). Sahkan dengan PDF rasmi.') + campusNote() : ''; };
    const apply = () => {
      const cal = (UITM_CALENDARS[$('ob-level').value] || []).find((c) => c.id === $('ob-session').value);
      if (!cal) return;
      $('ob-start').value = cal.start; $('ob-weeks').value = cal.weeks;
      $('ob-breaks').innerHTML = ''; cal.breaks.forEach(addRow);
      source = 'uitm:' + cal.id; info();
    };
    const sessions = () => {
      const list = UITM_CALENDARS[$('ob-level').value] || [];
      $('ob-session').innerHTML = list.map((c) => `<option value="${c.id}">${c.label}</option>`).join('');
      const now = list.find((c) => addDays(dayDate(c.end), 1) > new Date());
      if (now) $('ob-session').value = now.id;
    };
    $('ob-level').addEventListener('change', () => { sessions(); apply(); });
    $('ob-session').addEventListener('change', apply);
    if (source.startsWith('uitm:')) { $('ob-level').value = source.slice(5, 6); sessions(); $('ob-session').value = source.slice(5); }
    info();

    // --- Pergerakan antara langkah ---
    let step = firstStep;
    const show = () => {
      steps.forEach((f, i) => { f.hidden = i !== step; });
      $('ob-uitm').hidden = !isUitm();
      info();
      bars.forEach((b, i) => b.classList.toggle('on', i <= step));
      $('ob-back').hidden = step === 0;
      $('ob-next').textContent = step === 2 ? L('Save', 'Simpan') : L('Next', 'Seterusnya');
      d.querySelector('.ob-error').textContent = '';
    };
    const skip = () => { if (!isEdit) { appState.profile = { ...profile(), skipped: true }; saveUserState(); } d.close(); d.remove(); };
    $('ob-skip').addEventListener('click', skip);
    d.addEventListener('cancel', (e) => { e.preventDefault(); skip(); });
    $('ob-back').addEventListener('click', () => { step -= 1; show(); });
    // --- Semak input, kemudian simpan ---
    d.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = [...steps[step].querySelectorAll('input')].find((i) => !i.checkValidity());
      if (bad) { d.querySelector('.ob-error').textContent = L('Please check the value: ', 'Sila semak nilai: ') + bad.parentNode.firstChild.textContent; bad.focus(); return; }
      if (step < 2) { step += 1; show(); return; }
      const rows = readRows();
      if (rows.some((x) => !x.from || x.to < x.from)) { d.querySelector('.ob-error').textContent = L('Each break needs a start date, and the end cannot be earlier.', 'Setiap cuti perlu tarikh mula, dan tarikh tamat tak boleh lebih awal.'); return; }
      const uni = $('ob-uni').value === 'other' ? $('ob-other').value.trim() : $('ob-uni').value;
      appState.profile = { university: uni, campus: $('ob-campus').value.trim(), program: $('ob-program').value.trim(), semester: $('ob-sem').value, target: $('ob-target').value };
      appState.semesterStart = $('ob-start').value;
      appState.semesterWeeks = Number($('ob-weeks').value) || 14;
      appState.semesterBreaks = rows;
      appState.semesterSource = isUitm() ? source : '';
      saveUserState();
      const user = getActiveUser();
      if (user) {
        user.program = appState.profile.program;
        setActiveUser(user);
        const accounts = getAccounts(), acc = accounts.find((a) => a.email === user.email);
        if (acc && !user.isGuest) { acc.program = user.program; saveAccounts(accounts); }
      }
      window.location.reload();
    });
    show(); d.showModal();
  }

  window.openStudyDetails = (s) => open(true, s);

  // Tambah butiran pengajian dalam Kad Matrik, dan buka borang untuk akaun baharu
  document.addEventListener('DOMContentLoaded', () => {
    const box = document.querySelector('#student-card-modal .space-y-5');
    if (box) {
      const wrap = document.createElement('div');
      wrap.className = 'ob-card';
      const text = document.createElement('p'); text.id = 'id-card-study';
      text.textContent = summary() || L('No study details yet.', 'Belum ada butiran pengajian.');
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; btn.textContent = L('Edit study details', 'Edit butiran pengajian');
      btn.addEventListener('click', () => { closeStudentCard(); open(true); });
      wrap.append(text, btn); box.insertBefore(wrap, box.children[1]);
    }
    const user = getActiveUser();
    if (document.getElementById('sem-track') && user && !user.isGuest && !appState.profile) open(false);
  });
})();
