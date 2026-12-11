/* ==========================================================================
   SiswaOS - Navigasi "Dynamic Island"
   1) Buka/tutup menu (klik, hover pada skrin tetikus, Esc, klik di luar)
   2) Papar status ringkas yang dikemas kini setiap saat
   ========================================================================== */

(function () {
  // --- Buka dan tutup menu ---
  const root = document.getElementById('island'), btn = document.getElementById('isl-toggle');
  const set = (open) => { root.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
  const canHover = window.matchMedia('(hover: hover)').matches;
  let t; // pemasa kecil supaya menu tak berkelip bila tetikus lalu
  btn.addEventListener('click', () => set(!root.classList.contains('open')));
  if (canHover) {
    root.addEventListener('mouseenter', () => { clearTimeout(t); t = setTimeout(() => set(true), 120); });
    root.addEventListener('mouseleave', () => { clearTimeout(t); t = setTimeout(() => set(false), 350); });
  }
  document.addEventListener('click', (e) => { if (!root.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });

  // Status hidup: timer > deadline paling dekat > kelas hari ini
  function status() {
    const el = document.getElementById('isl-status'), text = document.getElementById('isl-status-text');
    const data = loadUserState(getActiveUser()), timer = getTimerState(), left = computeRemainingSeconds(timer);
    let label = L('All clear', 'Semua selesai'), href = 'dashboard.html', tone = 'ok';
    const next = data.tasks.filter((x) => !x.completed && x.due).sort((a, b) => a.due.localeCompare(b.due))[0];
    const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const classes = data.classes.filter((c) => c.day === day).length;
    if (timer.running && left > 0) { label = L('Timer ', 'Pemasa ') + formatMMSS(left); href = 'fokus.html'; tone = 'live'; }
    else if (next) {
      const now = new Date(); now.setHours(0, 0, 0, 0);
      const d = Math.round((new Date(next.due + 'T00:00:00') - now) / 86400000);
      const when = d < 0 ? L('overdue', 'lewat') : d === 0 ? L('due today', 'hari ini') : d === 1 ? L('due tomorrow', 'esok') : L('in ' + d + ' days', d + ' hari lagi');
      label = next.title + ' · ' + when; href = 'tugasan.html'; tone = d <= 2 ? 'urgent' : 'ok';
    } else if (classes) { label = L(classes + (classes === 1 ? ' class today' : ' classes today'), classes + ' kelas hari ini'); href = 'jadual.html'; }
    text.textContent = label; el.href = href; el.dataset.tone = tone;
  }
  document.addEventListener('DOMContentLoaded', () => { status(); setInterval(status, 1000); });
})();
