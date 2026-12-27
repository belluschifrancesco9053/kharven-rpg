/* ==========================================================================
   KHARVEN v2.2 — Modulo 1/8: Core, Stato, Classi, Inventario, Set, Skill Tree & Tempo
   ========================================================================== */
'use strict';


const SAVE_AUTO = 'kharven_v9_auto';
const SAVE_SLOTS = 'kharven_v9_slots';
const SAVE_COLL = 'kharven_v9_coll';
const SAVE_SETTINGS = 'kharven_v9_settings';
const DEFAULT_SETTINGS = {
  master: 75,
  bgm: 55,
  sfx: 70,
  muted: false,
  res: 'full',   // 'full' | '960' | '1120' | '1440'
  scale: 100,    // 90 | 100 | 110 | 120
  font: 'norm',  // 'norm' | 'lg' | 'xl'
  fx: true
};
let settings = Object.assign({}, DEFAULT_SETTINGS);

function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_SETTINGS) || '{}');
    settings = Object.assign({}, DEFAULT_SETTINGS, raw || {});
  } catch (_) { settings = Object.assign({}, DEFAULT_SETTINGS); }
  applySettings();
}

function saveSettings() {
  try { localStorage.setItem(SAVE_SETTINGS, JSON.stringify(settings)); } catch (_) {}
  applySettings();
}

function applySettings() {
  document.body.classList.remove('res-full', 'res-960', 'res-1120', 'res-1440', 'font-lg', 'font-xl', 'fx-off');
  document.body.classList.add('res-' + (settings.res || 'full'));
  if (settings.font === 'lg') document.body.classList.add('font-lg');
  if (settings.font === 'xl') document.body.classList.add('font-xl');
  if (!settings.fx) document.body.classList.add('fx-off');
  document.documentElement.style.fontSize = Math.round(14.5 * ((settings.scale || 100) / 100) * 10) / 10 + 'px';

  if (window.KharvenAudio) {
    window.KharvenAudio.setConfig({
      master: (settings.master || 0) / 100,
      bgm: (settings.bgm || 0) / 100,
      sfx: (settings.sfx || 0) / 100,
      muted: !!settings.muted
    });
  }
  const ico = $('title-audio-ico');
  const lbl = $('title-audio-lbl');
  if (ico) ico.textContent = settings.muted ? '🔇' : '🔊';
  if (lbl) { lbl.textContent = settings.muted ? 'Audio: Muto' : 'Audio: ' + (window.innerWidth > 860 && window.KharvenAudio ? window.KharvenAudio.getTrackName() : 'Attivo'); lbl.title = lbl.textContent; lbl.dataset.short = settings.muted ? 'Audio: Muto' : 'Audio: Attivo'; }
}

function setMusic(trackId) {
  if (window.KharvenAudio) {
    window.KharvenAudio.setTrack(trackId);
    const lbl = $('title-audio-lbl');
    if (lbl && !settings.muted) { lbl.textContent = 'Audio: ' + (window.innerWidth > 860 ? window.KharvenAudio.getTrackName() : 'Attivo'); lbl.title = lbl.textContent; lbl.dataset.short = 'Audio: Attivo'; }
  }
}
function sfx(kind) { if (window.KharvenAudio) window.KharvenAudio.playSfx(kind); }

function openSettingsModal() {
  const isFs = !!document.fullscreenElement;
  const html =
    '<div class="m-card">' +
      '<strong>Audio &amp; Colonna Sonora Gotica</strong>' +
      '<div class="set-row"><span>Volume Generale (Master)</span><div class="set-slider-wrap"><input type="range" class="set-slider" id="set-master" min="0" max="100" value="' + settings.master + '"><span class="set-val" id="val-master">' + settings.master + '%</span></div></div>' +
      '<div class="set-row"><span>Volume Musica (BGM)</span><div class="set-slider-wrap"><input type="range" class="set-slider" id="set-bgm" min="0" max="100" value="' + settings.bgm + '"><span class="set-val" id="val-bgm">' + settings.bgm + '%</span></div></div>' +
      '<div class="set-row"><span>Volume Effetti (SFX)</span><div class="set-slider-wrap"><input type="range" class="set-slider" id="set-sfx" min="0" max="100" value="' + settings.sfx + '"><span class="set-val" id="val-sfx">' + settings.sfx + '%</span></div></div>' +
      '<div class="set-row"><span>Tema Musicale Attivo</span><div class="chip-row">' +
        [['title', 'Cattedrale'], ['hub', 'Bassifondi'], ['combat', 'Scontro'], ['intimate', 'Velluto']].map(([tk, tl]) =>
          '<button type="button" class="chip' + (window.KharvenAudio && window.KharvenAudio.getTrackId() === tk ? ' active' : '') + '" data-trk="' + tk + '">' + tl + '</button>'
        ).join('') +
        '<button type="button" class="btn-sm' + (settings.muted ? ' danger' : ' ok') + '" id="set-mute">' + (settings.muted ? '🔇 Muto (Attiva)' : '🔊 Attivo (Silenzia)') + '</button>' +
      '</div></div>' +
    '</div>' +
    '<div class="m-card">' +
      '<strong>Risoluzione, Scala &amp; Grafica</strong>' +
      '<div class="set-row"><span>Schermo Intero</span><button type="button" class="btn-sm" id="set-fs">' + (isFs ? 'Esci da Schermo Intero' : 'Attiva Schermo Intero ⛶') + '</button></div>' +
      '<div class="set-row"><span>Risoluzione / Larghezza Hub</span><div class="chip-row">' +
        [['960', 'Compatta (960px)'], ['1120', 'Standard (1120px)'], ['1440', 'Ampia (1440px)'], ['full', 'Pieno Schermo (100%)']].map(([rk, rl]) =>
          '<button type="button" class="chip' + (settings.res === rk ? ' active' : '') + '" data-res="' + rk + '">' + rl + '</button>'
        ).join('') +
      '</div></div>' +
      '<div class="set-row"><span>Scala Interfaccia</span><div class="chip-row">' +
        [90, 100, 110, 120].map(sc =>
          '<button type="button" class="chip' + (settings.scale === sc ? ' active' : '') + '" data-scale="' + sc + '">' + sc + '%</button>'
        ).join('') +
      '</div></div>' +
      '<div class="set-row"><span>Dimensione Testo Narrativo</span><div class="chip-row">' +
        [['norm', 'Normale'], ['lg', 'Grande'], ['xl', 'Molto Grande']].map(([fk, fl]) =>
          '<button type="button" class="chip' + (settings.font === fk ? ' active' : '') + '" data-font="' + fk + '">' + fl + '</button>'
        ).join('') +
      '</div></div>' +
      '<div class="set-row"><span>Animazioni &amp; Braci Gotiche</span><button type="button" class="btn-sm" id="set-fx">' + (settings.fx ? 'Attive (ON)' : 'Disattivate (OFF)') + '</button></div>' +
    '</div>' +
    (state ? '<div class="m-card">' +
      '<strong>Preferenze Identità, Orientamento &amp; CNC (Partita Attiva)</strong>' +
      '<div class="set-row"><span>Attrazione</span><div class="chip-row">' +
        [['etero', 'Etero'], ['bisex', 'Bisex'], ['gay', 'Gay']].map(([ak, al]) => '<button type="button" class="chip' + ((state.attrazione || 'etero') === ak ? ' active' : '') + '" data-pref-attr="' + ak + '">' + al + '</button>').join('') +
      '</div></div>' +
      '<div class="set-row"><span>Consenso CNC (entrambi i generi)</span><button type="button" class="btn-sm' + (state.cnc ? ' pink' : '') + '" id="set-cnc">' + (state.cnc ? 'ON (Forzato)' : 'OFF (No Atti Sessuali)') + '</button></div>' +
      '<div class="set-row"><span>Includi Femboy / Sissy</span><button type="button" class="btn-sm' + (state.allowFemboy ? ' ok' : '') + '" id="set-femboy">' + (state.allowFemboy ? 'Attivo (ON)' : 'Disattivato (OFF)') + '</button></div>' +
      '<div class="set-row"><span>Includi Futa (Seno + Pene, no vagina)</span><button type="button" class="btn-sm' + (state.allowFuta ? ' ok' : '') + '" id="set-futa">' + (state.allowFuta ? 'Attivo (ON)' : 'Disattivato (OFF)') + '</button></div>' +
    '</div>' : '');

  openModal('⚙ Impostazioni — Video, Risoluzione & Audio', html);

  const bindSlider = (id, key, valId) => {
    $(id).oninput = (e) => {
      settings[key] = Number(e.target.value);
      $(valId).textContent = settings[key] + '%';
      saveSettings();
    };
  };
  bindSlider('set-master', 'master', 'val-master');
  bindSlider('set-bgm', 'bgm', 'val-bgm');
  bindSlider('set-sfx', 'sfx', 'val-sfx');

  $('set-mute').onclick = () => {
    settings.muted = !settings.muted;
    saveSettings();
    openSettingsModal();
  };
  $('modal-body').querySelectorAll('[data-trk]').forEach(b => b.onclick = () => {
    if (window.KharvenAudio) window.KharvenAudio.unlock();
    setMusic(b.dataset.trk);
    sfx('click');
    openSettingsModal();
  });
  $('set-fs').onclick = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => toast('Schermo intero non supportato da questo browser'));
    } else {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(() => openSettingsModal(), 200);
  };
  $('modal-body').querySelectorAll('[data-res]').forEach(b => b.onclick = () => {
    settings.res = b.dataset.res; saveSettings(); sfx('click'); openSettingsModal();
  });
  $('modal-body').querySelectorAll('[data-scale]').forEach(b => b.onclick = () => {
    settings.scale = Number(b.dataset.scale); saveSettings(); sfx('click'); openSettingsModal();
  });
  $('modal-body').querySelectorAll('[data-font]').forEach(b => b.onclick = () => {
    settings.font = b.dataset.font; saveSettings(); sfx('click'); openSettingsModal();
  });
  $('set-fx').onclick = () => {
    settings.fx = !settings.fx; saveSettings(); sfx('click'); openSettingsModal();
  };
  $('modal-body').querySelectorAll('[data-pref-attr]').forEach(b => b.onclick = () => {
    state.attrazione = b.dataset.prefAttr;
    ensureSeraDemonForm();
    syncSkillTreeMutations(false);
    autoSave(); renderHud(); if (!state.combat) renderHub(); openSettingsModal();
  });
  if ($('set-cnc')) $('set-cnc').onclick = () => { state.cnc = !state.cnc; syncSkillTreeMutations(false); autoSave(); openSettingsModal(); };
  if ($('set-femboy')) $('set-femboy').onclick = () => { state.allowFemboy = !state.allowFemboy; syncSkillTreeMutations(false); autoSave(); openSettingsModal(); };
  if ($('set-futa')) $('set-futa').onclick = () => { state.allowFuta = !state.allowFuta; ensureSeraDemonForm(); syncSkillTreeMutations(false); autoSave(); openSettingsModal(); };
}


const CLASSES = {
  ombra:       { nome: 'Ombra dei Canali',      hp: 95,  mp: 35, atk: 10, def: 7,  mag: 7,  res: 8,  spd: 13, ep: 12,
                 desc: 'Rapido, sfuggente e seducente. Alta Agilità (SPD) per fuggire dagli scontri multipli e spezzare le prese, con ottimo Erotic Power.' },
  cavaliere:   { nome: 'Cavaliere d\'Ossidiana', hp: 125, mp: 25, atk: 14, def: 11, mag: 5,  res: 8,  spd: 7,  ep: 8,
                 desc: 'Guerriero corazzato per reggere scontri 1 vs 2 e 1 vs 3. Massimi HP, Attacco e Difesa fin dal primo giorno.' },
  arcanista:   { nome: 'Arcanista del Marchio', hp: 88,  mp: 60, atk: 6,  def: 6,  mag: 15, res: 11, spd: 8,  ep: 10,
                 desc: 'Padrone del Marchio Spezzato: enorme riserva di Mana (MP) e Magia per incatenare i nemici prima che colpiscano.' },
  devoto:      { nome: 'Devoto delle Catene',   hp: 105, mp: 45, atk: 8,  def: 8,  mag: 9,  res: 12, spd: 7,  ep: 16,
                 desc: 'Specialista di BDSM, vincoli e resistenza alla Voglia. Alto Erotic Power (EP 16) e RES 12.' },
  inquisitore: { nome: 'Inquisitore del Ferro', hp: 112, mp: 38, atk: 13, def: 10, mag: 8,  res: 10, spd: 8,  ep: 13,
                 desc: 'Dominatore implacabile: eccelle in Fruste, Bavagli, Vincoli e intimidazione. Parte con +3 Dom nei preludi e +20% Timore.' },
  cortigiano:  { nome: 'Cortigiano / Sissy',    hp: 90,  mp: 48, atk: 7,  def: 6,  mag: 11, res: 10, spd: 12, ep: 18,
                 desc: 'Maestro di seduzione, mance e provocazione. Il nome e lo stile si adattano al genere e alla spunta Femboy (Sissy / Seduttrice / Libertino).' }
};

function getCortigianoLabel(genere, allowFemboy) {
  if (genere === 'donna') return { nome: 'Cortigiana / Seduttrice', sub: 'Fascino & Mance' };
  if (genere === 'futa') return { nome: 'Cortigiana Futa', sub: 'Dualità & EP Max' };
  if (allowFemboy) return { nome: 'Cortigiano / Sissy', sub: 'Femboy, Tacchi & EP' };
  return { nome: 'Cortigiano / Libertino', sub: 'Carisma & Mance' };
}

function getClassDisplayInfo(clsKey, genere, allowFemboy) {
  const c = CLASSES[clsKey] || CLASSES.ombra;
  if (clsKey === 'cortigiano') {
    const lbl = getCortigianoLabel(genere, allowFemboy);
    return Object.assign({}, c, { nome: lbl.nome, sub: lbl.sub });
  }
  return c;
}

const SLOTS_DEF = [
  { key: 'arma',       tab: 'armi',      label: 'Arma Corpo a Corpo' },
  { key: 'torace',     tab: 'vestiario', label: 'Torace / Abito' },
  { key: 'intimo',     tab: 'vestiario', label: 'Intimo' },
  { key: 'gambe',      tab: 'vestiario', label: 'Gambe & Calze' },
  { key: 'calzature',  tab: 'vestiario', label: 'Calzature' },
  { key: 'viso',       tab: 'accessori', label: 'Viso / Occhi' },
  { key: 'bocca',      tab: 'accessori', label: 'Bocca' },
  { key: 'collo',      tab: 'accessori', label: 'Collo' },
  { key: 'polsi',      tab: 'accessori', label: 'Polsi / Mani' },
  { key: 'caviglie',   tab: 'accessori', label: 'Caviglie / Piedi' },
  { key: 'seni',       tab: 'giochi',    label: 'Seni / Capezzoli' },
  { key: 'castita',    tab: 'giochi',    label: 'Castità & Chiusura' },
  { key: 'giochi',     tab: 'giochi',    label: 'Giochi Intimi & Sounding' },
  { key: 'posteriore', tab: 'giochi',    label: 'Posteriore (Plug & Code)' },
  { key: 'strapon',    tab: 'giochi',    label: 'Cintura / Strap-on' }
];

const PHASES = ['Mattina', 'Giorno', 'Sera', 'Notte'];

let CATALOG = [];
let CAT_MAP = {};
let STORY = null;
let SCENES = null;
let NODES = {};
let ENEMY_MOVES = null;
let ENCOUNTERS = null;
let TRAINING = null;
let SUB_MOVES = null;
let DOM_MOVES = null;
let DOM_MOVES_MAP = {};
let PRELUDES = {};
let COMBAT_LAYERS = {};
let SLAVES_POOL = [];
let DAILY_CONTRACTS = [];
let COMMISSIONS = [];
let SKILLS_TREE = null;
let SERA_DEMON = null;
let NONSEX_ENEMY_MOVES = null;
let CNC_DEFEATS = null;
let PIERCINGS = null;
let CLINIC_SUB_VISITS = null;
let CLINIC_SERVICES = null;
let PROPERTIES = null;
let DUNGEONS_WORLD = null;
let PRIVATE_SESSIONS = null;
let psState = null;
let activeDungeon = null;
let showMasteredTrain = false;
let pierceTargetType = 'pg';
let pierceTargetId = null;
let domMoveFilter = 'tutti';
let BOUNTIES = null;
let CLINIC = null;
let NIGHTLIFE = null;
let SUB_MOVES_MAP = {};
let subMoveFilter = 'tutti';
let mobCombatTab = 'arena';
let state = null;
let formGenere = 'uomo';
let formOrient = 'switch';
let formAttr = 'etero';
let formCls = 'ombra';
let equipTab = 'vestiario';
let tendaSelected = ['sera'];
let combatTab = 'fisico';
let activeEvent = null;

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtText(s) {
  return esc(adaptNpcText(s))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}
function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function emptyEquip() {
  const e = {};
  SLOTS_DEF.forEach(s => { e[s.key] = null; });
  return e;
}

// ================= KHARVEN V2.0 CORE HELPERS (STEP 1) =================
function wantsWomen(st) {
  const s = st || state;
  if (!s) return true;
  const g = s.genere || 'uomo';
  const a = s.attrazione || 'etero';
  if (a === 'bisex') return true;
  if (g === 'uomo') return a === 'etero';
  return a === 'gay'; // donna/futa gay -> attratta da donne
}

function wantsMen(st) {
  const s = st || state;
  if (!s) return false;
  const g = s.genere || 'uomo';
  const a = s.attrazione || 'etero';
  if (a === 'bisex') return true;
  if (g === 'uomo') return a === 'gay';
  return a === 'etero'; // donna/futa etero -> attratta da uomini
}

function preferMaleNpcs(st) {
  return wantsMen(st) && !wantsWomen(st);
}

function adaptNpcText(txt) {
  if (!txt || !state || !preferMaleNpcs(state)) return txt || '';
  return String(txt)
    .replace(/\bOttavia\b/g, 'Ottavio')
    .replace(/\bVespera\b/g, 'Vespero')
    .replace(/\bla locandiera\b/gi, m => m[0] === 'L' ? 'Il locandiere' : 'il locandiere')
    .replace(/\bdella Cerusica\b/g, 'del Cerusico')
    .replace(/\bla Cerusica\b/gi, m => m[0] === 'L' ? 'Il Cerusico' : 'il Cerusico')
    .replace(/\bDottoressa Vespero\b/g, 'Dottor Vespero');
}

function isSexualTargetAllowed(entityGender) {
  if (!state) return true;
  const eg = entityGender || 'donna';
  if (eg === 'futa') return !!state.allowFuta || !!state.cnc;
  if (eg === 'uomo') return wantsMen(state);
  return wantsWomen(state);
}

function isCncForcedForEnemy(enemyGender) {
  if (!state) return false;
  const eg = enemyGender || 'donna';
  if (isSexualTargetAllowed(eg)) return false;
  return !!state.cnc;
}

function isNonSexEnemy(enemyGender) {
  if (!state) return false;
  return !isSexualTargetAllowed(enemyGender) && !state.cnc;
}

function isItemCompatible(item, entity) {
  if (!item || !entity) return true;
  const g = entity.genere || 'uomo';
  const id = item.id || '';
  const nm = (item.nome || '').toLowerCase();
  // Futa = seno + pene + palle (NO vagina). Uomo = pene + palle (NO vagina). Donna = vagina (NO pene/palle).
  const maleOnlyRe = /(gabbia|cage|ball\s*stretcher|palle|testicol|scrot|reverse\s*pa|\bpa\b|frenum|ampallang|apadravya|dydoe|hafada|lorum)/i;
  const femaleOnlyRe = /(speculum_vaginale|vaginale|clitor|labia|vch|hch|christina|fourchette|albertina|isabella|scudo_castita)/i;
  if (g === 'donna' && (item.anat === 'male' || maleOnlyRe.test(id + ' ' + nm))) {
    // Allow unisex cintura_castita on women
    if (id === 'cintura_castita') return true;
    return false;
  }
  if ((g === 'uomo' || g === 'futa') && (item.anat === 'female' || femaleOnlyRe.test(id + ' ' + nm))) {
    return false;
  }
  return true;
}

// ---- SERA DEMON (SUCCUBUS / INCUBUS / FUTA) ----
function seraAllowedForms() {
  const out = [];
  if (!state) return ['succubus'];
  if (wantsWomen(state)) out.push('succubus');
  if (wantsMen(state)) out.push('incubus');
  if (state.allowFuta) out.push('futa');
  if (!out.length) out.push(wantsMen(state) ? 'incubus' : 'succubus');
  return out;
}

function ensureSeraDemonForm() {
  if (!state || !state.sera) return 'succubus';
  const allowed = seraAllowedForms();
  if (!state.sera.demonForm || !allowed.includes(state.sera.demonForm)) {
    state.sera.demonForm = allowed[0];
  }
  return state.sera.demonForm;
}

function getSeraFormDef(formKey) {
  const k = formKey || ensureSeraDemonForm();
  const forms = (SERA_DEMON && SERA_DEMON.forms) ? SERA_DEMON.forms : {};
  return forms[k] || {
    smallLabel: k === 'incubus' ? 'Piccolo Incubus' : (k === 'futa' ? 'Piccola Succubus Futa' : 'Piccola Succubus'),
    bigLabel: k === 'incubus' ? 'Incubus Demoniaco' : (k === 'futa' ? 'Demonessa Futa' : 'Succubus Demoniaca'),
    ico: '🦇', genere: k === 'incubus' ? 'uomo' : (k === 'futa' ? 'futa' : 'donna'),
    smallDesc: 'Un piccolo demone scarlatto posato sul tuo collare spezzato.',
    bigDesc: 'Forma demoniaca a grandezza naturale con corna ricurve, ali membranose, artigli e coda prensile.',
    tailProse: ['La coda prensile di **Sera** ti cinge il polso con calore demoniaco.']
  };
}

function maybeSeraAutonomousShift(silent) {
  if (!state || !state.sera || !state.sera.sveglia) return false;
  const allowed = seraAllowedForms();
  if (allowed.length <= 1) { ensureSeraDemonForm(); return false; }
  if (Math.random() > 0.24) return false;
  const others = allowed.filter(f => f !== state.sera.demonForm);
  if (!others.length) return false;
  const nextF = others[Math.floor(Math.random() * others.length)];
  state.sera.demonForm = nextF;
  if (!silent && SERA_DEMON && SERA_DEMON.shift_prose && SERA_DEMON.shift_prose[nextF]) {
    pushFeed({ kind: 'sera', title: '🦇 Mutazione Demoniaca di Sera', tag: getSeraFormDef(nextF).smallLabel, text: SERA_DEMON.shift_prose[nextF] });
  }
  return true;
}

// ---- PROGRESSIVE LV.50 XP CURVE ----
function xpForNextLevel(lv) {
  return Math.round(90 + (lv - 1) * 45 + Math.pow(lv - 1, 1.35) * 18);
}

// ---- DYNAMIC MORPHING SKILL TREE ENGINE ----
function activeSkillBranchForSlot(slotKey) {
  if (!state) {
    if (slotKey === 'b1') return 'acciaio';
    if (slotKey === 'b2') return 'stile_dom';
    if (slotKey === 'b3') return 'seduzione_std';
    if (slotKey === 'b4') return 'marchio';
    if (slotKey === 'b5') return 'covo';
    return 'presenza_volonta';
  }
  if (slotKey === 'b1') return 'acciaio';
  if (slotKey === 'b2') return currentStance() === 'sub' ? 'stile_sub' : 'stile_dom';
  if (slotKey === 'b3') {
    if (state.genere === 'futa') return 'seduzione_futa';
    if (state.genere === 'uomo' && (state.allowFemboy && ((state.fem || 0) >= 25 || state.classe === 'cortigiano'))) return 'seduzione_sissy';
    return 'seduzione_std';
  }
  if (slotKey === 'b4') return 'marchio';
  if (slotKey === 'b5') return 'covo';
  if (slotKey === 'b6') return (state.cnc || currentStance() === 'switch' || currentStance() === 'sub') ? 'sopravvivenza_cnc' : 'presenza_volonta';
  return 'acciaio';
}

function findSkillNode(nodeId) {
  if (!SKILLS_TREE || !SKILLS_TREE.branches) return null;
  for (const br of SKILLS_TREE.branches) {
    for (const [vk, vv] of Object.entries(br.variants || {})) {
      const nd = (vv.nodes || []).find(n => n.id === nodeId);
      if (nd) return { node: nd, slot: br.slot, variant: vk, branchName: vv.nome };
    }
  }
  return null;
}

function syncSkillTreeMutations(silent) {
  if (!state || !SKILLS_TREE || !SKILLS_TREE.branches) return 0;
  if (!state.skills) state.skills = { pa: 0, unlocked: [], bonusAwarded: [] };
  if (!Array.isArray(state.skills.unlocked)) state.skills.unlocked = [];
  let refunded = 0;
  const refundedBranches = new Set();
  const keep = [];
  for (const nid of state.skills.unlocked) {
    const info = findSkillNode(nid);
    if (!info) continue;
    const expected = activeSkillBranchForSlot(info.slot);
    if (info.variant !== expected) {
      refunded += info.node.cost || 1;
      refundedBranches.add(info.branchName);
    } else {
      keep.push(nid);
    }
  }
  if (refunded > 0) {
    state.skills.unlocked = keep;
    state.skills.pa = (state.skills.pa || 0) + refunded;
    if (!silent) {
      const msg = '⚡ Ramo Abilità mutato! Rimborsati +' + refunded + ' PA da: ' + Array.from(refundedBranches).join(', ') + '.';
      toast(msg);
      pushFeed({ kind: 'sera', title: '⚡ Mutazione Ramo Abilità', text: 'Il tuo stile è cambiato e il tuo albero si è adattato automaticamente: ti sono stati **rimborsati +' + refunded + ' PA** da **' + Array.from(refundedBranches).join(', ') + '** per ridistribuirli nel nuovo ramo!' });
    }
  }
  return refunded;
}

function getSkillBonuses() {
  const out = {
    atk: 0, def: 0, mag: 0, res: 0, spd: 0, ep: 0, hpMax: 0, mpMax: 0, dom: 0,
    atkPct: 0, defPct: 0, magPct: 0, epPct: 0, dmgTakenPct: 0,
    weaponDmgPct: 0, domDmgPct: 0, whipStraponPct: 0, eroticPct: 0, subMovePct: 0,
    ripBonus: 0, breakFree: 0, guardMp: 0, bindExtend: 0, timorePct: 0, shopDisc: 0,
    earlySub: 0, subRegenHp: 0, subRegenMp: 0, chastityDayEp: 0, subXpPct: 0,
    subEpPct: 0, coldDmgTaken: 0, subPenalty: 0, tipsPct: 0, exposedEpPct: 0,
    cageEp: 0, sissySpd: 0, sissyWalkPct: 0, sissyMovePct: 0, seduceEscape: 0,
    seraBondPct: 0, seraEp: 0, seraHeal: 0, seraMp: 0, seraFast: 0, seraCostMp: 0,
    trapRes: 0, trapEsc: 0, bagBonus: 0, wardBonus: 0, covoYieldPct: 0, fluidValPct: 0,
    trainPct: 0, dryStressRed: 0, alchemyBonus: 0, yardYieldPct: 0, combatEneAdd: 0,
    defeatLossRed: 0, vsBoundPct: 0, nonSexDmgPct: 0, weatherRed: 0, travelEneRed: 0,
    lowHpSurge: 0, selfLibTaken: 0, commDomPct: 0, commSubPct: 0, pierceEp: 0
  };
  if (!state || !state.skills || !Array.isArray(state.skills.unlocked)) return out;
  for (const nid of state.skills.unlocked) {
    const info = findSkillNode(nid);
    if (!info || !info.node.fx) continue;
    for (const [k, v] of Object.entries(info.node.fx)) {
      if (typeof out[k] === 'number') out[k] += v;
    }
  }
  // Class passives quick bonuses
  if (state.classe === 'devoto') out.ep += 3;
  if (state.classe === 'cortigiano') { out.ep += 3; out.tipsPct += 25; }
  if (state.classe === 'ombra') { out.spd += 2; }
  if (state.classe === 'inquisitore') { out.timorePct += 20; }
  return out;
}

function grantBonusPaOnce(flagKey, amount, reason) {
  ensureV1State();
  if (!state.skills.bonusAwarded) state.skills.bonusAwarded = [];
  if (state.skills.bonusAwarded.includes(flagKey)) return false;
  state.skills.bonusAwarded.push(flagKey);
  state.skills.pa = (state.skills.pa || 0) + (amount || 1);
  toast('⚡ +' + (amount || 1) + ' Punto Abilità Bonus (' + (reason || 'Impresa') + ')!');
  return true;
}

function openSkillTreeModal() {
  ensureV1State();
  syncSkillTreeMutations(false);
  if (!SKILLS_TREE || !SKILLS_TREE.branches) {
    openModal('Ramo Abilità', '<div class="m-card">Dati abilità non caricati.</div>');
    return;
  }
  const sk = state.skills;
  const clsPass = (SKILLS_TREE.class_passives && SKILLS_TREE.class_passives[state.classe]) || null;
  const respecCost = Math.max(40, (state.stats.lv || 1) * 20);
  const spentPa = (sk.unlocked || []).reduce((acc, nid) => {
    const info = findSkillNode(nid);
    return acc + (info ? (info.node.cost || 1) : 0);
  }, 0);

  const head =
    '<div class="m-card">' +
      '<div class="m-row"><strong>⚡ Ramo Abilità Dinamico — Lv.' + state.stats.lv + '/50</strong><span class="pill-gold">PA Disponibili: ' + (sk.pa || 0) + ' (Spesi: ' + spentPa + ')</span></div>' +
      '<div class="muted" style="font-size:12px">Stance: <b>' + esc(stanceLabel(currentStance())) + '</b> · Genere: <b>' + esc(state.genere.toUpperCase()) + '</b> · Attrazione: <b>' + esc((state.attrazione || 'etero').toUpperCase()) + '</b> · Femminilizzazione: <b>' + (state.fem || 0) + '%</b></div>' +
      '<div class="muted" style="font-size:12px">I rami mutano automaticamente se cambi Stance (Dom ↔ Sub), CNC o Femminilizzazione — con <b>rimborso automatico dei PA spesi</b>!</div>' +
      (clsPass ? '<div class="owned-pill" style="align-self:flex-start">★ Passiva di Classe (' + esc(state.classe_nome) + '): ' + esc(clsPass.nome) + ' — ' + esc(clsPass.desc) + '</div>' : '') +
      '<div class="chip-row"><button type="button" class="btn-sm danger" id="sk-respec"' + (spentPa === 0 || state.stats.oro < respecCost ? ' disabled' : '') + '>↺ Respec Completo da ' + esc(adaptNpcText('Vespera')) + ' (' + respecCost + ' Oro)</button></div>' +
    '</div>';

  const branchesHtml = SKILLS_TREE.branches.map(br => {
    const varKey = activeSkillBranchForSlot(br.slot);
    const bv = br.variants[varKey];
    if (!bv) return '';
    const nodesHtml = (bv.nodes || []).map(nd => {
      const unlocked = sk.unlocked.includes(nd.id);
      const reqOk = !nd.req || sk.unlocked.includes(nd.req);
      const canBuy = !unlocked && reqOk && (sk.pa || 0) >= (nd.cost || 1);
      return '<div class="skill-node' + (unlocked ? ' is-unlocked' : '') + (nd.keystone ? ' is-keystone' : '') + (!unlocked && !reqOk ? ' is-locked' : '') + '">' +
        '<div><strong>' + esc(nd.nome) + '</strong> <span class="pill-muted">T' + nd.tier + ' · ' + nd.cost + ' PA</span><div class="muted" style="font-size:12px">' + esc(nd.desc) + '</div></div>' +
        (unlocked
          ? '<span class="owned-pill">✓ Attiva</span>'
          : '<button type="button" class="btn-sm ok" data-buy-sk="' + nd.id + '"' + (canBuy ? '' : ' disabled') + '>Sblocca (' + nd.cost + ' PA)</button>') +
      '</div>';
    }).join('');
    return '<div class="skill-branch-card">' +
      '<div class="m-row"><strong>' + bv.ico + ' ' + esc(bv.nome) + '</strong><span class="pill-gold">Ramo Attivo</span></div>' +
      '<div class="muted" style="font-size:12px">' + esc(bv.desc) + '</div>' +
      nodesHtml +
    '</div>';
  }).join('');

  openModal('⚡ Abilità & Build Dinamica (Lv.50)', head + branchesHtml);

  $('modal-body').querySelectorAll('[data-buy-sk]').forEach(b => b.onclick = () => {
    const info = findSkillNode(b.dataset.buySk);
    if (!info) return;
    const nd = info.node;
    if (sk.unlocked.includes(nd.id)) return;
    if (nd.req && !sk.unlocked.includes(nd.req)) return;
    if ((sk.pa || 0) < (nd.cost || 1)) return;
    sk.pa -= (nd.cost || 1);
    sk.unlocked.push(nd.id);
    if (nd.fx && nd.fx.hpMax) { state.stats.hp_max += nd.fx.hpMax; state.stats.hp += nd.fx.hpMax; }
    if (nd.fx && nd.fx.mpMax) { state.stats.mp_max += nd.fx.mpMax; state.stats.mp += nd.fx.mpMax; }
    sfx('win'); toast('⚡ Abilità sbloccata: ' + nd.nome + '!');
    autoSave(); renderHud(); openSkillTreeModal();
  });
  if ($('sk-respec')) $('sk-respec').onclick = () => {
    if (spentPa === 0 || state.stats.oro < respecCost) return;
    if (!confirm('Vuoi resettare tutte le abilità spendendo ' + respecCost + ' Oro? Riavrai indietro tutti i ' + spentPa + ' PA.')) return;
    state.stats.oro -= respecCost;
    // Undo flat hpMax/mpMax node additions safely
    for (const nid of sk.unlocked) {
      const info = findSkillNode(nid);
      if (info && info.node.fx && info.node.fx.hpMax) { state.stats.hp_max = Math.max(60, state.stats.hp_max - info.node.fx.hpMax); state.stats.hp = Math.min(state.stats.hp, state.stats.hp_max); }
      if (info && info.node.fx && info.node.fx.mpMax) { state.stats.mp_max = Math.max(20, state.stats.mp_max - info.node.fx.mpMax); state.stats.mp = Math.min(state.stats.mp, state.stats.mp_max); }
    }
    sk.pa = (sk.pa || 0) + spentPa;
    sk.unlocked = [];
    sfx('magic'); toast('↺ Respec completato: +' + spentPa + ' PA rimborsati!');
    autoSave(); renderHud(); openSkillTreeModal();
  };
}


// ---------------- COLLECTIBLES ----------------
function loadColl() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_COLL) || '{}');
    return { galleria: d.galleria || [], bestiario: d.bestiario || {}, trofei: d.trofei || [], reliquie: d.reliquie || [] };
  } catch (_) { return { galleria: [], bestiario: {}, trofei: [], reliquie: [] }; }
}
function saveColl(c) { try { localStorage.setItem(SAVE_COLL, JSON.stringify(c)); } catch (_) {} }
function unlockColl(type, id) {
  if (!id) return;
  const c = loadColl();
  if (type === 'bestiario') c.bestiario[id] = (c.bestiario[id] || 0) + 1;
  else if (Array.isArray(c[type]) && !c[type].includes(id)) c[type].push(id);
  saveColl(c);
}

// ---------------- STATE & INVENTORY ----------------
function freshState(opts) {
  const clsBase = CLASSES[opts.classe] || CLASSES.ombra;
  const clsInfo = getClassDisplayInfo(opts.classe || 'ombra', opts.genere || 'uomo', opts.allowFemboy !== false);
  const isSubStart = opts.orient === 'sub';
  const isDomStart = opts.orient === 'dom' || opts.classe === 'inquisitore';
  const dsStart = isDomStart ? (opts.classe === 'inquisitore' ? 24 : 18) : isSubStart ? -18 : 0;
  const startHp = clsBase.hp + (isSubStart ? 20 : 0);
  const startEp = clsBase.ep + (isSubStart ? 4 : 0);
  const startFem = (opts.classe === 'cortigiano' && opts.genere === 'uomo' && opts.allowFemboy !== false) ? 30 : 0;
  const eq = emptyEquip();
  eq.collo = 'collare_spezzato';
  unlockColl('reliquie', 'rel_collare');
  const initAttr = opts.attrazione || 'etero';
  const initSeraForm = initAttr === 'gay' && (opts.genere === 'uomo') ? 'incubus'
    : initAttr === 'etero' && (opts.genere === 'donna' || opts.genere === 'futa') ? 'incubus'
    : (opts.allowFuta && initAttr === 'bisex' && Math.random() < 0.34 ? 'futa' : 'succubus');
  return {
    v: 9,
    nome: (opts.nome || 'Vesper').trim(),
    genere: opts.genere || 'uomo',
    attrazione: initAttr,
    cnc: !!opts.cnc,
    allowFemboy: opts.allowFemboy !== false,
    allowFuta: !!opts.allowFuta || opts.genere === 'futa',
    fem: startFem,
    orientamento: opts.orient || 'switch',
    classe: opts.classe || 'ombra',
    classe_nome: clsInfo.nome,
    skills: { pa: 1, unlocked: [], bonusAwarded: [] },
    chastityDays: 0,
    chastityLastDay: 1,
    hub: STORY.meta.hub_iniziale,
    discoveredHubs: [STORY.meta.hub_iniziale],
    phaseIdx: 3, // Notte
    stats: {
      lv: 1, xp: 0, xpNext: 100,
      hp: startHp, hp_max: startHp,
      mp: clsBase.mp, mp_max: clsBase.mp,
      libido: 0, libido_max: 100,
      ene: 100, ene_max: 100,
      atk: clsBase.atk, def: clsBase.def, mag: clsBase.mag, res: clsBase.res, spd: clsBase.spd, ep: startEp,
      dom_sub: dsStart, oro: 35
    },
    survival: { stanchezza: 0, sazieta: 100, igiene: 95 },
    clockMin: 22 * 60 + 30, cycleAccum: 0, chastityKeyHolder: null,
    sera: { sveglia: false, fiducia: 15, dominio: 25, forma: 'piccola', demonForm: initSeraForm, mood: 'Giocosa', lastEventTurn: 0, clothesLock: null, restraints: {}, pendingRevenge: null },
    equip: eq,
    bag: [
      { id: 'pozione_cura', qty: 1 },
      { id: 'razioni_viaggio', qty: 1 }
    ],
    baule: [],
    mosse: STORY.mosse_base.map(m => m.id),
    pgSubTrain: { gola: 0, anale: 0, dolore: 0, bondage: 0, edging: 0, servizio: 0 },
    pgDomTrain: { frusta: 0, strappo: 0, vincoli: 0, comando: 0, negazione: 0, possesso: 0 },
    domMovesUnlocked: (DOM_MOVES && DOM_MOVES.moves) ? DOM_MOVES.moves.filter(m => m.reqLv === 0).map(m => m.id) : [],
    hasSteppedOutside: false,
    subMovesUnlocked: (SUB_MOVES && SUB_MOVES.moves) ? SUB_MOVES.moves.filter(m => m.reqLv === 0).map(m => m.id) : [],
    seraSubSlipWarned: false,
    lastCombatWonAsSub: false,
    prigioniere: [],
    party: [],
    capturedCompanions: [],
    ottavia: { affetto: 0, dom_rel: 0, stage: 0 },
    covo: { tier: 'sotterraneo', stanze: ['celle'], forniture: [], livello: 1 },
    flags: [],
    donePoints: [],
    cronaca: ['Ti sei risvegliato senza memoria nella Stanza 3 sopra la taverna di Ottavia.'],
    storyFeed: [],
    usedScenes: {},
    rep: { timore: 0, preda: 0 },
    escorting: null,
    returnJourney: null,
    activeEncounter: null,
    activeNode: null,
    combat: null,
    updatedAt: new Date().toISOString()
  };
}

function hasFlag(f) { return state && state.flags.includes(f); }
function addFlag(f) { if (state && f && !state.flags.includes(f)) state.flags.push(f); }

function isWardrobeItem(id) {
  const it = CAT_MAP[id];
  return !!(it && it.tab === 'vestiario');
}

function wardrobeCapacityInfo() {
  ensureV1State();
  let cap = 10;
  let src = 'Base (10)';
  if (bagQty('borsa_cuoio') > 0) { cap = Math.max(cap, 15); src = 'Borsa di Cuoio (15)'; }
  if (bagQty('zaino_rinforzato') > 0 || (hasAnyPonyHarness() && (bagQty('bisacce_pony') > 0 || bagQty('basto_pony_grande') > 0))) {
    cap = 20; src = 'Zaino / Soma Pony (20)';
  }
  const skWard = (typeof getSkillBonuses === 'function') ? (getSkillBonuses().wardBonus || 0) : 0;
  return { total: cap + skWard, source: src };
}

function wardrobeUsedCount() {
  if (!state || !Array.isArray(state.wardrobe)) return 0;
  return state.wardrobe.reduce((acc, x) => acc + (x.qty || 0), 0);
}

function bagQty(id) {
  if (!state) return 0;
  if (isWardrobeItem(id)) {
    const w = (state.wardrobe || []).find(x => x.id === id);
    return w ? w.qty : 0;
  }
  const b = (state.bag || []).find(x => x.id === id);
  return b ? b.qty : 0;
}

function addBag(id, qty) {
  const add = qty || 1;
  const it = CAT_MAP[id];
  if (it && it.tent_tier) {
    state.tentTier = Math.max(state.tentTier || 0, it.tent_tier);
    return;
  }
  if (isWardrobeItem(id)) {
    if (!Array.isArray(state.wardrobe)) state.wardrobe = [];
    const w = state.wardrobe.find(x => x.id === id);
    if (w) w.qty += add; else state.wardrobe.push({ id, qty: add });
    return;
  }
  const b = state.bag.find(x => x.id === id);
  if (b) b.qty += add; else state.bag.push({ id, qty: add });
}

function removeBag(id, qty) {
  const n = qty || 1;
  if (isWardrobeItem(id)) {
    const w = (state.wardrobe || []).find(x => x.id === id);
    if (!w || w.qty < n) return false;
    w.qty -= n;
    if (w.qty <= 0) state.wardrobe = state.wardrobe.filter(x => x.id !== id);
    return true;
  }
  const b = state.bag.find(x => x.id === id);
  if (!b || b.qty < n) return false;
  b.qty -= n;
  if (b.qty <= 0) state.bag = state.bag.filter(x => x.id !== id);
  return true;
}


function ensureV92State() {
  if (!state) return;
  if (!Array.isArray(state.baule)) state.baule = [];
  if (state.sera && typeof state.sera.lastEventTurn !== 'number') state.sera.lastEventTurn = 0;
}

function itemWeight(id) {
  const it = CAT_MAP[id];
  if (!it) return 1;
  if (typeof it.slots === 'number') return it.slots;
  return 1;
}

function prisonerSetInfo(p) {
  const eq = (p && p.equip) ? Object.values(p.equip).filter(Boolean) : [];
  let pet = 0, pony = 0, hasHarness = false;
  for (const id of eq) {
    const it = CAT_MAP[id];
    if (!it) continue;
    if (it.set === 'pet' || id === 'plug_coda_volpe') pet += 1;
    if (it.set === 'pony') pony += 1;
    if (id === 'finimenti_pony') hasHarness = true;
  }
  return { pet, pony, hasHarness };
}

function hasAnyPonyHarness() {
  if (!state) return false;
  if (state.equip && state.equip.torace === 'finimenti_pony') return true;
  return getActivePartyMembers().some(p => p.equip && p.equip.torace === 'finimenti_pony');
}

function bagCapacityInfo() {
  ensureV92State();
  let cap = 24;
  let source = 'Base (24)';
  if (bagQty('zaino_rinforzato') > 0) { cap = Math.max(cap, 44); source = 'Zaino Rinforzato (44)'; }
  else if (bagQty('borsa_cuoio') > 0) { cap = Math.max(cap, 34); source = 'Borsa Cuoio (34)'; }
  let ponyBonus = 0;
  if (hasAnyPonyHarness()) {
    if (bagQty('basto_pony_grande') > 0) ponyBonus = 30;
    else if (bagQty('bisacce_pony') > 0) ponyBonus = 16;
  }
  const skBag = (typeof getSkillBonuses === 'function') ? (getSkillBonuses().bagBonus || 0) : 0;
  return { base: cap, ponyBonus, skBag, total: cap + ponyBonus + skBag, source };
}

function bagUsedSlots() {
  return (state.bag || []).reduce((acc, b) => acc + itemWeight(b.id) * (b.qty || 1), 0);
}


const SERA_MOODS = ['Complice', 'Giocosa', 'Affamata', 'Sadica'];

function ensureV1State() {
  ensureV92State();
  if (!state) return;
  if (typeof state.clockMin !== 'number') state.clockMin = 22 * 60 + 30; // 22:30 Notte
  if (typeof state.cycleAccum !== 'number') state.cycleAccum = 0;
  if (!state.covo.tier) state.covo.tier = 'sotterraneo';
  if (typeof state.chastityKeyHolder === 'undefined') state.chastityKeyHolder = null;
  if (!state.attrazione) state.attrazione = 'etero';
  if (typeof state.cnc !== 'boolean') state.cnc = false;
  if (typeof state.allowFemboy !== 'boolean') state.allowFemboy = true;
  if (typeof state.allowFuta !== 'boolean') state.allowFuta = (state.genere === 'futa');
  if (typeof state.fem !== 'number') state.fem = 0;
  if (!state.skills || typeof state.skills !== 'object') {
    state.skills = { pa: Math.max(0, (state.stats && state.stats.lv ? state.stats.lv : 1)), unlocked: [], bonusAwarded: [] };
  }
  if (!Array.isArray(state.skills.unlocked)) state.skills.unlocked = [];
  if (!Array.isArray(state.skills.bonusAwarded)) state.skills.bonusAwarded = [];
  ensurePiercingState(state);
  ensureDamageState();
  if (typeof state.chastityDays !== 'number') state.chastityDays = 0;
  if (typeof state.chastityLastDay !== 'number') state.chastityLastDay = 1;
  if (state.sera) {
    if (!state.sera.mood) state.sera.mood = 'Giocosa';
    if (state.sera.forma === 'fata') state.sera.forma = 'piccola';
    ensureSeraDemonForm();
  }
  if (!Array.isArray(state.storyFeed)) state.storyFeed = [];
  if (!state.usedScenes || typeof state.usedScenes !== 'object') state.usedScenes = {};
  if (typeof state.activeNode === 'undefined') state.activeNode = null;
  if (!state.rep) state.rep = { timore: 0, preda: 0 };
  if (typeof state.escorting === 'undefined') state.escorting = null;
  if (typeof state.returnJourney === 'undefined') state.returnJourney = null;
  if (typeof state.activeEncounter === 'undefined') state.activeEncounter = null;
  if (state.sera && typeof state.sera.clothesLock === 'undefined') state.sera.clothesLock = null;
  if (state.sera && typeof state.sera.dominio !== 'number') state.sera.dominio = 25;
  if (state.sera && !state.sera.restraints) state.sera.restraints = {};
  if (state.sera && typeof state.sera.pendingRevenge === 'undefined') state.sera.pendingRevenge = null;
  if (!Array.isArray(state.party)) state.party = [];
  if (!Array.isArray(state.capturedCompanions)) state.capturedCompanions = [];
  if (state.covo && !Array.isArray(state.covo.forniture)) state.covo.forniture = [];
  if (!state.ottavia) state.ottavia = { affetto: 0, dom_rel: 0, stage: 0 };
  if (typeof state.totalMin !== 'number') state.totalMin = 0;
  if (typeof state.stats.ene !== 'number') state.stats.ene = 100;
  if (typeof state.stats.ene_max !== 'number') state.stats.ene_max = 100;
  if (!Array.isArray(state.wardrobe)) state.wardrobe = [];
  if (typeof state.tentTier !== 'number') state.tentTier = 0;
  if (typeof state.lastTavernWorkMin !== 'number') state.lastTavernWorkMin = -999;
  if (typeof state.lastOttaviaPrivMin !== 'number') state.lastOttaviaPrivMin = -999;
  if (typeof state.lastCoffeeMin !== 'number') state.lastCoffeeMin = -999;
  if (typeof state.lastClinicPayMin !== 'number') state.lastClinicPayMin = -999;
  if (!Array.isArray(state.pgClinicDone)) state.pgClinicDone = [];
  if (typeof state.lastNightHuntMin !== 'number') state.lastNightHuntMin = -999;
  if (typeof state.lastClubMin !== 'number') state.lastClubMin = -999;
  if (typeof state.lastPonyRaceMin !== 'number') state.lastPonyRaceMin = -999;
  if (typeof state.lastDayFairWorkMin !== 'number') state.lastDayFairWorkMin = -999;
  if (typeof state.pitWins !== 'number') state.pitWins = 0;
  if (Object.keys(CAT_MAP).length && Array.isArray(state.bag)) {
    const keepBag = [];
    for (const b of state.bag) {
      const it = CAT_MAP[b.id];
      if (it && it.tab === 'vestiario') {
        const ex = state.wardrobe.find(w => w.id === b.id);
        if (ex) ex.qty += b.qty; else state.wardrobe.push({ id: b.id, qty: b.qty });
      } else if (it && it.tent_tier) {
        state.tentTier = Math.max(state.tentTier, it.tent_tier);
      } else {
        keepBag.push(b);
      }
    }
    state.bag = keepBag;
  }
  if (!state.pgSubTrain || typeof state.pgSubTrain !== 'object') {
    state.pgSubTrain = { gola: 0, anale: 0, dolore: 0, bondage: 0, edging: 0, servizio: 0 };
  }
  ['gola', 'anale', 'dolore', 'bondage', 'edging', 'servizio'].forEach(k => {
    if (typeof state.pgSubTrain[k] !== 'number') state.pgSubTrain[k] = 0;
  });
  if (!Array.isArray(state.subMovesUnlocked)) state.subMovesUnlocked = [];
  if (!state.pgDomTrain || typeof state.pgDomTrain !== 'object') {
    state.pgDomTrain = { frusta: 0, strappo: 0, vincoli: 0, comando: 0, negazione: 0, possesso: 0 };
  }
  ['frusta', 'strappo', 'vincoli', 'comando', 'negazione', 'possesso'].forEach(k => {
    if (typeof state.pgDomTrain[k] !== 'number') state.pgDomTrain[k] = 0;
  });
  if (!Array.isArray(state.domMovesUnlocked)) state.domMovesUnlocked = [];
  if (DOM_MOVES && DOM_MOVES.moves && !state.domMovesUnlocked.length) {
    DOM_MOVES.moves.filter(m => m.reqLv === 0).forEach(m => {
      if (!state.domMovesUnlocked.includes(m.id)) state.domMovesUnlocked.push(m.id);
    });
  }
  if (state.equip && typeof state.equip.arma === 'undefined') state.equip.arma = null;
  if (!Array.isArray(state.boughtSlaves)) {
    state.boughtSlaves = (state.prigioniere || []).filter(p => p.id && p.id.startsWith('sch_')).map(p => p.id);
  }
  if (!state.dailyContractsState || typeof state.dailyContractsState !== 'object') {
    state.dailyContractsState = { day: 1, done: [], bonusClaimed: false };
  }
  if (!state.commissionsState || typeof state.commissionsState !== 'object') {
    state.commissionsState = { day: 1, done: [] };
  }
  if (!state.coffeeState || typeof state.coffeeState !== 'object') {
    state.coffeeState = { day: 1, count: 0 };
  }
  if (state.covo) {
    if (typeof state.covo.bankOro !== 'number') state.covo.bankOro = 0;
    if (typeof state.covo.lastIncomeDay !== 'number') state.covo.lastIncomeDay = Math.floor((state.totalMin || 0) / 1440) + 1;
  }
  if (typeof state.hasSteppedOutside !== 'boolean') {
    state.hasSteppedOutside = (state.discoveredHubs || []).some(h => ['piazza_canali', 'magazzino_sale', 'bagni_cenere', 'ponte_chiuse', 'darsena_mastini'].includes(h));
  }
  if (typeof state.seraSubSlipWarned !== 'boolean') state.seraSubSlipWarned = false;
  if (typeof state.lastCombatWonAsSub !== 'boolean') state.lastCombatWonAsSub = false;
  if (SUB_MOVES && SUB_MOVES.moves && !state.subMovesUnlocked.length) {
    SUB_MOVES.moves.filter(m => m.reqLv === 0).forEach(m => {
      if (!state.subMovesUnlocked.includes(m.id)) state.subMovesUnlocked.push(m.id);
    });
  }
  state.party = state.party.filter(id => state.prigioniere.some(p => p.id === id)).slice(0, 2);
  state.prigioniere.forEach(ensureSubStats);
}

function formatClock() {
  ensureV1State();
  const m = ((state.clockMin % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return hh + ':' + mm;
}

function currentPhaseName() {
  ensureV1State();
  const h = Math.floor((((state.clockMin % 1440) + 1440) % 1440) / 60);
  if (h >= 6 && h < 12) return 'Mattina';
  if (h >= 12 && h < 18) return 'Giorno';
  if (h >= 18 && h < 22) return 'Sera';
  return 'Notte';
}

function isNightTime() {
  ensureV1State();
  const h = Math.floor((((state.clockMin % 1440) + 1440) % 1440) / 60);
  return h >= 18 || h < 6;
}

function currentCovoTier() {
  ensureV1State();
  const list = (STORY && STORY.covi_tiers) ? STORY.covi_tiers : [{ id: 'sotterraneo', nome: 'Il Sotterraneo', cap: 3, bonus_oro: 1, stress_red: 10, ep_bonus: 0 }];
  return list.find(t => t.id === state.covo.tier) || list[0];
}

function advanceMinutes(mins, isSleeping) {
  ensureV1State();
  const add = mins || 30;
  state.totalMin = (state.totalMin || 0) + add;
  if (!isSleeping && add > 0) {
    const awakeDrain = Math.floor((add / 60) * 1);
    if (awakeDrain > 0) {
      state.stats.ene = clamp((state.stats.ene || 100) - awakeDrain, 0, state.stats.ene_max || 100);
      state.survival.stanchezza = 100 - state.stats.ene;
    }
  }
  accrueCovoDailyIncome();
  accrueCourtyardDaily();
  rollDailyWeather();
  checkIsolationCompletions();
  const curDCh = currentDayNumber();
  if (state.equip && state.equip.castita && curDCh > (state.chastityLastDay || curDCh)) {
    state.chastityDays = (state.chastityDays || 0) + (curDCh - (state.chastityLastDay || curDCh));
    state.chastityLastDay = curDCh;
  } else if (!state.equip || !state.equip.castita) {
    state.chastityLastDay = curDCh;
  }
  state.clockMin = (state.clockMin + add) % 1440;
  state.cycleAccum += add;
  isClothesLockedBySera();

  const ph = currentPhaseName();
  state.phaseIdx = Math.max(0, PHASES.indexOf(ph));

  const hrs = add / 60;
  const decayAmt = (add / 2880) * 100; // Elasticita torna a 0 in 2 giorni (48 ore)!
  for (const p of state.prigioniere) {
    ensureSubStats(p);
    const resting = !isInParty(p.id) && p.mansione === 'covo';
    const cm = p.clinicMods || {};
    const eneRec = Math.round(hrs * (resting ? 20 : 11) * (cm.eneRecMult || 1.0));
    if (eneRec > 0) p.energy = clamp(p.energy + eneRec, 0, 100);
    const minAn = cm.minElAnale || 0;
    const minGo = cm.minElGola || 0;
    if (p.elasticity.anale > minAn) p.elasticity.anale = Math.max(minAn, Math.round((p.elasticity.anale - decayAmt) * 10) / 10);
    if (p.elasticity.gola > minGo) p.elasticity.gola = Math.max(minGo, Math.round((p.elasticity.gola - decayAmt) * 10) / 10);
    const pm = calcEquipMods(p.equip);
    if (pm.lib_gen > 0) p.voglia = clamp(p.voglia + Math.round(hrs * Math.max(3, pm.lib_gen / 4)), 0, 100);
    else if (p.voglia > 20) p.voglia = Math.max(20, p.voglia - Math.round(hrs * 3));
  }

  if (state.sera && state.sera.sveglia && state.sera.restraints) {
    const rKeys = Object.keys(state.sera.restraints).filter(k => state.sera.restraints[k]);
    if (rKeys.length && !state.sera.pendingRevenge && Math.random() < (hrs * 0.14)) {
      const k = rKeys[Math.floor(Math.random() * rKeys.length)];
      const itemId = state.sera.restraints[k];
      const str = RESTRAINT_STRENGTH[itemId] || 40;
      const resistScore = (state.sera.dominio || 25) * 0.55 + str * 0.55;
      if (Math.random() * 100 > resistScore) {
        delete state.sera.restraints[k];
        state.sera.pendingRevenge = itemId;
        toast('✦ Sera è riuscita a sfilarsi ' + (CAT_MAP[itemId] ? CAT_MAP[itemId].nome : 'un vincolo') + '… stai in guardia!');
        addLog('Sera si è liberata da ' + (CAT_MAP[itemId] ? CAT_MAP[itemId].nome : itemId) + ' e trama vendetta!');
      }
    }
  }

  while (state.cycleAccum >= 360) {
    state.cycleAccum -= 360;
    runCovoPassiveCycle();
    if (state.sera && state.sera.sveglia) {
      state.sera.mood = SERA_MOODS[Math.floor(Math.random() * SERA_MOODS.length)];
    }
  }
}

function runCovoPassiveCycle() {
  const tier = currentCovoTier();
  let goldEarned = 0;
  for (const p of state.prigioniere) {
    ensureSubStats(p);
    if (isInParty(p.id)) continue;
    if (isSubSfinita(p)) {
      p.stress = clamp((p.stress || 0) - 8, 0, 100);
      continue;
    }
    const m = calcEquipMods(p.equip);
    const sInfo = prisonerSetInfo(p);
    if (p.rango === 'sottomessa') {
      if (p.mansione === 'taverna') goldEarned += Math.round((22 + (sInfo.pet >= 2 ? 14 : 0)) * tier.bonus_oro);
      else if (p.mansione === 'bottega') goldEarned += Math.round((28 + (sInfo.pony >= 2 ? 18 : 0)) * tier.bonus_oro * (state.covo.stanze.includes('stalla_pony') ? 1.15 : 1));
      else if (p.mansione === 'covo') p.stress = clamp((p.stress || 0) - (tier.stress_red + (state.covo.stanze.includes('alcova') ? 10 : 0)), 0, 100);
    } else {
      const obGain = Math.min(6, Math.floor(m.ctrl / 12));
      if (obGain > 0) { p.obbedienza = clamp((p.obbedienza || 0) + obGain, 0, 100); p.asservimento = Math.max(p.asservimento, p.obbedienza); }
      if (m.stress > 0) p.stress = clamp((p.stress || 0) + Math.floor(m.stress / 3), 0, 100);
    }
  }
  if (goldEarned > 0) {
    state.stats.oro += goldEarned;
    toast('Ciclo Covo (' + tier.nome + '): +' + goldEarned + ' Oro');
    addLog('Ciclo ' + tier.nome + ': +' + goldEarned + ' Oro dalle Sottomesse.');
  }
}

function areHandsBound() {
  if (!state || !state.equip) return false;
  return ['polsiere_cuoio', 'manette_acciaio', 'guanti_zampa'].includes(state.equip.polsi);
}

function countOwnedEverywhere(itemId) {
  if (!state) return 0;
  const it = CAT_MAP[itemId];
  if (it && it.tent_tier && (state.tentTier || 0) >= it.tent_tier) return 1;
  let tot = bagQty(itemId);
  const bauleIt = (state.baule || []).find(x => x.id === itemId);
  if (bauleIt) tot += bauleIt.qty;
  if (state.equip && Object.values(state.equip).includes(itemId)) tot += 1;
  for (const p of (state.prigioniere || [])) {
    if (p.equip && Object.values(p.equip).includes(itemId)) tot += 1;
  }
  return tot;
}


// ---------------- V1.3 REPUTATION, CAPTURE TOOLS, CLOTHES LOCK & RANDOM ENCOUNTERS ----------------
function addRep(timoreDelta, predaDelta) {
  ensureV1State();
  if (timoreDelta) state.rep.timore = clamp((state.rep.timore || 0) + timoreDelta, 0, 100);
  if (predaDelta) state.rep.preda = clamp((state.rep.preda || 0) + predaDelta, 0, 100);
}

function shopDiscountMult() {
  ensureV1State();
  const skDisc = (getSkillBonuses().shopDisc || 0) / 100;
  const disc = Math.min(0.32, Math.floor((state.rep.timore || 0) / 10) * 0.02 + skDisc);
  return 1 - disc;
}

function effectivePrice(basePrice) {
  return Math.max(5, Math.round(basePrice * shopDiscountMult()));
}

function getAvailableCaptureTool() {
  const priority = ['corda_guinzaglio', 'collare_ferro', 'guinzaglio_corto_pet', 'corde_shibari', 'manette_acciaio', 'collare_estim'];
  for (const id of priority) {
    if (bagQty(id) > 0) return CAT_MAP[id];
  }
  for (const b of (state.bag || [])) {
    const it = CAT_MAP[b.id];
    if (b.qty > 0 && it && it.capture_tool) return it;
  }
  return null;
}

function consumeCaptureToolForPrisoner(p) {
  const tool = getAvailableCaptureTool();
  if (!tool) return null;
  removeBag(tool.id, 1);
  if (!p.equip) p.equip = emptyEquip();
  p.equip[tool.slot] = tool.id;
  return tool;
}

function isPlayerNakedOrHalf() {
  if (!state || !state.equip) return false;
  return !state.equip.torace || !state.equip.gambe;
}

function isClothesLockedBySera() {
  ensureV1State();
  const lk = state.sera ? state.sera.clothesLock : null;
  if (!lk) return false;
  if (lk.mode === 'timer' && typeof lk.untilTotalMin === 'number') {
    if ((state.totalMin || 0) >= lk.untilTotalMin) {
      state.sera.clothesLock = null;
      toast('Il Sigillo di Nudità di Sera è svanito!');
      return false;
    }
    return true;
  }
  if (lk.mode === 'challenge') {
    if ((lk.movesLeft || 0) <= 0) {
      state.sera.clothesLock = null;
      toast('Hai completato la sfida: il Sigillo di Nudità di Sera si è sciolto!');
      return false;
    }
    return true;
  }
  return false;
}

function applySeraClothesLock(mode) {
  ensureV1State();
  if (!state.sera.sveglia) return;
  if (mode === 'challenge') {
    state.sera.clothesLock = { mode: 'challenge', movesLeft: 2, desc: 'Cammina nudo in 2 luoghi/spostamenti (o entra così da Ottavia) per sciogliere il Sigillo!' };
  } else {
    const dur = 150; // 2.5 ore di gioco
    state.sera.clothesLock = { mode: 'timer', untilTotalMin: (state.totalMin || 0) + dur, desc: 'Sera ti impedisce di rivestirti per 2 ore e mezza!' };
  }
  toast('✦ Sera ha lanciato il Sigillo di Nudità sui tuoi vestiti!');
}

function openRepModal() {
  ensureV1State();
  const discPct = Math.round((1 - shopDiscountMult()) * 100);
  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>⚔ Timore nei Bassifondi: ' + state.rep.timore + '/100</strong><span class="pill-gold">Sconto Negozi: -' + discPct + '%</span></div>' +
      '<div class="s-bar"><i class="b-ds" style="width:' + state.rep.timore + '%"></i></div>' +
      '<div class="muted" style="font-size:12px">Sale quando vinci scontri, domini, catturi e porti prigionieri al guinzaglio in città. Più è alto, più ottieni sconti dai mercanti, omaggi per strada e rispetto dagli sgherri.</div>' +
    '</div>' +
    '<div class="m-card">' +
      '<div class="m-row"><strong>🔥 Fama da Preda: ' + state.rep.preda + '/100</strong><span class="pill-muted">' + (state.rep.preda >= 35 ? 'Passanti molto sfrontati!' : 'Contenuta') + '</span></div>' +
      '<div class="s-bar"><i class="b-lib" style="width:' + state.rep.preda + '%"></i></div>' +
      '<div class="muted" style="font-size:12px">Sale quando giri nudo o legato in pubblico, accetti perquisizioni/umiliazioni o perdi scontri. Più è alta, più mercanti, guardie e bulli osano metterti le mani addosso o farti proposte sporche!</div>' +
    '</div>';
  openModal('⚖ Reputazione nei Bassifondi di Kharven', html);
}


// ---------------- V1.5 SUB REALISTIC STATS, ELASTICITY (48h DECAY), PARTY & FURNITURES ----------------
const RESTRAINT_STRENGTH = {
  polsiere_cuoio: 25, benda_stoffa: 20, bavaglio_sfera: 35, collare_ferro: 55,
  corde_shibari: 50, cavigliere_catena: 60, manette_acciaio: 78, collare_estim: 88,
  plug_piccolo: 30, morsetti_capezzoli: 25, cintura_castita: 82, gabbia_castita: 82
};

function ensureSubStats(p) {
  if (!p) return;
  if (typeof p.energy !== 'number') p.energy = 100;
  if (typeof p.voglia !== 'number') p.voglia = 25;
  if (typeof p.asservimento !== 'number') p.asservimento = p.obbedienza || 45;
  if (!p.areaLv) p.areaLv = { gola: 0, anale: 0, bondage: 0, impatto: 0, edging: 0, pet: 0, medical: 0, sissy: 0 };
  if (typeof p.areaLv.sissy !== 'number') p.areaLv.sissy = 0;
  if (!Array.isArray(p.masteredDisciplines)) p.masteredDisciplines = [];
  if (!Array.isArray(p.pumps)) p.pumps = [];
  if (typeof p.lactating !== 'boolean') p.lactating = false;
  if (typeof p.fem !== 'number') p.fem = /femboy/i.test(p.archetipo || '') ? 60 : 0;
  getSubCharacter(p);
  if (!p.elasticity) p.elasticity = { gola: 0, anale: 0 };
  if (typeof p.sfinitaUntil !== 'number') p.sfinitaUntil = 0;
  if (!p.soreUntil) p.soreUntil = {};
  if (!p.equip) p.equip = emptyEquip();
  const prof = (TRAINING && TRAINING.sub_profiles && TRAINING.sub_profiles[p.id]) ? TRAINING.sub_profiles[p.id] : null;
  if (!p.affinities) p.affinities = prof ? prof.aff.slice() : ['gola', 'edging', 'impatto'];
  if (!p.limits) p.limits = prof ? prof.lim.slice() : ['anale', 'medical', 'pet'];
  if (!Array.isArray(p.clinicDone)) p.clinicDone = [];
  if (!p.clinicMods) p.clinicMods = { minElAnale: 0, minElGola: 0, painRed: {}, eneRecMult: 1.0, soreMult: 1.0, bonusHp: 0 };
  if (!p.clinicMods.painRed) p.clinicMods.painRed = {};
  if (typeof p.clinicMods.minElAnale !== 'number') p.clinicMods.minElAnale = 0;
  if (typeof p.clinicMods.minElGola !== 'number') p.clinicMods.minElGola = 0;
  if (typeof p.clinicMods.eneRecMult !== 'number') p.clinicMods.eneRecMult = 1.0;
  if (typeof p.clinicMods.soreMult !== 'number') p.clinicMods.soreMult = 1.0;
  if (typeof p.clinicMods.bonusHp !== 'number') p.clinicMods.bonusHp = 0;
  if ((p.elasticity.anale || 0) < p.clinicMods.minElAnale) p.elasticity.anale = p.clinicMods.minElAnale;
  if ((p.elasticity.gola || 0) < p.clinicMods.minElGola) p.elasticity.gola = p.clinicMods.minElGola;
}

function isSubSfinita(p) {
  ensureSubStats(p);
  return (p.sfinitaUntil || 0) > (state.totalMin || 0);
}

function isSubSore(p, area) {
  ensureSubStats(p);
  return area && (p.soreUntil[area] || 0) > (state.totalMin || 0);
}

function hoursLeft(untilMin) {
  const rem = Math.max(0, (untilMin || 0) - (state.totalMin || 0));
  return Math.ceil(rem / 60);
}

function countToolInCovoOrBag(itemId) {
  let n = bagQty(itemId);
  const b = (state.baule || []).find(x => x.id === itemId);
  if (b) n += b.qty;
  if (state.equip && Object.values(state.equip).includes(itemId)) n += 1;
  return n;
}

function consumeFromBagOrBaule(itemId, qty) {
  let rem = qty || 1;
  const inBag = bagQty(itemId);
  if (inBag > 0) {
    const take = Math.min(inBag, rem);
    removeBag(itemId, take);
    rem -= take;
  }
  if (rem > 0) {
    const b = (state.baule || []).find(x => x.id === itemId);
    if (b && b.qty >= rem) {
      b.qty -= rem;
      state.baule = state.baule.filter(x => x.qty > 0);
      rem = 0;
    }
  }
  return rem === 0;
}

function hasAnyToolFromList(ids) {
  if (!ids || !ids.length) return true;
  return ids.some(id => countToolInCovoOrBag(id) > 0);
}

function covoHasFurnitureFor(area) {
  const list = (STORY && STORY.forniture_bdsm) ? STORY.forniture_bdsm : [];
  const owned = (state.covo && state.covo.forniture) ? state.covo.forniture : [];
  return list.find(f => owned.includes(f.id) && (f.holds || []).includes(area)) || null;
}

function getActivePartyMembers() {
  ensureV1State();
  return (state.party || []).map(id => state.prigioniere.find(p => p.id === id)).filter(Boolean);
}

function isInParty(prigId) {
  return (state.party || []).includes(prigId);
}

function isPenetrationMove(moveId) {
  return ['sub_facefuck', 'sub_doggy_brutal', 'sub_doppia_pen', 'sub_gola_profonda_max', 'sub_double_anal'].includes(moveId);
}

function moveLockReason(m) {
  if (!m) return null;
  if (isPenetrationMove(m.id)) {
    if (state.genere === 'uomo' && state.equip && state.equip.castita) {
      return '🔒 Bloccata dalla Castità!';
    }
    if (state.genere === 'donna' && !(state.equip && state.equip.strapon)) {
      return '🔒 Richiede Strap-on indossato nello slot Strap-on!';
    }
    if (m.id === 'sub_double_anal' && state.genere === 'donna' && state.equip.strapon !== 'strapon_doppio_xl' && countToolInCovoOrBag('dildo_xl') <= 0) {
      return '🔒 Richiede Strap-on Doppio XL o Fallo XL!';
    }
  }
  return null;
}


// ---------------- V1.6.1 SONNO/ENERGIE (ENE), SET COMPLETI & REAZIONI VISIBILI ----------------
const SET_DEFS = [
  // 16 SET ORIGINALI / CLASSICI
  { id: 'bunny',            shop: 'clandestino', kind: 'sub', gender_tag: 'donna',  nome: 'Set Coniglietta (Bunny)',              minFull: 4, pieces: ['bunny_orecchie', 'bunny_body', 'bunny_intimo', 'bunny_calze', 'bunny_tacchi', 'bunny_coda_plug'], stats: { ep: 4 }, bonusTxt: '+4 EP · Mance altissime in Taverna/Club (+Preda)' },
  { id: 'rigger',           shop: 'bottega',     kind: 'dom', gender_tag: 'unisex', nome: 'Set Rigger / Shibari',                 minFull: 4, pieces: ['rigger_kimono', 'rigger_intimo', 'rigger_cosce', 'rigger_sandali', 'rigger_collo'], stats: { ep: 4, atk: 2 }, bonusTxt: '+4 EP, +2 ATK · Rispetto nei Bassifondi (+Timore)' },
  { id: 'mistress',         shop: 'clandestino', kind: 'dom', gender_tag: 'donna',  nome: 'Set Dom / Mistress',                   minFull: 4, pieces: ['mistress_corsetto', 'mistress_intimo', 'mistress_pantaloni', 'mistress_stivali', 'mistress_guanti'], stats: { ep: 5, atk: 3 }, bonusTxt: '+5 EP, +3 ATK · Sottomette clienti & passanti (+Timore)' },
  { id: 'maid',             shop: 'bottega',     kind: 'sub', gender_tag: 'donna',  nome: 'Set Maid Gotica',                      minFull: 4, pieces: ['maid_abito', 'maid_intimo', 'maid_calze', 'maid_scarpe', 'maid_cerchietto'], stats: { ep: 4, spd: 2 }, bonusTxt: '+4 EP, +2 SPD · Servizio speciale & mance extra da Ottavia' },
  { id: 'suora',            shop: 'clandestino', kind: 'sub', gender_tag: 'donna',  nome: 'Set Suora Oscura',                     minFull: 4, pieces: ['suora_tunica', 'suora_intimo', 'suora_calze', 'suora_stivaletti', 'suora_velo'], stats: { ep: 4, mag: 3 }, bonusTxt: '+4 EP, +3 MAG · Sguardi scandalizzati in tutta Kharven' },
  { id: 'pet',              shop: 'bottega',     kind: 'sub', gender_tag: 'unisex', nome: 'Set Petplay Completo',                 minFull: 3, pieces: ['maschera_pet', 'guanti_zampa', 'guinzaglio_corto_pet', 'plug_coda_volpe'], stats: { ep: 4, def: 2 }, bonusTxt: '+4 EP, +2 DEF, +30% Ctrl · Reazioni Petplay ovunque' },
  { id: 'pony',             shop: 'bottega',     kind: 'sub', gender_tag: 'unisex', nome: 'Set Ponyplay Completo',                minFull: 3, pieces: ['finimenti_pony', 'briglia_morso_pony', 'paraocchi_pony', 'stivali_zoccolo_pony', 'plug_coda_equina'], stats: { ep: 4, def: 3 }, bonusTxt: '+4 EP, +3 DEF · Abilita Bisacce/Basto Soma Ponyplay' },
  { id: 'latex',            shop: 'clandestino', kind: 'sub', gender_tag: 'unisex', nome: 'Set Latex & Cerniere',                 minFull: 4, pieces: ['catsuit_latex', 'latex_intimo', 'latex_calze', 'latex_stivali', 'cappuccio_latex'], stats: { ep: 6, def: 3 }, bonusTxt: '+6 EP, +3 DEF · Pelle lucida che accende Club & Commissioni' },
  { id: 'harem',            shop: 'bottega',     kind: 'sub', gender_tag: 'donna',  nome: 'Set Cortigiana dell\'Harem',           minFull: 4, pieces: ['harem_velo_torace', 'harem_intimo', 'harem_veli_gambe', 'harem_sandali', 'harem_velo_viso'], stats: { ep: 5, spd: 3 }, bonusTxt: '+5 EP, +3 SPD · Danzatrice ipnotica (+Mance Club)' },
  { id: 'infermiera',       shop: 'ambulatorio', kind: 'sub', gender_tag: 'donna',  nome: 'Set Infermiera della Clinica',         minFull: 4, pieces: ['camice_aperto', 'inf_intimo', 'inf_calze', 'inf_tacchi', 'inf_cuffia'], stats: { ep: 4, res: 3, mag: 2 }, bonusTxt: '+4 EP, +3 RES, +2 MAG · Clinica & Servizi Sub' },
  { id: 'sacerdotessa',     shop: 'clandestino', kind: 'dom', gender_tag: 'donna',  nome: 'Set Sacerdotessa Cremisi',             minFull: 4, pieces: ['sac_veste', 'sac_intimo', 'sac_calze', 'sac_stivali', 'sac_corona'], stats: { ep: 6, mag: 5 }, bonusTxt: '+6 EP, +5 MAG · Potenzia magie d\'Ombra e Rituali' },
  { id: 'corsara',          shop: 'bottega',     kind: 'dom', gender_tag: 'donna',  nome: 'Set Corsara dei Canali',               minFull: 4, pieces: ['cors_giubba', 'cors_intimo', 'cors_pantaloni', 'cors_stivali', 'cors_cappello'], stats: { atk: 4, spd: 4, ep: 3 }, bonusTxt: '+4 ATK, +4 SPD, +3 EP · Ideale per Lame e Spade' },
  { id: 'schiava',          shop: 'clandestino', kind: 'sub', gender_tag: 'donna',  nome: 'Set Schiava in Catene',                minFull: 4, pieces: ['sch_catene_torace', 'perizoma_catene', 'sch_catene_cosce', 'sch_sandali_catena', 'sch_collare_catena'], stats: { ep: 6 }, bonusTxt: '+6 EP, +25% Ctrl · Resa massima in Subspace' },
  { id: 'assassina',        shop: 'clandestino', kind: 'dom', gender_tag: 'donna',  nome: 'Set Assassina d\'Ombra',               minFull: 4, pieces: ['ass_corpetto', 'ass_intimo', 'ass_gambali', 'ass_stivali', 'ass_maschera'], stats: { atk: 6, spd: 6, ep: 3 }, bonusTxt: '+6 ATK, +6 SPD, +3 EP · Colpi rapidi e letali' },
  { id: 'collegiale',       shop: 'bottega',     kind: 'sub', gender_tag: 'donna',  nome: 'Set Collegiale Gotica',                minFull: 4, pieces: ['coll_camicetta', 'coll_intimo', 'coll_gonna_calze', 'coll_scarpe', 'coll_fiocco'], stats: { ep: 4, spd: 2 }, bonusTxt: '+4 EP, +2 SPD · Provocazione (+Mance Taverna)' },
  { id: 'reggente',         shop: 'clandestino', kind: 'dom', gender_tag: 'unisex', nome: 'Set Reggente d\'Ossidiana',            minFull: 4, pieces: ['reg_mantello_corazza', 'reg_intimo', 'reg_pantaloni', 'reg_stivali', 'reg_diadema'], stats: { atk: 6, def: 5, mag: 4, ep: 7 }, bonusTxt: '+6 ATK, +5 DEF, +4 MAG, +7 EP · Armatura del Trono' },

  // 12 NUOVI SET MASCHILI (DOM & SUB)
  { id: 'leather_master',   shop: 'clandestino', kind: 'dom', gender_tag: 'uomo',   nome: 'Set Signore del Cuoio (Leather)',      minFull: 4, pieces: ['lm_giacca', 'lm_jock', 'lm_chaps', 'lm_stivali', 'lm_guanti'], stats: { atk: 5, def: 4, ep: 6 }, bonusTxt: '+5 ATK, +4 DEF, +6 EP · Icona Dom maschile (+Timore & +Commissioni)' },
  { id: 'inquisitore',      shop: 'clandestino', kind: 'dom', gender_tag: 'uomo',   nome: 'Set Inquisitore d\'Ossidiana',         minFull: 4, pieces: ['inq_soprabito', 'inq_intimo', 'inq_pantaloni', 'inq_stivali', 'inq_gorgiera'], stats: { atk: 5, def: 6, mag: 4, ep: 5 }, bonusTxt: '+5 ATK, +6 DEF, +4 MAG, +5 EP · Comando implacabile & Keyholder' },
  { id: 'nobile_velluto',   shop: 'clandestino', kind: 'dom', gender_tag: 'uomo',   nome: 'Set Nobile della Corte di Velluto',    minFull: 4, pieces: ['nob_redingote', 'nob_intimo', 'nob_pantaloni', 'nob_stivali', 'nob_guanti'], stats: { ep: 7, mag: 3, spd: 3 }, bonusTxt: '+7 EP, +3 MAG, +3 SPD · Aristocratico decadente (+Mance VIP)' },
  { id: 'capitano_canali',  shop: 'bottega',     kind: 'dom', gender_tag: 'uomo',   nome: 'Set Capitano dei Canali',              minFull: 4, pieces: ['cap_giubba', 'cap_intimo', 'cap_pantaloni', 'cap_stivali', 'cap_bandana'], stats: { atk: 4, def: 3, spd: 3, ep: 3 }, bonusTxt: '+4 ATK, +3 DEF, +3 SPD, +3 EP · Padrone dei moli e sciabole' },
  { id: 'gladiatore_fossa', shop: 'bottega',     kind: 'dom', gender_tag: 'uomo',   nome: 'Set Gladiatore della Fossa',           minFull: 4, pieces: ['gla_spallaccio', 'gla_intimo', 'gla_schinieri', 'gla_stivali', 'gla_polsi'], stats: { atk: 6, def: 4, ep: 4 }, bonusTxt: '+6 ATK, +4 DEF, +4 EP · Dominio brutale nell\'arena' },
  { id: 'rigger_uomo',      shop: 'bottega',     kind: 'dom', gender_tag: 'uomo',   nome: 'Set Rigger Maschile',                  minFull: 4, pieces: ['rgm_haori', 'rgm_obi', 'rgm_pantaloni', 'rgm_sandali', 'rgm_polsiere'], stats: { ep: 5, spd: 3, atk: 2 }, bonusTxt: '+5 EP, +3 SPD, +2 ATK · +25% efficacia vincoli Shibari' },
  { id: 'pup_uomo',         shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   nome: 'Set Pup / Sub Maschile',               minFull: 4, pieces: ['pup_harness', 'pup_jock', 'pup_chaps', 'pup_collare', 'pup_stivali'], stats: { ep: 5, spd: 2 }, bonusTxt: '+5 EP, +2 SPD, +20% Ctrl · Perfetto per sottomissione e guinzaglio' },
  { id: 'militare',         shop: 'bottega',     kind: 'dom', gender_tag: 'uomo',   nome: 'Set Militare / Ufficiale',             minFull: 4, pieces: ['mil_giacca', 'mil_intimo', 'mil_pantaloni', 'mil_stivali', 'mil_berretto'], stats: { atk: 4, def: 5, res: 3, ep: 3 }, bonusTxt: '+4 ATK, +5 DEF, +3 RES, +3 EP · Disciplina rigida & autorità' },
  { id: 'sacerdote',        shop: 'clandestino', kind: 'dom', gender_tag: 'uomo',   nome: 'Set Sacerdote Oscuro',                 minFull: 4, pieces: ['sao_tonaca', 'sao_intimo', 'sao_pantaloni', 'sao_stivali', 'sao_collare'], stats: { mag: 6, res: 4, ep: 5 }, bonusTxt: '+6 MAG, +4 RES, +5 EP · Confessionale proibito' },
  { id: 'cultista',         shop: 'clandestino', kind: 'dom', gender_tag: 'uomo',   nome: 'Set Cultista dell\'Eclissi',           minFull: 4, pieces: ['cul_veste', 'cul_intimo', 'cul_gambali', 'cul_calzari', 'cul_maschera'], stats: { mag: 7, ep: 5, res: 3 }, bonusTxt: '+7 MAG, +5 EP, +3 RES · Potenzia magie d\'Ombra & vincoli' },
  { id: 'carceriere',       shop: 'bottega',     kind: 'dom', gender_tag: 'uomo',   nome: 'Set Carceriere dei Sotterranei',       minFull: 4, pieces: ['car_pettorina', 'car_intimo', 'car_pantaloni', 'car_stivali', 'car_polsi'], stats: { atk: 4, def: 5, ep: 4 }, bonusTxt: '+4 ATK, +5 DEF, +4 EP · +25% controllo prigionieri' },
  { id: 'prigioniero',      shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   nome: 'Set Prigioniero in Catene',            minFull: 4, pieces: ['prg_stracci', 'prg_intimo', 'prg_braghe', 'prg_caviglie', 'prg_collare'], stats: { ep: 5, spd: 2 }, bonusTxt: '+5 EP, +2 SPD · Accelera crescita Subspace & dolore' },

  // 7 NUOVI SET FEMBOY / SISSY
  { id: 'fb_principessa',   shop: 'clandestino', kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Sissy Principessa in Pizzo',     minFull: 4, pieces: ['fbp_abito', 'fbp_intimo', 'fbp_calze', 'fbp_scarpe', 'fbp_diadema'], stats: { ep: 7, spd: 3 }, bonusTxt: '+7 EP, +3 SPD · +35% mance Femboy & Club' },
  { id: 'fb_goth',          shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Femboy Gotico & Rete',           minFull: 4, pieces: ['fbg_top', 'fbg_intimo', 'fbg_calze', 'fbg_stivali', 'fbg_choker'], stats: { ep: 5, spd: 3 }, bonusTxt: '+5 EP, +3 SPD · Look dark provocante (+Preda)' },
  { id: 'fb_maid',          shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Camerierina / Maid Sissy',       minFull: 4, pieces: ['fbm_abito', 'fbm_intimo', 'fbm_calze', 'fbm_scarpe', 'fbm_cerchietto'], stats: { ep: 6, spd: 2 }, bonusTxt: '+6 EP, +2 SPD · Mance altissime in Taverna & Privé' },
  { id: 'fb_bunny',         shop: 'clandestino', kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Coniglietto da Privé',           minFull: 4, pieces: ['fbb_body', 'fbb_intimo', 'fbb_calze', 'fbb_tacchi', 'fbb_orecchie'], stats: { ep: 7, spd: 2 }, bonusTxt: '+7 EP, +2 SPD · Stella del Palco del Vizio' },
  { id: 'fb_collegiale',    shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Collegiale Sissy',               minFull: 4, pieces: ['fbc_camicia', 'fbc_intimo', 'fbc_gonna', 'fbc_scarpe', 'fbc_cravatta'], stats: { ep: 5, spd: 3 }, bonusTxt: '+5 EP, +3 SPD · Perfetto per Sissy Walk' },
  { id: 'fb_latex',         shop: 'clandestino', kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Femboy in Latex & Cerniere',     minFull: 4, pieces: ['fbl_catsuit', 'fbl_intimo', 'fbl_calze', 'fbl_stivali', 'fbl_collare'], stats: { ep: 7, def: 3 }, bonusTxt: '+7 EP, +3 DEF · Esposizione estrema con gabbietta' },
  { id: 'fb_novizio',       shop: 'clandestino', kind: 'sub', gender_tag: 'uomo',   femboy: true, nome: 'Set Novizio Sconsacrato',            minFull: 4, pieces: ['fbn_tunica', 'fbn_intimo', 'fbn_calze', 'fbn_scarpe', 'fbn_velo'], stats: { ep: 6, mag: 4 }, bonusTxt: '+6 EP, +4 MAG · Scandalo e incantesimi sensuali' },

  // 5 NUOVI STILI FETISH SUB (VACCA, TORO, GIMP, DOLL, HUMAN FURNITURE)
  { id: 'hucow_vacca',      shop: 'bottega',     kind: 'sub', gender_tag: 'donna',  nome: 'Set Vacca da Mungitura (Hucow)',       minFull: 4, pieces: ['hcw_imbrac', 'hcw_intimo', 'hcw_corna', 'hcw_campanaccio', 'hcw_coda'], stats: { ep: 6 }, bonusTxt: '+6 EP · +35% Resa Latte Hucow in mungitura!' },
  { id: 'hucow_toro',       shop: 'bottega',     kind: 'sub', gender_tag: 'uomo',   nome: 'Set Toro da Mungitura (Bull)',         minFull: 4, pieces: ['hcb_harness', 'hcb_jock', 'hcb_corna', 'hcb_campanaccio', 'hcb_coda'], stats: { ep: 6, atk: 2 }, bonusTxt: '+6 EP, +2 ATK · +35% Resa Sperma/Essenza!' },
  { id: 'gimp_enclosure',   shop: 'clandestino', kind: 'sub', gender_tag: 'unisex', nome: 'Set Gimp / Total Enclosure',           minFull: 4, pieces: ['gmp_tuta', 'gmp_cappuccio', 'gmp_guanti', 'gmp_gambe', 'gmp_stivali'], stats: { ep: 7, def: 4, res: 3 }, bonusTxt: '+7 EP, +4 DEF, +3 RES · Riduce gas nei Dungeon' },
  { id: 'doll_vivente',     shop: 'clandestino', kind: 'sub', gender_tag: 'unisex', nome: 'Set Bambola Vivente (Doll)',           minFull: 4, pieces: ['dll_corsetto', 'dll_maschera', 'dll_intimo', 'dll_calze', 'dll_ballet'], stats: { ep: 8 }, bonusTxt: '+8 EP · Oggetto vivente d\'élite (+Mance VIP)' },
  { id: 'human_furniture',  shop: 'clandestino', kind: 'sub', gender_tag: 'unisex', nome: 'Set Mobili Umani (Human Furniture)',   minFull: 3, pieces: ['hf_imbrac', 'hf_ginocch', 'hf_polsi', 'hf_bavaglio'], stats: { ep: 6, def: 4 }, bonusTxt: '+6 EP, +4 DEF · +40% incassi Salone VIP' }
];

// 6 SET GIOCATTOLI COMPLETI (CUMULABILI COI SET VESTIARIO!)
const TOY_SET_DEFS = [
  { id: 'toy_castita',    shop: 'clandestino', nome: 'Set Castità & Negazione',           minFull: 3, pieces: ['gabbia_castita', 'pesi_capezzoli', 'plug_negazione_blocco', 'toy_anello_negazione'], stats: { ep: 5 }, bonusTxt: '+5 EP, +30% Sens. · Alimenta Subspace ed Edging a ogni turno!' },
  { id: 'toy_clinica',    shop: 'ambulatorio', nome: 'Set Clinica & Sounding',            minFull: 3, pieces: ['sonda_estim_bipolare', 'speculum_anale', 'apribocca_metallo', 'guanti_lattice'], stats: { ep: 5, mag: 4 }, bonusTxt: '+5 EP, +4 MAG · Potenzia scariche cliniche e magie erotiche!' },
  { id: 'toy_pet_code',   shop: 'bottega',     nome: 'Set Pet & Code',                    minFull: 3, pieces: ['plug_coda_volpe', 'guinzaglio_corto_pet', 'cavigliere_campanelli', 'toy_campanelli_seni'], stats: { ep: 4, spd: 2 }, bonusTxt: '+4 EP, +2 SPD, +25% Ctrl · Tintinnio provocante & resa Petplay' },
  { id: 'toy_privazione', shop: 'clandestino', nome: 'Set Silenzio & Privazione',         minFull: 3, pieces: ['cappuccio_latex', 'bavaglio_oring', 'toy_manette_silenzio', 'toy_cavigliere_silenzio'], stats: { ep: 6, res: 3 }, bonusTxt: '+6 EP, +3 RES, +35% Ctrl · Ipersensibilità totale al buio!' },
  { id: 'toy_vincoli',    shop: 'bottega',     nome: 'Set Vincoli Pesanti',               minFull: 3, pieces: ['collare_ferro', 'corde_shibari', 'cavigliere_catena', 'morsetti_capezzoli'], stats: { ep: 5, def: 4 }, bonusTxt: '+5 EP, +4 DEF, +30% Ctrl · Disciplina pesante & resistenza masochista' },
  { id: 'toy_strapon',    shop: 'clandestino', nome: 'Set Strap-on & Dominio',            minFull: 3, pieces: ['strapon_doppio_xl', 'vibratore_farfalla', 'toy_polsiere_dom', 'toy_collare_padrone'], stats: { atk: 5, ep: 6 }, domMult: 1.18, bonusTxt: '+5 ATK, +6 EP, +18% Danni/Libido Mosse Dom!' }
];

function activeSetOn(entity) {
  if (!entity || !entity.equip) return null;
  const worn = new Set(Object.values(entity.equip).filter(Boolean));
  for (const sd of SET_DEFS) {
    const cnt = sd.pieces.filter(id => worn.has(id)).length;
    if (cnt >= sd.minFull) return { def: sd, count: cnt };
  }
  return null;
}

function activeToySetOn(entity) {
  if (!entity || !entity.equip) return null;
  const worn = new Set(Object.values(entity.equip).filter(Boolean));
  for (const td of TOY_SET_DEFS) {
    const cnt = td.pieces.filter(id => worn.has(id)).length;
    if (cnt >= td.minFull) return { def: td, count: cnt };
  }
  return null;
}

function energyTier(val) {
  const v = typeof val === 'number' ? val : (state && state.stats ? state.stats.ene : 100);
  if (v >= 60) return { id: 'fresco', label: 'Fresco', mult: 1.0, cls: '' };
  if (v >= 30) return { id: 'stanco', label: 'Stanco (-15% ATK/SPD)', mult: 0.85, cls: 'is-tired' };
  if (v >= 10) return { id: 'esausto', label: 'Esausto (-30% · No Lavoro/Training)', mult: 0.70, cls: 'is-exhausted' };
  return { id: 'collasso', label: 'Collasso Imminente!', mult: 0.55, cls: 'is-exhausted' };
}

function spendEnergy(amt, allowCollapse) {
  ensureV1State();
  state.stats.ene = clamp((state.stats.ene || 0) - (amt || 0), 0, state.stats.ene_max || 100);
  state.survival.stanchezza = 100 - state.stats.ene;
  if (allowCollapse && state.stats.ene <= 0 && !state.combat && !state.activeEncounter && state.hub !== 'covo_sotterraneo' && state.hub !== 'stanza_ottavia') {
    triggerCollapseInAlley();
    return true;
  }
  return false;
}

function triggerCollapseInAlley() {
  ensureV1State();
  const lostGold = Math.min(state.stats.oro, 12 + Math.floor(Math.random() * 16));
  state.stats.oro = Math.max(0, state.stats.oro - lostGold);
  state.stats.ene = 42;
  state.survival.stanchezza = 58;
  advanceMinutes(300, true);
  addRep(0, 8);
  let extra = '';
  const badges = ['Collasso da Sonno!', '+5 Ore', 'ENE → 42%', '+8 Preda'];
  if (lostGold > 0) badges.push('-' + lostGold + ' Oro');
  if (state.equip.torace && Math.random() < 0.55) {
    const stripped = CAT_MAP[state.equip.torace];
    state.equip.torace = null;
    extra = ' Quando riprendi conoscenza sul selciato umido scopri che ti hanno persino sfilato e rubato **' + (stripped ? stripped.nome : 'gli abiti') + '**, lasciandoti mezzo nudo al freddo!';
    badges.push('Abiti Rubati!');
  } else if (!state.equip.polsi && Math.random() < 0.45) {
    state.equip.polsi = 'polsiere_cuoio';
    extra = ' Come se non bastasse, prima di andarsene ti hanno chiuso delle **Polsiere in Cuoio** dietro la schiena per puro sfregio!';
    badges.push('Legato nel sonno!');
  }
  pushFeed({ kind: 'divider', text: '💤 COLLASSO DA ESAURIMENTO · ' + formatClock() });
  pushFeed({
    kind: 'enemy',
    title: 'Crollo nei Vicoli di Kharven!',
    text: 'Hai tirato troppo la corda senza dormire: la vista si annerisce all\'improvviso, le ginocchia cedono e crolli addormentat' + (state.genere === 'donna' ? 'a' : 'o') + ' in un portone buio!\n\nTi risvegli cinque ore più tardi col corpo indolenzito, l\'aria gelida addosso e il borsello più leggero' + (lostGold ? ' (-' + lostGold + ' Oro)' : '') + '.' + extra + ' Raggiungi il Covo o usa la Tenda prima di svenire di nuovo!',
    badges
  });
  addLog('Sei crollato per mancanza di sonno nei vicoli (-' + lostGold + ' Oro).');
  autoSave();
  renderHud();
}

function hasVisibleTailOrToy() {
  if (!state || !state.equip) return null;
  const tailIds = ['plug_coda_volpe', 'plug_coda_equina', 'bunny_coda_plug'];
  if (tailIds.includes(state.equip.posteriore)) return CAT_MAP[state.equip.posteriore];
  if (isPlayerNakedOrHalf() && state.equip.castita) return CAT_MAP[state.equip.castita];
  if (state.equip.collo === 'collare_ferro' || state.equip.collo === 'collare_estim') return CAT_MAP[state.equip.collo];
  return null;
}

function performSleep(hours, recoverPct, whereName) {
  ensureV1State();
  const mins = (hours || 7) * 60;
  advanceMinutes(mins, true);
  state.stats.ene = clamp(state.stats.ene + (recoverPct || 100), 0, state.stats.ene_max || 100);
  state.survival.stanchezza = 100 - state.stats.ene;
  state.stats.hp = state.stats.hp_max;
  state.stats.mp = state.stats.mp_max;
  const badges = ['Sonno: ' + hours + 'h', 'ENE ' + state.stats.ene + '%', 'HP/MP 100%'];
  pushFeed({ kind: 'divider', text: '🌙 RIPOSO · ' + whereName + ' · ' + formatClock() });
  pushFeed({
    kind: 'story',
    title: 'Risveglio — ' + whereName,
    text: 'Dormi profondamente per **' + hours + ' ore** fino alle **' + formatClock() + ' (' + currentPhaseName() + ')**. I muscoli si sciolgono, il Marchio torna calmo e le tue compagne nel Covo recuperano forze mentre la città cambia turno.',
    badges
  });
  addLog('Hai dormito ' + hours + ' ore (' + whereName + ').');
  autoSave();
  renderHub();
  if (state.sera && state.sera.sveglia) maybeTriggerSeraRandom('rest');
}


// ---------------- V1.6.3 DYNAMIC SUB STANCE, 6 PG TRAINING BARS (50 MOVES) & SERA WARNING ----------------
function currentStance() {
  if (!state || !state.stats) return 'switch';
  const ds = state.stats.dom_sub || 0;
  if (ds <= -10) return 'sub';
  if (ds >= 10) return 'dom';
  return 'switch';
}

function stanceLabel(st) {
  const s = st || currentStance();
  if (s === 'sub') return 'SUB (Curva Inversa)';
  if (s === 'dom') return 'DOM (Padrone)';
  return 'SWITCH (Bilanciato)';
}

function pgSubLevel(area) {
  if (!state || !state.pgSubTrain) return 0;
  return clamp(Math.floor((state.pgSubTrain[area] || 0) / 100), 0, 10);
}

function pgDomLevel(area) {
  if (!state || !state.pgDomTrain) return 0;
  return clamp(Math.floor((state.pgDomTrain[area] || 0) / 100), 0, 10);
}

function playerWeaponItem() {
  if (!state || !state.equip || !state.equip.arma) return null;
  return CAT_MAP[state.equip.arma] || null;
}

function playerWeaponLabel() {
  const w = playerWeaponItem();
  return w ? w.nome : 'le mani nude';
}

function enemyWeaponItem(en) {
  if (!en || !en.arma) return null;
  return CAT_MAP[en.arma] || null;
}

function enemyWeaponLabel(en) {
  const w = enemyWeaponItem(en);
  return w ? w.nome : 'le mani nude';
}

function currentDayNumber() {
  return Math.floor((state && state.totalMin ? state.totalMin : 0) / 1440) + 1;
}

// ---- PART 2: DYNAMIC COMPOSITIONAL COMBAT NARRATION ENGINE ----
function composePlayerProse(baseText, en, mode) {
  const paras = [];
  if (baseText) paras.push(baseText);
  const L = COMBAT_LAYERS || {};
  const N = en.nome.split(',')[0];
  const wItem = playerWeaponItem();
  const wCat = wItem ? (wItem.weapon_cat || 'nude') : 'nude';
  const wName = wItem ? wItem.nome : 'le mani nude';

  // 1. Weapon sensory flavor (for fisico / dom moves when weapon is relevant)
  if ((mode === 'fisico' || mode === 'dom') && L.weapon_player && L.weapon_player[wCat] && Math.random() < 0.72) {
    const wp = pickFreshScene(L.weapon_player[wCat], 'wp_' + wCat, { N, W: wName }, en.genere);
    if (wp && !baseText.includes(wName)) paras.push(wp);
  }

  // 2. Dynamic target state reaction (Culmine > Legato > Esposto > Scomposto > Sbilanciato)
  const isBound = (en.statuses || []).some(s => /Legat/i.test(s.nome));
  let stKey = null;
  if (en.culmine && L.target_state && L.target_state.Culmine) stKey = 'Culmine';
  else if (isBound && L.target_state && L.target_state.Legato) stKey = 'Legato';
  else if (en.abiti === 'Esposto' && L.target_state && L.target_state.Esposto) stKey = 'Esposto';
  else if (en.postura === 'Sbilanciato' && L.target_state && L.target_state.Sbilanciato && Math.random() < 0.6) stKey = 'Sbilanciato';
  else if (en.abiti === 'Scomposto' && L.target_state && L.target_state.Scomposto && Math.random() < 0.55) stKey = 'Scomposto';
  if (stKey) {
    const sp = pickFreshScene(L.target_state[stKey], 'ts_' + stKey, { N, W: wName }, en.genere);
    if (sp) paras.push(sp);
  }

  // 3. Player physical condition flavor (Subspace / Nudity / Gag / Chastity)
  const vt = vogliaTier(state.stats.libido, state.stats.libido_max);
  let psKey = null;
  if (vt.id === 'subspace' && L.player_state && L.player_state.Subspace && Math.random() < 0.55) psKey = 'Subspace';
  else if (state.equip && state.equip.bocca && L.player_state && L.player_state.Gagged && Math.random() < 0.50) psKey = 'Gagged';
  else if (state.equip && state.equip.castita && L.player_state && L.player_state.Castita && Math.random() < 0.45) psKey = 'Castita';
  else if (state.combat && state.combat.playerClothes === 'Esposto' && L.player_state && L.player_state.Esposto && Math.random() < 0.45) psKey = 'Esposto';
  if (psKey) {
    const pp = pickFreshScene(L.player_state[psKey], 'ps_' + psKey, { N }, state.genere);
    if (pp) paras.push(pp);
  }
  return paras.join('\n');
}

function composeEnemyProse(em, en, extraLines) {
  const L = COMBAT_LAYERS || {};
  const N = en.nome.split(',')[0];
  const ewItem = enemyWeaponItem(en);
  const ewCat = ewItem ? (ewItem.weapon_cat || 'nude') : 'nude';
  const ewName = ewItem ? ewItem.nome : 'le mani nude';

  let main = '';
  if (Array.isArray(em.descs) && em.descs.length) {
    main = pickFreshScene(em.descs, 'em_' + (em.nome || 'mv'), { N, EW: ewName }, state.genere);
  } else {
    main = resolveGen((em.desc || '').replace(/\{N\}/g, N).replace(/\{EW\}/g, ewName), state.genere);
  }
  const paras = [main];

  // Add enemy weapon flavor when it's a physical/bdsm move and weapon wasn't already mentioned
  if ((em.tipo === 'Fisico' || em.tipo === 'Vincolo') && L.weapon_enemy && L.weapon_enemy[ewCat] && !main.includes(ewName) && Math.random() < 0.65) {
    const ewp = pickFreshScene(L.weapon_enemy[ewCat], 'ew_' + ewCat, { N, EW: ewName }, state.genere);
    if (ewp) paras.push(ewp);
  }

  // Add player posture/nudity/subspace flavor
  const c = state.combat;
  let psKey = null;
  if (c && c.playerPosture === 'Bloccato' && L.player_state && L.player_state.Bloccato && Math.random() < 0.55) psKey = 'Bloccato';
  else if (c && c.playerPosture === 'In ginocchio' && L.player_state && L.player_state['In ginocchio'] && Math.random() < 0.55) psKey = 'In ginocchio';
  else if (c && c.playerClothes === 'Esposto' && L.player_state && L.player_state.Esposto && Math.random() < 0.55) psKey = 'Esposto';
  if (psKey) {
    const pp = pickFreshScene(L.player_state[psKey], 'eps_' + psKey, { N }, state.genere);
    if (pp) paras.push(pp);
  }

  if (extraLines && extraLines.length) paras.push(...extraLines);
  return paras.join('\n');
}

// ---- PART 3: ENERGY / ACTIVITY BLOCKED HELPER & COVO PASSIVE INCOME ----
const COVO_JOBS = {
  covo:      { nome: 'Riposo nel Covo (Recupero ENE)', dailyOro: 0 },
  taverna:   { nome: 'Servizio in Taverna (+Oro/g)',    dailyOro: 32 },
  club:      { nome: 'Spettacoli Palco Vizio (+Oro/g)', dailyOro: 46 },
  pony:      { nome: 'Consegne Ponyplay (+Oro/g)',      dailyOro: 40 },
  clinica:   { nome: 'Assistente Clinica (+Oro/g)',     dailyOro: 38 },
  valore:    { nome: 'Addestramento Valore (+Obb/+Prezzo)', dailyOro: 12 }
};

function calcSlaveDailyYield(p) {
  const job = COVO_JOBS[p.mansione || 'covo'] || COVO_JOBS.covo;
  if (!job.dailyOro) return 0;
  const obMult = 0.6 + ((p.obbedienza || 40) / 100) * 0.9;
  const rankBonus = p.rango === 'sottomessa' ? 1.25 : 1.0;
  const si = prisonerSetInfo(p);
  let setBonus = 1.0;
  if ((p.mansione === 'pony' && si.pony >= 2) || (p.mansione === 'taverna' && si.pet >= 2)) setBonus = 1.3;
  const roomBonus = (state.covo && state.covo.stanze && state.covo.stanze.includes('stalla_pony') && p.mansione === 'pony') ? 1.2 : 1.0;
  return Math.round(job.dailyOro * obMult * rankBonus * setBonus * roomBonus);
}

function calcSlaveResaleValue(p) {
  const si = prisonerSetInfo(p);
  const trainVal = p.trainBonusVal || 0;
  return Math.round(100 + (p.obbedienza || 40) * 2.8 + (p.rango === 'sottomessa' ? 95 : 0) + (si.pony >= 2 ? 45 : 0) + (si.pet >= 2 ? 35 : 0) + trainVal);
}

function accrueCovoDailyIncome() {
  ensureV1State();
  if (!state.covo) return;
  const today = currentDayNumber();
  const lastDay = state.covo.lastIncomeDay || today;
  if (today <= lastDay) return;
  const daysPassed = Math.min(7, today - lastDay);
  state.covo.lastIncomeDay = today;
  let totalEarned = 0;
  for (const p of (state.prigioniere || [])) {
    const y = calcSlaveDailyYield(p);
    if (y > 0) totalEarned += y * daysPassed;
    if (p.mansione === 'valore') {
      p.obbedienza = clamp((p.obbedienza || 40) + 6 * daysPassed, 0, 100);
      p.trainBonusVal = Math.min(260, (p.trainBonusVal || 0) + 28 * daysPassed);
    }
  }
  for (const [vpid, vrole] of Object.entries((state && state.vipFurniture) || {})) {
    const vp = (state.prigioniere || []).find(x => x.id === vpid);
    if (!vp || !vrole) continue;
    const asv = activeSetOn(vp);
    const bVip = asv && (asv.def.id === 'human_furniture' || asv.def.id === 'doll_vivente');
    totalEarned += (bVip ? 78 : 55) * daysPassed;
  }
  const skCovo = getSkillBonuses();
  if (totalEarned > 0 && skCovo.covoYieldPct) totalEarned = Math.round(totalEarned * (1 + skCovo.covoYieldPct / 100));
  if (totalEarned > 0) {
    state.covo.bankOro = (state.covo.bankOro || 0) + totalEarned;
    toast('💰 Rendita Covo maturata: +' + totalEarned + ' Oro (ritira in Gestione Covo)!');
  }
}

function openActivityBlockedModal(title, reason, opts) {
  const o = opts || {};
  const hasFood = bagQty('razioni_viaggio') > 0;
  const canCoffee = state.stats.oro >= 12 && ((state.coffeeState && state.coffeeState.day === currentDayNumber() ? state.coffeeState.count : 0) < 3);
  const btns = [];
  if (o.needNight && !isNightTime()) {
    btns.push('<button type="button" class="btn-crimson" id="ab-wait-night">🌙 Passa subito alla Sera (19:00 · 0 ENE)</button>');
  }
  if (o.needDay && isNightTime()) {
    btns.push('<button type="button" class="btn-crimson" id="ab-wait-day">☀ Passa subito al Giorno (09:00 · 0 ENE)</button>');
  }
  if (o.needEne) {
    if (hasFood) btns.push('<button type="button" class="btn-sm ok" id="ab-eat">🍖 Mangia Razioni (+35 ENE)</button>');
    if (canCoffee) btns.push('<button type="button" class="btn-sm ok" id="ab-coffee">☕ Caffè Speziato (12 Oro · +35 ENE)</button>');
    btns.push('<button type="button" class="btn-crimson" id="ab-rest">🛏 Dormi subito (+100% ENE · Gratis)</button>');
  }
  btns.push('<button type="button" class="btn-sm" id="ab-close">Chiudi</button>');

  openModal('⚠ ' + title,
    '<div class="m-card">' +
      '<div class="scene-desc" style="font-size:14.5px">' + fmtProse(reason) + '</div>' +
      '<div class="muted" style="font-size:12px">Energia attuale: <b>' + (state.stats.ene || 0) + '%</b> · Ora: <b>' + formatClock() + ' (' + currentPhaseName() + ')</b></div>' +
    '</div>' +
    '<div class="chip-row">' + btns.join('') + '</div>'
  );
  if ($('ab-close')) $('ab-close').onclick = () => closeModal();
  if ($('ab-wait-night')) $('ab-wait-night').onclick = () => {
    state.clockMin = 19 * 60;
    state.phaseIdx = 2;
    closeModal(); autoSave(); renderHud();
    toast('🌙 È calata la sera (19:00): Sottobosco Notturno aperto!');
    if (o.retryFn) o.retryFn();
  };
  if ($('ab-wait-day')) $('ab-wait-day').onclick = () => {
    state.clockMin = 9 * 60;
    state.phaseIdx = 0;
    closeModal(); autoSave(); renderHud();
    toast('☀ È spuntato il giorno (09:00): botteghe aperte!');
    if (o.retryFn) o.retryFn();
  };
  if ($('ab-eat')) $('ab-eat').onclick = () => {
    if (removeBag('razioni_viaggio', 1)) {
      state.stats.ene = clamp((state.stats.ene || 0) + 35, 0, state.stats.ene_max || 100);
      state.stats.hp = clamp(state.stats.hp + 25, 1, state.stats.hp_max);
      state.survival.stanchezza = 100 - state.stats.ene;
      closeModal(); autoSave(); renderHud();
      toast('🍖 Energia recuperata (+35 ENE)!');
      if (o.retryFn) o.retryFn();
    }
  };
  if ($('ab-coffee')) $('ab-coffee').onclick = () => {
    const today = currentDayNumber();
    if (state.coffeeState.day !== today) state.coffeeState = { day: today, count: 0 };
    if (state.stats.oro < 12 || state.coffeeState.count >= 3) return;
    state.stats.oro -= 12;
    state.coffeeState.count += 1;
    state.stats.ene = clamp((state.stats.ene || 0) + 35, 0, state.stats.ene_max || 100);
    state.survival.stanchezza = 100 - state.stats.ene;
    closeModal(); autoSave(); renderHud();
    toast('☕ Caffè Speziato bevuto (+35 ENE · ' + state.coffeeState.count + '/3 oggi)!');
    if (o.retryFn) o.retryFn();
  };
  if ($('ab-rest')) $('ab-rest').onclick = () => {
    advanceMinutes(420, true);
    state.stats.hp = state.stats.hp_max;
    state.stats.mp = state.stats.mp_max;
    state.stats.ene = state.stats.ene_max || 100;
    if (state.survival) state.survival.stanchezza = 0;
    closeModal(); autoSave(); renderHud();
    toast('🛏 Riposo completato: HP, MP ed ENE al 100%!');
  };
}

function awardPgDomTrain(area, xpAmt, badges) {
  ensureV1State();
  if (!area || !xpAmt || typeof state.pgDomTrain[area] !== 'number') return [];
  const prevXp = state.pgDomTrain[area] || 0;
  const prevLv = Math.floor(prevXp / 100);
  const nextXp = clamp(prevXp + xpAmt, 0, 1000);
  state.pgDomTrain[area] = nextXp;
  const nextLv = Math.floor(nextXp / 100);
  const unlocked = [];

  if (DOM_MOVES && DOM_MOVES.moves) {
    for (const m of DOM_MOVES.moves) {
      if (m.area === area && m.reqLv <= nextLv && !state.domMovesUnlocked.includes(m.id)) {
        state.domMovesUnlocked.push(m.id);
        unlocked.push(m.nome);
      }
    }
  }
  const aName = (DOM_MOVES && DOM_MOVES.areas && DOM_MOVES.areas[area]) ? DOM_MOVES.areas[area].nome : area;
  if (nextLv > prevLv) {
    if (badges) badges.push('👑 ' + aName.split(' ')[0] + ' Lv.' + nextLv + '!');
    toast('👑 Maestria Dom: ' + aName + ' → Lv.' + nextLv + '!');
  }
  if (unlocked.length) {
    sfx('win');
    unlocked.forEach(nm => {
      if (badges) badges.push('✦ Imparata Dom: ' + nm);
    });
    pushFeed({
      kind: 'player',
      title: '✦ Istinto Dom Affinato — ' + aName + ' Lv.' + nextLv,
      text: 'Il tuo controllo sul corpo e sul respiro dell\'avversario si fa sempre più spietato. Hai sbloccato nel tab **👑 Dom / Dominio**: **' + unlocked.join(', ') + '**!',
      badges: unlocked.map(nm => '✦ ' + nm)
    });
  }
  return unlocked;
}

function awardPgSubTrain(area, xpAmt, badges) {
  ensureV1State();
  if (!area || !xpAmt || typeof state.pgSubTrain[area] !== 'number') return [];
  const prevXp = state.pgSubTrain[area] || 0;
  const prevLv = Math.floor(prevXp / 100);
  const nextXp = clamp(prevXp + xpAmt, 0, 1000);
  state.pgSubTrain[area] = nextXp;
  const nextLv = Math.floor(nextXp / 100);
  const unlocked = [];

  if (SUB_MOVES && SUB_MOVES.moves) {
    for (const m of SUB_MOVES.moves) {
      if (m.area === area && m.reqLv <= nextLv && !state.subMovesUnlocked.includes(m.id)) {
        state.subMovesUnlocked.push(m.id);
        unlocked.push(m.nome);
      }
    }
  }
  const aName = (SUB_MOVES && SUB_MOVES.areas && SUB_MOVES.areas[area]) ? SUB_MOVES.areas[area].nome : area;
  if (nextLv > prevLv) {
    if (badges) badges.push('★ ' + aName.split(' ')[0] + ' Lv.' + nextLv + '!');
    toast('🔥 Allenamento Sub: ' + aName + ' → Lv.' + nextLv + '!');
  }
  if (unlocked.length) {
    sfx('win');
    unlocked.forEach(nm => {
      if (badges) badges.push('✦ Imparata: ' + nm);
      toast('✦ Nuova Mossa Sub Imparata: ' + nm + '!');
    });
    pushFeed({
      kind: 'flashback',
      title: '✦ Istinto Sub Affinato — ' + aName + ' Lv.' + nextLv,
      text: 'Il tuo corpo ha ormai inciso nella memoria la sensazione di ciò che hai appena subito e praticato. Hai sbloccato automaticamente nel tab **🔥 Sub / Servizio**: **' + unlocked.join('**, **') + '**!',
      badges: unlocked.map(n => '✦ ' + n)
    });
  }
  return unlocked;
}

function maybeTriggerSeraSubSlipWarning() {
  ensureV1State();
  if (!state || !state.sera || !state.sera.sveglia) return false;
  if (state.orientamento !== 'dom' || state.seraSubSlipWarned) return false;
  if ((state.stats.dom_sub || 0) > -6) return false;
  if (state.combat || state.activeNode || state.activeEncounter) return false;

  state.seraSubSlipWarned = true;
  state.sera.forma = 'umana';
  setMusic('intimate');
  sfx('magic');
  openModal('✦ Avviso di Sera — Stai Scivolando verso il Lato SUB!',
    '<div class="fairy-card">' + fmtProse(
      'Un brivido gelido ti ferma di colpo lungo il passaggio. **Sera** scende dalla tua spalla in piena **forma umana**, posandoti due dita fredde sotto il mento per costringerti a guardarla nei suoi occhi d\'ambra accesi.\n\n«Fermo un secondo, padrone… o dovrei iniziare a chiamarti in un altro modo?» sussurra con un sorriso misto a stupore e malizia. «Ti sei accorto di dove sta andando il tuo **D/S (' + state.stats.dom_sub + ')**? Eri partito da **Dominante**, ma ogni volta che cedi, subisci o lasci agli altri il controllo il tuo corpo impara a goderselo.\n\nTe lo dico chiaro prima che superi la soglia (**-10 D/S**): se scivoli del tutto nel **Percorso SUB**, il tuo modo di combattere si capovolgerà completamente — sarai più fragile quando sei *Freddo (0–25% Voglia)* ma diventerai quasi inarrestabile in **Subspace (66–99%)**, non perderai più per l\'orgasmo al 100% e vincerai svuotando gli avversari! Dimmi adesso cosa vuoi fare.»'
    ) + '</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="ssw-dom">«Hai ragione: riprendo il comando subito!» (+14 Dom · Resti sul lato Dom/Switch)</button>' +
      '<button type="button" class="btn-sm pink" id="ssw-sub">«Mi piace cedere… lasciami scivolare fino in fondo.» (-8 Dom → Attiva SUB subito + Bonus HP/EP!)</button>' +
      '<button type="button" class="btn-sm" id="ssw-sw">«Resto libero di oscillare da Switch.» (Nessuna correzione forzata)</button>' +
    '</div>');

  $('ssw-dom').onclick = () => {
    state.stats.dom_sub = clamp(state.stats.dom_sub + 14, -50, 50);
    addRep(3, 0);
    closeModal(); setMusic('hub');
    setEvent('Volontà da Padrone Ritrovata', 'Scosti le dita di Sera con uno scatto fermo e torni a raddrizzare le spalle: «Nessuno mi piega, fata.» Sera sorride appena tornando sulla tua spalla (+14 Dom, +3 Timore).', ['+14 Dom', '+3 Timore', 'Stance: ' + stanceLabel()]);
    autoSave();
  };
  $('ssw-sub').onclick = () => {
    state.stats.dom_sub = clamp(state.stats.dom_sub - 8, -50, 50);
    state.stats.hp_max += 20; state.stats.hp = clamp(state.stats.hp + 20, 1, state.stats.hp_max);
    state.stats.ep += 4;
    state.sera.fiducia = clamp(state.sera.fiducia + 5, 0, 100);
    closeModal(); setMusic('hub');
    setEvent('✦ Risveglio del Percorso SUB!', 'Sera spalanca un sorriso predatorio baciandoti il collo sopra il Collare Spezzato: «Benvenuto dall\'altra parte… adesso vediamo quanti avversari riesci a svuotare sulle ginocchia!» Hai attivato la **Curva Inversa SUB**, il **Subspace** e le **6 Barre di Allenamento Sub** (+20 HP Max, +4 EP)!', ['Stance: SUB Attiva!', '+20 HP Max', '+4 EP', '+5 Fiducia Sera']);
    autoSave();
  };
  $('ssw-sw').onclick = () => {
    closeModal(); setMusic('hub');
    setEvent('In Bilico tra Dom e Sub', 'Sera ridacchia sfiorandoti le labbra: «Allora goditi entrambi i mondi… ma non dire che non ti avevo avvertito quando le ginocchia ti cederanno da sole.»', ['Stance: ' + stanceLabel()]);
    autoSave();
  };
  return true;
}

function calcEquipMods(eq) {
  const m = { atk: 0, def: 0, mag: 0, res: 0, spd: 0, ep: 0, dom: 0, ctrl: 0, fuga: 0, stress: 0, lib_gen: 0, castita: 0, silenzio: 0 };
  if (!eq) return m;
  for (const id of Object.values(eq)) {
    if (!id) continue;
    const it = CAT_MAP[id];
    if (!it) continue;
    for (const [k, v] of Object.entries(it.buff || {})) if (typeof m[k] === 'number') m[k] += v;
    for (const [k, v] of Object.entries(it.debuff || {})) if (typeof m[k] === 'number') m[k] += v;
  }
  return m;
}

function effStat(k) {
  const baseVal = state.stats[k] || 0;
  const eqM = calcEquipMods(state.equip);
  let extra = eqM[k] || 0;
  const aSet = activeSetOn(state);
  const aToySet = activeToySetOn(state);
  if (aSet && aSet.def.stats && typeof aSet.def.stats[k] === 'number') extra += aSet.def.stats[k];
  if (aToySet && aToySet.def.stats && typeof aToySet.def.stats[k] === 'number') extra += aToySet.def.stats[k];
  if (k === 'def' && state.damagedEquip) {
    for (const [sl, isDmg] of Object.entries(state.damagedEquip)) {
      if (isDmg && state.equip && state.equip[sl] && CAT_MAP[state.equip[sl]] && CAT_MAP[state.equip[sl]].buff && CAT_MAP[state.equip[sl]].buff.def) {
        extra -= Math.ceil(CAT_MAP[state.equip[sl]].buff.def * 0.5);
      }
    }
  }
  const pMods = calcPiercingMods(state);
  if (typeof pMods[k] === 'number') extra += pMods[k];
  const skB = getSkillBonuses();
  if (typeof skB[k] === 'number') extra += skB[k];
  if (k === 'ep') {
    if (state.sera.sveglia) extra += (state.sera.fiducia >= 50 ? 3 : 1) + (skB.seraEp || 0);
    extra += (currentCovoTier().ep_bonus || 0);
    if (currentStance() === 'sub') extra += 4;
    if (state.equip && state.equip.castita && skB.chastityDayEp) extra += Math.min(12, (state.chastityDays || 0) * skB.chastityDayEp);
    if (state.equip && state.equip.castita && skB.cageEp) extra += skB.cageEp;
    if (skB.exposedEpPct && isPlayerNakedOrHalf()) extra += Math.round((baseVal + extra) * (skB.exposedEpPct / 100));
  }
  if (k === 'spd' && skB.sissySpd && ((state.fem || 0) >= 25 || (state.equip && state.equip.calzature && /tacch|scarpe|ballet|stival/i.test(state.equip.calzature)))) {
    extra += skB.sissySpd;
  }
  let total = Math.max(1, baseVal + extra);
  const pctKey = k + 'Pct';
  if (skB[pctKey]) total = Math.max(1, Math.round(total * (1 + skB[pctKey] / 100)));
  if (k === 'spd') {
    const wPen = Math.round((currentWeatherObj().spdPen || 0) * weatherMitigationMult());
    total = Math.max(1, total - wPen);
  }
  if (k === 'atk' || k === 'spd') {
    total = Math.max(1, Math.round(total * energyTier(state.stats.ene).mult));
  }
  return total;
}

function addLog(txt) {
  if (!txt) return;
  state.cronaca.unshift('[' + PHASES[state.phaseIdx] + '] ' + txt);
  if (state.cronaca.length > 80) state.cronaca.pop();
}

function awardXp(n, badges) {
  if (!n) return;
  ensureV1State();
  if (state.stats.lv >= 50) {
    state.stats.xp = 0;
    return;
  }
  state.stats.xp += n;
  if (badges) badges.push('+' + n + ' XP');
  while (state.stats.lv < 50 && state.stats.xp >= state.stats.xpNext) {
    state.stats.xp -= state.stats.xpNext;
    state.stats.lv += 1;
    state.stats.xpNext = xpForNextLevel(state.stats.lv);
    state.stats.hp_max += 10; state.stats.mp_max += 5;
    state.stats.hp = state.stats.hp_max; state.stats.mp = state.stats.mp_max;
    state.stats.atk += 2; state.stats.mag += 1; state.stats.ep += 2;
    if (state.stats.lv % 2 === 0) state.stats.def += 1;
    state.skills.pa = (state.skills.pa || 0) + 1;
    if (badges) badges.push('LIVELLO ' + state.stats.lv + '! (+1 PA)');
    toast('⭐ Livello ' + state.stats.lv + '! (+1 Punto Abilità ⚡)');
  }
  if (state.stats.lv >= 50) state.stats.xp = 0;
}

function advanceTime(steps) { advanceMinutes((steps || 1) * 180); }


