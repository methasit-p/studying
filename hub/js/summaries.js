/* ================= Summaries (สรุป) =================
 * Every subject and every Ramkhamhaeng course keeps its own list of summary files.
 * Add a file (it is saved to Drive) or a link (a Drive file or any https page).
 * Shown as a panel on each subject page and in the "Summaries" tab of Ramkhamhaeng Hub.
 * Uses the helpers from app.js (S, esc, I, call, render, toast, openDialog, ...).
 */
const SUM_MAX = 25 * 1024 * 1024;
S.sumUp = null;            // upload queue: { key, busy, items: [{ name, state }] }
S.ru.sumCourse = (function () { try { return localStorage.getItem('studyhub-sum-course') || ''; } catch (e) { return ''; } })();

/* ---------- Data helpers ---------- */
function sumReady() { return !!(S.data && Array.isArray(S.data.summaries)); }
function sumList(scope, ref) {
  return sumReady() ? S.data.summaries.filter(x => x.scope === scope && x.ref === ref) : [];
}
function sumKey(scope, ref) { return scope + ':' + ref; }
function sumById(id) { return sumReady() ? S.data.summaries.find(x => x.id === id) : null; }
function sumSafeUrl(u) { return /^https:\/\//i.test(String(u || '')) ? u : ''; }

function sumKind(x) {
  const m = (x.mimeType || '') + ' ' + (x.fileName || '') + ' ' + (x.kind === 'link' ? x.url : '');
  if (/pdf/i.test(m)) return 'PDF';
  if (/image\/|\.(png|jpe?g|gif|webp|heic)\b/i.test(m)) return 'Image';
  if (/word|document|\.docx?\b/i.test(m)) return 'Doc';
  if (/presentation|powerpoint|\.pptx?\b/i.test(m)) return 'Slides';
  if (/sheet|excel|\.xlsx?\b|\.csv\b/i.test(m)) return 'Sheet';
  if (/audio\/|\.(mp3|m4a|wav)\b/i.test(m)) return 'Audio';
  if (/video\/|\.(mp4|mov)\b|youtube|youtu\.be/i.test(m)) return 'Video';
  if (/text\/|\.(txt|md)\b/i.test(m)) return 'Text';
  return x.kind === 'link' ? 'Link' : 'File';
}

function sumDate(s) { const d = pd(s); return d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }

/* ---------- Panel (used on subject pages and in Ramkhamhaeng Hub) ---------- */
function summariesPanel(scope, ref, opts) {
  opts = opts || {};
  const head = `<h3>Summaries <span class="sum-th">สรุป<\/span><\/h3>`;
  if (!sumReady()) {
    return `<div class="panel sum-panel">${head}
      <p class="sub">To turn on summaries, copy the new <code>Code.gs<\/code> from the repository into your Apps Script, then deploy a new version. The README has the steps.<\/p><\/div>`;
  }
  const list = sumList(scope, ref);
  const key = sumKey(scope, ref);
  const q = S.sumUp && S.sumUp.key === key ? S.sumUp : null;
  return `<div class="panel sum-panel">
    ${head}
    <p class="sub">${esc(opts.sub || 'Your summary notes for this subject. Files you add are saved in a Summaries folder in Drive.')}<\/p>
    ${list.length ? `<ul class="sum-list">${list.map(sumItem).join('')}<\/ul>`
      : `<p class="muted sum-empty">No summaries yet. Add your first one below.<\/p>`}
    ${q ? `<ul class="upload-queue">${q.items.map(u => `<li><span>${esc(u.name)}<\/span><span class="${u.state === 'Added' ? 'ok' : u.state.indexOf('Failed') === 0 ? 'err' : ''}">${esc(u.state)}<\/span><\/li>`).join('')}<\/ul>` : ''}
    <label class="drop sum-drop" data-sum-drop="${esc(key)}"><input type="file" multiple data-sum-file="${esc(key)}">
      <strong>${I.plus} Add summary files<\/strong><br><span class="muted">Drop files here or tap to choose. PDF, pictures, Word, anything up to 25 MB.<\/span><\/label>
    <div class="link-row"><button class="btn small" data-act="sum-link" data-key="${esc(key)}">${I.link} Add a link instead<\/button><\/div>
  <\/div>`;
}

function sumItem(x) {
  const url = sumSafeUrl(x.url);
  const kind = sumKind(x);
  return `<li class="sum-item">
    <span class="sum-kind k-${esc(kind.toLowerCase())}">${esc(kind)}<\/span>
    <div class="sum-main">
      ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener" title="${esc(x.fileName || x.title)}">${esc(x.title)}<\/a>` : `<strong>${esc(x.title)}<\/strong>`}
      ${x.note ? `<div class="sum-note">${esc(x.note)}<\/div>` : ''}
      <div class="sum-meta">${esc(sumDate(x.addedAt))}${x.size ? ', ' + esc(fmtSize(+x.size)) : ''}${x.kind === 'link' ? ', link' : x.kind === 'drive' ? ', from Drive' : ''}<\/div>
    <\/div>
    <div class="sum-actions">
      <button class="icon-btn" data-act="sum-edit" data-id="${esc(x.id)}" title="Rename or add a note" aria-label="Edit summary">${I.edit}<\/button>
      <button class="icon-btn" data-act="sum-delete" data-id="${esc(x.id)}" title="Remove" aria-label="Remove summary">${I.trash}<\/button>
    <\/div>
  <\/li>`;
}

/* ---------- Ramkhamhaeng Hub tab ---------- */
function ruSummaries() {
  if (!ru().courses.length) {
    return `<div class="panel empty-state"><h3>No courses yet<\/h3>
      <p>Load the LL.B. curriculum or add your courses in the Course planner, then come back to add summaries for each course.<\/p>
      <p><button class="btn primary" data-act="ru-tab" data-tab="planner">Open the course planner<\/button><\/p><\/div>`;
  }
  let code = S.ru.sumCourse;
  if (!ru().courses.some(c => c.code === code)) code = sumPickCourse();
  const course = ru().courses.find(c => c.code === code);
  const main = course
    ? summariesPanel('ru', course.code, { sub: course.code + ' ' + course.name + '. Files you add are saved in Drive, in Study Hub > Ramkhamhaeng summaries.' })
    : `<div class="panel empty-state"><h3>Pick a course<\/h3><p>Choose a course above to see and add its summaries.<\/p><\/div>`;
  return `<div class="toc-picker">
      <label class="field" style="margin:0"><span>Course<\/span><select class="input" id="sumCourse">${sumCourseOptions(code)}<\/select><\/label>
    <\/div>
    <div class="grid-2"><div>${main}<\/div><aside>${sumOverview(code)}<\/aside><\/div>`;
}

function sumPickCourse() {
  const counts = sumCounts();
  const cur = currentTermGuess();
  const mine = cur ? ru().plan.filter(p => p.termId === cur.id).map(p => ruCourse(p.courseId)).filter(Boolean) : [];
  const pick = mine.find(c => counts[c.code]) || mine[0] || ru().courses.find(c => counts[c.code]) || null;
  return pick ? pick.code : '';
}

function sumCounts() {
  const out = {};
  if (sumReady()) S.data.summaries.forEach(x => { if (x.scope === 'ru') out[x.ref] = (out[x.ref] || 0) + 1; });
  return out;
}

function sumCourseOptions(selected) {
  const counts = sumCounts();
  const opt = c => `<option value="${esc(c.code)}" ${c.code === selected ? 'selected' : ''}>${esc(c.code + ' ' + c.name)}${counts[c.code] ? ' (' + counts[c.code] + ')' : ''}<\/option>`;
  const all = ru().courses.slice().sort((a, b) => a.code.localeCompare(b.code));
  const cur = currentTermGuess();
  const mine = cur ? ru().plan.filter(p => p.termId === cur.id).map(p => ruCourse(p.courseId)).filter(Boolean).sort((a, b) => a.code.localeCompare(b.code)) : [];
  const withSum = all.filter(c => counts[c.code] && mine.indexOf(c) < 0);
  const rest = all.filter(c => mine.indexOf(c) < 0 && !counts[c.code]);
  let html = selected ? '' : `<option value="" selected>Choose a course<\/option>`;
  if (mine.length) html += `<optgroup label="This semester, ${esc(termName(cur))}">${mine.map(opt).join('')}<\/optgroup>`;
  if (withSum.length) html += `<optgroup label="Courses with summaries">${withSum.map(opt).join('')}<\/optgroup>`;
  html += `<optgroup label="${mine.length || withSum.length ? 'All other courses' : 'All courses'}">${rest.map(opt).join('')}<\/optgroup>`;
  return html;
}

function sumOverview(selected) {
  const counts = sumCounts();
  const codes = Object.keys(counts).sort();
  return `<div class="panel"><h3>All course summaries<\/h3>
    ${codes.length ? `<p class="sub">${codes.length} course${codes.length === 1 ? '' : 's'} with summaries.<\/p>
      <ul class="sum-courses">${codes.map(code => {
        const c = ru().courses.find(x => x.code === code);
        return `<li><button class="${code === selected ? 'active' : ''}" data-act="sum-pick" data-code="${esc(code)}"><span><b>${esc(code)}<\/b> ${esc(c ? c.name : '')}<\/span><span class="toc-count">${counts[code]}<\/span><\/button><\/li>`;
      }).join('')}<\/ul>`
      : `<p class="sub">Courses get listed here once they have a summary.<\/p>`}
  <\/div>`;
}

function sumSetCourse(code) {
  S.ru.sumCourse = code;
  try { localStorage.setItem('studyhub-sum-course', code); } catch (e) { }
  render();
}

/* ---------- Actions ---------- */
function sumSplitKey(key) { const i = key.indexOf(':'); return { scope: key.slice(0, i), ref: key.slice(i + 1) }; }

async function sumUpload(key, files) {
  if (!files.length) return;
  if (S.sumUp && S.sumUp.busy) { toast('Wait for the current upload to finish.', 'error'); return; }
  const { scope, ref } = sumSplitKey(key);
  S.sumUp = { key, busy: true, items: files.map(f => ({ name: f.name, state: f.size > SUM_MAX ? 'Failed: over 25 MB' : 'Waiting' })) };
  render();
  let ok = 0;
  for (let i = 0; i < files.length; i++) {
    const item = S.sumUp.items[i];
    if (item.state !== 'Waiting') continue;
    item.state = 'Uploading…'; render();
    try {
      const data = await readBase64(files[i]);
      S.data.summaries = await call('addSummary', { scope, ref, file: { name: files[i].name, mimeType: files[i].type, data } });
      item.state = 'Added'; ok++;
    } catch (e) { item.state = 'Failed: ' + cleanErr(e); }
    render();
  }
  S.sumUp.busy = false;
  toast(ok === files.length ? `Added ${ok} summar${ok === 1 ? 'y' : 'ies'}` : `Added ${ok} of ${files.length} files`, ok === files.length ? '' : 'error');
  render();
  setTimeout(() => { if (S.sumUp && !S.sumUp.busy) { S.sumUp = null; render(); } }, 6000);
}

function sumLinkDialog(key) {
  const d = openDialog(`
    <div class="dlg-head"><h3>Add a summary link<\/h3><button class="icon-btn" data-act="close" aria-label="Close">${I.x}<\/button><\/div>
    <div class="dlg-body">
      <div class="field"><span>Link<\/span><input class="input" id="smUrl" placeholder="https://drive.google.com/file/d/... or any https link" spellcheck="false" autocomplete="off"><\/div>
      <div class="field"><span>Title<\/span><input class="input" id="smTitle" placeholder="Leave empty to use the file name"><\/div>
      <div class="field"><span>Note (optional)<\/span><input class="input" id="smNote" placeholder="e.g. chapters 1 to 3, from a friend"><\/div>
    <\/div>
    <div class="dlg-foot"><div class="right"><button class="btn" data-act="close">Cancel<\/button><button class="btn primary" id="smSave">Add summary<\/button><\/div><\/div>`);
  const { scope, ref } = sumSplitKey(key);
  $('#smSave', d).onclick = async e => {
    const url = $('#smUrl', d).value.trim();
    if (!/^https:\/\/\S+$/i.test(url)) { toast('Paste a link that starts with https://', 'error'); $('#smUrl', d).focus(); return; }
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Adding…';
    try {
      S.data.summaries = await call('addSummary', { scope, ref, link: url, title: $('#smTitle', d).value, note: $('#smNote', d).value });
      closeDialog(); render(); toast('Summary added');
    } catch (err) { toast(cleanErr(err), 'error'); if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Add summary'; } }
  };
}

function sumEditDialog(id) {
  const x = sumById(id);
  if (!x) return;
  const d = openDialog(`
    <div class="dlg-head"><h3>Edit summary<\/h3><button class="icon-btn" data-act="close" aria-label="Close">${I.x}<\/button><\/div>
    <div class="dlg-body">
      <div class="field"><span>Title<\/span><input class="input" id="smTitle" value="${esc(x.title)}"><\/div>
      <div class="field"><span>Note (optional)<\/span><input class="input" id="smNote" value="${esc(x.note)}" placeholder="e.g. chapters 1 to 3"><\/div>
      ${x.fileName ? `<small class="muted">File: ${esc(x.fileName)}<\/small>` : ''}
    <\/div>
    <div class="dlg-foot"><div class="right"><button class="btn" data-act="close">Cancel<\/button><button class="btn primary" id="smSave">Save<\/button><\/div><\/div>`);
  $('#smSave', d).onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Saving…';
    try {
      S.data.summaries = await call('updateSummary', id, { title: $('#smTitle', d).value, note: $('#smNote', d).value });
      closeDialog(); render(); toast('Summary saved');
    } catch (err) { toast(cleanErr(err), 'error'); if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Save'; } }
  };
}

async function sumDelete(id) {
  const x = sumById(id);
  if (!x) return;
  const ok = await confirmBox('Remove ' + x.title + '?', 'It is taken off this list.' + (x.kind === 'upload' ? ' The file stays in Drive unless you tick the box below.' : ' The linked file is not changed.'),
    'Remove', x.kind === 'upload' ? 'Also move the file to the Drive trash' : '');
  if (!ok) return;
  try {
    S.data.summaries = await call('deleteSummary', id, !!ok.extra);
    render(); toast(ok.extra ? 'Removed and moved to the Drive trash' : 'Summary removed');
  } catch (err) { toast(cleanErr(err), 'error'); }
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'A') return;
  switch (el.dataset.act) {
    case 'sum-link': e.preventDefault(); sumLinkDialog(el.dataset.key); break;
    case 'sum-edit': e.preventDefault(); sumEditDialog(el.dataset.id); break;
    case 'sum-delete': e.preventDefault(); sumDelete(el.dataset.id); break;
    case 'sum-pick': e.preventDefault(); sumSetCourse(el.dataset.code); break;
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'sumCourse' && el.value) sumSetCourse(el.value);
  if (el.dataset && el.dataset.sumFile && el.files && el.files.length) { const files = [...el.files]; el.value = ''; sumUpload(el.dataset.sumFile, files); }
});
document.addEventListener('dragover', e => {
  const z = e.target.closest && e.target.closest('[data-sum-drop]');
  if (z) { e.preventDefault(); z.classList.add('over'); }
});
document.addEventListener('dragleave', e => {
  const z = e.target.closest && e.target.closest('[data-sum-drop]');
  if (z && !z.contains(e.relatedTarget)) z.classList.remove('over');
});
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-sum-drop]');
  if (!z) return;
  e.preventDefault(); z.classList.remove('over');
  if (e.dataTransfer.files.length) sumUpload(z.dataset.sumDrop, [...e.dataTransfer.files]);
});

window.__shSummaries = true;
