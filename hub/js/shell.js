/*
 * App shell: the parts that make Study Hub feel like an app.
 * - bottom tab bar on phones (Today, Tasks, Subjects, More) and the matching 4 groups in the side binder
 * - Subjects and More pages
 * - the floating + button and its quick "add task" sheet
 * - install support (service worker) and the offline notice
 * Loaded after app.js, before app2.js. Uses the helpers from app.js (S, $, esc, I, act, go, taskDialog...).
 */
window.__shShell = true;

/* Which of the 4 groups a page belongs to. */
const TOOL_VIEWS = ['classrooms', 'ru', 'books', 'pdf', 'papers', 'music', 'settings', 'more'];
function tabOf(view) {
  if (view === 'dashboard') return 'dashboard';
  if (view === 'tasks') return 'tasks';
  if (view === 'subject' || view === 'subjects') return 'subjects';
  return 'more';
}

const TAB_ICONS = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/><\/svg>',
  subjects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/><\/svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><\/svg>'
};

function tabButtons(cls) {
  const cur = tabOf(S.view);
  const b = (v, icon, label) => `<button class="${cls} ${cur === v ? 'active' : ''}" data-act="go" data-view="${v}" ${cur === v ? 'aria-current="page"' : ''}>${icon}<span>${label}<\/span><\/button>`;
  return b('dashboard', TAB_ICONS.today, 'Today') + b('tasks', I.list, 'Tasks') + b('subjects', TAB_ICONS.subjects, 'Subjects') + b('more', TAB_ICONS.more, 'More');
}

function renderShell() {
  const bar = document.getElementById('tabbar');
  if (bar) bar.innerHTML = S.data ? tabButtons('tb') : '';
  const fab = document.getElementById('fab');
  if (fab) fab.classList.toggle('hidden', !(S.data && S.data.subjects.length) || ['music', 'pdf', 'papers', 'books', 'ru', 'settings'].indexOf(S.view) > -1);
  const title = document.getElementById('mbTitle');
  if (title) title.textContent = S.view === 'subject' && subj(S.subjectId) ? subj(S.subjectId).name
    : ({ classrooms: 'Google Classroom', ru: 'Ramkhamhaeng Hub', books: 'Bookstore', pdf: 'PDF tools', papers: 'Research papers', music: 'Study music', settings: 'Email reminders' })[S.view] || 'Study Hub';
  const back = document.getElementById('mbBack');
  if (back) {
    const parent = S.view === 'subject' ? 'subjects' : TOOL_VIEWS.indexOf(S.view) > -1 && S.view !== 'more' ? 'more' : '';
    back.classList.toggle('hidden', !parent);
    back.dataset.view = parent;
  }
}

/* ---------- Subjects page ---------- */
function viewSubjects() {
  const head = `<div class="page-head"><div><h2>Subjects<\/h2><p>Tap a subject to see its tasks, syllabus and Drive files.<\/p><\/div>
    <div class="head-actions"><button class="btn" data-act="subject-new">${I.plus} Add subject<\/button><\/div><\/div>`;
  if (!S.data.subjects.length) return head + emptyNoSubjects();
  return head + `<div class="subj-grid">${S.data.subjects.map(s => {
    const open = S.data.tasks.filter(t => t.subjectId === s.id && isOpen(t));
    const next = open.filter(t => t.deadline).sort(byDeadline)[0];
    const late = open.filter(t => { const d = pd(t.deadline); return d && d < new Date(); }).length;
    return `<button class="subj-card" style="--c:${esc(s.color)}" data-act="go" data-view="subject" data-id="${s.id}">
      <span class="sc-name">${esc(s.name)}<\/span>
      <span class="sc-count"><b>${open.length}<\/b> open${late ? ` <em>${late} overdue<\/em>` : ''}<\/span>
      <span class="sc-next">${next ? 'Next: ' + esc(next.title) + ', ' + esc(dueInfo(next.deadline).when || '') : 'Nothing due'}<\/span>
    <\/button>`;
  }).join('')}<\/div>`;
}

/* ---------- More page ---------- */
function viewMore() {
  const item = (view, icon, label, sub) => `<button class="more-item" data-act="go" data-view="${view}"><span class="mi-ic">${icon}<\/span><span><b>${label}<\/b><small>${sub}<\/small><\/span>${I.right}<\/button>`;
  const link = (href, icon, label, sub, ext) => `<a class="more-item" href="${esc(href)}" ${ext ? 'target="_blank" rel="noopener"' : ''}><span class="mi-ic">${icon}<\/span><span><b>${label}<\/b><small>${sub}<\/small><\/span>${I.right}<\/a>`;
  return `<div class="page-head"><div><h2>More<\/h2><p>Tools and settings.<\/p><\/div><\/div>
    <div class="more-list panel">
      ${item('classrooms', I.class, 'Google Classroom', 'Matched classes and copied files')}
      ${item('ru', I.scale, 'Ramkhamhaeng Hub', 'Courses, planner and exams')}
      ${item('books', I.book, 'Bookstore', 'Your books')}
      ${item('papers', I.list, 'Research papers', 'Search, open and keep notes on papers')}
      ${item('pdf', I.pdf, 'PDF tools', 'Merge, split and more')}
      ${item('music', I.music, 'Study music', 'Playlists while you study')}
      ${item('settings', I.gear, 'Email reminders', 'When reminder emails are sent')}
    <\/div>
    <div class="more-list panel">
      ${link('../', I.home, 'Study timer', 'Time your study sessions')}
      ${link(S.data.dbUrl, I.list, 'Database sheet', 'Open the Google Sheet', true)}
      ${link(S.data.rootFolderUrl, I.folder, 'Study Hub folder', 'Open in Google Drive', true)}
      ${installItem()}
      <button class="more-item" data-act="api-disconnect"><span class="mi-ic">${I.x}<\/span><span><b>Disconnect this device<\/b><small>You will need the access key again<\/small><\/span><\/button>
    <\/div>`;
}

/* ---------- Install ---------- */
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (S.view === 'more') render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; toast('Study Hub installed'); });
function isNativeApp() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
function isStandalone() { return isNativeApp() || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function installItem() {
  if (isStandalone()) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const sub = installPrompt ? 'Add Study Hub to your home screen' : ios ? 'In Safari: Share, then Add to Home Screen' : 'Use your browser menu: Install app or Add to Home screen';
  return `<button class="more-item" data-act="install"><span class="mi-ic">${I.plus}<\/span><span><b>Install as an app<\/b><small>${sub}<\/small><\/span><\/button>`;
}

/* ---------- Quick add ---------- */
function localStamp(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function dayAt(offset, h, m) { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(h, m, 0, 0); return d; }

function quickAdd(preset) {
  preset = preset || {};
  if (!S.data.subjects.length) { subjectDialog(); return; }
  const subjectId = preset.subjectId || S.subjectId || (S.data.subjects[0] || {}).id;
  const dues = [
    ['', 'No date'],
    [localStamp(dayAt(0, 23, 59)), 'Today'],
    [localStamp(dayAt(1, 23, 59)), 'Tomorrow'],
    [localStamp(dayAt(3, 23, 59)), 'In 3 days'],
    [localStamp(dayAt(7, 23, 59)), 'Next week'],
    ['pick', 'Pick a date']
  ];
  const d = openDialog(`
    <div class="dlg-head"><h3>Add task<\/h3><button class="icon-btn" data-act="close" aria-label="Close">${I.x}<\/button><\/div>
    <div class="dlg-body qa">
      <div class="field"><span>What do you need to do?<\/span><input class="input big" id="qaTitle" placeholder="e.g. Chapter 4 worksheet" autocomplete="off" enterkeyhint="done"><\/div>
      <div class="field"><span>Subject<\/span><div class="qchips">${S.data.subjects.map(s => `<label class="qchip" style="--c:${esc(s.color)}"><input type="radio" name="qaSubj" value="${s.id}" ${s.id === subjectId ? 'checked' : ''}><span>${esc(s.name)}<\/span><\/label>`).join('')}<\/div><\/div>
      <div class="field"><span>Due<\/span><div class="qchips">${dues.map((x, i) => `<label class="qchip"><input type="radio" name="qaDue" value="${x[0]}" ${i === 2 ? 'checked' : ''}><span>${x[1]}<\/span><\/label>`).join('')}<\/div>
        <input class="input hidden" id="qaPick" type="datetime-local" style="margin-top:8px"><\/div>
      <div class="field"><span>Type<\/span><div class="seg">${TYPES.map((x, i) => `<label><input type="radio" name="qaType" value="${x}" ${i === 0 ? 'checked' : ''}><span>${x}<\/span><\/label>`).join('')}<\/div><\/div>
    <\/div>
    <div class="dlg-foot">
      <button class="btn" id="qaMore">More details<\/button>
      <div class="right"><button class="btn primary" id="qaSave">${I.plus} Add task<\/button><\/div>
    <\/div>`);
  const title = $('#qaTitle', d), pick = $('#qaPick', d);
  $$('input[name=qaDue]', d).forEach(r => r.onchange = () => { pick.classList.toggle('hidden', r.value !== 'pick' || !r.checked); if (r.value === 'pick') pick.focus(); });
  const read = () => {
    const due = $('input[name=qaDue]:checked', d).value;
    return {
      title: title.value.trim(),
      subjectId: $('input[name=qaSubj]:checked', d).value,
      type: $('input[name=qaType]:checked', d).value,
      deadline: due === 'pick' ? pick.value : due
    };
  };
  $('#qaMore', d).onclick = () => { const v = read(); closeDialog(); taskDialog(null, v); };
  const save = async e => {
    const v = read();
    if (!v.title) { toast('Type what you need to do.', 'error'); title.focus(); return; }
    try {
      await act('saveTask', [{ id: '', type: v.type, title: v.title, subjectId: v.subjectId, deadline: v.deadline, status: 'To do', priority: 'Normal', members: '', link: '', description: '', milestones: [] }], 'Task added', e && e.currentTarget);
      closeDialog();
    } catch (err) { }
  };
  $('#qaSave', d).onclick = save;
  title.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save({ currentTarget: $('#qaSave', d) }); } });
  setTimeout(() => title.focus(), 50);
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.dataset.act === 'quick-add') { e.preventDefault(); quickAdd(); }
  if (el.dataset.act === 'install') {
    e.preventDefault();
    if (installPrompt) { installPrompt.prompt(); installPrompt.userChoice.finally(() => { installPrompt = null; if (S.view === 'more') render(); }); }
    else toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'In Safari, tap Share, then Add to Home Screen.' : 'Open your browser menu and choose Install app or Add to Home screen.');
  }
});

/* Offline notice */
function showOffline() { document.body.classList.toggle('is-offline', !navigator.onLine); }
window.addEventListener('online', () => { showOffline(); toast('Back online'); });
window.addEventListener('offline', showOffline);
showOffline();

/* Service worker: lets the app be installed and open without internet. */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}

/* Links from the app icon's shortcuts: ?view=tasks or ?add=1 */
(function () {
  const q = new URLSearchParams(location.search);
  const v = q.get('view');
  if (v && ['dashboard', 'tasks', 'subjects', 'more'].indexOf(v) > -1) S.view = v;
  if (q.get('add')) S.pendingQuickAdd = true;
  if (v || q.get('add')) history.replaceState(null, '', location.pathname);
})();

/* Android app (APK): the phone's Back button moves back inside Study Hub before it closes the app. */
(function () {
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!App || !App.addListener) return;
  document.documentElement.classList.add('native-app');
  App.addListener('backButton', () => {
    const d = document.getElementById('dlg');
    if (d && d.open) { closeDialog(); return; }
    if (!S.data) { App.exitApp(); return; }
    if (S.view === 'subject') go('subjects');
    else if (TOOL_VIEWS.indexOf(S.view) > -1 && S.view !== 'more') go('more');
    else if (S.view !== 'dashboard') go('dashboard');
    else App.exitApp();
  });
})();
