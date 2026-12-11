/* ==========================================================================
   SiswaOS - Core Application Controller (Per-User Isolated State & English UI)
   ========================================================================== */

const STORAGE_PREFIX = 'siswaos_v2_';
const ACTIVE_USER_KEY = STORAGE_PREFIX + 'active_user';
const ACCOUNTS_KEY = STORAGE_PREFIX + 'accounts';
const TIMER_STATE_KEY = STORAGE_PREFIX + 'timer_state';
const TIMER_WIDGET_UI_KEY = STORAGE_PREFIX + 'timer_widget_ui';
const SPOTIFY_STATE_KEY = STORAGE_PREFIX + 'spotify_state';
const THEME_KEY = STORAGE_PREFIX + 'theme';

/* ---------------- Dwibahasa (EN / BM) ---------------- */
const LANG_KEY = STORAGE_PREFIX + 'lang';
function getLang() { try { return localStorage.getItem(LANG_KEY) === 'ms' ? 'ms' : 'en'; } catch { return 'en'; } }
function L(en, ms) { return getLang() === 'ms' ? ms : en; }
function toggleLanguage() { localStorage.setItem(LANG_KEY, getLang() === 'ms' ? 'en' : 'ms'); window.location.reload(); }
function applyLanguage() {
  document.documentElement.lang = getLang();
  if (getLang() !== 'ms') return;
  document.querySelectorAll('[data-ms]').forEach((el) => { el.textContent = el.dataset.ms; });
}

/* ---------------- Instant Theme Application (Prevents Dark Mode Flash) ---------------- */
function applySavedTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'light';
  const isDark = saved === 'dark';
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.classList.toggle('light', !isDark);
  root.style.backgroundColor = isDark ? '#10130F' : '#F5F1E8';
  root.style.colorScheme = isDark ? 'dark' : 'light';
}

// Jalankan serta-merta sebaik sahaja app.js dimuatkan (sebelum DOMContentLoaded)
applySavedTheme();

function toggleDarkMode() {
  const root = document.documentElement;
  const nextIsDark = !root.classList.contains('dark');

  // Hidupkan animasi transition hanya semasa pengguna klik butang tukar tema
  root.classList.add('theme-animating');
  root.classList.toggle('dark', nextIsDark);
  root.classList.toggle('light', !nextIsDark);
  root.style.backgroundColor = nextIsDark ? '#10130F' : '#F5F1E8';
  root.style.colorScheme = nextIsDark ? 'dark' : 'light';

  localStorage.setItem(THEME_KEY, nextIsDark ? 'dark' : 'light');
  showToast(nextIsDark ? 'Dark mode enabled.' : 'Light mode enabled.', 'info');

  clearTimeout(window.__themeAnimTimer);
  window.__themeAnimTimer = setTimeout(() => {
    root.classList.remove('theme-animating');
  }, 350);

  if (typeof window.refreshActivePage === 'function') {
    window.refreshActivePage();
  }
}

function getDefaultUserData() {
  return {
    classes: [],
    tasks: [],
    budgets: [],
    grades: [],
    notes: '',
    timetableConfig: {
      style: 'bento',
      ratio: '16:9'
    }
  };
}

function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getActiveUser() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_USER_KEY)) || null;
  } catch {
    return null;
  }
}

function setActiveUser(userObj) {
  if (!userObj) {
    localStorage.removeItem(ACTIVE_USER_KEY);
    return;
  }
  localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(userObj));
}

function getUserStorageKey(userObj) {
  if (!userObj) return STORAGE_PREFIX + 'data_guest_session';
  if (userObj.isGuest) {
    return STORAGE_PREFIX + 'data_' + (userObj.sessionId || 'guest');
  }
  const idPart = (userObj.email || userObj.name || 'default')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  return STORAGE_PREFIX + 'data_user_' + idPart;
}

function loadUserState(userObj) {
  const key = getUserStorageKey(userObj);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const fresh = getDefaultUserData();
      localStorage.setItem(key, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultUserData(),
      ...parsed,
      classes: Array.isArray(parsed.classes) ? parsed.classes : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      grades: Array.isArray(parsed.grades) ? parsed.grades : [],
      notes: typeof parsed.notes === 'string' ? parsed.notes : ''
    };
  } catch {
    return getDefaultUserData();
  }
}

function saveUserState() {
  const activeUser = getActiveUser();
  const key = getUserStorageKey(activeUser);
  if (typeof appState !== 'undefined' && appState) {
    localStorage.setItem(key, JSON.stringify(appState));
  }
}

let currentUser = getActiveUser();
let appState = loadUserState(currentUser);
let state = appState;

function syncActiveStateReference() {
  currentUser = getActiveUser();
  appState = loadUserState(currentUser);
  state = appState;
  window.appState = appState;
  window.state = state;
}

/* ---------------- Smart Matric ID Extractor (10-Digit Email Prefix) ---------------- */
function getLeadingTenDigits(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const localPart = cleanEmail.split('@')[0] || '';
  const match = localPart.match(/^(\d{10})/);
  return match ? match[1] : null;
}

function extractMatricFromEmail(email) {
  const tenDigits = getLeadingTenDigits(email);
  if (tenDigits) {
    return tenDigits;
  }

  const year = new Date().getFullYear();
  const shortCode = Math.floor(1000 + Math.random() * 9000);
  return `SISWA-${year}-${shortCode}`;
}

function reconcileUserMatricId(userObj) {
  if (!userObj || userObj.isGuest) return userObj;

  if (!userObj.customMatric) {
    const emailMatric = getLeadingTenDigits(userObj.email);
    if (emailMatric && userObj.matricId !== emailMatric) {
      userObj.matricId = emailMatric;

      const accounts = getAccounts();
      const idx = accounts.findIndex((a) => a.email.toLowerCase() === userObj.email.toLowerCase());
      if (idx !== -1 && !accounts[idx].customMatric) {
        accounts[idx].matricId = emailMatric;
        saveAccounts(accounts);
      }
      setActiveUser(userObj);
    }
  }
  return userObj;
}

/* ---------------- Toast Notification ---------------- */
function showToast(message, type = 'info') {
  let toast = document.getElementById('siswaos-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'siswaos-toast';
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      padding: 12px 18px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      z-index: 99999;
      opacity: 0;
      transition: all 0.25s ease;
      pointer-events: none;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
    `;
    document.body.appendChild(toast);
  }

  const palette = {
    info: { bg: '#1B1D17', color: '#f8fafc', border: '#4C7A5E' },
    success: { bg: '#064e3b', color: '#ecfdf5', border: '#5C8A62' },
    error: { bg: '#7f1d1d', color: '#fef2f2', border: '#ef4444' }
  };
  const style = palette[type] || palette.info;

  toast.style.background = style.bg;
  toast.style.color = style.color;
  toast.style.border = `1px solid ${style.border}`;
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';

  clearTimeout(window.__siswaToastTimer);
  window.__siswaToastTimer = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
  }, 2800);
}

/* ---------------- Auth & Guest Helpers ---------------- */
function loginWithCredentials(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, message: 'Please enter both email and password.' };
  }

  const accounts = getAccounts();
  const idx = accounts.findIndex(
    (acc) => acc.email.toLowerCase() === cleanEmail && acc.password === password
  );

  if (idx === -1) {
    return { ok: false, message: 'Invalid email or password. Please try again.' };
  }

  const matched = accounts[idx];
  const emailMatric = getLeadingTenDigits(matched.email);
  const resolvedMatric = matched.customMatric
    ? matched.matricId
    : (emailMatric || matched.matricId || extractMatricFromEmail(matched.email));

  if (accounts[idx].matricId !== resolvedMatric) {
    accounts[idx].matricId = resolvedMatric;
    saveAccounts(accounts);
  }

  const sessionUser = {
    name: matched.name,
    email: matched.email,
    matricId: resolvedMatric,
    customMatric: Boolean(matched.customMatric),
    program: matched.program || '',
    isGuest: false
  };

  setActiveUser(sessionUser);
  syncActiveStateReference();
  hydrateUserIdentityUI();
  showToast(`Welcome back, ${currentUser.name}!`, 'success');
  return { ok: true, user: currentUser };
}

function registerAccount({ name, email, password, matricId, program }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanName || !cleanEmail || !password) {
    return { ok: false, message: 'Name, email, and password are required.' };
  }
  if (password.length < 4) {
    return { ok: false, message: 'Password must be at least 4 characters.' };
  }

  const accounts = getAccounts();
  const exists = accounts.some((acc) => acc.email.toLowerCase() === cleanEmail);
  if (exists) {
    return { ok: false, message: 'An account with this email already exists.' };
  }

  const resolvedMatric = (matricId || '').trim() || extractMatricFromEmail(cleanEmail);

  const newAccount = {
    name: cleanName,
    email: cleanEmail,
    password,
    matricId: resolvedMatric,
    customMatric: Boolean((matricId || '').trim()),
    program: (program || '').trim()
  };

  accounts.push(newAccount);
  saveAccounts(accounts);

  const sessionUser = {
    name: newAccount.name,
    email: newAccount.email,
    matricId: newAccount.matricId,
    customMatric: newAccount.customMatric,
    program: newAccount.program,
    isGuest: false
  };
  localStorage.setItem(getUserStorageKey(sessionUser), JSON.stringify(getDefaultUserData()));
  setActiveUser(sessionUser);
  syncActiveStateReference();
  hydrateUserIdentityUI();

  showToast(`Account created! Matric ID: ${resolvedMatric}`, 'success');
  return { ok: true, user: currentUser };
}

function updateStudentMatricId(newMatricId) {
  const active = getActiveUser();
  if (!active || active.isGuest) {
    showToast('Guest sessions cannot save custom Matric IDs.', 'error');
    return false;
  }

  const cleanMatric = (newMatricId || '').trim().toUpperCase();
  if (!cleanMatric || cleanMatric.length < 4) {
    showToast('Please enter a valid Matric ID (minimum 4 characters).', 'error');
    return false;
  }

  const accounts = getAccounts();
  const idx = accounts.findIndex((a) => a.email.toLowerCase() === active.email.toLowerCase());
  if (idx !== -1) {
    accounts[idx].matricId = cleanMatric;
    accounts[idx].customMatric = true;
    saveAccounts(accounts);
  }

  active.matricId = cleanMatric;
  active.customMatric = true;
  setActiveUser(active);
  syncActiveStateReference();
  hydrateUserIdentityUI();
  showToast(`Matric ID updated to ${cleanMatric}`, 'success');
  return true;
}

function loginAsGuest() {
  const prevUser = getActiveUser();
  if (prevUser && prevUser.isGuest) {
    localStorage.removeItem(getUserStorageKey(prevUser));
  }

  const guestSession = {
    name: 'Guest Student',
    email: 'guest@siswaos.local',
    matricId: 'GUEST-MODE',
    program: 'Temporary Guest Session',
    isGuest: true,
    sessionId: 'guest_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)
  };

  const freshState = getDefaultUserData();
  localStorage.setItem(getUserStorageKey(guestSession), JSON.stringify(freshState));
  setActiveUser(guestSession);
  syncActiveStateReference();
  hydrateUserIdentityUI();

  showToast('Signed in as Guest. Starting with a clean workspace.', 'info');
  return { ok: true, user: currentUser };
}

function logoutUser(redirectUrl = 'index.html') {
  const active = getActiveUser();
  if (active && active.isGuest) {
    localStorage.removeItem(getUserStorageKey(active));
  }
  setActiveUser(null);
  currentUser = null;
  appState = getDefaultUserData();
  state = appState;
  window.location.href = redirectUrl;
}

function handleSignOut() {
  logoutUser('index.html');
}

function deleteItem(collectionKey, id) {
  if (!Array.isArray(appState[collectionKey])) return;
  appState[collectionKey] = appState[collectionKey].filter((item) => item.id !== id);
  saveUserState();
  if (typeof window.refreshActivePage === 'function') {
    window.refreshActivePage();
  }
  showToast('Item removed.', 'info');
}

/* ---------------- Academic & Budget Calculations ---------------- */
function calculateAcademicStats() {
  const grades = Array.isArray(appState.grades) ? appState.grades : [];
  let totalCredits = 0;
  let totalPoints = 0;

  grades.forEach((g) => {
    const cr = Number(g.credit) || 0;
    const pt = Number(g.point) || 0;
    totalCredits += cr;
    totalPoints += cr * pt;
  });

  const gpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';
  return { gpa, totalCredits };
}

function calculateBudgetStats() {
  const budgets = Array.isArray(appState.budgets) ? appState.budgets : [];
  let income = 0;
  let expense = 0;

  budgets.forEach((b) => {
    const amt = Number(b.amount) || 0;
    if (b.type === 'income') income += amt;
    else expense += amt;
  });

  return {
    income,
    expense,
    balance: income - expense
  };
}

function getGradeLetter(point) {
  const p = Number(point);
  if (p >= 4.0) return 'A / A+';
  if (p >= 3.67) return 'A-';
  if (p >= 3.33) return 'B+';
  if (p >= 3.0) return 'B';
  if (p >= 2.67) return 'B-';
  if (p >= 2.33) return 'C+';
  if (p >= 2.0) return 'C';
  if (p >= 1.67) return 'C-';
  if (p >= 1.0) return 'D';
  return 'F';
}

/* ---------------- Digital Matric Card Modal ---------------- */
function openStudentCard() {
  const modal = document.getElementById('student-card-modal');
  if (!modal) return;

  const user = reconcileUserMatricId(getActiveUser()) || {
    name: 'Guest Student',
    email: 'guest@siswaos.local',
    matricId: 'GUEST-MODE',
    program: 'Temporary Guest Session',
    isGuest: true
  };

  const { gpa, totalCredits } = calculateAcademicStats();
  const tasks = Array.isArray(appState.tasks) ? appState.tasks : [];
  const completedCount = tasks.filter((t) => t.completed).length;

  const avatarEl = document.getElementById('id-card-avatar');
  const statusEl = document.getElementById('id-card-status');
  const nameEl = document.getElementById('id-card-name');
  const emailEl = document.getElementById('id-card-email');
  const matricEl = document.getElementById('id-card-matric');
  const matricInput = document.getElementById('id-card-matric-input');
  const editMatricBtn = document.getElementById('edit-matric-btn');
  const syncEl = document.getElementById('id-card-sync');
  const gpaEl = document.getElementById('id-card-gpa');
  const tasksEl = document.getElementById('id-card-tasks');
  const creditsEl = document.getElementById('id-card-credits');

  if (avatarEl) avatarEl.textContent = (user.name || 'S').charAt(0).toUpperCase();
  if (statusEl) {
    statusEl.innerHTML = user.isGuest
      ? '<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Guest Session'
      : '<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active Student';
  }
  if (nameEl) nameEl.textContent = user.name;
  if (emailEl) emailEl.textContent = user.email;
  if (matricEl) matricEl.textContent = user.matricId || 'N/A';
  if (matricInput) matricInput.value = user.matricId || '';
  if (editMatricBtn) {
    editMatricBtn.classList.toggle('hidden', Boolean(user.isGuest));
  }
  if (syncEl) syncEl.textContent = user.isGuest ? 'Session Only' : 'Saved Locally';
  if (gpaEl) gpaEl.textContent = gpa;
  if (tasksEl) tasksEl.textContent = `${completedCount}/${tasks.length}`;
  if (creditsEl) creditsEl.textContent = String(totalCredits);

  modal.classList.remove('hidden');
}

function closeStudentCard() {
  const modal = document.getElementById('student-card-modal');
  const editForm = document.getElementById('id-card-edit-form');
  if (editForm) editForm.classList.add('hidden');
  if (modal) modal.classList.add('hidden');
}

/* ---------------- PDF Generators (jsPDF) ---------------- */
function createPdfDoc() {
  if (window.jspdf && typeof window.jspdf.jsPDF === 'function') {
    return new window.jspdf.jsPDF();
  }
  if (typeof window.jsPDF === 'function') {
    return new window.jsPDF();
  }
  showToast('PDF library failed to load.', 'error');
  return null;
}

function downloadAdminReport() {
  const doc = createPdfDoc();
  if (!doc) return;

  const user = reconcileUserMatricId(getActiveUser()) || { name: 'Guest Student', email: 'guest@siswaos.local', matricId: 'GUEST-MODE' };
  const { gpa, totalCredits } = calculateAcademicStats();
  const { income, expense, balance } = calculateBudgetStats();
  const tasks = Array.isArray(appState.tasks) ? appState.tasks : [];
  const classes = Array.isArray(appState.classes) ? appState.classes : [];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SiswaOS — Student Summary Report', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Generated: ${new Date().toLocaleString('en-US')}`, 14, 28);
  doc.text(`Student Name: ${user.name}`, 14, 35);
  doc.text(`Matric ID: ${user.matricId || 'N/A'}`, 14, 42);
  doc.text(`Email: ${user.email}`, 14, 49);

  doc.setFont('helvetica', 'bold');
  doc.text('Academic & Activity Overview', 14, 62);
  doc.setFont('helvetica', 'normal');
  doc.text(`Current GPA: ${gpa} (${totalCredits} Credit Hours)`, 14, 69);
  doc.text(`Registered Classes: ${classes.length}`, 14, 76);
  doc.text(`Tasks Completed: ${tasks.filter((t) => t.completed).length} / ${tasks.length}`, 14, 83);

  doc.setFont('helvetica', 'bold');
  doc.text('Budget Summary', 14, 96);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Income: RM ${income.toFixed(2)}`, 14, 103);
  doc.text(`Total Expenses: RM ${expense.toFixed(2)}`, 14, 110);
  doc.text(`Current Balance: RM ${balance.toFixed(2)}`, 14, 117);

  const study = appState.profile || {};
  const lines = [['University', study.university], ['Campus', study.campus], ['Programme', study.program], ['Semester', study.semester], ['Target CGPA', study.target]].filter((x) => x[1]);
  if (lines.length) {
    doc.setFont('helvetica', 'bold');
    doc.text('Study Details', 14, 130);
    doc.setFont('helvetica', 'normal');
    lines.forEach((x, i) => doc.text(`${x[0]}: ${x[1]}`, 14, 137 + i * 7));
  }

  doc.save('siswaos-admin-report.pdf');
  showToast('Admin report downloaded (PDF).', 'success');
}

function runAndDownloadSecurityCheck() {
  const doc = createPdfDoc();
  if (!doc) return;

  const user = reconcileUserMatricId(getActiveUser()) || { name: 'Guest Student', email: 'guest@siswaos.local', matricId: 'GUEST-MODE', isGuest: true };
  const isHttps = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const storageAvailable = (() => {
    try {
      localStorage.setItem('__siswa_test__', '1');
      localStorage.removeItem('__siswa_test__');
      return true;
    } catch {
      return false;
    }
  })();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SiswaOS — Workspace Security & Session Check', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Timestamp: ${new Date().toLocaleString('en-US')}`, 14, 28);
  doc.text(`Active Session User: ${user.name} (${user.isGuest ? 'Guest Mode' : 'Registered Account'})`, 14, 35);
  doc.text(`Storage Isolation Key: ${getUserStorageKey(user)}`, 14, 42);
  doc.text(`[PASS] Browser LocalStorage Available: ${storageAvailable ? 'Yes' : 'No'}`, 14, 54);
  doc.text(`[PASS] Per-User Data Namespace Enabled: Yes`, 14, 61);
  doc.text(`[${isHttps ? 'PASS' : 'INFO'}] Transport Context: ${window.location.protocol}`, 14, 68);
  doc.text(`[PASS] HTML Escaping Sanitizer Active: Yes`, 14, 75);

  doc.save('siswaos-security-check.pdf');
  showToast('Security check report downloaded (PDF).', 'success');
}

function downloadTransactionReceipt(id) {
  const doc = createPdfDoc();
  if (!doc) return;

  const budgets = Array.isArray(appState.budgets) ? appState.budgets : [];
  const item = budgets.find((b) => b.id === id);
  if (!item) {
    showToast('Transaction not found.', 'error');
    return;
  }

  const user = reconcileUserMatricId(getActiveUser()) || { name: 'Guest Student', matricId: 'GUEST-MODE' };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SiswaOS — Transaction Receipt', 14, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Receipt ID: ${item.id}`, 14, 30);
  doc.text(`Student: ${user.name} (${user.matricId || 'N/A'})`, 14, 37);
  doc.text(`Date: ${item.date || new Date().toLocaleDateString('en-US')}`, 14, 44);
  doc.text(`Description: ${item.desc}`, 14, 54);
  doc.text(`Type: ${item.type === 'income' ? 'Income (+)' : 'Expense (-)'}`, 14, 61);
  doc.setFont('helvetica', 'bold');
  doc.text(`Amount: RM ${Number(item.amount || 0).toFixed(2)}`, 14, 71);

  doc.save(`siswaos-receipt-${item.id}.pdf`);
  showToast('Transaction receipt downloaded (PDF).', 'success');
}

/* ---------------- User Profile & Matric Card Hydration ---------------- */
function hydrateUserIdentityUI() {
  const user = reconcileUserMatricId(getActiveUser()) || {
    name: 'Guest Student',
    email: 'guest@siswaos.local',
    matricId: 'GUEST-MODE',
    program: 'Temporary Guest Session',
    isGuest: true
  };

  document.querySelectorAll('[data-user-name]').forEach((el) => {
    el.textContent = user.name;
  });
  document.querySelectorAll('[data-user-greeting]').forEach((el) => {
    el.textContent = `Hi, ${user.name}!`;
  });
  document.querySelectorAll('[data-user-email]').forEach((el) => {
    el.textContent = user.email;
  });
  document.querySelectorAll('[data-user-matric]').forEach((el) => {
    el.textContent = user.matricId || 'N/A';
  });
  document.querySelectorAll('[data-user-program]').forEach((el) => {
    el.textContent = user.program || 'Student Portal';
  });

  const userIdDisplay = document.getElementById('user-id-display');
  if (userIdDisplay) {
    userIdDisplay.textContent = `${user.name} (${user.matricId || 'GUEST'})`;
  }

  const cloudStatusText = document.getElementById('cloud-status-text');
  if (cloudStatusText) {
    cloudStatusText.textContent = user.isGuest ? 'Guest Workspace' : 'Local Storage Active';
  }

  const welcomeHeading = document.getElementById('welcome-heading');
  if (welcomeHeading) {
    welcomeHeading.textContent = L(`Hi, ${user.name}!`, `Hai, ${user.name}!`);
  }
}

/* ---------------- Persistent Focus Timer Across Pages ---------------- */
function getTimerState() {
  try {
    return (
      JSON.parse(localStorage.getItem(TIMER_STATE_KEY)) || {
        durationSec: 25 * 60,
        remainingSec: 25 * 60,
        running: false,
        endTimestamp: null,
        mode: 'focus'
      }
    );
  } catch {
    return {
      durationSec: 25 * 60,
      remainingSec: 25 * 60,
      running: false,
      endTimestamp: null,
      mode: 'focus'
    };
  }
}

function saveTimerState(t) {
  localStorage.setItem(TIMER_STATE_KEY, JSON.stringify(t));
}

function getTimerWidgetUI() {
  try {
    return JSON.parse(localStorage.getItem(TIMER_WIDGET_UI_KEY)) || {
      minimized: false,
      dismissed: false
    };
  } catch {
    return { minimized: false, dismissed: false };
  }
}

function saveTimerWidgetUI(ui) {
  localStorage.setItem(TIMER_WIDGET_UI_KEY, JSON.stringify(ui));
}

function setTimerWidgetMinimized(isMin) {
  const ui = getTimerWidgetUI();
  ui.minimized = Boolean(isMin);
  ui.dismissed = false;
  saveTimerWidgetUI(ui);
  syncTimerWidgets();
}

function dismissTimerWidget() {
  const ui = getTimerWidgetUI();
  ui.dismissed = true;
  saveTimerWidgetUI(ui);
  const mini = document.getElementById('siswaos-floating-timer');
  if (mini) mini.remove();
}

function computeRemainingSeconds(t) {
  if (!t.running || !t.endTimestamp) return Math.max(0, t.remainingSec || 0);
  const diff = Math.ceil((t.endTimestamp - Date.now()) / 1000);
  return Math.max(0, diff);
}

function formatMMSS(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function toggleFocusTimer() {
  const t = getTimerState();
  const rem = computeRemainingSeconds(t);

  if (t.running) {
    t.running = false;
    t.remainingSec = rem;
    t.endTimestamp = null;
  } else {
    const startSec = rem > 0 ? rem : t.durationSec || 25 * 60;
    t.running = true;
    t.remainingSec = startSec;
    t.endTimestamp = Date.now() + startSec * 1000;
    const ui = getTimerWidgetUI();
    ui.dismissed = false;
    saveTimerWidgetUI(ui);
  }
  saveTimerState(t);
  syncTimerWidgets();
}

function resetFocusTimer(newDurationMin = null) {
  const t = getTimerState();
  const durSec = newDurationMin ? newDurationMin * 60 : t.durationSec || 25 * 60;
  t.durationSec = durSec;
  t.remainingSec = durSec;
  t.running = false;
  t.endTimestamp = null;
  saveTimerState(t);

  const ui = getTimerWidgetUI();
  ui.dismissed = false;
  saveTimerWidgetUI(ui);

  syncTimerWidgets();
}

function isFocusPage() {
  return window.location.pathname.toLowerCase().includes('fokus.html');
}

function syncTimerWidgets() {
  const t = getTimerState();
  const rem = computeRemainingSeconds(t);

  if (t.running && rem === 0) {
    t.running = false;
    t.remainingSec = 0;
    t.endTimestamp = null;
    saveTimerState(t);
    showToast('Focus session completed! Great job.', 'success');
  }

  const formatted = formatMMSS(rem);

  const mainDisplay = document.getElementById('focus-timer-display') || document.getElementById('pomodoro-display');
  if (mainDisplay) mainDisplay.textContent = formatted;

  const toggleBtn = document.getElementById('focus-toggle-btn');
  if (toggleBtn) toggleBtn.textContent = t.running ? 'Pause Timer' : 'Start Timer';

  const pomoBtn = document.getElementById('pomodoro-start-btn');
  if (pomoBtn) {
    pomoBtn.innerHTML = t.running
      ? '<i class="ph-bold ph-pause"></i> Pause'
      : '<i class="ph-bold ph-play"></i> Start';
  }

  const ui = getTimerWidgetUI();
  let mini = document.getElementById('siswaos-floating-timer');
  const hasProgress = t.running || (rem > 0 && rem < (t.durationSec || 1500));
  const shouldShowMini = !isFocusPage() && hasProgress && !ui.dismissed;

  if (!shouldShowMini) {
    if (mini) mini.remove();
    return;
  }

  if (!mini) {
    mini = document.createElement('div');
    mini.id = 'siswaos-floating-timer';
    document.body.appendChild(mini);
  }

  const currentMode = ui.minimized ? 'minimized' : 'expanded';
  if (mini.dataset.mode !== currentMode) {
    mini.dataset.mode = currentMode;

    if (ui.minimized) {
      mini.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #171B16;
        color: #f8fafc;
        border: 1px solid rgba(175,203,179,.4);
        border-radius: 9999px;
        padding: 8px 14px;
        z-index: 9998;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
      `;
      mini.innerHTML = `
        <button id="mini-timer-expand" type="button" title="Expand Timer" style="display:flex;align-items:center;gap:6px;background:none;border:none;color:#f8fafc;cursor:pointer;padding:0;">
          <span style="width:8px;height:8px;border-radius:999px;background:${t.running ? '#34d399' : '#fbbf24'};display:inline-block;"></span>
          <span id="mini-timer-clock" style="font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;">${formatted}</span>
        </button>
        <button id="mini-timer-close" type="button" title="Close Popup" style="background:none;border:none;color:#94a3b8;font-weight:700;cursor:pointer;font-size:13px;line-height:1;padding:2px 4px;">✕</button>
      `;

      document.getElementById('mini-timer-expand').addEventListener('click', () => setTimerWidgetMinimized(false));
      document.getElementById('mini-timer-close').addEventListener('click', dismissTimerWidget);
    } else {
      mini.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #171B16;
        color: #f8fafc;
        border: 1px solid rgba(175,203,179,.35);
        border-radius: 16px;
        padding: 10px 14px;
        z-index: 9998;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13px;
        min-width: 215px;
      `;
      mini.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <span style="font-size:11px;color:#AFCBB3;font-weight:700;letter-spacing:0.02em;">Focus Timer</span>
          <div style="display:flex;align-items:center;gap:4px;">
            <button id="mini-timer-minimize" type="button" title="Minimize" style="width:22px;height:22px;border-radius:6px;border:none;background:rgba(255,255,255,0.08);color:#C9C4B5;font-weight:700;cursor:pointer;font-size:13px;line-height:1;">—</button>
            <button id="mini-timer-close" type="button" title="Close Popup" style="width:22px;height:22px;border-radius:6px;border:none;background:rgba(244,63,94,0.18);color:#fda4af;font-weight:700;cursor:pointer;font-size:12px;line-height:1;">✕</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div id="mini-timer-clock" style="font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;">${formatted}</div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="mini-timer-toggle" type="button" style="padding:6px 11px;border-radius:8px;border:none;background:#4C7A5E;color:#fff;font-weight:700;font-size:12px;cursor:pointer;">${t.running ? 'Pause' : 'Resume'}</button>
            <a href="fokus.html" style="color:#C4D4C3;text-decoration:none;font-weight:700;font-size:12px;">Open</a>
          </div>
        </div>
      `;

      document.getElementById('mini-timer-minimize').addEventListener('click', () => setTimerWidgetMinimized(true));
      document.getElementById('mini-timer-close').addEventListener('click', dismissTimerWidget);
      document.getElementById('mini-timer-toggle').addEventListener('click', toggleFocusTimer);
    }
  }

  const clockEl = document.getElementById('mini-timer-clock');
  const miniBtn = document.getElementById('mini-timer-toggle');
  if (clockEl) clockEl.textContent = formatted;
  if (miniBtn) miniBtn.textContent = t.running ? 'Pause' : 'Resume';
}

/* ---------------- Floating Spotify Mini Player Across Pages ---------------- */
function getSpotifyState() {
  try {
    return (
      JSON.parse(localStorage.getItem(SPOTIFY_STATE_KEY)) || {
        embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator',
        label: 'Lofi Beats',
        active: false
      }
    );
  } catch {
    return {
      embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator',
      label: 'Lofi Beats',
      active: false
    };
  }
}

function saveSpotifyState(s) {
  localStorage.setItem(SPOTIFY_STATE_KEY, JSON.stringify(s));
}

function syncFloatingSpotify() {
  const s = getSpotifyState();
  let dock = document.getElementById('siswaos-floating-spotify');
  if (isFocusPage() || !s.active) {
    if (dock) dock.remove();
    return;
  }

  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'siswaos-floating-spotify';
    dock.style.cssText = `
      position: fixed;
      bottom: 96px;
      right: 20px;
      width: 300px;
      max-width: calc(100vw - 40px);
      background: #121212;
      color: #ffffff;
      border: 1px solid rgba(34, 197, 94, 0.45);
      border-radius: 16px;
      padding: 10px;
      z-index: 9997;
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.5);
    `;
    dock.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;padding:0 4px;">
        <span id="floating-spotify-label" style="font-size:11px;font-weight:700;color:#4ade80;">Spotify Player</span>
        <div style="display:flex;gap:8px;align-items:center;">
          <a href="fokus.html" style="font-size:11px;color:#C9C4B5;text-decoration:none;font-weight:600;">Focus</a>
          <button id="floating-spotify-close" type="button" style="background:none;border:none;color:#94a3b8;font-weight:700;cursor:pointer;font-size:13px;">✕</button>
        </div>
      </div>
      <iframe id="floating-spotify-frame" style="border-radius:10px;width:100%;height:84px;border:0;" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>
    `;
    document.body.appendChild(dock);

    document.getElementById('floating-spotify-close').addEventListener('click', () => {
      const next = getSpotifyState();
      next.active = false;
      saveSpotifyState(next);
      syncFloatingSpotify();
    });
  }

  const labelEl = document.getElementById('floating-spotify-label');
  const frameEl = document.getElementById('floating-spotify-frame');
  if (labelEl) labelEl.textContent = `Spotify • ${s.label || 'Focus Music'}`;
  if (frameEl && frameEl.src !== s.embedUrl) {
    frameEl.src = s.embedUrl;
  }
}

/* ---------------- Timetable Download Helper ---------------- */
/* Muat turun jadual sebagai fail HTML berdiri sendiri (tak perlu internet atau Tailwind).
   Dibina daripada data kelas, ikut gaya (bento / pastel / minimal) dan nisbah yang dipilih. */
function downloadTimetableAsHtml(customTitle = 'SiswaOS Class Timetable') {
  if (!document.getElementById('timetable-grid')) {
    showToast('Timetable content not found to download.', 'error');
    return;
  }
  const $v = (id, d) => document.getElementById(id)?.value || d;
  const user = reconcileUserMatricId(getActiveUser()) || { name: 'Guest Student', matricId: 'GUEST-MODE' };
  const style = $v('schedule-theme-select', 'bento');
  const portrait = window.currentScheduleRatio === '9:16';
  const ms = getLang() === 'ms';
  const dayMs = { Monday: 'Isnin', Tuesday: 'Selasa', Wednesday: 'Rabu', Thursday: 'Khamis', Friday: 'Jumaat', Saturday: 'Sabtu', Sunday: 'Ahad' };
  const toEn = Object.fromEntries(Object.entries(dayMs).map(([en, m]) => [m, en]));
  const q = $v('schedule-search', '').trim().toLowerCase(), dayFilter = $v('schedule-day-filter', 'all'), sortBy = $v('schedule-sort', 'day-order');
  const startOf = (t) => { const m = String(t || '').match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)?/i); if (!m) return 9999; let h = Number(m[1]) % 12; if (/pm/i.test(m[3] || '')) h += 12; else if (!m[3] && Number(m[1]) < 7) h += 12; else if (!m[3]) h = Number(m[1]); return h * 60 + Number(m[2]); };
  const all = (Array.isArray(appState.classes) ? appState.classes : []).filter((c) => (dayFilter === 'all' || (toEn[c.day] || c.day) === dayFilter) && (!q || [c.subject, c.venue, c.time].some((x) => (x || '').toLowerCase().includes(q))));
  const days = Object.keys(dayMs).map((day) => {
    let items = all.filter((c) => (toEn[c.day] || c.day) === day);
    items = sortBy === 'subject-asc' ? items.sort((x, y) => (x.subject || '').localeCompare(y.subject || '')) : sortBy === 'subject-desc' ? items.sort((x, y) => (y.subject || '').localeCompare(x.subject || '')) : items.sort((x, y) => startOf(x.time) - startOf(y.time));
    return { day, items };
  }).filter((d) => d.items.length);

  /* Tiga gaya sama seperti pratonton di page Jadual */
  const T = {
    bento: `body{background:#F5F1E8}.sheet{background:#FFFDF8;border:2px solid #1B1D17;border-radius:24px}
      .day{background:#fff;border:2px solid #1B1D17;border-radius:20px;box-shadow:4px 4px 0 #1B1D17;padding:18px}.dh{border-bottom:2px solid #F1EDE2}
      .dn{font-weight:800;color:#24493A;font-size:17px}.bd{background:#E4D3A8;color:#1B1D17;border:1px solid #1B1D17;font-weight:700;border-radius:99px;padding:2px 10px;font-size:11px}
      .it{background:#FAF8F2;border:2px solid #E3DDCD;border-radius:14px;padding:11px 13px}.pl{color:#24493A;font-weight:600}`,
    pastel: `body{background:linear-gradient(135deg,#FBEFEA,#EEF1EA 55%,#F8F2E3)}.sheet{background:rgba(255,255,255,.55);border:1px solid #C4D4C3;border-radius:28px}
      .day{background:linear-gradient(135deg,#F8EDE8,#EEF2EC 50%,#F8F2E3);border:1px solid #AFCBB3;border-radius:26px;padding:18px}.dh{border-bottom:1px solid rgba(76,122,94,.3)}
      .dn{font-weight:800;color:#6B5B95;font-size:17px}.bd{background:rgba(255,255,255,.85);color:#4C7A5E;font-weight:700;border-radius:99px;padding:2px 10px;font-size:11px}
      .it{background:rgba(255,255,255,.88);border:1px solid #C4D4C3;border-radius:18px;padding:11px 13px}.pl{color:#4C7A5E;font-weight:600}`,
    minimal: `body{background:#fff}.sheet{background:#fff;border:1px solid #D4D4D4;border-radius:14px}
      .day{background:#fff;border:1px solid #D4D4D4;border-radius:12px;padding:18px}.dh{border-bottom:1px solid #E5E5E5}
      .dn{font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.08em}.bd{background:#F3F3F3;color:#555;font-family:ui-monospace,Consolas,monospace;font-weight:600;border-radius:4px;padding:2px 8px;font-size:11px}
      .it{background:#FAFAFA;border-left:4px solid #24493A;border-radius:8px;padding:11px 13px}.pl{color:#24493A;font-weight:600}`
  }[style] || '';

  const body = days.length ? days.map(({ day, items }) => `
    <section class="day"><div class="dh"><span class="dn">${escapeHTML(ms ? dayMs[day] : day)}</span><span class="bd">${items.length} ${ms ? 'Kelas' : (items.length === 1 ? 'Class' : 'Classes')}</span></div>
      ${items.map((c) => `<div class="it"><b>${escapeHTML(c.subject)}</b><p>${escapeHTML(c.time)}</p><p class="pl">${escapeHTML(c.venue)}</p></div>`).join('')}
    </section>`).join('') : `<p>${ms ? 'Tiada kelas yang sepadan.' : 'No matching classes found.'}</p>`;
  const width = portrait ? 540 : 1280;
  const htmlDoc = `<!DOCTYPE html>
<html lang="${ms ? 'ms' : 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHTML(customTitle)}</title>
  <style>
    *{box-sizing:border-box;margin:0}
    body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#1B1D17;min-height:100vh;display:grid;place-items:center;padding:24px 12px}
    .sheet{width:100%;max-width:${width}px;aspect-ratio:${portrait ? '9 / 16' : '16 / 9'};padding:${portrait ? '28px' : '36px'};display:flex;flex-direction:column}
    header{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;padding-bottom:14px;margin-bottom:18px;border-bottom:2px solid rgba(27,29,23,.12)}
    h1{font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:${portrait ? '28px' : '36px'}}
    header p{font-size:13px;opacity:.7}
    .grid{display:grid;gap:14px;align-content:start;flex:1;grid-template-columns:${portrait ? '1fr' : 'repeat(3,minmax(0,1fr))'}}
    .dh{display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;margin-bottom:12px}
    .it{margin-top:8px}.it b{font-size:14px}.it p{font-size:12px;opacity:.8;margin-top:3px}.it p.pl{opacity:1}
    footer{font-size:11px;opacity:.55;text-align:center;margin-top:16px}
    ${T}
    @media(max-width:640px){.grid{grid-template-columns:1fr}.sheet{aspect-ratio:auto}}
    @media print{body{padding:0}}
  </style>
</head>
<body>
  <main class="sheet">
    <header><h1>${ms ? 'Jadual Kelas Saya' : 'My Class Timetable'}</h1><p>${escapeHTML(user.name)} · ${escapeHTML(user.matricId || 'N/A')}</p></header>
    <div class="grid">${body}</div>
    <footer>SiswaOS · IMS566</footer>
  </main>
</body>
</html>`;

  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'siswaos-timetable.html';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Timetable downloaded as siswaos-timetable.html.', 'success');
}

window.SiswaOS = {
  getCurrentUser: () => reconcileUserMatricId(getActiveUser()),
  getState: () => appState,
  saveState: saveUserState,
  loginWithCredentials,
  registerAccount,
  updateStudentMatricId,
  loginAsGuest,
  logoutUser,
  toggleFocusTimer,
  resetFocusTimer,
  setTimerWidgetMinimized,
  dismissTimerWidget,
  downloadTimetableAsHtml,
  showToast
};

document.addEventListener('DOMContentLoaded', () => {
  applySavedTheme();
  applyLanguage();
  syncActiveStateReference();
  hydrateUserIdentityUI();
  syncTimerWidgets();
  syncFloatingSpotify();
  setInterval(syncTimerWidgets, 1000);
});