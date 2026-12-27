/* KHARVEN v3.0 — Presentazione Visual Novel, mappe e arena visiva */
(() => {
'use strict';
const M = window.KharvenMedia;
const E = s => esc(s == null ? '' : String(s)).replace(/'/g, '&#39;');
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const pct = (a, b) => clamp((Number(a) || 0) / Math.max(1, Number(b) || 1) * 100, 0, 100);
const num = n => Math.round(Number(n) || 0);
const find = list => M.findAny(list.filter(Boolean));
const paths = (folder, ids) => ids.filter(Boolean).map(id => 'assets/' + folder + '/' + id);

const ICONS = {
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  covo: '<path d="M3 21V8l3-2 3 2v3h6V8l3-2 3 2v13z"/><path d="M10 21v-5a2 2 0 014 0v5M3 13h18"/>',
  pg: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
  bag: '<path d="M8 6V4h8v2M6 7h12l3 14H3z"/><path d="M8 12h8v4H8z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  fisico: '<path d="M14 4l6-1-1 6L9 19l-4-4z"/><path d="M4 14l6 6M3 21l4-4"/>',
  magia: '<path d="M12 2l2.6 6.4L21 10l-5 4.4L17.5 21 12 17.5 6.5 21 8 14.4 3 10l6.4-1.6z"/><circle cx="12" cy="12" r="2"/>',
  erotico: '<path d="M12 21S3 14.5 3 8.8C3 4 8.7 2.7 12 7c3.3-4.3 9-3 9 1.8C21 14.5 12 21 12 21z"/>',
  bdsm: '<path d="M9 15l6-6"/><path d="M8 16l-1 1a3.5 3.5 0 01-5-5l4-4a3.5 3.5 0 015 0"/><path d="M16 6l1-1a3.5 3.5 0 015 5l-4 4a3.5 3.5 0 01-5 0"/>',
  dom: '<path d="M3 18L2 7l6 5 4-8 4 8 6-5-1 11zM4 21h16"/>',
  sub: '<path d="M12 3c4 5 7 8 7 12a7 7 0 01-14 0c0-4 3-7 7-12z"/>',
  tattica: '<path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="M12 6v12M8 11h8"/>',
  potion: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3z"/><path d="M7 15h10"/>'
};
function icon(k) {
  return '<svg class="v3-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[k] || ICONS.magia) + '</svg>';
}

let uid = 0;
function silhouette(kind, female, accent) {
  const id = 'v3s' + (++uid);
  const a = accent || (kind === 'enemy' ? '#b8253f' : kind === 'sera' ? '#a855a8' : '#b8253f');
  const wings = kind === 'sera'
    ? '<path d="M105 190C65 105 30 112 8 145l24 12-20 48 40-15 12 48 48-30zM195 190c40-85 75-78 97-45l-24 12 20 48-40-15-12 48-48-30z" fill="#29152f" stroke="#b88b62" stroke-width="2"/>' : '';
  const hair = female
    ? '<path d="M91 115Q83 49 150 45q67 4 60 76l15 112-42-18-12-94-48 3-16 91-40 19z" fill="#17101c" stroke="#8d6a45" stroke-width="2"/>'
    : '<path d="M94 126Q83 57 143 45l13-12 12 15q43 8 39 80l-15-35-40-17-39 22z" fill="#17101c" stroke="#8d6a45" stroke-width="2"/>';
  const horns = kind === 'sera' ? '<path d="M108 72Q77 48 91 15q9 36 35 42zM192 72q31-24 17-57-9 36-35 42z" fill="#4b2638" stroke="#d4af37" stroke-width="2"/>' : '';
  const weapon = kind === 'enemy' || kind === 'pg'
    ? '<g transform="rotate(18 230 220)"><path d="M229 112l10-25 10 25-5 142h-10z" fill="#77717e" stroke="#c5b8a5" stroke-width="2"/><path d="M216 254h46v9h-46zM234 263h10v35h-10z" fill="#a9853e"/></g>' : '';
  return '<svg class="v3-silhouette" viewBox="0 0 300 400" aria-hidden="true">' +
    '<defs><linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="1"><stop stop-color="' + a + '"/><stop offset=".48" stop-color="#302033"/><stop offset="1" stop-color="#100d16"/></linearGradient>' +
    '<radialGradient id="' + id + 'g"><stop stop-color="' + a + '" stop-opacity=".48"/><stop offset="1" stop-color="' + a + '" stop-opacity="0"/></radialGradient></defs>' +
    '<circle cx="150" cy="170" r="145" fill="url(#' + id + 'g)"/>' +
    '<circle cx="150" cy="155" r="112" fill="none" stroke="#d4af37" stroke-opacity=".38" stroke-width="1.5"/>' +
    '<circle cx="150" cy="155" r="102" fill="none" stroke="#d4af37" stroke-opacity=".22" stroke-dasharray="3 9"/>' +
    '<path d="M150 25l8 18-8 18-8-18zM150 250l8 18-8 18-8-18zM20 155l18-8 18 8-18 8zM244 155l18-8 18 8-18 8z" fill="#d4af37" opacity=".65"/>' +
    wings +
    '<path d="M112 174Q65 183 53 226L30 386q120 20 240 0l-25-160q-15-43-57-52z" fill="#120e19" stroke="#9c7845" stroke-width="2"/>' +
    '<path d="M112 181q38 20 76 0l25 57-17 65 31 88H73l31-88-17-65z" fill="url(#' + id + ')" stroke="#c6a15a" stroke-width="2"/>' +
    '<path d="M105 285h90v15h-90z" fill="#17111b" stroke="#d4af37"/><path d="M143 283h15v19h-15z" fill="none" stroke="#f0d58c" stroke-width="2"/>' +
    '<path d="M150 204v78M120 302l-12 87M180 302l13 87M150 303v88" fill="none" stroke="#d4af37" stroke-opacity=".55" stroke-width="2"/>' +
    '<path d="M105 188L72 202 88 232l39-17zM195 188l33 14-16 30-39-17z" fill="#3b2b3e" stroke="#c6a15a" stroke-width="2"/>' +
    '<path d="M132 151h36v39q-18 17-36 0z" fill="#80616a"/>' +
    hair + horns +
    '<path d="M105 99q45-27 91 0l-2 48q-8 31-44 43-36-12-44-43z" fill="#b18d8b" stroke="#3b2834" stroke-width="2"/>' +
    '<path d="M103 111q-2-58 48-59 48 0 47 57l-29-29q-25 29-66 31z" fill="#211522"/>' +
    '<path d="M116 132l22 2m24 0 22-2" stroke="#2b1b28" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M150 134l-4 20h8m-14 15h20" fill="none" stroke="#65434c" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M130 181q20 12 40 0v12q-20 12-40 0z" fill="#17101b" stroke="#d4af37" stroke-width="2"/>' +
    '<path d="M150 190l9 12-9 12-9-12z" fill="' + a + '" stroke="#f0d58c" stroke-width="2"/>' +
    weapon + '</svg>';
}

function figure(url, name, kind, female, accent) {
  if (!url) return '<span class="v3-figure is-placeholder">' + silhouette(kind, female, accent) + '<span class="v3-shadow"></span></span>';
  return '<span class="v3-figure has-image"><img src="' + E(url) + '" alt="' + E(name) + '" draggable="false"><span class="v3-shadow"></span></span>';
}
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.closest('.v3-figure')) return;
  const f = img.closest('.v3-figure');
  img.remove();
  f.classList.remove('has-image');
  f.classList.add('is-placeholder');
  f.insertAdjacentHTML('afterbegin', silhouette('pg', false));
}, true);

function setCached(el, key, htmlFn) {
  if (el.dataset.v3key === key) return false;
  el.dataset.v3key = key;
  el.innerHTML = htmlFn();
  return true;
}

function playerVisual() {
  const g = state.genere || 'uomo';
  const clothes = state.combat ? (state.combat.playerClothes || 'Coperto') : initialPlayerClothes();
  const lib = pct(state.stats.libido, state.stats.libido_max);
  let stage = clothes === 'Esposto' ? 'nudo' : clothes === 'Scomposto' ? 'scomposto' : 'base';
  if (stage === 'base' && lib >= 75) stage = 'scomposto';
  const suffixes = stage === 'nudo' ? ['_nudo', '_nuda', '_esposto', '_esposta'] : stage === 'scomposto' ? ['_scomposto', '_scomposta'] : [];
  const bases = ['pg_' + g, g];
  if (g === 'uomo' && Number(state.fem || 0) >= 50) bases.unshift('pg_uomo_fem', 'uomo_fem');
  const cands = [];
  for (const b of bases) {
    for (const s of suffixes) cands.push('assets/pg/' + b + s);
    cands.push('assets/pg/' + b + '_' + state.classe, 'assets/pg/' + b);
  }
  return { url: find(cands), stage, clothes };
}

function seraVisual() {
  const fd = getSeraFormDef();
  const k = fd.genere === 'uomo' ? 'incubus' : fd.genere === 'futa' ? 'futa' : 'succubus';
  const form = state.sera.forma === 'umana' ? 'umana' : 'piccola';
  const c = [];
  if (state.sera.nuda || state.sera.abiti === 'Esposto') {
    c.push(k + '_nuda');
    if(k==='succubus') c.push('sera_nuda');
  }
  c.push(k + '_' + form);
  if(k==='succubus') c.push('sera_' + form);
  c.push(k + '_umana');
  if(k==='succubus') c.push('sera_umana');
  c.push(k);
  return find(paths('sera', c));
}

function enemyVisual(c, en, idx) {
  const first = slug(String(en.nome || '').split(',')[0]);
  const full = slug(en.nome);
  const aliases = [];
  if (c.id === 'magazzino_rossa' && idx === 0) aliases.push('rossa');
  const text=String(en.nome||'')+' '+String(en.ruolo||'');
  const maleEnemy=en.genere==='uomo';
  if (maleEnemy && (/strozzin|mastin|recupero crediti/i.test(text) || c.id==='rissa_taverna' || c.id==='magazzino_rossa')) aliases.push('strozzino');
  if (/\brossa\b/i.test(String(en.nome||''))) aliases.push('rossa');
  const individual = [en.id, full, first, ...aliases].filter(Boolean);
  const stage = en.abiti === 'Esposto' || en.ko ? 'esposto' : en.abiti === 'Scomposto' ? 'scomposto' : 'base';
  const suffixes = stage === 'esposto' ? ['_esposto', '_esposta', '_nudo', '_nuda'] : stage === 'scomposto' ? ['_scomposto', '_scomposta'] : [];
  const encounter = [c.id];
  if(c.id==='rissa_taverna' && maleEnemy) encounter.push('strozzino');
  if(c.id==='magazzino_rossa' && idx===0) encounter.push('rossa');
  const genericEncounter = (c.id === 'rissa_taverna' || c.id === 'magazzino_rossa');
  const allowGeneric = !genericEncounter || (c.id === 'rissa_taverna' ? maleEnemy : idx === 0);
  const groups = [['enemies', individual], ['enemies', encounter], ['bestiary', individual], ['bestiary', allowGeneric ? [c.id] : []]];
  for (const [folder, ids] of groups) {
    for (const id of ids) {
      const base=find(paths(folder,[id]));
      const v=find(suffixes.map(s=>'assets/'+folder+'/'+id+s));
      if(v || base) return {url:v||base,stage};
    }
  }
  return { url: null, stage };
}

/* ---------- Struttura ---------- */
const game = $('screen-game');
const stageEl = $('hub-stage');
const hero = $('loc-hero');

const bg = document.createElement('div');
bg.id = 'v3-bg';
bg.setAttribute('aria-hidden', 'true');
bg.innerHTML = '<img id="v3-bg-img" alt="" hidden><div class="v3-vignette"></div>';
game.prepend(bg);

const hud = document.createElement('header');
hud.id = 'v3-hud';
hud.innerHTML =
  '<button type="button" class="v3-hud-name" id="v3-hud-name" title="Scheda del protagonista"><strong id="v3-name"></strong><small id="v3-level"></small></button>' +
  '<div class="v3-hud-stats">' +
  ['hp','mp','lib'].map(k => '<button type="button" class="v3-hud-stat" data-v3stat="' + k + '"><span><b>' + (k === 'lib' ? 'Libido' : k.toUpperCase()) + '</b><em id="v3-' + k + '"></em></span><i><u id="v3-bar-' + k + '"></u></i></button>').join('') +
  '</div><button type="button" class="v3-gold" id="v3-gold" title="Oro"></button>' +
  '<div class="v3-time" id="v3-time"></div>' +
  '<nav class="v3-nav" aria-label="Navigazione rapida">' +
  [['map','Mappa'],['covo','Covo'],['pg','PG'],['bag','Zaino'],['menu','Menu']].map(([k,l]) =>
    '<button type="button" data-v3nav="' + k + '" aria-label="' + l + '">' + icon(k) + '<span>' + l + '</span></button>').join('') +
  '</nav>';
game.querySelector('.hub-topbar').before(hud);

const vnStage = document.createElement('div');
vnStage.id = 'v3-characters';
stageEl.appendChild(vnStage);

const dialogue = document.createElement('section');
dialogue.id = 'v3-dialogue';
dialogue.setAttribute('aria-label', 'Dialogo');
dialogue.innerHTML =
  '<div class="v3-dialogue-top"><div id="v3-speaker" class="v3-speaker">Narratore</div><span id="v3-dialogue-title"></span></div>' +
  '<div id="v3-dialogue-text" class="v3-dialogue-text" aria-live="polite"></div>' +
  '<div class="v3-dialogue-foot"><div id="v3-dialogue-badges"></div><div class="v3-dialogue-nav">' +
  '<button type="button" id="v3-prev" aria-label="Testo precedente">‹</button><span id="v3-page"></span>' +
  '<button type="button" id="v3-next" aria-label="Testo successivo">›</button>' +
  '<button type="button" id="v3-history">Cronaca</button></div></div>';
stageEl.appendChild(dialogue);

const covoShortcut = document.createElement('button');
covoShortcut.type = 'button';
covoShortcut.id = 'v3-covo-shortcut';
covoShortcut.className = 'hidden';
covoShortcut.innerHTML = icon('covo') + '<span>Pianta del Covo</span>';
stageEl.appendChild(covoShortcut);

const arena = document.createElement('div');
arena.id = 'v3-arena';
arena.className = 'hidden';
arena.innerHTML = '<div id="v3-player" class="v3-fighter v3-player"></div><div class="v3-versus" aria-hidden="true">VS</div><div id="v3-enemies" class="v3-enemies"></div><div id="v3-fx"></div>';
stageEl.appendChild(arena);

const eventBar = document.createElement('div');
eventBar.id = 'v3-combat-event';
eventBar.className = 'hidden';
eventBar.innerHTML = '<div id="v3-event-text"></div><button type="button" id="v3-support-toggle" class="hidden">Supporto</button><button type="button" id="v3-combat-log">Log</button>';
stageEl.appendChild(eventBar);

const extras = document.createElement('div');
extras.id = 'v3-combat-extras';
extras.className = 'hidden';
extras.innerHTML = '<div class="v3-extras-head"><strong>Supporto e dettagli dello scontro</strong><button type="button" id="v3-extras-close" aria-label="Chiudi dettagli">✕</button></div>';
for (const id of ['arena-player-state','arena-support-bar','arena-party-bar','arena-context-bar']) extras.appendChild($(id));
stageEl.appendChild(extras);

function closeExtras() { extras.classList.add('hidden'); }
$('v3-support-toggle').onclick = () => extras.classList.toggle('hidden');
$('v3-extras-close').onclick = closeExtras;

/* ---------- HUD ---------- */
function renderHudV3() {
  if (!state || !STORY) return;
  const s = state.stats;
  $('v3-name').textContent = state.nome;
  $('v3-level').textContent = 'Lv.' + s.lv;
  for (const [k, v, mx] of [['hp',s.hp,s.hp_max],['mp',s.mp,s.mp_max],['lib',s.libido,s.libido_max]]) {
    $('v3-' + k).textContent = num(v) + '/' + num(mx);
    $('v3-bar-' + k).style.width = pct(v,mx) + '%';
    $('v3-' + k).parentElement.parentElement.title = (k === 'lib' ? 'Libido ' : k.toUpperCase() + ' ') + num(v) + '/' + num(mx);
  }
  $('v3-gold').textContent = '◈ ' + num(s.oro);
  $('v3-gold').setAttribute('aria-label', 'Oro: ' + num(s.oro));
  $('v3-time').innerHTML = '<b>' + E(formatClock()) + '</b><small>' + E(currentPhaseName()) + '</small>';
}

hud.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !state) return;
  sfx('click');
  if (b.dataset.v3stat) return openStatModal(b.dataset.v3stat);
  if (b.id === 'v3-gold') return openStatModal('oro');
  if (b.id === 'v3-hud-name') return openEquipModal('pg', null);
  switch (b.dataset.v3nav) {
    case 'map': openMapModal(); break;
    case 'covo': openCovoV3(); break;
    case 'pg': openEquipModal('pg', null); break;
    case 'bag': openBagModal(); break;
    case 'menu': openMenuModal(); break;
  }
});

/* ---------- Sfondi e personaggi ---------- */
function inferLocation(text) {
  const t = String(text || '').toLowerCase();
  const rules = [
    [/taverna|lanterna spenta/, 'taverna_ottavia'],
    [/bagn|terme|sulfure|vapore/, 'bagni_cenere'],
    [/darsena|moli|chiat|cantieri|passerella dei bracieri/, 'darsena_mastini'],
    [/ponte|chiuse|arcate|dogana|esattori/, 'ponte_chiuse'],
    [/cappella|cripta/, 'dg_cripta_eclissi'],
    [/magazzino|capannone|sale|casse|vicoli|vicolo|covile/, 'magazzino_sale'],
    [/ambulatorio|cerusic/, 'ambulatorio_cerusica'],
    [/piazza/, 'piazza_canali'],
    [/torre|corte/, 'tenuta_ossidiana']
  ];
  for (const [re, id] of rules) if (re.test(t)) return id;
  return null;
}

let combatBackground = null;
function currentBackground() {
  const h = STORY.hubs[state.hub];
  const night = isNightTime();
  let url = null;
  if (state.combat) {
    const c = state.combat;
    if (c.dungeonMeta && activeDungeon) url = M.locationUrl(activeDungeon.id, night, null);
    if (!url && combatBackground && combatBackground.id === c.id) url = combatBackground.url;
    if (!url) {
      const map = {rissa_taverna:'taverna_ottavia',magazzino_rossa:'magazzino_sale',bagni_coppia:'bagni_cenere',bagni_pattuglia_3:'bagni_cenere',ponte_chiuse:'ponte_chiuse',boss_marrok:'darsena_mastini'};
      if (map[c.id]) url = M.locationUrl(map[c.id], night, null);
    }
  } else if (state.activeNode && NODES[state.activeNode]) {
    const nd = NODES[state.activeNode];
    const explicit = nd.bg && /^assets\/locations\//.test(nd.bg) ? M.find(nd.bg) : null;
    const exact = Object.values(STORY.hubs).find(x => normTitle(x.nome) === normTitle(nd.luogo));
    const id = exact ? exact.id : inferLocation(nd.luogo);
    url = explicit || (id ? M.locationUrl(id, night, null) : null);
  }
  if (!url && h) url = M.locationUrl(h.id === 'covo_sotterraneo' ? (state.covo && state.covo.tier || 'sotterraneo') : h.id, night, h.bg);
  if (!url) url = M.find('assets/intro_bg.jpg');
  return url;
}

function renderBackground() {
  const url = currentBackground();
  const img = $('v3-bg-img');
  if (url) {
    if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    img.hidden = false;
    M.applyBg(hero, url);
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    hero.style.backgroundImage = "";
  }
}

const NPCS = [
  ['ottavia', /Ottavi[ao]/i, 'Ottavia', true],
  ['vespera', /Vesper[ao]/i, 'Vespera', true],
  ['fabbro', /\bFabbro\b/i, 'Fabbro', false],
  ['sarto', /\bSarto\b/i, 'Sarto', false],
  ['bottegaio', /\bBottegai[oa]\b/i, 'Bottegaio', false],
  ['emissario_corte', /Emissario/i, 'Emissario della Corte', false]
];

function npcActor(id) {
  const male = preferMaleNpcs(state);
  let key = id;
  if (male && id === 'ottavia') key = 'ottavio';
  if (male && id === 'vespera') key = 'vespero';
  const def = NPCS.find(n => n[0] === id || (id === 'ottavio' && n[0] === 'ottavia') || (id === 'vespero' && n[0] === 'vespera'));
  const name = adaptNpcText(def ? def[2] : key);
  const female = def ? (def[3] && !(male && ['ottavia','vespera'].includes(def[0]))) : false;
  return {key:'npc_'+key, name, role: def && def[0] === 'ottavia' ? (male ? 'Taverniere' : 'Taverniera') : def && def[0] === 'vespera' ? 'Cerusica' : 'Kharven',
    url:find(paths('npcs',[key])), kind:'npc', female, pos:'center'};
}
function seraActor() {
  return {key:'sera',name:'Sera',role:'Demone del Marchio',url:seraVisual(),kind:'sera',female:getSeraFormDef().genere !== 'uomo',pos:'center'};
}
function playerActor() {
  return {key:'pg',name:state.nome,role:state.classe_nome || 'Protagonista',url:playerVisual().url,kind:'pg',female:state.genere !== 'uomo',pos:'left'};
}
function slaveActor(p) {
  const first = slug(String(p.nome || '').split(',')[0]);
  const ids = [p.id,p.templateId,p.template_id,p.baseId,p.origine_id,'prig_'+first,'sch_'+first,first];
  return {key:'slave_'+(p.id || first),name:p.nome,role:p.ruolo || p.archetipo || 'Covo',url:find(paths('slaves',ids)) || (first==='rossa' || ids.includes('prig_rossa') ? find(paths('enemies',['rossa'])) : null),kind:'npc',female:p.genere !== 'uomo',pos:'right'};
}

function entries() {
  return (state.storyFeed || []).map((e,i)=>({e,i})).filter(x => x.e && x.e.kind !== 'divider' && x.e.kind !== 'choice' && x.e.text);
}
function latestEntry() {
  const list = entries();
  return list.length ? list[list.length-1] : null;
}
function wordMatch(text, name) {
  if (!name || name.length < 3) return false;
  const escaped = name.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/[{}]/g, '\\$&');
  return new RegExp('(^|[^\\p{L}])' + escaped + '(?=$|[^\\p{L}])','iu').test(text);
}

function actorFor(e) {
  const title = String(e && e.title || '');
  if (state.activePrelude) {
    const d = STORY.scontri[state.activePrelude.id];
    if (d && d.nemici && d.nemici[0]) {
      const en = d.nemici[0];
      return {key:'pre_'+d.id,name:en.nome,role:en.ruolo || 'Avversario',url:enemyVisual({id:d.id},en,0).url,kind:'enemy',female:en.genere !== 'uomo',pos:'center'};
    }
  }
  if (e && e.npc) return npcActor(e.npc);
  if (e && e.kind === 'sera' && /Sera|Fata|Marchio/i.test(title)) return seraActor();
  for (const n of NPCS) if (n[1].test(title)) return npcActor(n[0]);
  if (/Sera/i.test(title) && state.sera.sveglia) return seraActor();

  const prisoners = state.prigioniere || [];
  for (const p of prisoners) {
    const first = String(p.nome || '').split(',')[0].trim();
    if (wordMatch(title,first)) return slaveActor(p);
  }
  if (state.escorting && typeof state.escorting === 'object' && state.escorting.nome) return slaveActor(state.escorting);

  if (state.activeNode && NODES[state.activeNode]) {
    const text = title + ' ' + String(e && e.text || '').slice(0,500);
    const candidates = [['Rossa','magazzino_rossa',0],['Kora','bagni_coppia',0],['Leda','ponte_chiuse',1],['Marrok','boss_marrok',0]];
    for (const [name,cid,idx] of candidates) {
      if (wordMatch(text,name) && STORY.scontri[cid]) {
        const en=STORY.scontri[cid].nemici[idx];
        const first=slug(name);
        return {key:'story_'+first,name:en.nome,role:en.ruolo,url:find(paths('enemies',[first])) || find(paths('slaves',['prig_'+first])) || find(paths('enemies',[cid])) || find(paths('bestiary',[cid])),kind:'enemy',female:en.genere!=='uomo',pos:'center'};
      }
    }
    for (const n of NPCS) if (n[1].test(text)) return npcActor(n[0]);
    return playerActor();
  }
  if (state.hub === 'taverna_ottavia') return npcActor('ottavia');
  if (state.hub === 'ambulatorio_cerusica') return npcActor('vespera');
  if (state.hub === 'covo_sotterraneo' && prisoners.length) return slaveActor(prisoners[0]);
  if (state.sera.sveglia && e && e.kind === 'sera') return seraActor();
  return playerActor();
}

function speakerFor(e) {
  if (!e) return {name:'Narratore',kind:'story'};
  const title=String(e.title || '');
  if (e.npc) return {name:npcActor(e.npc).name,kind:'npc'};
  for (const n of NPCS) if (n[1].test(title)) return {name:npcActor(n[0]).name,kind:'npc'};
  if (e.kind === 'player') return {name:state.nome,kind:'player'};
  if (e.kind === 'sera' && /Sera|Fata/i.test(title)) return {name:'Sera',kind:'sera'};
  if (e.kind === 'enemy') return {name:adaptNpcText(title || 'Avversario'),kind:'enemy'};
  if (e.kind === 'flashback') return {name:'Ricordo',kind:'sera'};
  return {name:'Narratore',kind:'story'};
}

/* ---------- Dialoghi ---------- */
let viewIndex = -1;
let viewPage = 0;
let feedSignature = '';
let pages = [];

function cleanText(e) {
  return String(e.text || '')
    .replace(/Clicca a destra per[^.!]*[.!]?/gi, 'Premi «Prosegui alla Scena di Vittoria» per continuare.')
    .replace(/Prosegui (?:dal pannello a destra|a destra) per la scena post-scontro\./gi, 'Premi «Prosegui alla Scena di Vittoria» per continuare.');
}
function plain(e) {
  if (!e) return '';
  const d=document.createElement('div');
  d.innerHTML=fmtProse(cleanText(e),e.genere).replace(/<\/p>/g,' ');
  return d.textContent.replace(/\s+/g,' ').trim();
}
function paginate(e) {
  if (!e) return [];
  const limit = window.innerHeight <= 500 ? 210 : window.innerWidth <= 600 ? 230 : 390;
  const raw=resolveGen(cleanText(e),e.genere);
  const paragraphs=raw.split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const out=[];
  let cur='';
  for (const p of paragraphs) {
    const sentences=p.match(/[^.!?…]+(?:[.!?…]+[»”"']*|$)/g) || [p];
    for (let s of sentences) {
      s=s.trim();
      if (!s) continue;
      while (s.length > limit) {
        let cut=s.lastIndexOf(' ',limit);
        if (cut < limit/2) cut=limit;
        if (cur) {out.push(cur);cur='';}
        out.push(s.slice(0,cut).trim());
        s=s.slice(cut).trim();
      }
      if (cur && (cur.length+1+s.length)>limit) {out.push(cur);cur='';}
      cur += (cur ? ' ' : '') + s;
    }
    if (cur && cur.length > limit*.65) {out.push(cur);cur='';}
  }
  if (cur) out.push(cur);
  return out.length ? out : [raw];
}

function renderCharacters(e) {
  const actor=actorFor(e);
  const actors=[actor];
  const text=String(e && e.text || '').replace(/\*/g,'');
  if(e && actor.key==='npc_ottavia') {
    const intimate=/^Ottavia — Percorso (Dom|Sub)/.test(String(e.title||''));
    const nude=/Ottavia[^.]{0,35}\b(è nuda|completamente nuda|si spoglia)\b|pelle nuda di Ottavia/i.test(text);
    if(intimate || nude) actor.url=find(paths('npcs',['ottavia_nuda','ottavia']));
  }
  if (state.sera.sveglia && actor.key !== 'sera' && e && e.kind === 'sera') actors.push(seraActor());
  if(e && state.sera.sveglia) {
    const nude=/\bSera\b[^.!?]{0,30}\b(è nuda|completamente nuda|si spoglia|nuda davanti)\b|pelle nuda di Sera/i.test(text);
    if(nude && getSeraFormDef().genere !== 'uomo' && getSeraFormDef().genere !== 'futa') {
      for(const a of actors) if(a.key==='sera') a.url=find(paths('sera',['succubus_nuda','sera_nuda'])) || a.url;
    }
  }
  const key=JSON.stringify(actors);
  if (setCached(vnStage,key,()=>actors.map(a =>
    '<button type="button" class="v3-actor pos-' + a.pos + (a.kind==='sera'?' is-sera':'') + '" data-actor="' + E(a.key) + '" aria-label="' + E(a.name) + '">' +
    figure(a.url,a.name,a.kind,a.female) +
    '<span class="v3-actor-label"><strong>' + E(a.name) + '</strong><small>' + E(a.role) + '</small></span></button>'
  ).join(''))) {
    vnStage.querySelectorAll('.v3-actor').forEach((b,i)=>{
      b.onclick=()=>{
        const a=actors[i];
        if(a.key==='pg') openEquipModal('pg',null);
        else if(a.key==='sera' && state.sera.sveglia) openSeraProfileModal();
      };
    });
  }
  return actor;
}

function renderDialogue(force) {
  if (!state || !STORY) return;
  const list=entries();
  const last=list.length ? list[list.length-1] : null;
  const sig=JSON.stringify([state.storyFeed.length,last && last.e,state.hub]);
  if (sig!==feedSignature) {
    feedSignature=sig;
    viewIndex=last ? last.i : -1;
    viewPage=0;
    force=true;
  }
  if (state.combat) return;
  const e=viewIndex>=0 ? state.storyFeed[viewIndex] : null;
  pages=paginate(e);
  if(viewPage>=pages.length) viewPage=Math.max(0,pages.length-1);
  renderCharacters(e);
  const sp=speakerFor(e);
  const key=JSON.stringify([viewIndex,viewPage,e,window.innerHeight<=500]);
  if (force || dialogue.dataset.key!==key) {
    dialogue.dataset.key=key;
    $('v3-speaker').textContent=sp.name;
    $('v3-speaker').dataset.kind=sp.kind;
    const title=e && e.title ? adaptNpcText(e.title) : '';
    $('v3-dialogue-title').textContent = normTitle(title)!==normTitle(sp.name) && normTitle(title)!==normTitle($('loc-title').textContent) ? title : '';
    let page=pages[viewPage] || '';
    if ((page.match(/\*\*/g)||[]).length%2) page=page.replace(/\*\*/g,'');
    $('v3-dialogue-text').innerHTML=fmtProse(page,e && e.genere).replace(/(^|[^*])\*([^*<>]+?)\*(?!\*)/g,'$1<em>$2</em>').replace(/\*/g,'');
    $('v3-dialogue-text').scrollTop=0;
    $('v3-dialogue-badges').innerHTML=e && e.badges ? e.badges.map(b=>'<span class="cbadge '+badgeCls(b)+'">'+E(b)+'</span>').join('') : '';
  }
  const pos=list.findIndex(x=>x.i===viewIndex);
  $('v3-prev').disabled=viewPage===0 && pos<=0;
  $('v3-next').disabled=viewPage>=pages.length-1 && pos>=list.length-1;
  $('v3-page').textContent=pages.length>1 ? (viewPage+1)+'/'+pages.length : '';
}

function moveDialogue(dir) {
  const list=entries();
  const pos=list.findIndex(x=>x.i===viewIndex);
  if(dir>0) {
    if(viewPage<pages.length-1) viewPage++;
    else if(pos>=0 && pos<list.length-1) {viewIndex=list[pos+1].i;viewPage=0;}
  } else {
    if(viewPage>0) viewPage--;
    else if(pos>0) {viewIndex=list[pos-1].i;viewPage=Math.max(0,paginate(list[pos-1].e).length-1);}
  }
  renderDialogue(true);
}
$('v3-prev').onclick=()=>moveDialogue(-1);
$('v3-next').onclick=()=>moveDialogue(1);
$('v3-dialogue-text').addEventListener('click',()=>{
  if(window.getSelection && String(window.getSelection()).length) return;
  if(viewPage<pages.length-1) moveDialogue(1);
});

function openHistory() {
  if(!state) return;
  const html=entries().map(({e})=>{
    const sp=speakerFor(e);
    return '<article class="v3-history-entry"><div><strong>'+E(sp.name)+'</strong>'+
      (e.title && normTitle(e.title)!==normTitle(sp.name)?'<span>'+E(adaptNpcText(e.title))+'</span>':'')+'</div>'+
      fmtProse(cleanText(e),e.genere)+
      (e.badges && e.badges.length?'<div class="chron-badges">'+e.badges.map(b=>'<span class="cbadge '+badgeCls(b)+'">'+E(b)+'</span>').join('')+'</div>':'')+
      '</article>';
  }).join('');
  openModal(state.combat?'⚔ Cronaca dello scontro':'📜 Cronaca',html || '<p>Nessun evento.</p>');
  requestAnimationFrame(()=>{$('modal-body').scrollTop=$('modal-body').scrollHeight;});
}
$('v3-history').onclick=openHistory;
$('v3-combat-log').onclick=openHistory;

/* ---------- Combattimento ---------- */
let combatSnapshot=null;
let lastContext='';

function fighterHTML(isPlayer) {
  return '<div class="v3-fighter-art"></div><div class="v3-fighter-info">'+
    '<div class="v3-fighter-name"><strong></strong><small></small></div>'+
    '<div class="v3-fstat"><span class="v3-f-hp"></span><i><u class="hp"></u></i></div>'+
    (isPlayer?'<div class="v3-fstat"><span class="v3-f-mp"></span><i><u class="mp"></u></i></div>':'')+
    '<div class="v3-fstat"><span class="v3-f-lib"></span><i><u class="lib"></u></i></div>'+
    '<div class="v3-fighter-badges"></div></div>';
}
function updateFighter(el, data) {
  const art=el.querySelector('.v3-fighter-art');
  setCached(art,JSON.stringify([data.url,data.kind,data.female,data.stage]),()=>figure(data.url,data.name,data.kind,data.female,data.accent));
  art.dataset.stage=data.stage;
  el.querySelector('.v3-fighter-name strong').textContent=data.name;
  el.querySelector('.v3-fighter-name small').textContent=data.role;
  const set=(cls,label,v,mx)=>{
    const s=el.querySelector('.v3-f-'+cls);
    if(!s)return;
    s.textContent=label+' '+num(v)+'/'+num(mx);
    s.nextElementSibling.firstElementChild.style.width=pct(v,mx)+'%';
  };
  set('hp','HP',data.hp,data.hpMax);
  set('mp','MP',data.mp,data.mpMax);
  set('lib','Libido',data.lib,data.libMax);
  const badges=el.querySelector('.v3-fighter-badges');
  const bh='<span>'+E(data.clothes)+'</span>'+(data.status?'<span>'+E(data.status)+'</span>':'');
  setCached(badges,bh,()=>bh);
  el.title=data.title || data.name;
}

function floaters(el, changes) {
  if(!changes.length)return;
  const art=el.querySelector('.v3-fighter-art');
  art.classList.remove('v3-hit');
  void art.offsetWidth;
  if(changes.some(c=>c.hit)) art.classList.add('v3-hit');
  const ar=arena.getBoundingClientRect(), r=art.getBoundingClientRect();
  changes.forEach((c,i)=>{
    const f=document.createElement('span');
    f.className='v3-float '+c.cls;
    f.textContent=c.text;
    f.style.left=(r.left-ar.left+r.width/2)+'px';
    f.style.top=Math.max(8,r.top-ar.top+r.height*.28+i*24)+'px';
    $('v3-fx').appendChild(f);
    setTimeout(()=>f.remove(),1400);
  });
}
function diff(prev,cur) {
  const out=[];
  if(!prev)return out;
  const hp=num(cur.hp)-num(prev.hp), lib=num(cur.lib)-num(prev.lib);
  if(hp<0)out.push({text:hp+' HP',cls:'damage',hit:true});
  if(hp>0)out.push({text:'+'+hp+' HP',cls:'heal'});
  if(lib>0)out.push({text:'+'+lib+' Libido',cls:'libido',hit:true});
  if(lib<0)out.push({text:lib+' Libido',cls:'libido'});
  if(cur.mp!=null && prev.mp!=null && num(cur.mp)!==num(prev.mp)) {
    const d=num(cur.mp)-num(prev.mp);
    out.push({text:(d>0?'+':'')+d+' MP',cls:'mana'});
  }
  return out;
}

const CATEGORIES=[['fisico','Fisico'],['magia','Magia'],['erotico','Erotico'],['bdsm','BDSM/Shibari'],['tattica','Oggetti/Fuga']];
function categoryOf(tab) {return tab==='dom'||tab==='sub'?'bdsm':tab;}

function decorateCombatControls() {
  const ctrl=$('arena-controls');
  const c=state.combat;
  if(!c)return;
  const old=ctrl.querySelector('.move-tabs');
  if(old) {
    const tabs=document.createElement('div');
    tabs.className='move-tabs v3-move-tabs';
    const active=categoryOf(combatTab);
    for(const [k,label] of CATEGORIES) {
      const b=document.createElement('button');
      b.type='button';
      b.className='m-tab v3-cat cat-'+k+(active===k?' active':'');
      b.dataset.cat=k;
      b.innerHTML=icon(k)+'<span>'+label+'</span>';
      b.setAttribute('aria-pressed',String(active===k));
      b.onclick=()=>{combatTab=k;renderCombat();};
      tabs.appendChild(b);
    }
    if(active==='bdsm') {
      const sub=document.createElement('div');
      sub.className='v3-subcats';
      for(const [k,l] of [['bdsm','Shibari'],['dom','Dom'],['sub','Sub']]) {
        const b=document.createElement('button');
        b.type='button';b.className='v3-subcat'+(combatTab===k?' active':'');
        b.textContent=l;
        b.onclick=()=>{combatTab=k;renderCombat();};
        sub.appendChild(b);
      }
      tabs.appendChild(sub);
    }
    old.replaceWith(tabs);
  }

  const grid=ctrl.querySelector('.move-grid');
  if(grid) {
    grid.dataset.cat=categoryOf(combatTab);
    grid.querySelectorAll('.move-btn').forEach(b=>{
      const nameEl=b.querySelector('b'), desc=b.querySelector('small');
      const full=nameEl?nameEl.textContent:'';
      const description=desc?desc.textContent:'';
      const match=full.match(/\s*\((\d+)\s*MP\)\s*$/i);
      const name=match?full.slice(0,match.index):full;
      let cost=match?(match[1]+' MP'):'';
      if(!cost) {
        if(combatTab==='tattica') cost=/Fuga/.test(full)?'Fuga':/Guardia/.test(full)?'0 MP':/Arrenditi/.test(full)?'':'Oggetto';
        else cost='0 MP';
      }
      const cat=categoryOf(combatTab);
      let ic=cat;
      if(combatTab==='dom'||combatTab==='sub')ic=combatTab;
      if(cat==='tattica' && /Fiala|Olio|Usa:/.test(full))ic='potion';
      b.classList.add('v3-move','cat-'+cat);
      b.title=full+(description?' — '+description:'');
      b.innerHTML='<span class="v3-move-art">'+icon(ic)+'</span><span class="v3-move-copy"><b>'+E(name)+'</b><small>'+E(description)+'</small></span><span class="v3-move-cost">'+E(cost)+'</span>';
    });

    if(grid.querySelectorAll('.move-btn').length) {
      const prev=document.createElement('button'), next=document.createElement('button');
      prev.type=next.type='button';
      prev.className='v3-deck-arrow prev';next.className='v3-deck-arrow next';
      prev.textContent='‹';next.textContent='›';
      prev.setAttribute('aria-label','Mosse precedenti');next.setAttribute('aria-label','Mosse successive');
      const wrap=document.createElement('div');wrap.className='v3-deck';
      grid.before(wrap);wrap.append(prev,grid,next);
      const update=()=>{
        wrap.classList.toggle('has-overflow',grid.scrollWidth>grid.clientWidth+2);
        prev.disabled=grid.scrollLeft<=2;
        next.disabled=grid.scrollLeft+grid.clientWidth>=grid.scrollWidth-2;
      };
      prev.onclick=()=>grid.scrollBy({left:-grid.clientWidth*.8,behavior:'smooth'});
      next.onclick=()=>grid.scrollBy({left:grid.clientWidth*.8,behavior:'smooth'});
      grid.addEventListener('scroll',update,{passive:true});
      grid.addEventListener('wheel',e=>{
        if(grid.scrollWidth>grid.clientWidth && Math.abs(e.deltaY)>Math.abs(e.deltaX)) {
          grid.scrollLeft+=e.deltaY;e.preventDefault();
        }
      },{passive:false});
      requestAnimationFrame(update);
    }
  }
  ctrl.classList.toggle('v3-ended',!!c.ended);
}

function renderCombatV3() {
  if(!state || !state.combat || !STORY)return;
  const c=state.combat, s=state.stats;
  if(!combatSnapshot || combatSnapshot.ref!==c) {
    combatSnapshot=null;
    $('v3-fx').innerHTML='';
    $('v3-enemies').innerHTML='';
    $('v3-player').innerHTML='';
    closeExtras();
  }

  const p=$('v3-player');
  if(!p.firstElementChild)p.innerHTML=fighterHTML(true);
  const pv=playerVisual();
  updateFighter(p,{name:state.nome,role:'Lv.'+s.lv,url:pv.url,kind:'pg',female:state.genere!=='uomo',stage:pv.stage,
    hp:s.hp,hpMax:s.hp_max,mp:s.mp,mpMax:s.mp_max,lib:s.libido,libMax:s.libido_max,
    clothes:'Abiti: '+c.playerClothes,status:c.playerPosture});

  const wrap=$('v3-enemies');
  wrap.dataset.count=String(c.enemies.length);
  while(wrap.children.length>c.enemies.length)wrap.lastElementChild.remove();
  c.enemies.forEach((en,idx)=>{
    let el=wrap.children[idx];
    if(!el) {
      el=document.createElement('button');
      el.type='button';el.className='v3-fighter v3-enemy';
      el.innerHTML=fighterHTML(false);
      wrap.appendChild(el);
    }
    el.dataset.enemy=String(idx);
    el.classList.toggle('selected',idx===c.targetIdx && !en.ko);
    el.classList.toggle('ko',!!en.ko);
    el.disabled=!!en.ko || !!c.ended;
    el.setAttribute('aria-pressed',String(idx===c.targetIdx));
    const ev=enemyVisual(c,en,idx);
    const statuses=(en.statuses||[]).map(x=>fixGender(x.nome,en.genere)).join(', ');
    updateFighter(el,{name:String(en.nome).split(',')[0],role:en.ko?'Sconfitto':en.ruolo,url:ev.url,kind:'enemy',female:en.genere!=='uomo',stage:ev.stage,
      accent:en.ruolo==='Arcanista'?'#7040a0':en.genere==='uomo'?'#8e2638':'#a52d62',
      hp:en.hp,hpMax:en.hp_max,lib:en.libido,libMax:en.libido_max,
      clothes:'Abiti: '+en.abiti,status:en.ko?'KO':(statuses || en.postura),
      title:en.nome+' · '+en.ruolo+' · Debolezze: '+(en.debolezze||[]).join(', ')});
    el.onclick=()=>{if(!en.ko && !c.ended){c.targetIdx=idx;sfx('click');renderCombat();}};
  });

  const now={ref:c,player:{hp:s.hp,mp:s.mp,lib:s.libido},enemies:c.enemies.map(e=>({hp:e.hp,lib:e.libido}))};
  if(combatSnapshot) {
    floaters(p,diff(combatSnapshot.player,now.player));
    c.enemies.forEach((en,i)=>floaters(wrap.children[i],diff(combatSnapshot.enemies[i],now.enemies[i])));
  }
  combatSnapshot=now;
  renderCombatEvent();

  const hasExtras=['arena-support-bar','arena-party-bar','arena-context-bar'].some(id=>!$(id).classList.contains('hidden') && $(id).innerHTML.trim());
  const toggle=$('v3-support-toggle');
  toggle.classList.remove('hidden');
  const context=!$('arena-context-bar').classList.contains('hidden');
  toggle.textContent=context?'Reazioni!':hasExtras?'Supporto':'Dettagli';
  toggle.classList.toggle('attention',context);
  const ctxKey=context?JSON.stringify(c.activeContact):'';
  if(context && ctxKey!==lastContext) extras.classList.remove('hidden');
  if(!context && lastContext) closeExtras();
  lastContext=ctxKey;
  if(c.ended)closeExtras();
}

function renderCombatEvent() {
  if(!state || !state.combat)return;
  const c=state.combat;
  const list=entries();
  let start=0;
  for(let i=0;i<state.storyFeed.length;i++) {
    const e=state.storyFeed[i];
    if(e.kind==='divider' && /SCONTRO/.test(String(e.text||'')))start=i;
  }
  const relevant=list.filter(x=>x.i>=start);
  const last=relevant[relevant.length-1] || list[list.length-1];
  let html='';
  if(last) {
    const e=last.e;
    const badges=(e.badges||[]).slice(0,3).join(' · ');
    html='<strong>'+E(c.ended==='vittoria'?'Vittoria':c.ended==='sconfitta'?'Sconfitta':'Turno '+c.turn)+'</strong> '+
      (badges?'<em>'+E(badges)+'</em> ':'')+E(plain(e));
    $('v3-event-text').title=plain(e);
  }
  setCached($('v3-event-text'),html,()=>html);
}

/* ---------- Rendering generale ---------- */
function renderV3() {
  if(!state || !STORY)return;
  renderHudV3();
  renderBackground();
  const combat=!!state.combat;
  arena.classList.toggle('hidden',!combat);
  eventBar.classList.toggle('hidden',!combat);
  dialogue.classList.toggle('hidden',combat);
  vnStage.classList.toggle('hidden',combat);
  covoShortcut.classList.toggle('hidden',combat || state.hub!=='covo_sotterraneo' || !!state.activeNode || !!state.activePrelude || !!state.activeEncounter);
  if(!combat) {
    closeExtras();
    combatSnapshot=null;
    renderDialogue(false);
  } else {
    feedSignature=JSON.stringify([state.storyFeed.length,(latestEntry()||{}).e,state.hub]);
    const last=latestEntry();
    viewIndex=last?last.i:-1;
    viewPage=0;
    renderCombatEvent();
  }
  stageEl.querySelectorAll('.point-card').forEach(b=>{
    if(!b.title)b.title=b.textContent.replace(/\s+/g,' ').trim();
  });
}

/* ---------- Mappa della città ---------- */
function citySVG() {
  let buildings='';
  let seed=17;
  const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  for(let i=0;i<150;i++) {
    const x=55+rnd()*1470,y=55+rnd()*770;
    const w=18+rnd()*42,h=18+rnd()*48;
    const canal1=760+Math.sin(y/150)*95+(y*.12);
    const canal2=570+Math.sin(x/190)*65;
    if(Math.abs(x-canal1)<75 || Math.abs(y-canal2)<55)continue;
    if(x>1260 && y>470)continue;
    const fill=['#302632','#392b32','#292532','#403039'][i%4];
    buildings+='<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(i%5*7-14)+')"><path d="M0 0h'+w.toFixed(1)+'v'+h.toFixed(1)+'H0z" fill="'+fill+'" stroke="#6e5745" stroke-opacity=".55"/><path d="M0 0l'+(w/2).toFixed(1)+' '+(h*.28).toFixed(1)+'L'+w.toFixed(1)+' 0M'+(w/2).toFixed(1)+' '+(h*.28).toFixed(1)+'V'+h.toFixed(1)+'" fill="none" stroke="#8c7050" stroke-opacity=".35"/></g>';
  }
  const tower=(x,y,s=1)=>'<g transform="translate('+x+' '+y+') scale('+s+')" stroke="#b89555" stroke-width="2" stroke-linejoin="round"><path d="M-48 40V-15h18v-22h18v22h24v-22h18v22h18v55z" fill="#211925"/><path d="M-18 40V-55h36V40z" fill="#392638"/><path d="M-27-55L0-112 27-55z" fill="#762338"/><path d="M0-112v-22l22 8-22 8" fill="#b8253f"/><path d="M-8 40V12q8-15 16 0v28" fill="#0b090e"/><path d="M-5-30h10v18H-5z" fill="#d4af37"/></g>';
  return '<svg class="v3-map-art" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">'+
  '<defs><radialGradient id="v3mapbg"><stop stop-color="#3b2d2d"/><stop offset=".65" stop-color="#211a23"/><stop offset="1" stop-color="#100d14"/></radialGradient>'+
  '<linearGradient id="v3water" x1="0" x2="1"><stop stop-color="#102c36"/><stop offset=".5" stop-color="#1d4650"/><stop offset="1" stop-color="#102a35"/></linearGradient>'+
  '<pattern id="v3waves" width="90" height="45" patternUnits="userSpaceOnUse"><path d="M8 15q12-6 24 0t24 0M48 36q10-5 20 0" fill="none" stroke="#78a0a0" stroke-opacity=".2" stroke-width="2"/></pattern>'+
  '<pattern id="v3grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0v100" fill="none" stroke="#d4af37" stroke-opacity=".055"/></pattern></defs>'+
  '<rect width="1600" height="900" fill="url(#v3mapbg)"/><rect width="1600" height="900" fill="url(#v3grid)"/>'+
  '<path d="M1240-20C1190 180 1370 300 1280 450s-80 230 20 470h340V-20z" fill="url(#v3water)"/>'+
  '<path d="M1240-20C1190 180 1370 300 1280 450s-80 230 20 470" fill="none" stroke="#a18455" stroke-width="8"/>'+
  '<g fill="none" stroke="#80664a" stroke-opacity=".45" stroke-width="24" stroke-linecap="round"><path d="M100 180C300 220 300 430 480 430S700 350 850 420 1150 300 1300 180"/><path d="M200 800C350 650 450 650 600 700S850 760 1050 650 1250 650 1450 700"/><path d="M250 100C230 350 400 500 350 880M600 50C550 250 700 450 650 850M1100 40C1050 250 1150 450 1080 850"/></g>'+
  buildings+
  '<g fill="none" stroke-linecap="round"><path d="M730-30C650 150 900 230 820 390S850 570 930 700 900 850 970 940" stroke="#927650" stroke-width="112"/><path d="M730-30C650 150 900 230 820 390S850 570 930 700 900 850 970 940" stroke="url(#v3water)" stroke-width="96"/>'+
  '<path d="M-30 570C180 490 300 620 500 570S800 480 1000 550 1250 620 1630 500" stroke="#927650" stroke-width="91"/><path d="M-30 570C180 490 300 620 500 570S800 480 1000 550 1250 620 1630 500" stroke="url(#v3water)" stroke-width="76"/></g>'+
  '<path d="M1240-20C1190 180 1370 300 1280 450s-80 230 20 470h340V-20z" fill="url(#v3waves)"/>'+
  '<g fill="#8b704d" stroke="#d0ad70" stroke-width="3"><path d="M790 365h125v35H790z" transform="rotate(-8 850 380)"/><path d="M1000 505h48v100h-48z" transform="rotate(12 1024 550)"/><path d="M390 535h42v95h-42z"/><path d="M850 745h130v35H850z" transform="rotate(12 900 760)"/></g>'+
  '<g stroke="#b89555" stroke-width="3" fill="#493326"><path d="M1240 600h190v15h-190zM1250 720h220v15h-220zM1290 810h150v14h-150z"/></g>'+
  '<g transform="translate(1450 610)" fill="#17131c" stroke="#c3a16a" stroke-width="2"><path d="M-55 0h110l-25 28h-60zM0 0v-85l45 65H0zM-7-12v-60l-35 60z"/></g>'+
  '<g transform="translate(1430 790) scale(.7)" fill="#17131c" stroke="#c3a16a" stroke-width="2"><path d="M-55 0h110l-25 28h-60zM0 0v-85l45 65H0z"/></g>'+
  tower(1110,180,1.15)+tower(1390,170,1.45)+tower(1500,300,.8)+tower(180,160,.75)+tower(570,160,.65)+
  '<g fill="#d4af37" font-family="Georgia,serif" font-size="22" letter-spacing="5" opacity=".8" text-anchor="middle"><text x="1370" y="355">CORTE DI VELLUTO</text><text x="250" y="850">BASSIFONDI</text><text x="1450" y="465">DARSENA</text></g>'+
  '<g transform="translate(100 90)"><circle r="48" fill="#17121b" stroke="#b89555" stroke-width="2"/><path d="M0-43L12-10 43 0 12 10 0 43-12 10-43 0-12-10z" fill="#b8253f" stroke="#d4af37" stroke-width="2"/><path d="M0-43V43L12 10 0 0-12-10z" fill="#d4af37"/><text y="-55" text-anchor="middle" fill="#f0d58c" font-size="18">N</text></g>'+
  '<rect x="15" y="15" width="1570" height="870" rx="8" fill="none" stroke="#b89555" stroke-opacity=".7" stroke-width="3"/><rect x="25" y="25" width="1550" height="850" fill="none" stroke="#b89555" stroke-opacity=".3"/>'+
  '</svg>';
}

const COORDS={
 stanza_ottavia:[17,29], taverna_ottavia:[27,49], covo_sotterraneo:[14,73],
 piazza_canali:[46,43], ambulatorio_cerusica:[43,17], magazzino_sale:[39,77],
 bagni_cenere:[68,20], ponte_chiuse:[65,51], darsena_mastini:[85,76]
};
const SHORT={
 stanza_ottavia:'Stanza 3',taverna_ottavia:'La Lanterna Spenta',covo_sotterraneo:'Covo',
 piazza_canali:'Piazza dei Canali',ambulatorio_cerusica:'Ambulatorio',magazzino_sale:'Magazzino del Sale',
 bagni_cenere:'Bagni di Cenere',ponte_chiuse:'Ponte delle Chiuse',darsena_mastini:'Darsena dei Mastini'
};

function travelBlock() {
  return state.combat ? 'Sei nel mezzo di un combattimento!'
    : state.returnJourney ? 'Stai rientrando a piedi: impossibile usare il viaggio rapido!'
    : state.activeEncounter ? 'Devi prima risolvere l\'incontro in corso!'
    : state.activeNode ? 'Sei nel mezzo di una spedizione narrativa: usa i sentieri della storia!'
    : state.activePrelude ? 'Devi prima decidere come affrontare lo scontro!'
    : state.escorting ? 'Hai una prigioniera al guinzaglio: portala a piedi fino in Piazza!'
    : areHandsBound() ? 'Hai le mani bloccate: fatti prima liberare!'
    : isClothesLockedBySera() ? 'Sigillo di Nudità di Sera attivo: devi spostarti a piedi!'
    : null;
}
function narrativeBusy() {
  return !!(state.combat || state.returnJourney || state.activeEncounter || state.activeNode || state.activePrelude);
}
function covoUnlocked() {
  return hasFlag('covo_sbloccato') || hasFlag('magazzino_ripulito') || hasFlag('bagni_ripuliti') ||
    (state.discoveredHubs||[]).includes('covo_sotterraneo');
}
const CLEARED={magazzino_sale:'magazzino_ripulito',bagni_cenere:'bagni_ripuliti',ponte_chiuse:'ponte_liberato',darsena_mastini:'capitolo_1_completato'};
const ROUTES={avvia_rotta_magazzino:'magazzino_sale',avvia_rotta_bagni:'bagni_cenere',avvia_rotta_ponte:'ponte_chiuse',avvia_rotta_darsena:'darsena_mastini'};

function mapAccess(id) {
  const disc=(state.discoveredHubs||[]).includes(id);
  const cur=state.hub===id;
  const blocked=travelBlock();
  const fast=disc && !cur && !blocked && (!CLEARED[id] || hasFlag(CLEARED[id]));
  if(cur)return {disc,cur,can:false,mode:'current',label:'Sei qui'};
  if(fast)return {disc,cur,can:true,mode:'fast',label:'Viaggio rapido'};
  if(!narrativeBusy()) {
    const h=STORY.hubs[state.hub];
    const pt=(h && h.punti || []).find(p=>{
      if(!checkCond(p.condizioni))return false;
      if(p.reqRoom && !hasRoomUnlocked(p.reqRoom))return false;
      return p.vai_a===id || (p.azione==='scendi_da_ottavia' && id==='taverna_ottavia') || ROUTES[p.azione]===id;
    });
    if(pt)return {disc,cur,can:true,mode:'walk',pt,label:ROUTES[pt.azione]?'Inizia la spedizione':'Vai a piedi'};
  }
  return {disc,cur,can:false,mode:'locked',label:blocked || (!disc?'Non scoperta':CLEARED[id]&&!hasFlag(CLEARED[id])?'Completa prima la spedizione!':'Bloccato')};
}

function locationEvents(id) {
  const h=STORY.hubs[id];
  const out=[];
  if(!h)return out;
  for(const p of h.punti||[]) {
    if(!checkCond(p.condizioni))continue;
    if(p.una_volta && (state.donePoints||[]).includes(p.id))continue;
    if(p.scontro_id && (hasFlag(p.scontro_id+'_vinto') || (STORY.scontri[p.scontro_id] && hasFlag(STORY.scontri[p.scontro_id].flag_vittoria))))continue;
    if(p.tipo==='scontro' || p.tipo==='missione' || p.tipo==='evento') {
      if((p.azione==='apri_fossa_lotte'||p.azione==='apri_caccia_notte') && !isNightTime())continue;
      if(p.azione==='apri_corsa_pony' && isNightTime())continue;
      out.push(adaptNpcText(p.titolo));
    }
  }
  if(typeof BOUNTIES!=='undefined' && BOUNTIES) {
    if(id==='piazza_canali') {
      const active=(BOUNTIES.list||[]).filter(b=>!hasFlag(b.flag_done));
      if(active.length)out.unshift(active.length+' taglie attive alla Bacheca');
    }
    const bountyByHub={magazzino_sale:0,ponte_chiuse:1,bagni_cenere:2,darsena_mastini:3};
    if(id in bountyByHub) {
      const b=(BOUNTIES.list||[])[bountyByHub[id]];
      if(b && !hasFlag(b.flag_done))out.push(b.titolo);
    }
  }
  return out;
}

function travelFromMap(id) {
  const a=mapAccess(id);
  if(!a.can)return false;
  closeModal();
  sfx('click');
  if(a.mode==='walk')handlePoint(a.pt);
  else travelTo(id);
  return true;
}

function openCityMap() {
  ensureV1State();
  const blocked=travelBlock();
  const custom=M.find('assets/maps/mappa_kharven');
  const hubs=Object.values(STORY.hubs).filter(h=>!(h.id==='stanza_ottavia'&&hasFlag('covo_sbloccato')));
  const visible=hubs.filter(h=>{const a=mapAccess(h.id);return a.disc||a.can||a.cur;});
  const pins=visible.map((h,i)=>{
    const a=mapAccess(h.id);
    const xy=COORDS[h.id] || [10+(i*17)%80,15+(i*23)%65];
    const events=locationEvents(h.id);
    return '<button type="button" class="v3-pin '+(a.cur?'current ':a.can?'available ':'locked ')+'" data-v3hub="'+E(h.id)+'" style="left:'+xy[0]+'%;top:'+xy[1]+'%" aria-label="'+E(adaptNpcText(h.nome)+' — '+a.label)+'">'+
      '<span class="v3-pin-dot">'+(a.cur?'✦':a.can?'◆':'×')+'</span><span class="v3-pin-label">'+E(adaptNpcText(SHORT[h.id]||h.nome))+(a.cur?'<small>Sei qui</small>':events.length?'<small>'+events.length+(events.length===1?' evento':' eventi')+'</small>':'')+'</span></button>';
  }).join('');
  const hidden=hubs.length-visible.length;
  const html='<div class="v3-map-wrap"><div class="v3-map" id="v3-city-map">'+
    (custom?'<img class="v3-map-art" src="'+E(custom)+'" alt="Mappa di Kharven">':citySVG())+
    pins+'<div id="v3-map-tip" class="v3-map-tip hidden" role="tooltip"></div></div>'+
    '<div class="v3-map-footer"><div id="v3-map-info"></div><button type="button" id="v3-map-other" class="btn-sm">'+icon('menu')+'<span>Altre attività</span></button></div></div>';
  openModal('Mappa di Kharven',html);
  $('modal-backdrop').classList.add('v3-map-modal');

  const info=$('v3-map-info'), tip=$('v3-map-tip');
  function details(id) {
    const h=STORY.hubs[id],a=mapAccess(id);
    const ev=locationEvents(id);
    return '<div class="v3-tip-head"><strong>'+E(adaptNpcText(h.nome))+'</strong><span>'+E(a.label)+'</span></div>'+
      '<p>'+E(adaptNpcText(h.sottotitolo||''))+'</p>'+
      (ev.length?'<div class="v3-tip-events">'+E(ev.slice(0,3).join(' · '))+(ev.length>3?' · +'+(ev.length-3):'')+'</div>':'<div class="v3-tip-events">Nessuna taglia o evento attivo.</div>');
  }
  const h=STORY.hubs[state.hub];
  info.innerHTML='<div class="v3-tip-head"><strong>'+E(h?adaptNpcText(h.nome):'Kharven')+'</strong><span>'+E(blocked?'Viaggio rapido bloccato':'Scegli una destinazione')+'</span></div>'+
    '<p>'+E(blocked || ('Tocca un luogo per partire. '+(hidden?hidden+(hidden===1?' luogo ancora da scoprire.':' luoghi ancora da scoprire.'):'Tutti i quartieri sono stati scoperti.')))+'</p>';

  $('v3-city-map').querySelectorAll('[data-v3hub]').forEach(b=>{
    const id=b.dataset.v3hub;
    const show=()=>{
      info.innerHTML=details(id);
      tip.innerHTML=details(id);
      tip.classList.remove('hidden');
      const map=$('v3-city-map').getBoundingClientRect(),r=b.getBoundingClientRect();
      const tw=tip.offsetWidth,th=tip.offsetHeight;
      let x=r.left-map.left+r.width/2-tw/2;
      let y=r.top-map.top-th-8;
      if(y<5)y=r.bottom-map.top+8;
      x=clamp(x,5,Math.max(5,map.width-tw-5));
      y=clamp(y,5,Math.max(5,map.height-th-5));
      tip.style.left=x+'px';tip.style.top=y+'px';
    };
    b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show();});
    b.addEventListener('focus',show);
    b.addEventListener('pointerleave',()=>tip.classList.add('hidden'));
    b.addEventListener('blur',()=>tip.classList.add('hidden'));
    b.onclick=()=>{
      if(!travelFromMap(id)) {
        show();
        if(state.hub!==id)toast(mapAccess(id).label);
      }
    };
  });
  $('v3-map-other').onclick=()=>openViaggioModal();
}

/* ---------- Covo ---------- */
const ROOM_ACTIONS={
 stanza_bdsm:()=>openTrainingHub(),
 alcova:()=>openTendaModal(),
 stalla_hucow:()=>openStallaHucowModal('pg'),
 sala_specchi:()=>openSalaSpecchiModal(),
 sala_clinica:()=>openCovoClinicLauncher(),
 sala_shibari:()=>openTrainingHub(),
 bagno_turco:()=>openBagnoTurcoModal(),
 laboratorio_alchemico:()=>openLabAlchemicoModal(),
 camera_sospensioni:()=>openTrainingHub(),
 celle_isolamento:()=>openCelleIsolamentoModal(),
 salone_vip:()=>openSaloneVipModal(),
 cortile_esposizione:()=>openCortile5Modal(),
 celle:()=>openPrisonersModal(),
 baule:()=>openBauleModal()
};

function openCovoV3() {
  if(!state)return;
  if(covoUnlocked()) {openCovoModal();return;}
  renderLockedCovo();
}
function roomList() {
  return [
    {id:'celle',nome:'Celle e Prigioniere',desc:'Gestisci le prigioniere e le sottomesse del Covo.',base:true,img:'covo_sotterraneo'},
    {id:'baule',nome:'Baule del Covo',desc:'Deposita o preleva oggetti.',base:true,img:'sotterraneo'},
    ...((PROPERTIES&&PROPERTIES.rooms)||[])
  ];
}
function covoPlanHTML(unlocked) {
  const rooms=roomList();
  const custom=M.find('assets/maps/mappa_covo');
  let walls='';
  for(let r=0;r<2;r++)for(let c=0;c<7;c++) {
    const x=20+c*224,y=r===0?20:475;
    walls+='<path d="M'+x+' '+(y+390)+'V'+y+'h210v390z" fill="#211923" stroke="#8b6d45" stroke-width="4"/>';
  }
  walls+='<path d="M20 445h1560" stroke="#a18455" stroke-width="3" stroke-dasharray="16 12"/>';
  const svg='<svg class="v3-map-art" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true"><rect width="1600" height="900" fill="#100d14"/>'+walls+'</svg>';
  return '<div class="v3-covo-plan'+(custom?' custom':'')+'">'+
    (custom?'<img class="v3-map-art" src="'+E(custom)+'" alt="Pianta del Covo">':svg)+
    '<div class="v3-rooms">'+rooms.map(r=>{
      const own=unlocked && (r.base || hasRoomUnlocked(r.id));
      const img=M.locationUrl(r.img||r.id,false,null);
      const rank=currentPropertyRank();
      const status=!unlocked?'Covo bloccato':own?'Disponibile':rank<(r.reqRank||0)?'Serve Sede #'+((r.reqRank||0)+1):'Da costruire · '+r.costo+' Oro';
      return '<button type="button" class="v3-room '+(own?'open':'locked')+'" data-v3room="'+E(r.id)+'" title="'+E(r.nome+' — '+r.desc+' — '+status)+'">'+
        (img?'<img src="'+E(img)+'" alt="" loading="lazy">':'')+
        '<span class="v3-room-shade"></span><span class="v3-room-lock">'+(own?'✦':'🔒')+'</span>'+
        '<span class="v3-room-copy"><strong>'+E(r.nome)+'</strong><small>'+E(status)+'</small></span></button>';
    }).join('')+'</div></div>';
}

function roomDetail(r,unlocked) {
  const own=unlocked&&(r.base||hasRoomUnlocked(r.id));
  const detail=$('v3-room-detail');
  if(!detail)return;
  const here=state.hub==='covo_sotterraneo';
  const access=mapAccess('covo_sotterraneo');
  let action='';
  if(!unlocked)action='<span>Ottieni il Covo proseguendo nella storia.</span>';
  else if(!own)action='<button type="button" class="btn-sm" id="v3-room-manage">Vai alla gestione delle stanze</button>';
  else if(here && !narrativeBusy())action='<button type="button" class="btn-sm ok" id="v3-room-use">Entra nella stanza →</button>';
  else if(!here && access.can)action='<button type="button" class="btn-sm ok" id="v3-room-go">Raggiungi il Covo →</button>';
  else action='<span>'+E(narrativeBusy()?'Concludi prima la scena in corso.':'Raggiungi il Covo passando dalla Taverna.')+'</span>';
  detail.innerHTML='<div><strong>'+E(r.nome)+'</strong><p>'+E(r.desc)+'</p></div>'+action;
  if($('v3-room-use'))$('v3-room-use').onclick=()=>{closeModal();ROOM_ACTIONS[r.id]();};
  if($('v3-room-go'))$('v3-room-go').onclick=()=>travelFromMap('covo_sotterraneo');
  if($('v3-room-manage'))$('v3-room-manage').onclick=()=>showCovoTab('manage');
}
function showCovoTab(tab) {
  const plan=$('v3-covo-visual'),manage=$('v3-covo-manage');
  if(plan)plan.classList.toggle('hidden',tab!=='plan');
  if(manage)manage.classList.toggle('hidden',tab!=='manage');
  document.querySelectorAll('[data-covo-tab]').forEach(b=>b.classList.toggle('active',b.dataset.covoTab===tab));
}
function bindCovo(unlocked) {
  const rooms=roomList();
  $('modal-body').querySelectorAll('[data-v3room]').forEach(b=>{
    b.onclick=()=>{
      const r=rooms.find(x=>x.id===b.dataset.v3room);
      if(!r)return;
      const own=unlocked&&(r.base||hasRoomUnlocked(r.id));
      if(own && state.hub==='covo_sotterraneo' && !narrativeBusy() && ROOM_ACTIONS[r.id]) {
        sfx('click');closeModal();ROOM_ACTIONS[r.id]();
      } else roomDetail(r,unlocked);
    };
  });
  document.querySelectorAll('[data-covo-tab]').forEach(b=>b.onclick=()=>showCovoTab(b.dataset.covoTab));
  if($('v3-covo-go'))$('v3-covo-go').onclick=()=>travelFromMap('covo_sotterraneo');
}
function covoTop(unlocked) {
  const a=mapAccess('covo_sotterraneo');
  return '<div class="v3-covo-toolbar"><div class="v3-covo-tabs">'+
    '<button type="button" class="active" data-covo-tab="plan">Pianta</button>'+
    (unlocked?'<button type="button" data-covo-tab="manage">Gestione e costruzioni</button>':'')+
    '</div><span>'+E(unlocked?(state.hub==='covo_sotterraneo'?'Tocca una stanza per entrarci.':'Sei fuori dal Covo.'):'Il Covo non è ancora sbloccato.')+'</span>'+
    (unlocked&&a.can?'<button type="button" class="btn-sm ok" id="v3-covo-go">Vai al Covo →</button>':'')+'</div>';
}
function covoVisual(unlocked) {
  return '<div id="v3-covo-visual">'+covoPlanHTML(unlocked)+
    '<div id="v3-room-detail"><div><strong>'+E(unlocked?currentCovoTier().nome:'Il Sotterraneo')+'</strong><p>'+
    E(unlocked?'Le stanze illuminate sono disponibili. Puoi costruire le altre dalla gestione.':'Parla con Ottavia e completa le prime spedizioni per ottenere il tuo Covo.')+
    '</p></div></div></div>';
}
function renderLockedCovo() {
  openModal('Covo · Pianta',covoTop(false)+covoVisual(false));
  $('modal-backdrop').classList.add('v3-covo-modal');
  bindCovo(false);
}
covoShortcut.onclick=()=>openCovoV3();

/* ---------- CG ---------- */
const cgQueue=[];
function galleryImage(g) {
  if(!g)return null;
  const base=(g.file||(g.id+'.jpg')).replace(/\.(webp|jpg|jpeg|png)$/i,'');
  const aliases={gal_rossa:'cg_rossa',gal_sera_camera:'cg_sera'};
  return find(paths('gallery',[base,g.id,aliases[g.id]]));
}
function showCG(g) {
  if(!g)return;
  const url=galleryImage(g);
  M.openLightbox(url || '',g.titolo||g.nome||g.id);
  const lb=$('km-lightbox');
  lb.classList.add('v3-cg');
  const img=$('km-lb-img');
  if(!url) {
    img.removeAttribute('src');img.hidden=true;
    const fb=document.createElement('div');fb.className='v3-cg-fallback';
    lb.querySelector('.km-lb-inner').appendChild(fb);
    fb.innerHTML=silhouette('sera',true)+'<p>Illustrazione non ancora disponibile</p>';
  }
  const cap=$('km-lb-cap');
  cap.innerHTML='<div><strong>'+E(g.titolo||g.nome||g.id)+'</strong>'+(g.desc?'<p>'+E(adaptNpcText(g.desc))+'</p>':'')+'</div><button type="button" aria-label="Nascondi didascalia">✕</button>';
  cap.style.display='flex';
  cap.querySelector('button').onclick=e=>{e.stopPropagation();cap.style.display='none';};
  const restore=document.createElement('button');
  restore.type='button';restore.className='v3-caption-restore';restore.textContent='Didascalia';
  lb.querySelector('.km-lb-inner').appendChild(restore);
  restore.onclick=e=>{e.stopPropagation();cap.style.display=cap.style.display==='none'?'flex':'none';};
}
function queueCG(id) {
  const g=STORY && STORY.collezionabili && (STORY.collezionabili.galleria||[]).find(x=>x.id===id);
  if(!g || !galleryImage(g))return;
  cgQueue.push(g);
  setTimeout(nextCG,250);
}
let cgWaiting=false;
function nextCG() {
  if(!cgQueue.length)return;
  const lb=$('km-lightbox');
  if(lb&&!lb.classList.contains('hidden')){
    if(!cgWaiting){cgWaiting=true;setTimeout(()=>{cgWaiting=false;nextCG();},500);}
    return;
  }
  showCG(cgQueue.shift());
}

/* ---------- Collegamento al motore esistente ---------- */
const originalRenderHub=renderHub;
renderHub=function(...args) {
  const result=originalRenderHub.apply(this,args);
  renderV3();
  return result;
};
const originalRenderHud=renderHud;
renderHud=function(...args) {
  const result=originalRenderHud.apply(this,args);
  renderHudV3();
  return result;
};
const originalRenderFeed=renderStoryFeed;
renderStoryFeed=function(...args) {
  const result=originalRenderFeed.apply(this,args);
  if(state&&STORY) {
    if(state.combat)renderCombatEvent();
    else renderDialogue(false);
  }
  return result;
};
const originalRenderCombat=renderCombat;
renderCombat=function(...args) {
  const result=originalRenderCombat.apply(this,args);
  if(state&&state.combat) {
    game.classList.add('in-combat');
    arena.classList.remove('hidden');eventBar.classList.remove('hidden');
    dialogue.classList.add('hidden');vnStage.classList.add('hidden');
    covoShortcut.classList.add('hidden');
    decorateCombatControls();
    renderCombatV3();
    renderBackground();
  }
  return result;
};
const originalStartCombat=startCombat;
startCombat=function(id,...args) {
  const before=$('v3-bg-img').getAttribute('src');
  combatBackground=before?{id,url:before}:null;
  combatSnapshot=null;
  return originalStartCombat.call(this,id,...args);
};

const originalOpenModal=openModal;
openModal=function(...args) {
  $('modal-backdrop').classList.remove('v3-map-modal','v3-covo-modal');
  const result=originalOpenModal.apply(this,args);
  $('modal-body').scrollTop=0;
  if(state && typeof args[0]==='string' && /Retrobottega Privato/.test(args[0]) && !preferMaleNpcs(state)) {
    const nude=Number(state.ottavia && state.ottavia.affetto || 0)>=70;
    const url=find(paths('npcs',nude?['ottavia_nuda','ottavia']:['ottavia']));
    const card=$('modal-body').querySelector('.m-card');
    if(url && card) {
      card.classList.add('v3-private-card');
      card.insertAdjacentHTML('afterbegin','<img class="v3-private-portrait" src="'+E(url)+'" alt="Ottavia">');
    }
  }
  return result;
};
openMapModal=openCityMap;

const originalCovo=openCovoModal;
openCovoModal=function(...args) {
  const wasManage=!$('modal-backdrop').classList.contains('hidden') && $('v3-covo-manage') && !$('v3-covo-manage').classList.contains('hidden');
  const result=originalCovo.apply(this,args);
  const body=$('modal-body');
  const manage=document.createElement('div');
  manage.id='v3-covo-manage';manage.className='hidden';
  while(body.firstChild)manage.appendChild(body.firstChild);
  body.insertAdjacentHTML('beforeend',covoTop(true)+covoVisual(true));
  body.appendChild(manage);
  $('modal-backdrop').classList.add('v3-covo-modal');
  bindCovo(true);
  if(wasManage)showCovoTab('manage');
  return result;
};

const originalMenu=openMenuModal;
openMenuModal=function(...args) {
  const result=originalMenu.apply(this,args);
  const body=$('modal-body');
  if(state && !game.classList.contains('hidden')) {
    const quick=document.createElement('div');
    quick.className='v3-menu-quick';
    const items=[
      ['Prigioniere ('+state.prigioniere.length+')',()=>openPrisonersModal()],
      ['Viaggio e riposo',()=>openViaggioModal()],
      ['Galleria e trofei',()=>openCollectiblesModal('galleria')],
      ['Abilità',()=>openSkillTreeModal()],
      ['Sera',()=>openSeraProfileModal()],
      ['Cronaca',()=>openHistory()],
      ['Guida',()=>openGuideModal()]
    ];
    items.forEach(([label,fn])=>{
      const b=document.createElement('button');b.type='button';b.className='btn-sm';b.textContent=label;b.onclick=fn;quick.appendChild(b);
    });
    body.prepend(quick);
  }
  const version=document.createElement('div');
  version.className='v3-menu-version';version.textContent='KHARVEN v3.0';
  body.appendChild(version);
  return result;
};

const originalCollectibles=openCollectiblesModal;
openCollectiblesModal=function(tab) {
  const result=originalCollectibles.apply(this,arguments);
  if(!tab || tab==='galleria') {
    const c=loadColl();
    const cards=$('modal-body').querySelectorAll('.coll-card');
    (STORY.collezionabili.galleria||[]).forEach((g,i)=>{
      const card=cards[i];
      if(!card || !c.galleria.includes(g.id))return;
      const box=card.querySelector('.coll-img');
      if(!box)return;
      const url=galleryImage(g);
      if(url && !box.querySelector('img'))box.innerHTML='<img src="'+E(url)+'" alt="'+E(g.titolo||g.id)+'">';
      if(!url)box.innerHTML='<span class="v3-gallery-fallback">✦<small>Sbloccata</small></span>';
      box.classList.add('v3-gallery-open');
      box.setAttribute('role','button');box.tabIndex=0;
      box.onclick=e=>{e.stopPropagation();showCG(g);};
      box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showCG(g);}};
    });
  }
  return result;
};

const originalLightbox=M.openLightbox;
M.openLightbox=function(src,caption) {
  const result=originalLightbox.call(this,src,caption);
  const lb=$('km-lightbox');
  if(lb) {
    lb.classList.remove('v3-cg');
    $('km-lb-img').hidden=false;
    lb.querySelectorAll('.v3-cg-fallback,.v3-caption-restore').forEach(e=>e.remove());
  }
  return result;
};

const originalUnlock=unlockColl;
unlockColl=function(type,id) {
  const fresh=type==='galleria' && id && !loadColl().galleria.includes(id);
  const result=originalUnlock.apply(this,arguments);
  if(fresh)queueCG(id);
  return result;
};

const originalPreview=updatePgPreview;
updatePgPreview=function(...args) {
  const g=formGenere||'uomo',c=formCls||'';
  const url=find(paths('pg',['pg_'+g+'_'+c,g+'_'+c,'pg_'+g,g]));
  if(!url)return originalPreview.apply(this,args);
  const img=$('pg-preview-img'),fb=$('pg-preview-fallback'),lbl=$('pg-preview-lbl');
  if(img){img.src=url;img.hidden=false;}
  if(fb)fb.hidden=true;
  if(lbl)lbl.textContent=g+(c?' · '+c:'');
};

/* ---------- Orientamento e tastiera ---------- */
const portrait=document.createElement('div');
portrait.id='v3-portrait';
portrait.innerHTML='<div class="v3-portrait-card"><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="34" y="12" width="32" height="58" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M25 77c12 15 43 15 55-2m-12-1 13-2 1 13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'+
 '<div class="v3-portrait-brand">KHARVEN</div><h2>Ruota il telefono in orizzontale per giocare a KHARVEN</h2>'+
 '<button type="button" id="v3-portrait-continue">Continua comunque</button></div>';
document.body.appendChild(portrait);
$('v3-portrait-continue').onclick=()=>document.body.classList.add('v3-portrait-dismissed');

let resizeTimer;
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{
    if(window.innerWidth>window.innerHeight)document.body.classList.remove('v3-portrait-dismissed');
    if(state&&STORY&&!state.combat) {
      const e=viewIndex>=0?state.storyFeed[viewIndex]:null;
      const oldPages=pages.length;
      const newPages=paginate(e).length;
      if(oldPages!==newPages)viewPage=Math.min(newPages-1,Math.floor(viewPage*newPages/Math.max(1,oldPages)));
      viewPage=Math.max(0,viewPage);
      renderDialogue(true);
    }
  },120);
});

document.addEventListener('keydown',e=>{
  if((e.key==='Escape'||e.key==='Esc')&&!extras.classList.contains('hidden')) {
    const modalOpen=!$('modal-backdrop').classList.contains('hidden');
    const lb=$('km-lightbox');
    if(!modalOpen && (!lb || lb.classList.contains('hidden'))) {
      closeExtras();e.preventDefault();e.stopImmediatePropagation();
    }
  }
},true);

M.ready.then(()=>{if(state&&STORY){renderV3();if(state.combat)renderCombatV3();}});
window.KharvenV3={render:renderV3,playerVisual,enemyVisual,mapAccess,showCG};
})();
