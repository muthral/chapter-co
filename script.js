const { SUPABASE_URL: URL_, SUPABASE_ANON_KEY: KEY } = window.CONFIG;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const headers = { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` };
let groups = [];

// nav
const toggle = $('.menu-toggle'), nav = $('.nav');
toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(nav.classList.toggle('open'))));
nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }));
$('#year').textContent = new Date().getFullYear();

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 4000); }

// circles
function state(g) {
  const ratio = g.members / g.capacity;
  if (g.members >= g.capacity) return { cls: 'is-full', label: 'Full' };
  if (ratio >= 0.75) return { cls: 'mid', label: 'Almost full' };
  return { cls: 'ok', label: 'Plenty of space' };
}
function card(g) {
  const s = state(g), pct = Math.min(100, Math.round((g.members / g.capacity) * 100));
  const src = g.cover_url || `assets/group-${g.code.toLowerCase()}.png`;
  const el = document.createElement('article');
  el.className = `card ${s.cls}`;
  el.innerHTML = `
    <div class="cover"><img src="${esc(src)}" alt="Cover of ${esc(g.book_title)}" loading="lazy"><span class="letter">Circle ${esc(g.code)}</span></div>
    <div class="body">
      ${g.category ? `<span class="cat">${esc(g.category)}</span>` : ''}
      <h3>${esc(g.book_title)}</h3>
      ${g.book_author ? `<span class="author">by ${esc(g.book_author)}</span>` : ''}
      ${g.description ? `<p class="desc">${esc(g.description)}</p>` : ''}
      <div class="meter">
        <div class="bar" role="img" aria-label="${g.members} of ${g.capacity} places taken"><i style="width:${pct}%"></i></div>
        <div class="meter-row"><span>${g.members} / ${g.capacity} readers</span><span class="status">${s.label}</span></div>
      </div>
      ${g.schedule ? `<p class="sched">${esc(g.schedule)}</p>` : '<p class="sched"></p>'}
      <button class="btn btn-primary" ${s.cls === 'is-full' ? 'disabled' : ''}>${s.cls === 'is-full' ? 'Circle full' : `Join Circle ${esc(g.code)}`}</button>
    </div>`;
  const img = el.querySelector('img');
  img.addEventListener('error', () => { // cover belum diupload → placeholder
    img.parentElement.insertAdjacentHTML('afterbegin', `<div class="ph"><span>Circle ${esc(g.code)}</span><b>${esc(g.book_title)}</b><span>${esc(g.book_author || '')}</span></div>`);
    img.remove();
  });
  el.querySelector('button').addEventListener('click', () => openDialog(g));
  return el;
}
async function loadGroups() {
  const grid = $('#group-grid');
  try {
    const r = await fetch(`${URL_}/rest/v1/groups_public?select=*&order=code.asc`, { headers });
    if (!r.ok) throw new Error();
    groups = await r.json();
    grid.replaceChildren(...(groups.length ? groups.map(card) : []));
    if (!groups.length) grid.innerHTML = '<p class="empty">No circles are open right now. Subscribe below and we’ll let you know when new ones start.</p>';
    $('#hero-count').textContent = `${groups.length} circle${groups.length === 1 ? '' : 's'} reading now`;
  } catch {
    grid.innerHTML = '<p class="empty">We couldn’t load the circles. Please refresh the page in a moment.</p>';
  }
}

// join dialog
const dlg = $('#apply-dialog'), form = $('#apply-form'), msg = $('#apply-message'), btn = $('#apply-submit');
let current = null;
function setMsg(el, text, kind) { el.textContent = text; el.className = `msg ${kind || ''}`; }
function openDialog(g) {
  current = g; form.reset(); setMsg(msg, ''); btn.disabled = false; btn.textContent = 'Join this circle';
  $('#dlg-title').textContent = `Join Circle ${g.code}`;
  $('#dlg-book').textContent = `Now reading: ${g.book_title}`;
  dlg.showModal();
}
$('.dialog-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  btn.disabled = true; btn.textContent = 'Joining…'; setMsg(msg, '');
  const f = new FormData(form);
  try {
    const r = await fetch(`${URL_}/functions/v1/apply`, { method: 'POST', headers, body: JSON.stringify({ group_id: current.id, name: f.get('name'), age: f.get('age'), email: f.get('email') }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Something went wrong.');
    setMsg(msg, d.emailed === false ? 'You’re in! We couldn’t send the email just now, so we’ll contact you shortly.' : 'You’re in! Check your inbox for the group chat link (and your spam folder, just in case).', 'ok');
    btn.textContent = 'Done ✓';
    loadGroups();
  } catch (err) {
    setMsg(msg, err.message, 'err'); btn.disabled = false; btn.textContent = 'Join this circle';
    if (/filled/.test(err.message)) loadGroups();
  }
});

// newsletter
$('#newsletter-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('#email'), out = $('#newsletter-message'), b = e.target.querySelector('button');
  if (!input.checkValidity()) { input.reportValidity(); return; }
  b.disabled = true; b.textContent = 'Subscribing…';
  try {
    const r = await fetch(`${URL_}/functions/v1/subscribe`, { method: 'POST', headers, body: JSON.stringify({ email: input.value }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    setMsg(out, 'You’re subscribed. Welcome aboard!', 'ok'); input.value = '';
  } catch (err) { setMsg(out, err.message || 'Something went wrong. Please try again.', 'err'); }
  b.disabled = false; b.textContent = 'Subscribe';
});

loadGroups();
