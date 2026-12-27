/* ==========================================================================
   KHARVEN v2.2 — Modulo 2/8: Supabase Cloud Sync & Schermata Account
   ========================================================================== */
'use strict';

// ---------------- V1.7.1 SUPABASE CLOUD SYNC (EMAIL + PASSWORD + RLS) ----------------
const SUPABASE_URL = 'https://oqzngaqorrzltpslmqyd.supabase.co';
const SUPABASE_PUB_KEY = 'sb_publishable_ao3Ayu3wTQGcqEzxYiMS8A_QlSIJ3_u';
const SAVE_SB_SESSION = 'kharven_sb_session';
let cloudSyncTimer = null;
let cloudStatusText = 'Non connesso';

function sbGetSession() {
  try { return JSON.parse(localStorage.getItem(SAVE_SB_SESSION) || 'null'); } catch (_) { return null; }
}
function sbSetSession(sess) {
  try {
    if (sess) localStorage.setItem(SAVE_SB_SESSION, JSON.stringify(sess));
    else localStorage.removeItem(SAVE_SB_SESSION);
  } catch (_) {}
}
function sbHeaders(token) {
  const h = {
    'Content-Type': 'application/json',
    'apikey': SUPABASE_PUB_KEY
  };
  if (token) h['Authorization'] = 'Bearer ' + token;
  return h;
}

async function sbRefreshIfNeeded() {
  const sess = sbGetSession();
  if (!sess || !sess.refresh_token) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  if (sess.expires_at && sess.expires_at > nowSec + 60) return sess;
  try {
    const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: sbHeaders(null),
      body: JSON.stringify({ refresh_token: sess.refresh_token })
    });
    if (!r.ok) { sbSetSession(null); return null; }
    const d = await r.json();
    const next = {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      user: d.user || sess.user
    };
    sbSetSession(next);
    return next;
  } catch (_) {
    return sess;
  }
}

async function sbAuthRequest(path, email, password) {
  const r = await fetch(SUPABASE_URL + path, {
    method: 'POST',
    headers: sbHeaders(null),
    body: JSON.stringify({ email: email.trim(), password })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(d.msg || d.error_description || d.error || ('Errore auth ' + r.status));
  }
  if (!d.access_token) {
    throw new Error('Account creato! Verifica email se richiesto oppure accedi.');
  }
  const sess = {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
    user: d.user
  };
  sbSetSession(sess);
  cloudStatusText = 'Connesso: ' + (sess.user && sess.user.email ? sess.user.email : 'Utente');
  return sess;
}

function buildCloudBundle() {
  let slots = {}, coll = {}, sett = {};
  try { slots = JSON.parse(localStorage.getItem(SAVE_SLOTS) || '{}'); } catch (_) {}
  try { coll = JSON.parse(localStorage.getItem(SAVE_COLL) || '{}'); } catch (_) {}
  try { sett = JSON.parse(localStorage.getItem(SAVE_SETTINGS) || '{}'); } catch (_) {}
  return {
    auto: state || (function() { try { return JSON.parse(localStorage.getItem(SAVE_AUTO) || 'null'); } catch (_) { return null; } })(),
    slots,
    coll,
    settings: sett,
    updatedAt: new Date().toISOString()
  };
}

function applyCloudBundle(bundle) {
  if (!bundle || typeof bundle !== 'object') return false;
  if (bundle.slots) try { localStorage.setItem(SAVE_SLOTS, JSON.stringify(bundle.slots)); } catch (_) {}
  if (bundle.coll) try { localStorage.setItem(SAVE_COLL, JSON.stringify(bundle.coll)); } catch (_) {}
  if (bundle.settings) try { localStorage.setItem(SAVE_SETTINGS, JSON.stringify(bundle.settings)); } catch (_) {}
  if (bundle.auto) {
    try { localStorage.setItem(SAVE_AUTO, JSON.stringify(bundle.auto)); } catch (_) {}
    state = bundle.auto;
    ensureV1State();
    enterGame();
    return true;
  }
  return false;
}

async function cloudPush(silent) {
  const sess = await sbRefreshIfNeeded();
  if (!sess || !sess.user || !sess.user.id) {
    if (!silent) toast('Accedi prima al Cloud Sync nel Menu!');
    return false;
  }
  try {
    const bundle = buildCloudBundle();
    const payload = {
      user_id: sess.user.id,
      save_data: bundle,
      updated_at: bundle.updatedAt
    };
    const r = await fetch(SUPABASE_URL + '/rest/v1/kharven_saves?on_conflict=user_id', {
      method: 'POST',
      headers: Object.assign(sbHeaders(sess.access_token), { 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      const errTxt = await r.text().catch(() => '');
      throw new Error('HTTP ' + r.status + ' ' + errTxt.slice(0, 80));
    }
    cloudStatusText = 'Sincronizzato ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    if (!silent) toast('☁ Salvataggio caricato su Cloud!');
    return true;
  } catch (e) {
    cloudStatusText = 'Errore sync: ' + (e.message || e);
    if (!silent) toast('Errore Cloud Sync: ' + (e.message || e));
    return false;
  }
}

async function cloudPull(silent) {
  const sess = await sbRefreshIfNeeded();
  if (!sess || !sess.user || !sess.user.id) {
    if (!silent) toast('Accedi prima al Cloud Sync nel Menu!');
    return null;
  }
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/kharven_saves?user_id=eq.' + encodeURIComponent(sess.user.id) + '&select=save_data,updated_at', {
      method: 'GET',
      headers: sbHeaders(sess.access_token)
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = await r.json();
    if (!rows || !rows.length || !rows[0].save_data) {
      if (!silent) toast('Nessun salvataggio trovato sul Cloud per questo account.');
      return null;
    }
    const row = rows[0];
    if (!silent) {
      applyCloudBundle(row.save_data);
      cloudStatusText = 'Scaricato da Cloud (' + new Date(row.updated_at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + ')';
      toast('☁ Salvataggio scaricato dal Cloud!');
    }
    return row;
  } catch (e) {
    cloudStatusText = 'Errore download: ' + (e.message || e);
    if (!silent) toast('Errore download Cloud: ' + (e.message || e));
    return null;
  }
}

function scheduleCloudPush() {
  if (!sbGetSession()) return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => { cloudPush(true); }, 3000);
}


// ---------------- V1.7.2 DEDICATED ACCOUNT / RECOVERY / RESET SCREEN ----------------
let recoveryAccessToken = null;

function setAccMsg(text, kind) {
  const el = $('acc-msg');
  if (!el) return;
  if (!text) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.classList.remove('hidden', 'is-err', 'is-ok');
  if (kind === 'err') el.classList.add('is-err');
  else if (kind === 'ok') el.classList.add('is-ok');
  el.textContent = text;
}

function updateTitleAccountLabel() {
  const lbl = $('title-account-lbl');
  if (!lbl) return;
  const sess = sbGetSession();
  lbl.textContent = (sess && sess.user && sess.user.email)
    ? 'Cloud: ' + sess.user.email.split('@')[0]
    : 'Account / Cloud';
}

function setAccountView(view) {
  const views = ['login', 'signup', 'recover', 'reset', 'profile'];
  views.forEach(v => {
    const el = $('acc-view-' + v);
    if (el) el.classList.toggle('hidden', v !== view);
  });
  const tabs = $('account-tabs');
  if (tabs) {
    tabs.classList.toggle('hidden', view === 'reset' || view === 'profile');
    tabs.querySelectorAll('.acc-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.accTab === view);
    });
  }
  const img = $('account-hero-img');
  const title = $('account-title');
  const sub = $('account-subtitle');
  if (view === 'recover' || view === 'reset') {
    if (img) { const src = window.KharvenMedia.find('assets/recovery_key.png'); if (src) { img.src = src; img.style.display = ''; } else { img.removeAttribute('src'); img.style.display = 'none'; } }
    if (title) title.textContent = view === 'reset' ? 'Nuova Password' : 'Recupero Password';
    if (sub) sub.textContent = view === 'reset'
      ? 'Imposta la nuova chiave d\'accesso per il tuo archivio Cloud.'
      : 'Ripristina l\'accesso al tuo profilo Kharven tramite email.';
  } else if (view === 'signup') {
    if (img) { const src = window.KharvenMedia.find('assets/account_crest.png'); if (src) { img.src = src; img.style.display = ''; } else { img.removeAttribute('src'); img.style.display = 'none'; } }
    if (title) title.textContent = 'Crea Profilo Cloud';
    if (sub) sub.textContent = 'Salva automaticamente partite, slot e galleria su PC e telefono.';
  } else if (view === 'profile') {
    if (img) { const src = window.KharvenMedia.find('assets/account_crest.png'); if (src) { img.src = src; img.style.display = ''; } else { img.removeAttribute('src'); img.style.display = 'none'; } }
    const sess = sbGetSession();
    if (title) title.textContent = 'Profilo Connesso';
    if (sub) sub.textContent = 'Sincronizzazione Cloud attiva con Supabase.';
    if ($('acc-profile-email')) $('acc-profile-email').textContent = (sess && sess.user && sess.user.email) ? sess.user.email : 'Utente';
    if ($('acc-profile-status')) $('acc-profile-status').textContent = 'Stato: ' + cloudStatusText;
  } else {
    if (img) { const src = window.KharvenMedia.find('assets/account_crest.png'); if (src) { img.src = src; img.style.display = ''; } else { img.removeAttribute('src'); img.style.display = 'none'; } }
    if (title) title.textContent = 'Accedi al Cloud';
    if (sub) sub.textContent = 'Riprendi la tua partita da qualsiasi dispositivo.';
  }
  setAccMsg('', '');
}

function openAccountScreen(preferredView) {
  const scr = $('screen-account');
  if (!scr) return;
  scr.classList.remove('hidden');
  if (preferredView) {
    setAccountView(preferredView);
  } else if (recoveryAccessToken) {
    setAccountView('reset');
  } else if (sbGetSession() && sbGetSession().user) {
    setAccountView('profile');
  } else {
    setAccountView('login');
  }
  updateTitleAccountLabel();
}

function closeAccountScreen() {
  const scr = $('screen-account');
  if (scr) scr.classList.add('hidden');
  updateTitleAccountLabel();
}

async function sbRecoverPassword(email) {
  const redirectTo = window.location.origin + window.location.pathname;
  const r = await fetch(SUPABASE_URL + '/auth/v1/recover', {
    method: 'POST',
    headers: sbHeaders(null),
    body: JSON.stringify({ email: email.trim(), redirect_to: redirectTo })
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d.msg || d.error_description || d.error || ('Errore invio (' + r.status + ')'));
  }
  return true;
}

async function sbUpdatePassword(newPassword, accessToken) {
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', {
    method: 'PUT',
    headers: sbHeaders(accessToken),
    body: JSON.stringify({ password: newPassword })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(d.msg || d.error_description || d.error || ('Errore aggiornamento (' + r.status + ')'));
  }
  return d;
}

function checkRecoveryHashOnLoad() {
  const h = window.location.hash || '';
  if (!h.includes('type=recovery') || !h.includes('access_token=')) return;
  const params = new URLSearchParams(h.replace(/^#/, ''));
  const tok = params.get('access_token');
  if (tok) {
    recoveryAccessToken = tok;
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
    setTimeout(() => openAccountScreen('reset'), 120);
  }
}

function autoSave() {
  if (!state) return;
  state.updatedAt = new Date().toISOString();
  try { localStorage.setItem(SAVE_AUTO, JSON.stringify(state)); } catch (_) {}
  scheduleCloudPush();
}


