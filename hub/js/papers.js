/* ================= Research papers =================
 * A reading list of research papers: search, filter, open the full text, and keep a reading status, star and note.
 * The list itself is private. It is read from research-papers.json in Google Drive
 * and kept in the Papers sheet, never in this (public) repository.
 * Uses the helpers from app.js (S, esc, I, call, render, toast, openDialog, ...) and sumSafeUrl from summaries.js.
 */
S.pap = { q: '', cat: '', access: '', status: '' };
const PAP_STATUS = [['', 'To read'], ['reading', 'Reading'], ['read', 'Read']];
const PAP_ACCESS = { open: 'Free full text', closed: 'No free copy found', unknown: 'Access not checked' };
const PAP_TYPES = { journal: 'Journal article', conference: 'Conference paper', patent: 'Patent', report: 'Report', student: 'Student paper' };
const PAP_STAR = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9z"/><\/svg>';

/* ---------- Data helpers ---------- */
function papReady() { return !!(S.data && Array.isArray(S.data.papers)); }
function papById(id) { return S.data.papers.find(p => p.id === id); }
function papAccess(p) { return PAP_ACCESS[p.access] ? p.access : 'unknown'; }
function papAuthors(p, all) {
  const a = String(p.authors || '').split(';').map(x => x.trim()).filter(Boolean);
  return all || a.length < 3 ? a.join(', ') : a[0] + ' and ' + (a.length - 1) + ' others';
}
function papCategories() {
  const out = [];
  S.data.papers.forEach(p => {
    const c = out.find(x => x.id === p.category);
    if (c) c.n++; else out.push({ id: p.category, label: p.categoryLabel || p.category || 'Other', n: 1 });
  });
  return out;
}
function papFiltered() {
  const F = S.pap;
  const words = F.q.toLowerCase().split(/\s+/).filter(Boolean);
  return S.data.papers.filter(p => {
    if (F.cat && p.category !== F.cat) return false;
    if (F.access && papAccess(p) !== F.access) return false;
    if (F.status === 'starred' ? p.starred !== 'TRUE' : F.status && (p.status || 'todo') !== F.status) return false;
    const text = [p.title, p.authors, p.year, p.venue, p.doi, p.summary, p.note, p.categoryLabel].join(' ').toLowerCase();
    return words.every(w => text.includes(w));
  });
}

/* ---------- Page ---------- */
function viewPapers() {
  const head = (sub, action) => `<div class="page-head"><div><h2>Research papers<\/h2><p>${sub}<\/p><\/div>${action ? `<div class="head-actions">${action}<\/div>` : ''}<\/div>`;
  if (!papReady()) {
    return head('Find and open the papers for your project.') + `<div class="panel empty-state"><h3>One step to turn this on<\/h3>
      <p>Copy the new <code>Code.gs<\/code> from the repository into your Apps Script, deploy a new version, then reload this page. The README has the steps.<\/p><\/div>`;
  }
  const all = S.data.papers;
  if (!all.length) {
    return head('Find and open the papers for your project.') + `<div class="panel empty-state"><h3>No papers yet<\/h3>
      <p>The list comes from the file <code>research-papers.json<\/code> in your Google Drive.<\/p>
      <button class="btn primary" data-act="pap-import">${I.sync} Load papers from Drive<\/button><\/div>`;
  }
  const F = S.pap;
  const opt = (v, label, cur) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${label}<\/option>`;
  const chip = (id, label, n) => `<button class="chip ${F.cat === id ? 'active' : ''}" data-act="pap-cat" data-cat="${esc(id)}" aria-pressed="${F.cat === id}">${esc(label)}<b>${n}<\/b><\/button>`;
  const read = all.filter(p => p.status === 'read').length;
  return head(`${all.length} papers, ${all.filter(p => papAccess(p) === 'open').length} with a free full text. You have read ${read}.`,
      `<button class="btn" data-act="pap-import" title="Read research-papers.json in Drive again. Your status, stars and notes are kept.">${I.sync} Reload list<\/button>`) + `
    <div class="filters pap-filters">
      <input class="input" id="papQ" type="search" placeholder="Search title, author, year or summary" aria-label="Search papers" value="${esc(F.q)}">
      <select class="input" id="papAccess" aria-label="Full text">${opt('', 'Any access', F.access)}${Object.keys(PAP_ACCESS).map(k => opt(k, PAP_ACCESS[k], F.access)).join('')}<\/select>
      <select class="input" id="papStatus" aria-label="Reading status">${opt('', 'Any status', F.status)}${opt('todo', 'To read', F.status)}${opt('reading', 'Reading', F.status)}${opt('read', 'Read', F.status)}${opt('starred', 'Starred', F.status)}<\/select>
    <\/div>
    <div class="filters pap-cats">${chip('', 'All', all.length)}${papCategories().map(c => chip(c.id, c.label, c.n)).join('')}<\/div>
    <div id="papList" aria-live="polite">${papListHtml()}<\/div>`;
}

function papListHtml() {
  const list = papFiltered();
  if (!list.length) return `<div class="panel empty-state"><h3>No papers match<\/h3><p>Try another word, or clear the filters.<\/p><button class="btn" data-act="pap-clear">Clear filters<\/button><\/div>`;
  return `<p class="muted pap-count">${list.length} of ${S.data.papers.length} papers<\/p><div class="pap-list">${list.map(papCard).join('')}<\/div>`;
}

function papOpenButton(p, cls) {
  const free = papAccess(p) === 'open' && sumSafeUrl(p.fullTextUrl);
  const url = free || sumSafeUrl(p.url) || sumSafeUrl(p.abstractUrl);
  if (!url) return '';
  return `<a class="btn ${free ? 'primary' : ''} ${cls || ''}" href="${esc(url)}" target="_blank" rel="noopener">${free ? 'Open full text' : 'Open paper page'}<\/a>`;
}
function papStarButton(p) {
  const on = p.starred === 'TRUE';
  return `<button class="icon-btn pap-star ${on ? 'on' : ''}" data-act="pap-star" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove star' : 'Add star'}" title="${on ? 'Remove star' : 'Add star'}">${PAP_STAR}<\/button>`;
}

function papCard(p) {
  const acc = papAccess(p);
  return `<article class="panel pap-card ${p.status === 'read' ? 'is-read' : ''}">
    <div class="pap-top">
      <button class="pap-title" data-act="pap-open" data-id="${esc(p.id)}">${esc(p.title)}<\/button>
      ${papStarButton(p)}
    <\/div>
    <p class="pap-meta">${esc([papAuthors(p), p.year, p.venue].filter(Boolean).join(', '))}<\/p>
    ${p.summary ? `<p class="pap-sum">${esc(p.summary)}<\/p>` : ''}
    ${p.note ? `<p class="pap-note"><b>Note:<\/b> ${esc(p.note)}<\/p>` : ''}
    <div class="pap-foot">
      <span class="pill pap-${acc}">${PAP_ACCESS[acc]}<\/span>
      ${p.status ? `<span class="pill pap-status">${p.status === 'read' ? 'Read' : 'Reading'}<\/span>` : ''}
      <span class="pap-actions"><button class="btn small" data-act="pap-open" data-id="${esc(p.id)}">Details<\/button>${papOpenButton(p, 'small')}<\/span>
    <\/div>
  <\/article>`;
}

/* ---------- Details ---------- */
function papDialog(id) {
  const p = papById(id);
  if (!p) return;
  const row = (k, v) => v ? `<div><dt>${k}<\/dt><dd>${v}<\/dd><\/div>` : '';
  const link = (u, label) => sumSafeUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(label)}<\/a>` : '';
  const d = openDialog(`
    <div class="dlg-head"><h3 class="pap-dt">${esc(p.title)}<\/h3><button class="icon-btn" data-act="close" aria-label="Close">${I.x}<\/button><\/div>
    <div class="dlg-body">
      ${p.summary ? `<p class="pap-sum">${esc(p.summary)}<\/p>` : ''}
      <dl class="pap-dl">
        ${row('Authors', esc(papAuthors(p, true)))}
        ${row('Published', esc([p.venue, p.year].filter(Boolean).join(', ')))}
        ${row('Type', esc(PAP_TYPES[p.type] || p.type))}
        ${row('Topic', esc(p.categoryLabel))}
        ${row('Full text', esc(PAP_ACCESS[papAccess(p)] + (p.license ? ' (' + p.license + ')' : '')))}
        ${row('DOI', p.doi ? link(p.url, p.doi) || esc(p.doi) : '')}
        ${row('Abstract', link(p.abstractUrl, 'Read the abstract'))}
      <\/dl>
      <div class="field"><span>Status<\/span><div class="seg">${PAP_STATUS.map(x => `<label><input type="radio" name="papSt" value="${x[0]}" ${(p.status || '') === x[0] ? 'checked' : ''}><span>${x[1]}<\/span><\/label>`).join('')}<\/div><\/div>
      <div class="field"><span>Note<\/span><textarea class="input" id="papNote" maxlength="5000" placeholder="What is useful here for your project?">${esc(p.note)}<\/textarea><\/div>
    <\/div>
    <div class="dlg-foot">${papOpenButton(p)}<div class="right"><button class="btn" id="papSave">Save<\/button><\/div><\/div>`);
  if (document.activeElement) document.activeElement.blur(); // reading comes first: do not pop up the phone keyboard
  $('#papSave', d).onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Saving…';
    const ok = await papSet(id, { status: $('input[name=papSt]:checked', d).value, note: $('#papNote', d).value.trim() });
    if (ok) { if (btn.isConnected) closeDialog(); toast('Saved'); }
    else if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Save'; }
  };
}

/* ---------- Actions ---------- */
function papRefresh() { if (S.view === 'papers') render(); }

/** Shows the change right away, and puts the old values back if it could not be saved. */
async function papSet(id, patch) {
  const p = papById(id);
  if (!p) return false;
  const old = {};
  Object.keys(patch).forEach(k => { old[k] = p[k]; });
  Object.assign(p, patch); papRefresh();
  try {
    await call('setPaper', id, patch);
    shApi.keepData(S.data);
    return true;
  } catch (e) {
    const now = papById(id);
    if (now) Object.assign(now, old);
    papRefresh(); toast(cleanErr(e), 'error');
    return false;
  }
}

async function papImport(btn) {
  const label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Loading…';
  try {
    S.data.papers = await call('importPapers');
    shApi.keepData(S.data); papRefresh();
    toast(`${S.data.papers.length} papers loaded`);
  } catch (e) { toast(cleanErr(e), 'error'); }
  if (btn.isConnected) { btn.disabled = false; btn.innerHTML = label; }
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  switch (el.dataset.act) {
    case 'pap-open': papDialog(el.dataset.id); break;
    case 'pap-cat': S.pap.cat = el.dataset.cat; render(); break;
    case 'pap-clear': S.pap = { q: '', cat: '', access: '', status: '' }; render(); break;
    case 'pap-star': { const p = papById(el.dataset.id); if (p) papSet(p.id, { starred: p.starred === 'TRUE' ? '' : 'TRUE' }); break; }
    case 'pap-import': papImport(el); break;
  }
});
document.addEventListener('input', e => {
  const key = { papQ: 'q', papAccess: 'access', papStatus: 'status' }[e.target.id];
  if (!key) return;
  S.pap[key] = e.target.value;
  const list = document.getElementById('papList');
  if (list) list.innerHTML = papListHtml();
});

window.__shPapers = true;
