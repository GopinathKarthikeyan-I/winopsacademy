// WinOps Academy – optional Google sign-in, progress tracking and analytics.
// Progress always works on this device (localStorage). Signing in syncs it.
const V = '13.4.0';
const CDN = `https://www.gstatic.com/firebasejs/${V}`;
const LS = 'winops-progress';
const cfg = window.WINOPS_FIREBASE || {};
const configured = cfg.apiKey && !/^PASTE/.test(cfg.apiKey) && cfg.appId && !/^PASTE/.test(cfg.appId);

// ---------- local progress ----------
function load() {
  try { const o = JSON.parse(localStorage.getItem(LS) || '{}'); return { completed: o.completed || {}, last: o.last || null }; }
  catch (e) { return { completed: {}, last: null }; }
}
function store(p) { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) {} }
let P = load();

const slugOf = (url) => { const m = String(url || '').match(/\/learn\/([\w-]+)\/?$/); return m ? m[1] : null; };
const here = slugOf(location.pathname);
const isGuide = !!document.getElementById('article') && !!here;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

// ---------- Firebase (lazy) ----------
let fb = null, user = null, authReady = false;
async function firebase() {
  if (fb || !configured) return fb;
  const [{ initializeApp }, authM, fsM] = await Promise.all([
    import(`${CDN}/firebase-app.js`), import(`${CDN}/firebase-auth.js`), import(`${CDN}/firebase-firestore.js`)
  ]);
  const app = initializeApp(cfg);
  fb = { app, A: authM, F: fsM, auth: authM.getAuth(app), db: fsM.getFirestore(app) };
  if (cfg.measurementId && !/^PASTE/.test(cfg.measurementId)) {
    import(`${CDN}/firebase-analytics.js`).then(async (an) => {
      if (await an.isSupported()) an.getAnalytics(app);
    }).catch(() => {});
  }
  return fb;
}

async function signIn() {
  const f = await firebase(); if (!f) return alert('Sign-in is not available yet.');
  const provider = new f.A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try { await f.A.signInWithPopup(f.auth, provider); }
  catch (e) {
    if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) await f.A.signInWithRedirect(f.auth, provider);
    else if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') alert('Sign-in failed: ' + (e.code || e.message));
  }
}
async function signOut() { const f = await firebase(); if (f) await f.A.signOut(f.auth); }

// ---------- remote sync ----------
async function pull() {
  const f = fb; if (!f || !user) return;
  const ref = f.F.doc(f.db, 'users', user.uid);
  let remote = { completed: {}, last: null, created: null };
  try { const s = await f.F.getDoc(ref); if (s.exists()) remote = Object.assign(remote, s.data()); } catch (e) { console.warn('progress load failed', e); return; }
  const merged = Object.assign({}, remote.completed || {});
  const newlyAdded = [];
  for (const [k, v] of Object.entries(P.completed)) { if (!merged[k]) { merged[k] = v; newlyAdded.push(k); } else merged[k] = Math.min(merged[k], v); }
  const last = [P.last, remote.last].filter(Boolean).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0] || null;
  P = { completed: merged, last }; store(P);
  await push(remote.created || null);
  for (const k of newlyAdded) bumpStat(k, 1);
  render();
}
async function push(created) {
  const f = fb; if (!f || !user) return;
  const data = { completed: P.completed, last: P.last, updated: f.F.serverTimestamp() };
  if (created !== undefined) data.created = created || f.F.serverTimestamp();
  try { await f.F.setDoc(f.F.doc(f.db, 'users', user.uid), data, { merge: true }); } catch (e) { console.warn('progress save failed', e); }
}
function bumpStat(slug, d) {
  const f = fb; if (!f || !user || !slug) return;
  f.F.setDoc(f.F.doc(f.db, 'guideStats', slug), { n: f.F.increment(d) }, { merge: true }).catch(() => {});
}

// ---------- actions ----------
function toggleDone(slug) {
  const done = !!P.completed[slug];
  if (done) delete P.completed[slug]; else P.completed[slug] = Date.now();
  store(P); render();
  if (user) { push(); bumpStat(slug, done ? -1 : 1); }
}
function recordVisit() {
  if (!isGuide) return;
  const title = (document.querySelector('.pagehead h1') || {}).textContent || document.title;
  const prev = P.last;
  P.last = { slug: here, url: location.pathname, title: title.trim().slice(0, 140), ts: Date.now() };
  store(P);
  if (user && (!prev || prev.slug !== here || Date.now() - (prev.ts || 0) > 10 * 60 * 1000)) push();
}

// ---------- UI: header ----------
const HEADER_CSS = `.acct{display:inline-flex;align-items:center}
.acct-in{display:inline-flex;align-items:center;background:transparent;color:#E8B64C;border:1.5px solid #E8B64C;border-radius:99px;padding:4px 14px;font-size:14px;font-weight:700;text-decoration:none;min-height:34px}
.acct-in:hover{background:#E8B64C;color:#0B1A2E}
.acct-me{display:inline-flex;align-items:center;gap:8px;color:#F2F5F9;text-decoration:none;font-size:14px;font-weight:600}
.acct-me img,.acct-me b{width:28px;height:28px;border-radius:50%;object-fit:cover;display:inline-flex;align-items:center;justify-content:center;background:#E8B64C;color:#0B1A2E;font-size:13px}
.acct-me:hover span{color:#E8B64C}`;
function renderHeader() {
  const nav = document.querySelector('.top .nav'); if (!nav || !configured) return;
  if (!document.getElementById('acct-css')) { const st = document.createElement('style'); st.id = 'acct-css'; st.textContent = HEADER_CSS; document.head.appendChild(st); }
  let el = document.getElementById('acct');
  if (!el) { el = document.createElement('span'); el.id = 'acct'; el.className = 'acct'; nav.appendChild(el); }
  if (!authReady) { el.innerHTML = ''; return; }
  if (user) {
    const initial = esc((user.displayName || user.email || '?').trim().charAt(0).toUpperCase());
    const pic = user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" width="26" height="26" referrerpolicy="no-referrer">` : `<b>${initial}</b>`;
    el.innerHTML = `<a class="acct-me" href="/account/" title="My progress">${pic}<span>My progress</span></a>`;
  } else {
    el.innerHTML = `<a class="acct-in" href="/account/">Sign in</a>`;
  }
}

// ---------- UI: guide page ----------
function renderGuide() {
  if (!isGuide) return;
  let box = document.getElementById('progress-box');
  if (!box) {
    box = document.createElement('div'); box.id = 'progress-box'; box.className = 'progress-box';
    const art = document.getElementById('article');
    const anchor = art.querySelector('.callout') || art.querySelector('.author');
    art.insertBefore(box, anchor);
  }
  const done = !!P.completed[here];
  const note = !configured ? 'Saved on this device.'
    : user ? 'Saved to your account.'
    : 'Saved on this device. <a href="/account/">Sign in with Google</a> to keep it on all your devices.';
  box.innerHTML = `<button type="button" class="btn ${done ? 'is-done' : ''}" id="mark-done" aria-pressed="${done}">${done ? '✓ Completed' : 'Mark as complete'}</button><p class="pb-note">${note}</p>`;
  box.querySelector('#mark-done').onclick = () => toggleDone(here);
}

// ---------- UI: guide lists (category + learn pages) ----------
function renderLists() {
  document.querySelectorAll('a.card[href*="/learn/"]').forEach((a) => {
    const s = slugOf(a.getAttribute('href')); if (!s) return;
    a.classList.toggle('is-done', !!P.completed[s]);
    let b = a.querySelector('.done-tick');
    if (P.completed[s] && !b) { b = document.createElement('span'); b.className = 'done-tick'; b.textContent = '✓ Done'; b.setAttribute('aria-label', 'Completed'); a.appendChild(b); }
    if (!P.completed[s] && b) b.remove();
  });
  const T = window.WINOPS_TRACKS || [];
  document.querySelectorAll('[data-track]').forEach((el) => {
    const t = T.find((x) => x.slug === el.dataset.track); if (!t || !t.guides.length) { el.hidden = true; return; }
    const n = t.guides.filter((g) => P.completed[g.s]).length;
    if (!n && !el.hasAttribute('data-always')) { el.hidden = true; return; }
    el.hidden = false;
    const pct = Math.round(100 * n / t.guides.length);
    el.innerHTML = `<span class="tb-bar"><span style="width:${pct}%"></span></span><span class="tb-txt">${n} of ${t.guides.length} done</span>`;
  });
}

// ---------- UI: account page ----------
const LV = { Beginner: 0, Intermediate: 1, Advanced: 2 };
function renderAccount() {
  const root = document.getElementById('account-app'); if (!root) return;
  const T = (window.WINOPS_TRACKS || []).filter((t) => t.guides.length);
  const total = T.reduce((a, t) => a + t.guides.length, 0);
  const all = T.flatMap((t) => t.guides);
  const doneN = all.filter((g) => P.completed[g.s]).length;
  const who = !configured ? `<p>Your progress is saved on this device.</p>`
    : !authReady ? `<p>Loading…</p>`
    : user ? `<div class="who"><p>Signed in as <b>${esc(user.displayName || user.email)}</b>. Your progress is saved to your account.</p><button type="button" class="btn ghost" id="out">Sign out</button></div>`
    : `<div class="who"><p>Your progress is saved on this device only. Sign in to keep it on your phone and laptop.</p><button type="button" class="btn" id="in">Sign in with Google</button>
       <p class="fine notice"><b>What we collect if you sign in:</b> your Google account ID (to recognise you), the guides you mark complete and the last guide you opened – only to show and sync your progress. Google also gives us your name, email and photo to display while you're signed in; we don't store them with your progress. You can delete your account and data at any time on this page. For people 18 and over. <a href="/privacy.html">Privacy policy</a> · <a href="/contact.html">Contact</a></p></div>`;
  const last = P.last && P.last.url ? `<div class="continue"><span class="meta">Continue where you left off</span><a href="${esc(P.last.url)}">${esc(P.last.title)}</a></div>` : '';
  const tracks = T.map((t) => {
    const n = t.guides.filter((g) => P.completed[g.s]).length, pct = Math.round(100 * n / t.guides.length);
    const next = t.guides.slice().sort((a, b) => (LV[a.l] - LV[b.l]) || (a.o - b.o)).find((g) => !P.completed[g.s]);
    return `<div class="trk"><div class="trk-h"><a href="${esc(t.url)}">${esc(t.icon)} ${esc(t.name)}</a><span>${n}/${t.guides.length}</span></div>
      <span class="tb-bar"><span style="width:${pct}%"></span></span>
      ${next ? `<p class="trk-next">Next: <a href="${esc(next.u)}">${esc(next.t)}</a></p>` : `<p class="trk-next">Track complete 🎉</p>`}</div>`;
  }).join('');
  const del = user ? `<details class="danger"><summary>Delete my account</summary><p>This permanently deletes your WinOps Academy account and saved progress. It can't be undone.</p><button type="button" class="btn danger-btn" id="del">Delete my account</button></details>`
    : `<p class="fine"><button type="button" class="linkish" id="clear">Clear progress on this device</button></p>`;
  root.innerHTML = `${who}${last}<h2>Your progress <small>${doneN} of ${total} guides</small></h2><div class="trks">${tracks}</div>${del}`;
  const q = (id) => root.querySelector('#' + id);
  if (q('in')) q('in').onclick = signIn;
  if (q('out')) q('out').onclick = signOut;
  if (q('clear')) q('clear').onclick = () => { if (confirm('Clear all progress saved on this device?')) { P = { completed: {}, last: null }; store(P); render(); } };
  if (q('del')) q('del').onclick = deleteAccount;
}
async function deleteAccount() {
  if (!confirm('Delete your account and all saved progress? This cannot be undone.')) return;
  const f = fb; if (!f || !user) return;
  const go = async () => { await f.F.deleteDoc(f.F.doc(f.db, 'users', user.uid)); await f.A.deleteUser(f.auth.currentUser); };
  try { await go(); }
  catch (e) {
    if (e && e.code === 'auth/requires-recent-login') {
      try { await f.A.reauthenticateWithPopup(f.auth.currentUser, new f.A.GoogleAuthProvider()); await go(); }
      catch (e2) { return alert('Could not delete the account: ' + (e2.code || e2.message)); }
    } else return alert('Could not delete the account: ' + (e.code || e.message));
  }
  P = { completed: {}, last: null }; store(P);
  alert('Your account and progress have been deleted.');
  render();
}

// ---------- UI: admin totals ----------
async function renderAdmin() {
  const root = document.getElementById('admin-app'); if (!root) return;
  if (!configured) { root.innerHTML = '<p>Firebase is not configured yet.</p>'; return; }
  if (!authReady) { root.innerHTML = '<p>Loading…</p>'; return; }
  if (!user) { root.innerHTML = '<button type="button" class="btn" id="in">Sign in</button>'; root.querySelector('#in').onclick = signIn; return; }
  const f = fb, F = f.F;
  root.innerHTML = '<p>Loading totals…</p>';
  try {
    const users = F.collection(f.db, 'users');
    const since = (d) => F.Timestamp.fromMillis(Date.now() - d * 864e5);
    const [all, w, m, stats] = await Promise.all([
      F.getCountFromServer(users),
      F.getCountFromServer(F.query(users, F.where('updated', '>=', since(7)))),
      F.getCountFromServer(F.query(users, F.where('updated', '>=', since(30)))),
      F.getDocs(F.collection(f.db, 'guideStats'))
    ]);
    const titles = {}; (window.WINOPS_TRACKS || []).forEach((t) => t.guides.forEach((g) => { titles[g.s] = g.t; }));
    const top = stats.docs.map((d) => ({ s: d.id, n: d.data().n || 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 20);
    root.innerHTML = `<div class="kpis"><div><b>${all.data().count}</b><span>Signed-up learners</span></div><div><b>${w.data().count}</b><span>Active, last 7 days</span></div><div><b>${m.data().count}</b><span>Active, last 30 days</span></div></div>
      <h2>Most completed guides</h2>${top.length ? `<ol class="toplist">${top.map((x) => `<li><a href="/learn/${esc(x.s)}/">${esc(titles[x.s] || x.s)}</a><span>${x.n}</span></li>`).join('')}</ol>` : '<p>No completions yet.</p>'}
      <p class="fine">Totals only – no names or emails are shown here. Visitor numbers (including people who don't sign in) are in Google Analytics.</p>`;
  } catch (e) {
    root.innerHTML = `<p>This page is only for the site owner.</p>`;
  }
}

function render() { renderHeader(); renderGuide(); renderLists(); renderAccount(); renderAdmin(); }

// ---------- start ----------
recordVisit();
render();
if (configured) {
  firebase().then((f) => {
    f.A.onAuthStateChanged(f.auth, (u) => {
      const was = user; user = u; authReady = true;
      render();
      if (u && (!was || was.uid !== u.uid)) pull();
    });
  }).catch((e) => { console.warn('Firebase failed to load', e); authReady = true; render(); });
}
