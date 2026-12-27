/* ==========================================================================
   KHARVEN v2.2 — Modulo 6/8: Arena Tattica di Combattimento, Preludi, Squadra & Sequenze Sconfitta
   ========================================================================== */
'use strict';

// ---------------- V9.1 TACTICAL COMBAT ARENA (VOGLIA TIERS · ABITI · POSTURA · COMBO · SERA · FUGA) ----------------
const CLOTHES_ORDER = ['Coperto', 'Scomposto', 'Esposto'];

function vogliaTier(lib, mx) {
  const pct = (lib / Math.max(1, mx)) * 100;
  const stance = currentStance();
  const skVt = (typeof getSkillBonuses === 'function') ? getSkillBonuses() : {};
  if (stance === 'sub') {
    const subThr = Math.max(45, 66 - (skVt.earlySub || 0));
    const exEp = (skVt.subEpPct || 0) / 100;
    const exHp = skVt.subRegenHp || 0;
    const exMp = skVt.subRegenMp || 0;
    if (pct >= 100) return { id: 'sub_edge100', label: '100% EDGING (+' + Math.round((0.75 + exEp) * 100) + '% EP, -35% Danni)', cls: 'hot', epMult: 1.75 + exEp, defMult: 1.25, dmgTakenMult: 0.65, regenHp: 6 + exHp, regenMp: 5 + exMp };
    if (pct >= subThr) return { id: 'subspace', label: 'SUBSPACE (+' + Math.round((0.55 + exEp) * 100) + '% EP, -30% Danni, Rigenera)', cls: 'ok', epMult: 1.55 + exEp, defMult: 1.20, dmgTakenMult: 0.70, regenHp: 6 + exHp, regenMp: 5 + exMp };
    if (pct >= 26)  return { id: 'sub_warm',    label: 'Ricettivo (+20% EP)', cls: 'warn',   epMult: 1.20, defMult: 1.00, dmgTakenMult: 1.00, regenHp: 0, regenMp: 0 };
    return { id: 'sub_cold', label: 'FREDDO (-25% EP, +30% Danni Subiti!)', cls: 'danger', epMult: 0.75, defMult: 0.75, dmgTakenMult: 1.30, regenHp: 0, regenMp: 0 };
  }
  if (pct >= 100) return { id: 'culmine', label: 'AL CULMINE (100%)', cls: 'danger', epMult: 1.50, defMult: 0.60, dmgTakenMult: 1.00, regenHp: 0, regenMp: 0 };
  if (pct >= 75)  return { id: 'filo',    label: 'Sul Filo (+45% EP, -30% DEF)', cls: 'hot', epMult: 1.45, defMult: 0.70, dmgTakenMult: 1.00, regenHp: 0, regenMp: 0 };
  if (pct >= 40)  return { id: 'acceso',  label: 'Acceso (+25% EP, -15% DEF)', cls: 'warn', epMult: 1.25, defMult: 0.85, dmgTakenMult: 1.00, regenHp: 0, regenMp: 0 };
  return { id: 'lucido', label: 'Lucido', cls: 'ok', epMult: 1.00, defMult: 1.00, dmgTakenMult: 1.00, regenHp: 0, regenMp: 0 };
}

function initialPlayerClothes() {
  const torOk = state.equip.torace && !isEquipSlotDamaged('torace');
  const gamOk = state.equip.gambe && !isEquipSlotDamaged('gambe');
  if (torOk && gamOk) return 'Coperto';
  if (state.equip.torace || state.equip.gambe || state.equip.intimo) return 'Scomposto';
  return 'Esposto';
}

function downgradeClothes(cur) {
  const idx = CLOTHES_ORDER.indexOf(cur);
  return CLOTHES_ORDER[Math.min(CLOTHES_ORDER.length - 1, Math.max(0, idx) + 1)];
}

function clothesLibMult(st) {
  if (st === 'Coperto') return 0.6;
  if (st === 'Esposto') return 1.45;
  return 1.0;
}

function forceEnemyItemOnPlayer(enemyObj) {
  const pool = enemyObj.oggetti_nemico || [];
  if (!pool.length) return null;
  const candidates = pool.filter(id => {
    const it = CAT_MAP[id];
    return it && !state.equip[it.slot];
  });
  if (!candidates.length) return null;
  const pickId = candidates[Math.floor(Math.random() * candidates.length)];
  const it = CAT_MAP[pickId];
  state.equip[it.slot] = it.id;
  if (it.slot === 'castita' && state.combat) state.chastityKeyHolder = 'enemy:' + state.combat.id;
  return it;
}

function openCombatIntro(id, bonus) {
  openCombatPrelude(id, bonus);
}

function buildDynamicPrelude(def) {
  const h = STORY.hubs[state.hub];
  const hName = h ? h.nome : 'i Bassifondi';
  const eDesc = (def.nemici || []).map(e => {
    const w = e.arma && CAT_MAP[e.arma] ? CAT_MAP[e.arma].nome : 'armi da strada';
    return '**' + e.nome + '** (armat' + (e.genere === 'donna' ? 'a' : 'o') + ' di *' + w + '*)';
  }).join(' e ');
  return {
    titolo: def.nome || 'Avvicinamento allo Scontro',
    tag: 'Preludio · ' + hName,
    intro: 'Ti fai largo nell\'aria pesante di **' + hName + '** mentre le voci intorno calano di colpo. Davanti a te si parano ' + eDesc + ', squadrando senza pudore la tua postura, il tuo collo e ogni centimetro della tua pelle.\n\n' + (def.intro_lotta || def.descrizione || 'La tensione si taglia col coltello: bastano due passi ancora perché lo scontro esploda in piena regola.'),
    dom_prose: 'Avanzi senza concedere un centimetro di spazio, imponendo la tua voce e il tuo sguardo freddo finché la loro prima linea non esita sbilanciata!',
    sub_prose: 'Rallenti con un sorriso provocante e le labbra socchiuse, attirando subito i loro occhi carichi di fame sul tuo corpo e accendendo la tensione erotica ancora prima del primo contatto!',
    strike_prose: 'Tagli corto alle parole e scatti avanti per prim{o/a} brandendo **{W}**, strappando stoffa e vantaggio prima che riescano a chiudere la guardia!'
  };
}

function openCombatPrelude(id, bonus) {
  const def = STORY.scontri[id];
  if (!def) return;
  const pre = (PRELUDES && PRELUDES[id]) ? PRELUDES[id] : buildDynamicPrelude(def);
  state.activePrelude = { id, bonus: bonus ? clone(bonus) : null, pre };
  const eBadges = (def.nemici || []).map(e => {
    const w = e.arma && CAT_MAP[e.arma] ? ' · ⚔ ' + CAT_MAP[e.arma].nome : '';
    return e.nome.split(',')[0] + ' Lv.' + e.livello + w;
  });
  pushFeed({ kind: 'divider', text: '✦ ' + (pre.titolo || def.nome).toUpperCase() + ' ✦' });
  pushFeed({ kind: 'story', title: pre.titolo || def.nome, tag: pre.tag || 'Preludio Scontro', text: pre.intro, badges: eBadges });
  autoSave();
  renderHub();
}

function renderActivePreludePanel() {
  const ap = state.activePrelude;
  if (!ap) return;
  const def = STORY.scontri[ap.id];
  const pre = ap.pre;
  const wName = playerWeaponLabel();
  $('node-choices-lbl').textContent = 'Scegli come ingaggiare — ' + (def ? def.nome : 'Scontro');
  $('node-step-badge').textContent = 'Preludio';
  const grid = $('node-choices-grid');
  grid.innerHTML = '';

  const opts = [
    { key: 'dom', cls: 'is-spicy', title: '👑 Approccio Dominante & Intimidatorio', sub: '+3 Dom · Primo avversario Sbilanciato e scosso (-6 HP) · Apri col tab Dom' },
    { key: 'sub', cls: 'is-spicy', title: '🔥 Provocazione Erotica & Sguardo da Preda', sub: '+14 Tua Voglia · +14 Libido a tutti i nemici · -3 Dom · Tensione carnale immediata' },
    { key: 'strike', cls: '', title: '⚔ Scatto a Sorpresa con ' + wName, sub: 'Colpo d\'apertura (-10 HP al bersaglio) · Lacera gli abiti (Scomposto)' },
    { key: 'back', cls: '', title: '← Indietreggia & Preparati Meglio', sub: ap.bonus && ap.bonus.pitMeta && ap.bonus.pitMeta.entry ? 'Rimborsa la quota (' + ap.bonus.pitMeta.entry + ' Oro) e torna all\'Hub' : 'Torna indietro senza iniziare lo scontro' }
  ];

  opts.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'node-choice-card ' + opt.cls;
    btn.innerHTML =
      '<span class="nc-letter">' + (LETTERS[idx] || (idx + 1)) + '</span>' +
      '<span class="nc-body"><span class="nc-title">' + esc(opt.title) + '</span><span class="nc-sub">' + esc(opt.sub) + '</span></span>';
    btn.onclick = () => {
      sfx('click');
      state.activePrelude = null;
      if (opt.key === 'back') {
        if (ap.bonus && ap.bonus.pitMeta && ap.bonus.pitMeta.entry) {
          state.stats.oro += ap.bonus.pitMeta.entry;
          toast('Quota rimborsata (+' + ap.bonus.pitMeta.entry + ' Oro).');
        }
        pushFeed({ kind: 'choice', text: 'Indietreggia e preparati meglio' });
        pushFeed({ kind: 'story', title: 'Ritirata Tattica', text: 'Fai un passo indietro prima che le mani arrivino alle armi: meglio controllare la borsa, l\'equipaggiamento e l\'energia prima di tornare all\'attacco.' });
        autoSave();
        renderHub();
        return;
      }
      const b = ap.bonus ? clone(ap.bonus) : {};
      if (opt.key === 'dom') {
        state.stats.dom_sub = clamp(state.stats.dom_sub + 3, -50, 50);
        b.hp_delta = (b.hp_delta || 0) - 6;
        b.start_unbalanced = true;
        b.prelude_prose = (pre.dom_prose || '').replace(/\{W\}/g, wName);
        b.prelude_choice = '👑 Approccio Dominante';
        b.start_tab = 'dom';
      } else if (opt.key === 'sub') {
        state.stats.dom_sub = clamp(state.stats.dom_sub - 3, -50, 50);
        state.stats.libido = clamp(state.stats.libido + 14, 0, state.stats.libido_max);
        b.lib_delta = (b.lib_delta || 0) + 14;
        b.prelude_prose = (pre.sub_prose || '').replace(/\{W\}/g, wName);
        b.prelude_choice = '🔥 Provocazione Erotica / Sub';
        b.start_tab = 'sub';
      } else if (opt.key === 'strike') {
        b.hp_delta = (b.hp_delta || 0) - 10;
        b.strip_first = true;
        b.prelude_prose = (pre.strike_prose || '').replace(/\{W\}/g, wName);
        b.prelude_choice = '⚔ Scatto a Sorpresa con ' + wName;
        b.start_tab = 'fisico';
      }
      startCombat(ap.id, b);
    };
    grid.appendChild(btn);
  });
}

function addCombatLog(kind, text, title, badges, genere) {
  if (!state.combat) return;
  if (kind === 'sep') {
    pushFeed({ kind: 'divider', text: text });
  } else {
    pushFeed({ kind: kind || 'story', title: title || '', text: text, badges: badges || [], genere: genere });
  }
}

function startCombat(id, bonus) {
  const def = STORY.scontri[id];
  if (!def) return;
  const enemies = def.nemici.map((e, idx) => {
    let startHp = e.hp_max;
    let startLib = 0;
    const startSt = [];
    if (bonus) {
      if (typeof bonus.hp_delta === 'number') startHp = clamp(startHp + bonus.hp_delta, 10, e.hp_max);
      if (typeof bonus.lib_delta === 'number') startLib = clamp(startLib + bonus.lib_delta, 0, e.libido_max - 5);
      if (bonus.legato && idx === 0) startSt.push({ nome: fixGender('Legata', e.genere || 'donna'), turni: bonus.legato });
    }
    return {
      nome: e.nome, livello: e.livello, genere: e.genere || 'donna',
      ruolo: e.ruolo || 'Combattente',
      arma: e.arma || null,
      abiti: (bonus && bonus.strip_first && idx === 0) ? downgradeClothes(e.abiti || 'Coperto') : (e.abiti || 'Coperto'),
      postura: (bonus && (bonus.start_unbalanced || bonus.hp_delta || bonus.legato) && idx === 0) ? 'Sbilanciato' : 'In piedi',
      oggetti_nemico: e.oggetti_nemico || [],
      hp: startHp, hp_max: e.hp_max, libido: startLib, libido_max: e.libido_max,
      atk: e.atk, def: e.def, ep: e.erotic_pwr,
      debolezze: e.debolezze || [], resistenze: e.resistenze || [],
      attacchi: e.attacchi || [], mosse_erotiche: e.mosse_erotiche || [],
      usedMoves: [],
      statuses: startSt, prepared: false, culmine: false, defDown: 0, ko: false
    };
  });
  state.combat = {
    id: def.id,
    turn: 1,
    enemies,
    targetIdx: 0,
    playerClothes: (bonus && bonus.pitMeta && bonus.pitMeta.mode === 'naked') ? 'Esposto' : initialPlayerClothes(),
    playerPosture: (bonus && bonus.pitMeta && bonus.pitMeta.mode === 'handicap') ? 'Bloccato' : 'In piedi', // In piedi | Sbilanciato | Bloccato | In ginocchio
    defending: false,
    seraCharge: state.sera.sveglia ? 2 : 0, // pronta ogni 2 turni
    seraBuffNext: false,
    sottomessaUsed: false,
    activeContact: null,
    pinCooldown: 0,
    removedClothes: [],
    lentItems: [],
    pitMeta: (bonus && bonus.pitMeta) ? clone(bonus.pitMeta) : null,
    dailyContractMeta: (bonus && bonus.dailyContractMeta) ? clone(bonus.dailyContractMeta) : null,
    dungeonMeta: (bonus && bonus.dungeonMeta) ? clone(bonus.dungeonMeta) : null,
    partyUnits: getActivePartyMembers().map(p => ({
      id: p.id, nome: p.nome, genere: p.genere || 'donna', rango: p.rango,
      obbedienza: p.obbedienza || 45,
      hp: 45 + (p.forza || 10) * 3 + ((p.clinicMods && p.clinicMods.bonusHp) || 0), hp_max: 45 + (p.forza || 10) * 3 + ((p.clinicMods && p.clinicMods.bonusHp) || 0),
      libido: Math.min(40, Math.round((p.voglia || 20) * 0.4)), libido_max: 80,
      atk: Math.max(8, p.forza || 10), mag: Math.max(6, p.magia || 8),
      postura: 'In piedi', acted: false, ko: false, fled: false
    })),
    log: [],
    ended: null
  };
  combatTab = (bonus && bonus.start_tab) ? bonus.start_tab : ((currentStance() === 'sub') ? 'sub' : 'dom');
  mobCombatTab = 'arena';
  setMobCombatTab('arena');
  if (bonus && bonus.prelude_choice) pushFeed({ kind: 'choice', text: bonus.prelude_choice });
  pushFeed({ kind: 'divider', text: '⚔ SCONTRO · ' + def.nome + ' · TURNO 1 ⚔' });
  const startText = (bonus && bonus.prelude_prose)
    ? bonus.prelude_prose
    : (def.descrizione + (state.sera.sveglia ? '\nSera sfreccia accanto al tuo orecchio: «Scegli il bersaglio, strappa gli abiti e usa anche gli oggetti dalla Borsa se serve!»' : ''));
  pushFeed({ kind: 'story', title: def.nome, tag: 'Inizio Scontro', text: startText });
  setMusic('combat');
  sfx('hit');
  autoSave();
  renderHub();
}


function pickEnemyMoveFromLibrary(en, isBoss) {
  const pools = (ENEMY_MOVES && ENEMY_MOVES.pools) ? ENEMY_MOVES.pools : null;
  if (!pools) {
    const fallback = (en.attacchi || []).concat(en.mosse_erotiche || []);
    return fallback[Math.floor(Math.random() * fallback.length)];
  }
  const isMan = en.genere === 'uomo';
  const sexOk = isSexualTargetAllowed(en.genere);
  const cncForce = isCncForcedForEnemy(en.genere);
  let list = [];
  if (!sexOk && !cncForce && NONSEX_ENEMY_MOVES) {
    // Strict non-sexual BDSM/physical pool only!
    list = [].concat(isMan ? (NONSEX_ENEMY_MOVES.uomo_nonsex || []) : (NONSEX_ENEMY_MOVES.donna_nonsex || []));
    list = list.concat(isMan ? (pools.uomo_phys || []) : (pools.donna_phys || []));
  } else if (cncForce) {
    // CNC enabled: alternate non-sex brutality/bdsm with forced erotic moves (more erotic when player is pinned!)
    const pinned = state.combat && (state.combat.playerPosture === 'Bloccato' || state.combat.playerPosture === 'In ginocchio');
    list = list.concat(isMan ? (NONSEX_ENEMY_MOVES ? NONSEX_ENEMY_MOVES.uomo_nonsex : []) : (NONSEX_ENEMY_MOVES ? NONSEX_ENEMY_MOVES.donna_nonsex : []));
    if (pinned || Math.random() < 0.45) {
      list = list.concat(isMan ? (pools.uomo_erotic || []) : (pools.donna_erotic || []));
    }
    if (isBoss || en.ruolo === 'Boss') list = list.concat(pools.boss_moves || []);
    list = list.concat(isMan ? (pools.uomo_phys || []) : (pools.donna_phys || []));
  } else {
    list = [].concat(en.attacchi || [], en.mosse_erotiche || []);
    if (isBoss || en.ruolo === 'Boss') list = list.concat(pools.boss_moves || []);
    if (en.ruolo === 'Arcanista') list = list.concat(pools.arcanista_magic || []);
    list = list.concat(isMan ? (pools.uomo_erotic || []) : (pools.donna_erotic || []));
    list = list.concat(isMan ? (pools.uomo_bdsm || []) : (pools.donna_bdsm || []));
    list = list.concat(isMan ? (pools.uomo_phys || []) : (pools.donna_phys || []));
  }

  // Filter out recently used moves on this enemy so combat stays super fresh!
  en.usedMoves = en.usedMoves || [];
  let fresh = list.filter(m => !en.usedMoves.includes(m.nome));
  if (!fresh.length) { en.usedMoves = []; fresh = list; }

  // Weight towards erotic/bdsm if player is at high Voglia or enemy is Provocatore
  if ((state.combat && state.combat.pinCooldown > 0) || en.ruolo === 'Bloccante') {
    const nonPin = fresh.filter(m => !m.stato);
    if (nonPin.length && Math.random() < 0.75) fresh = nonPin;
  }
  if (en.ruolo === 'Arcanista' && Math.random() < 0.55) {
    const mag = fresh.filter(m => m.tipo === 'Ombra');
    if (mag.length) fresh = mag;
  } else if (en.ruolo === 'Bloccante' && Math.random() < 0.50) {
    const phys = fresh.filter(m => m.tipo === 'Fisico');
    if (phys.length) fresh = phys;
  } else if ((state.stats.libido >= 70 || en.ruolo === 'Provocatore') && Math.random() < 0.55) {
    const spicy = fresh.filter(m => m.tipo === 'Piacere');
    if (spicy.length) fresh = spicy;
  }
  const chosen = fresh[Math.floor(Math.random() * fresh.length)];
  en.usedMoves.push(chosen.nome);
  if (en.usedMoves.length > 12) en.usedMoves.shift();
  return chosen;
}

function renderContextualCombatBar() {
  const bar = $('arena-context-bar');
  if (!bar) return;
  const c = state.combat;
  if (!c || c.ended || !c.activeContact || !ENEMY_MOVES || !ENEMY_MOVES.contextual_player_moves) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  const en = c.enemies[c.activeContact.enemyIdx];
  if (!en || en.ko) {
    c.activeContact = null;
    bar.classList.add('hidden');
    return;
  }
  const moves = ENEMY_MOVES.contextual_player_moves[c.activeContact.type];
  if (!moves || !moves.length) {
    bar.classList.add('hidden');
    return;
  }
  const N = en.nome.split(',')[0];
  bar.classList.remove('hidden');
  bar.innerHTML =
    '<div class="ctx-head">🔥 Contatto Attivo con ' + esc(N) + ' — Reazioni Contestuali:</div>' +
    '<div class="ctx-grid">' + moves.map(cm =>
      '<button type="button" class="ctx-btn" data-ctx-id="' + cm.id + '"><b>' + esc(cm.nome) + '</b><small>' + esc(cm.sub) + '</small></button>'
    ).join('') + '</div>';

  bar.querySelectorAll('[data-ctx-id]').forEach(b => {
    b.onclick = () => {
      const cm = moves.find(x => x.id === b.dataset.ctxId);
      if (!cm) return;
      execContextualMove(cm, en);
    };
  });
}

function execContextualMove(cm, en) {
  const c = state.combat;
  if (!c || !en) return;
  const N = en.nome.split(',')[0];
  pushFeed({ kind: 'choice', text: cm.nome + ' (' + N + ')' });
  const badges = [];
  if (cm.pLib) { state.stats.libido = clamp(state.stats.libido + cm.pLib, 0, state.stats.libido_max); badges.push('+' + cm.pLib + ' Voglia'); }
  if (cm.ds) { state.stats.dom_sub = clamp(state.stats.dom_sub + cm.ds, -50, 50); badges.push((cm.ds > 0 ? '+' : '') + cm.ds + ' Dom/Sub'); }
  if (cm.eHp) { en.hp = Math.max(0, en.hp - cm.eHp); badges.push('-' + cm.eHp + ' HP ' + N); }
  const isSubCtx = (cm.ds || 0) < 0;
  const isSubSt = currentStance() === 'sub';
  const ctxLib = cm.eLib ? Math.round(cm.eLib * (isSubSt && isSubCtx ? 1.45 : 1.0)) : 0;
  const wasCulm = en.culmine;
  if (ctxLib) { en.libido = Math.min(en.libido_max, en.libido + ctxLib); badges.push('+' + ctxLib + ' Libido ' + N + (isSubSt && isSubCtx ? ' [Bonus SUB!]' : '')); }
  if (cm.sbilancia) { en.postura = 'Sbilanciato'; badges.push(N + ' Sbilanciato'); }
  if (cm.clear) { c.activeContact = null; if (c.playerPosture !== 'In piedi') { c.playerPosture = 'In piedi'; c.pinCooldown = 3; } badges.push('Contatto Spezzato!'); }
  if (isSubCtx) {
    const cType = c.activeContact ? c.activeContact.type : '';
    const areaMap = { facesit_figa: 'servizio', ginocchio_bocca: 'gola', pacco_faccia: 'gola', piegato_tavolo: 'anale', spanking_aperto: 'dolore', guinzaglio_stretto: 'bondage', vincolo_muro: 'bondage', mani_inguine: 'edging', petto_schiacciato: 'servizio' };
    awardPgSubTrain(areaMap[cType] || 'servizio', 30, badges);
  }

  const prose = (Array.isArray(cm.proses) && cm.proses.length)
    ? pickFreshScene(cm.proses, 'ctx_' + cm.id, { N }, en.genere)
    : resolveGen(cm.prose.replace(/\{N\}/g, N), en.genere);
  if (en.hp <= 0) { en.ko = true; badges.push(N + ' KO!'); }
  else if (wasCulm && ctxLib > 0) { en.ko = true; badges.push(N + ' SVUOTAT' + (en.genere === 'donna' ? 'A' : 'O') + ': KO!'); }
  else if (en.libido >= en.libido_max && !en.culmine) { en.culmine = true; badges.push('AL CULMINE!'); }
  addCombatLog('player', prose, 'Reazione Contestuale → ' + N, badges, en.genere);

  if (c.enemies.every(x => x.ko)) {
    c.ended = 'vittoria';
    c.activeContact = null;
    addCombatLog('sera', '**Vittoria!** Hai piegato tutti gli avversari in campo. Premi «Prosegui alla Scena di Vittoria» per continuare.', 'Scontro Vinto');
    renderHud(); renderCombat(); autoSave(); return;
  }
  // Trigger enemy turn smoothly via a lightweight pass
  runEnemyTurnPhase();
}


function renderCombatPartyBar() {
  const bar = $('arena-party-bar');
  const c = state.combat;
  if (!bar || !c || !c.partyUnits || !c.partyUnits.length) {
    if (bar) { bar.classList.add('hidden'); bar.innerHTML = ''; }
    return;
  }
  bar.classList.remove('hidden');
  bar.innerHTML = c.partyUnits.map((u, idx) => {
    const N = u.nome.split(',')[0];
    const hpPct = Math.round((u.hp / u.hp_max) * 100);
    const libPct = Math.round((u.libido / u.libido_max) * 100);
    const statusTxt = u.fled ? 'FUGGITA!' : u.ko ? 'KO / ESAUSTA' : (u.postura !== 'In piedi' ? u.postura.toUpperCase() : (u.acted ? 'Agito' : 'Pronta!'));
    const canAct = !c.ended && !u.ko && !u.fled && !u.acted;
    return '<div class="party-card' + (u.ko || u.fled ? ' is-ko' : '') + (u.postura !== 'In piedi' ? ' is-pinned' : '') + '">' +
      '<div class="m-row"><strong>⛓ ' + esc(N) + '</strong><span class="pill-muted" style="display:inline-flex">' + esc(statusTxt) + '</span></div>' +
      '<div class="party-bars">' +
        '<div>HP ' + u.hp + '/' + u.hp_max + '<div class="s-bar"><i class="b-hp" style="width:' + hpPct + '%"></i></div></div>' +
        '<div>LIB ' + u.libido + '/' + u.libido_max + '<div class="s-bar"><i class="b-lib" style="width:' + libPct + '%"></i></div></div>' +
      '</div>' +
      (canAct ? '<div class="party-acts">' +
        '<button type="button" class="btn-sm" data-pu="' + idx + '" data-pa="atk">⚔ Colpisci</button>' +
        '<button type="button" class="btn-sm pink" data-pu="' + idx + '" data-pa="erotic">🔥 Distrai/Eccita</button>' +
        '<button type="button" class="btn-sm ok" data-pu="' + idx + '" data-pa="assist">🛡 Aiuta PG</button>' +
      '</div>' : '') +
    '</div>';
  }).join('');

  bar.querySelectorAll('[data-pu]').forEach(b => b.onclick = () => {
    execPartyUnitAction(Number(b.dataset.pu), b.dataset.pa);
  });
}

function execPartyUnitAction(uIdx, act) {
  const c = state.combat;
  if (!c || c.ended) return;
  const u = c.partyUnits[uIdx];
  const target = c.enemies[c.targetIdx] && !c.enemies[c.targetIdx].ko ? c.enemies[c.targetIdx] : c.enemies.find(x => !x.ko);
  if (!u || u.ko || u.fled || u.acted || !target) return;
  u.acted = true;
  const U = u.nome.split(',')[0];
  const N = target.nome.split(',')[0];

  if (u.rango !== 'sottomessa' && u.obbedienza < 65 && Math.random() < (0.28 - u.obbedienza * 0.003)) {
    if (Math.random() < 0.45) {
      u.fled = true;
      addCombatLog('enemy', '⛓ **' + U + '** approfitta del caos dello scontro, sfila la corda e scappa via nei vicoli!', 'Ribellione Prigioniera', ['Fuggita!']);
    } else {
      addCombatLog('enemy', '**' + U + '** esita e si rifiuta di ubbidire al tuo ordine ringhiandoti contro!', 'Disobbedienza', ['Turno perso']);
    }
    renderCombat(); autoSave(); return;
  }

  if (act === 'atk') {
    const dmg = Math.max(6, Math.round(u.atk * 1.15 - target.def * 0.35));
    target.hp = Math.max(0, target.hp - dmg);
    const badges = ['-' + dmg + ' HP ' + N];
    if (target.hp <= 0) { target.ko = true; badges.push(N + ' KO!'); }
    addCombatLog('player', '**' + U + '** scatta al tuo fianco colpendo **' + N + '** con un affondo deciso che apre la sua guardia!', 'Compagna: ' + U, badges);
  } else if (act === 'erotic') {
    const lib = Math.max(10, Math.round(u.mag * 1.6));
    target.libido = Math.min(target.libido_max, target.libido + lib);
    target.abiti = downgradeClothes(target.abiti);
    const badges = ['+' + lib + ' Libido ' + N, 'Abiti → ' + target.abiti];
    if (target.libido >= target.libido_max && !target.culmine) { target.culmine = true; badges.push('AL CULMINE!'); }
    addCombatLog('sera', '**' + U + '** si stringe addosso a **' + N + '** strappandogli i vestiti e stuzzicandol' + (target.genere === 'donna' ? 'a' : 'o') + ' sfacciatamente per aprire un varco a te!', 'Combo Compagna: ' + U, badges);
  } else {
    c.playerPosture = 'In piedi'; c.pinCooldown = Math.max(c.pinCooldown || 0, 2);
    state.stats.hp = clamp(state.stats.hp + 12, 1, state.stats.hp_max);
    addCombatLog('sera', '**' + U + '** si frappone tra te e i nemici, ti libera da ogni presa e ti fa riprendere subito fiato!', 'Supporto: ' + U, ['+12 HP', 'Postura Libera']);
  }
  if (c.enemies.every(x => x.ko)) {
    c.ended = 'vittoria';
    addCombatLog('sera', '**Vittoria di Squadra!** Tu e le tue compagne avete piegato tutti i nemici!', 'Scontro Vinto');
  }
  renderHud(); renderCombat(); autoSave();
}

function allPlayerMoves() {
  const base = STORY.mosse_base;
  const extra = Object.values(STORY.mosse_sbloccabili).filter(m => state.mosse.includes(m.id));
  return base.concat(extra);
}

function renderCombat() {
  const c = state.combat;
  if (!c) return;
  const def = STORY.scontri[c.id];
  $('arena-title').textContent = def.nome;
  $('arena-turn').textContent = 'Turno ' + c.turn;

  if (c.enemies[c.targetIdx] && c.enemies[c.targetIdx].ko) {
    const alive = c.enemies.findIndex(x => !x.ko);
    if (alive >= 0) c.targetIdx = alive;
  }

  // 1. Player Tactical Status Strip
  const vt = vogliaTier(state.stats.libido, state.stats.libido_max);
  const pMods = calcEquipMods(state.equip);
  const postCls = (c.playerPosture === 'Bloccato' || c.playerPosture === 'In ginocchio') ? 'danger' : c.playerPosture === 'Sbilanciato' ? 'warn' : 'ok';
  const clCls = c.playerClothes === 'Esposto' ? 'hot' : c.playerClothes === 'Scomposto' ? 'warn' : 'ok';
  const curSt = currentStance();
  $('arena-player-state').innerHTML =
    '<span class="stance-pill is-' + curSt + '">' + curSt.toUpperCase() + '</span>' +
    '<span class="t-pill ' + vt.cls + '">Voglia: ' + vt.label + '</span>' +
    '<span class="t-pill ' + clCls + '">Abiti: ' + c.playerClothes + '</span>' +
    '<span class="t-pill ' + postCls + '">Postura: ' + c.playerPosture + '</span>' +
    '<span class="weapon-pill">⚔ ' + esc(playerWeaponLabel()) + '</span>' +
    (pMods.castita ? '<span class="t-pill hot">Castità Chiusa</span>' : '') +
    (pMods.silenzio ? '<span class="t-pill danger">Imbavagliato (No Magie)</span>' : '') +
    (c.seraBuffNext ? '<span class="t-pill warn">✦ Fiamma di Sera (+40% prossima mossa)</span>' : '');

  // 2. Sera Active Support Bar + Sottomessa Support
  const supBar = $('arena-support-bar');
  const hasSott = state.prigioniere.some(p => p.rango === 'sottomessa');
  if (!c.ended && (state.sera.sveglia || hasSott)) {
    supBar.classList.remove('hidden');
    const skSr = getSkillBonuses();
    const seraNeed = skSr.seraFast ? 1 : 2;
    const seraCostMp = skSr.seraCostMp || 0;
    const seraReady = state.sera.sveglia && c.seraCharge >= seraNeed && state.stats.mp >= seraCostMp;
    let supHtml = '';
    if (state.sera.sveglia) {
      const sfd = getSeraFormDef();
      supHtml += '<span class="support-label">' + sfd.ico + ' Sera (' + (seraReady ? 'PRONTA!' : 'Carica ' + c.seraCharge + '/' + seraNeed) + (seraCostMp ? ' · ' + seraCostMp + ' MP' : '') + ')</span>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-sm pink" id="sera-free"' + (seraReady ? '' : ' disabled') + '>Spezza Vincoli</button>' +
          '<button type="button" class="btn-sm pink" id="sera-distract"' + (seraReady ? '' : ' disabled') + '>Distrai Bersaglio</button>' +
          '<button type="button" class="btn-sm pink" id="sera-flame"' + (seraReady ? '' : ' disabled') + '>Fiamma (+40% &amp; Slaccia)</button>' +
        '</div>';
    }
    if (hasSott) {
      const sott = state.prigioniere.find(p => p.rango === 'sottomessa');
      supHtml += '<button type="button" class="btn-sm ok" id="sott-help"' + (c.sottomessaUsed ? ' disabled' : '') + '>★ Supporto ' + esc(sott.nome.split(',')[0]) + (c.sottomessaUsed ? ' (Usato)' : ' (+30 HP &amp; Sbilancia)') + '</button>';
    }
    supBar.innerHTML = supHtml;

    const applySeraSkillCostHeal = (badges) => {
      const skS = getSkillBonuses();
      if (skS.seraCostMp) state.stats.mp = Math.max(0, state.stats.mp - skS.seraCostMp);
      if (skS.seraHeal) { state.stats.hp = clamp(state.stats.hp + skS.seraHeal, 1, state.stats.hp_max); badges.push('+' + skS.seraHeal + ' HP'); }
      if (skS.seraMp) { state.stats.mp = clamp(state.stats.mp + skS.seraMp, 0, state.stats.mp_max); badges.push('+' + skS.seraMp + ' MP'); }
    };
    if ($('sera-free')) $('sera-free').onclick = () => {
      c.seraCharge = 0;
      c.playerPosture = 'In piedi';
      const sb = ['Postura: In piedi'];
      applySeraSkillCostHeal(sb);
      const poolFree = (SERA_DEMON && SERA_DEMON.battle_support && SERA_DEMON.battle_support.free) || (COMBAT_LAYERS.sera_support && COMBAT_LAYERS.sera_support.free);
      addCombatLog('sera', pickFreshScene(poolFree, 'sr_free', {}, state.genere) || '**Sera** cresce in forma demoniaca e spezza i vincoli con la coda prensile: torni **In piedi**!', '🦇 Sera — Spezza Vincoli', sb);
      renderCombat();
    };
    if ($('sera-distract')) $('sera-distract').onclick = () => {
      const en = c.enemies[c.targetIdx];
      if (!en || en.ko) return;
      c.seraCharge = 0;
      en.postura = 'Sbilanciato';
      en.statuses.push({ nome: 'Shock', turni: 1 });
      addCombatLog('sera', pickFreshScene(COMBAT_LAYERS.sera_support && COMBAT_LAYERS.sera_support.distract, 'sr_dist', { N: en.nome.split(',')[0] }, en.genere) || ('**Sera** distrae **' + en.nome + '**: Shock (1t)!'), '✦ Sera — Distrazione', ['Shock (1t)', 'Sbilanciato']);
      renderCombat();
    };
    if ($('sera-flame')) $('sera-flame').onclick = () => {
      const en = c.enemies[c.targetIdx];
      if (!en || en.ko) return;
      c.seraCharge = 0;
      c.seraBuffNext = true;
      en.abiti = downgradeClothes(en.abiti);
      addCombatLog('sera', pickFreshScene(COMBAT_LAYERS.sera_support && COMBAT_LAYERS.sera_support.flame, 'sr_flm', { N: en.nome.split(',')[0], CL: en.abiti }, en.genere) || ('**Sera** accende il Marchio (+40%) e slaccia **' + en.nome + '**!'), '✦ Sera — Fiamma Scarlatta', ['+40% Prossima Mossa', 'Abiti → ' + en.abiti]);
      renderCombat();
    };
    if ($('sott-help')) $('sott-help').onclick = () => {
      const en = c.enemies[c.targetIdx];
      c.sottomessaUsed = true;
      state.stats.hp = clamp(state.stats.hp + 30, 1, state.stats.hp_max);
      if (en && !en.ko) en.postura = 'Sbilanciato';
      addCombatLog('sera', 'La tua Sottomessa interviene al tuo fianco: recuperi **+30 HP** e sbilanci **' + (en ? en.nome : 'il nemico') + '**!');
      renderHud(); renderCombat();
    };
  } else {
    supBar.classList.add('hidden');
  }

  // Mobile last-turn recap right inside Arena tab
  const mlt = $('mob-last-turn');
  if (mlt) {
    const lastCard = (state.storyFeed || []).slice().reverse().find(x => x.kind === 'enemy' || x.kind === 'player' || x.kind === 'sera' || x.kind === 'story');
    if (lastCard && lastCard.text) {
      mlt.classList.remove('hidden');
      const snippet = resolveGen(lastCard.text).replace(/\*\*/g, '').replace(/\*/g, '').replace(/\n+/g, ' ');
      mlt.innerHTML = '<strong>' + esc(lastCard.title || 'Ultimo Turno') + ':</strong> ' + esc(snippet.slice(0, 175)) + (snippet.length > 175 ? '…' : '') + '<small>Tocca per leggere tutta la Cronaca Lotta ▸</small>';
      mlt.onclick = () => setMobCombatTab('log');
    } else {
      mlt.classList.add('hidden');
    }
  }
  renderCombatPartyBar();
  renderContextualCombatBar();
  // 3. Enemy Cards (Role, Clothes, Posture, HP, Libido)
  const eWrap = $('arena-enemies');
  eWrap.innerHTML = '';
  c.enemies.forEach((en, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'enemy-card' + (idx === c.targetIdx ? ' selected' : '') + (en.ko ? ' ko' : '');
    const hpPct = clamp((en.hp / en.hp_max) * 100, 0, 100);
    const lbPct = clamp((en.libido / en.libido_max) * 100, 0, 100);
    const stTxt = en.statuses.map(s => fixGender(s.nome, en.genere) + '(' + s.turni + 't)').join(', ');
    const rCls = en.ruolo === 'Provocatore' ? 'r-prov' : en.ruolo === 'Arcanista' ? 'r-arc' : en.ruolo === 'Boss' ? 'r-boss' : '';
    card.innerHTML =
      '<div class="m-row"><strong>' + (idx === c.targetIdx && !en.ko ? '🎯 ' : '') + esc(en.nome) + (en.ko ? ' [KO]' : '') + '</strong><span class="role-tag ' + rCls + '">' + esc(en.ruolo) + '</span></div>' +
      '<div class="m-row"><small>HP ' + en.hp + '/' + en.hp_max + '</small><small>LIB ' + en.libido + '/' + en.libido_max + '</small></div>' +
      '<div class="s-bar"><i class="b-hp" style="width:' + hpPct + '%"></i></div>' +
      '<div class="s-bar"><i class="b-lib" style="width:' + lbPct + '%"></i></div>' +
      '<div class="muted" style="font-size:12px">' + (en.arma && CAT_MAP[en.arma] ? '⚔ <b>' + esc(CAT_MAP[en.arma].nome) + '</b> · ' : '') + 'Abiti: <b>' + en.abiti + '</b> · ' + en.postura + ' · Debole: ' + esc(en.debolezze.join(', ')) + (en.culmine ? ' · <b style="color:#f472b6">AL CULMINE!</b>' : '') + (stTxt ? ' · ' + esc(stTxt) : '') + '</div>';
    card.onclick = () => { if (!en.ko) { c.targetIdx = idx; renderCombat(); } };
    eWrap.appendChild(card);
  });

  // Mobile-only pinned single-screen Enemy Strip (tappable target selector) + Deck summary bar
  const mStrip = $('mob-enemy-strip');
  if (mStrip) {
    mStrip.innerHTML = '';
    c.enemies.forEach((en, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mes-card' + (idx === c.targetIdx ? ' selected' : '') + (en.ko ? ' ko' : '');
      const hpP = clamp((en.hp / en.hp_max) * 100, 0, 100);
      const lbP = clamp((en.libido / en.libido_max) * 100, 0, 100);
      b.innerHTML =
        '<div class="mes-top"><span>' + (idx === c.targetIdx && !en.ko ? '🎯 ' : '') + esc(en.nome.split(',')[0]) + (en.ko ? ' [KO]' : '') + '</span><span style="font-size:12px;color:#fde68a">' + esc(en.ruolo) + '</span></div>' +
        '<div class="mes-bars">' +
          '<div class="mes-bwrap"><span>HP ' + en.hp + '</span><div class="s-bar"><i class="b-hp" style="width:' + hpP + '%"></i></div></div>' +
          '<div class="mes-bwrap"><span>LIB ' + en.libido + '</span><div class="s-bar"><i class="b-lib" style="width:' + lbP + '%"></i></div></div>' +
        '</div>' +
        '<div class="mes-meta">' + esc(en.abiti) + ' · ' + esc(en.postura) + (en.culmine ? ' · 🔥 CULMINE!' : '') + '</div>';
      b.onclick = () => { if (!en.ko) { c.targetIdx = idx; renderCombat(); } };
      mStrip.appendChild(b);
    });
  }
  if ($('mob-deck-summary')) {
    $('mob-deck-summary').textContent = '⚔ Turno ' + c.turn + ' · ' + c.playerPosture + ' · ' + currentStance().toUpperCase();
  }

  renderStoryFeed(true);

  // 4. Controls
  const ctrl = $('arena-controls');
  ctrl.innerHTML = '';

  if (c.ended) {
    if (c.ended === 'fuga') {
      const fBtn = document.createElement('button');
      fBtn.type = 'button'; fBtn.className = 'btn-gold-outline w-full';
      fBtn.textContent = 'Sei fuggito dallo scontro — Torna all\'Hub →';
      fBtn.onclick = () => { state.combat = null; setMusic('hub'); autoSave(); renderHub(); };
      ctrl.appendChild(fBtn);
      return;
    }
    const endBtn = document.createElement('button');
    endBtn.type = 'button'; endBtn.className = 'btn-crimson w-full';
    endBtn.textContent = c.ended === 'vittoria' ? 'Prosegui alla Scena di Vittoria →' : 'Subisci le Conseguenze (Scena di Sconfitta) →';
    endBtn.onclick = () => finishCombat(c.ended === 'vittoria');
    ctrl.appendChild(endBtn);
    return;
  }

  // If Player is Bloccato / In ginocchio, show prominent Break Free action!
  const pinned = c.playerPosture === 'Bloccato' || c.playerPosture === 'In ginocchio';
  if (pinned) {
    const brk = document.createElement('button');
    brk.type = 'button'; brk.className = 'btn-crimson';
    brk.textContent = '⛓ Divincolati & Spezza la Presa! (Consigliato prima della Combo nemica)';
    brk.onclick = () => execCombatMove({ id: 'break_free' });
    ctrl.appendChild(brk);
  }

  // SUB 100% LIBIDO PANEL — A Sub NEVER loses from orgasm: choose Edging vs Cede Orgasm Control!
  if (currentStance() === 'sub' && state.stats.libido >= state.stats.libido_max) {
    const ep = document.createElement('div');
    ep.className = 'sub-edge-panel';
    ep.innerHTML =
      '<strong>💦 100% LIBIDO (SUB) — Non perdi per l\'orgasmo: gestisci il controllo del tuo culmine!</strong>' +
      '<div class="sub-edge-grid">' +
        '<button type="button" class="btn-crimson" id="sub-stay-edge">🔥 Resta in Edging (+75% EP · +28 Libido Nemico · +8 HP · Resti in Subspace)</button>' +
        '<button type="button" class="btn-sm pink" id="sub-cede-orgasm">💦 Cedi il Controllo al Nemico (Può farti venire → 0% o Negarti · +30/+44 Libido Nemico!)</button>' +
      '</div>';
    ctrl.appendChild(ep);
    ep.querySelector('#sub-stay-edge').onclick = () => execSub100Action('edge');
    ep.querySelector('#sub-cede-orgasm').onclick = () => execSub100Action('cede');
  }

  const tabs = document.createElement('div');
  tabs.className = 'move-tabs';
  const subUnlockedCount = (state.subMovesUnlocked || []).length;
  const domUnlockedCount = (state.domMovesUnlocked || []).length;
  const tabDefs = currentStance() === 'sub'
    ? [['sub', '🔥 Sub / Servizio (' + subUnlockedCount + ')'], ['dom', '👑 Dom (' + domUnlockedCount + ')'], ['erotico', 'Erotici'], ['bdsm', 'BDSM'], ['fisico', 'Fisici & Arma'], ['magia', 'Magia'], ['tattica', 'Guardia / Borsa / Fuga']]
    : [['dom', '👑 Dom / Dominio (' + domUnlockedCount + ')'], ['fisico', 'Fisici & Arma'], ['erotico', 'Erotici'], ['bdsm', 'BDSM'], ['sub', '🔥 Sub (' + subUnlockedCount + ')'], ['magia', 'Magia'], ['tattica', 'Guardia / Borsa / Fuga']];
  tabDefs.forEach(([k, lbl]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-tab' + (combatTab === k ? ' active' : '');
    b.textContent = lbl;
    b.onclick = () => { combatTab = k; renderCombat(); };
    tabs.appendChild(b);
  });
  ctrl.appendChild(tabs);

  const mGrid = document.createElement('div');
  mGrid.className = 'move-grid';
  const gagged = !!state.equip.bocca;

  if (combatTab === 'tattica') {
    const gBtn = document.createElement('button');
    gBtn.type = 'button'; gBtn.className = 'move-btn';
    gBtn.innerHTML = '<b>Guardia &amp; Respiro</b><small>+12 MP, -18 Voglia (blocca il Culmine), dimezza danni</small>';
    gBtn.onclick = () => execCombatMove({ id: 'guard' });
    mGrid.appendChild(gBtn);

    const livingN = c.enemies.filter(x => !x.ko).length;
    const escChance = pinned ? 0 : clamp(45 + effStat('spd') * 3 - livingN * 14, 15, 90);
    const eBtn = document.createElement('button');
    eBtn.type = 'button'; eBtn.className = 'move-btn'; eBtn.disabled = pinned;
    eBtn.innerHTML = '<b>Tenta la Fuga (' + escChance + '%)</b><small>' + (pinned ? 'Impossibile finché sei ' + c.playerPosture + '!' : 'Ritirati se lo scontro multiplo è troppo duro') + '</small>';
    eBtn.onclick = () => execCombatMove({ id: 'flee', chance: escChance });
    mGrid.appendChild(eBtn);

    if (areHandsBound() || pinned) {
      const lockNote = document.createElement('div');
      lockNote.className = 'seal-banner';
      lockNote.textContent = '⛓ Borsa Bloccata: hai le mani legate o sei immobilizzato! Liberati prima di poter usare pozioni o oggetti dalla Borsa.';
      mGrid.appendChild(lockNote);
    } else {
    if (bagQty('pozione_cura') > 0) {
      const pBtn = document.createElement('button');
      pBtn.type = 'button'; pBtn.className = 'move-btn';
      pBtn.innerHTML = '<b>Fiala di Sangue Dolce (×' + bagQty('pozione_cura') + ')</b><small>+60 HP immediati</small>';
      pBtn.onclick = () => execCombatMove({ id: 'use_pozione' });
      mGrid.appendChild(pBtn);
    }
    if (bagQty('olio_caldo') > 0) {
      const oBtn = document.createElement('button');
      oBtn.type = 'button'; oBtn.className = 'move-btn';
      oBtn.innerHTML = '<b>Olio Afrodisiaco (×' + bagQty('olio_caldo') + ')</b><small>+25 Libido &amp; Scompone Abiti del bersaglio</small>';
      oBtn.onclick = () => execCombatMove({ id: 'use_olio' });
      mGrid.appendChild(oBtn);
    }
    // Usable Bag Restraints / Toys directly on Enemy in Combat!
    const combatBagToys = state.bag.filter(b => b.qty > 0 && CAT_MAP[b.id] && (CAT_MAP[b.id].tab === 'accessori' || CAT_MAP[b.id].tab === 'giochi')).slice(0, 4);
    for (const bt of combatBagToys) {
      const it = CAT_MAP[bt.id];
      const tBtn = document.createElement('button');
      tBtn.type = 'button'; tBtn.className = 'move-btn';
      tBtn.innerHTML = '<b>Usa: ' + esc(it.nome) + ' (×' + bt.qty + ')</b><small>Applicalo sul bersaglio (+Libido/Stato · rischi di perderlo se perdi!)</small>';
      tBtn.onclick = () => execCombatMove({ id: 'use_bag_toy', itemId: it.id });
      mGrid.appendChild(tBtn);
    }
    }
    const sBtn = document.createElement('button');
    sBtn.type = 'button'; sBtn.className = 'move-btn';
    sBtn.innerHTML = '<b style="color:#fb7185">Arrenditi e Subisci</b><small>Cedi subito il controllo ai nemici</small>';
    sBtn.onclick = () => { state.combat.ended = 'sconfitta'; addCombatLog('enemy', 'Abbassi le braccia lasciando scivolare l\'arma a terra: ti arrendi allo sguardo predatorio dei nemici.', 'Resa'); renderCombat(); };
    mGrid.appendChild(sBtn);
  } else if (combatTab === 'dom') {
    const areas = (DOM_MOVES && DOM_MOVES.areas) ? DOM_MOVES.areas : {};
    const fBar = document.createElement('div');
    fBar.className = 'sub-area-chips';
    [['tutti', 'Tutte (' + (state.domMovesUnlocked || []).length + ')']].concat(
      Object.entries(areas).map(([ak, av]) => [ak, av.ico + ' ' + av.nome.split(' ')[0] + ' Lv.' + pgDomLevel(ak)])
    ).forEach(([ak, al]) => {
      const ch = document.createElement('button');
      ch.type = 'button';
      ch.className = 'chip' + (domMoveFilter === ak ? ' active' : '');
      ch.textContent = al;
      ch.onclick = () => { domMoveFilter = ak; renderCombat(); };
      fBar.appendChild(ch);
    });
    ctrl.appendChild(fBar);

    const targetName = (c.enemies[c.targetIdx] && !c.enemies[c.targetIdx].ko ? c.enemies[c.targetIdx].nome : (c.enemies.find(x => !x.ko)?.nome || 'Nemico')).split(',')[0];
    const wName = playerWeaponLabel();
    const unlockedList = (DOM_MOVES && DOM_MOVES.moves)
      ? DOM_MOVES.moves.filter(m => (state.domMovesUnlocked || []).includes(m.id) && (domMoveFilter === 'tutti' || m.area === domMoveFilter))
      : [];
    unlockedList.sort((a, b) => (b.reqLv || 0) - (a.reqLv || 0));
    for (const m of unlockedList) {
      const blockedByGag = gagged && m.area === 'comando';
      const blockedByHands = areHandsBound() && (m.area === 'frusta' || m.area === 'strappo' || m.area === 'vincoli');
      const disabled = state.stats.mp < (m.mp || 0) || blockedByGag || blockedByHands;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'move-btn' + ((blockedByGag || blockedByHands) ? ' is-locked-move' : ''); btn.disabled = disabled;
      const descClean = blockedByGag
        ? '🔒 Bloccata dal Bavaglio (non puoi impartire ordini)!'
        : (blockedByHands ? '🔒 Bloccata: hai i polsi legati!' : resolveGen(m.desc.replace(/\{N\}/g, targetName).replace(/\{W\}/g, wName)));
      btn.innerHTML = '<b>' + esc(resolveGen(m.nome.replace(/\{N\}/g, targetName).replace(/\{W\}/g, wName))) + ' (' + (m.mp || 0) + ' MP)</b><small>' + esc(descClean) + '</small>';
      btn.onclick = () => execCombatMove(Object.assign({ isDomMove: true }, m));
      mGrid.appendChild(btn);
    }
    if (!unlockedList.length) {
      const empty = document.createElement('div');
      empty.className = 'muted'; empty.style.fontSize = '12px';
      empty.textContent = 'Nessuna mossa sbloccata in questa area Dom: usa le mosse di dominio in lotta per salire di livello e sbloccarle automaticamente!';
      mGrid.appendChild(empty);
    }
  } else if (combatTab === 'sub') {
    const areas = (SUB_MOVES && SUB_MOVES.areas) ? SUB_MOVES.areas : {};
    const fBar = document.createElement('div');
    fBar.className = 'sub-area-chips';
    [['tutti', 'Tutte (' + (state.subMovesUnlocked || []).length + ')']].concat(
      Object.entries(areas).map(([ak, av]) => [ak, av.ico + ' ' + av.nome.split(' ')[0] + ' Lv.' + pgSubLevel(ak)])
    ).forEach(([ak, al]) => {
      const ch = document.createElement('button');
      ch.type = 'button';
      ch.className = 'chip' + (subMoveFilter === ak ? ' active' : '');
      ch.textContent = al;
      ch.onclick = () => { subMoveFilter = ak; renderCombat(); };
      fBar.appendChild(ch);
    });
    ctrl.appendChild(fBar);

    const targetName = (c.enemies[c.targetIdx] && !c.enemies[c.targetIdx].ko ? c.enemies[c.targetIdx].nome : (c.enemies.find(x => !x.ko)?.nome || 'Nemico')).split(',')[0];
    const unlockedList = (SUB_MOVES && SUB_MOVES.moves)
      ? SUB_MOVES.moves.filter(m => (state.subMovesUnlocked || []).includes(m.id) && (subMoveFilter === 'tutti' || m.area === subMoveFilter))
      : [];
    // Show highest-level moves first so newest powerful moves are always on top!
    unlockedList.sort((a, b) => (b.reqLv || 0) - (a.reqLv || 0));
    for (const m of unlockedList) {
      const blockedByGag = gagged && (m.area === 'gola' || /Bocca|Lingua|Leccata|Risucchio|Gola|Bacio/i.test(m.nome));
      const disabled = state.stats.mp < (m.mp || 0) || blockedByGag;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'move-btn' + (blockedByGag ? ' is-locked-move' : ''); btn.disabled = disabled;
      const descClean = (blockedByGag ? '🔒 Bloccata dal Bavaglio!' : m.desc.replace(/\{N\}/g, targetName));
      btn.innerHTML = '<b>' + esc(m.nome.replace(/\{N\}/g, targetName)) + ' (' + (m.mp || 0) + ' MP)</b><small>' + esc(descClean) + '</small>';
      btn.onclick = () => execCombatMove(Object.assign({ isSubMove: true }, m));
      mGrid.appendChild(btn);
    }
    if (!unlockedList.length) {
      const empty = document.createElement('div');
      empty.className = 'muted'; empty.style.fontSize = '12px';
      empty.textContent = 'Nessuna mossa sbloccata in questa area: continua a subire e praticare in lotta per sbloccarle automaticamente!';
      mGrid.appendChild(empty);
    }
  } else {
    const moves = allPlayerMoves().filter(m => m.cat === combatTab);
    for (const m of moves) {
      const blockedByPin = pinned && m.cat === 'fisico';
      const lockWhy = moveLockReason(m);
      const curTgtChk = c.enemies[c.targetIdx]; const blockSexChk = curTgtChk && m.cat === 'erotico' && !isSexualTargetAllowed(curTgtChk.genere); const disabled = state.stats.mp < (m.mp || 0) || (m.cat === 'magia' && gagged) || blockedByPin || !!lockWhy || blockSexChk;
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'move-btn' + (lockWhy ? ' is-locked-move' : ''); btn.disabled = disabled;
      const curTgt = c.enemies[c.targetIdx];
      const blockSexTgt = curTgt && m.cat === 'erotico' && !isSexualTargetAllowed(curTgt.genere);
      const reason = blockSexTgt ? '🔒 Atto sessuale escluso dal tuo filtro di attrazione!' : (lockWhy || (blockedByPin ? 'Bloccata: sei ' + c.playerPosture + '!' : (m.cat === 'magia' && gagged ? 'Bloccata dal Bavaglio!' : m.desc)));
      btn.innerHTML = '<b>' + esc(m.nome) + ' (' + (m.mp || 0) + ' MP)</b><small>' + esc(reason) + '</small>';
      btn.onclick = () => { if (!lockWhy) execCombatMove(m); };
      mGrid.appendChild(btn);
    }
  }
  ctrl.appendChild(mGrid);
}


function execSub100Action(mode) {
  const c = state.combat;
  if (!c || c.ended) return;
  const target = c.enemies[c.targetIdx] && !c.enemies[c.targetIdx].ko ? c.enemies[c.targetIdx] : c.enemies.find(x => !x.ko);
  if (!target) return;
  const N = target.nome.split(',')[0];
  const badges = [];

  if (mode === 'edge') {
    pushFeed({ kind: 'choice', text: '🔥 Resta in Edging (100% Subspace) → ' + N });
    state.stats.libido = 99;
    state.stats.hp = clamp(state.stats.hp + 8, 1, state.stats.hp_max);
    const libHit = Math.round((28 + effStat('ep') * 0.55) * clothesLibMult(target.abiti));
    const wasC = target.culmine;
    target.libido = Math.min(target.libido_max, target.libido + libHit);
    badges.push('Edging 99% (Subspace!)', '+8 HP', '+' + libHit + ' Libido ' + N);
    awardPgSubTrain('edging', 32, badges);
    let txt = 'Stringi le cosce tremando sul bordo esatto dell\'orgasmo senza concederti di venire: la febbre del **Subspace al 99%** ti trasforma in una calamita carnale che manda fuori di testa **' + N + '**!';
    if (wasC) { target.ko = true; badges.push(N + ' viene: KO!'); txt += '\n' + N + ' non regge lo spettacolo e viene travolt' + (target.genere === 'donna' ? 'a' : 'o') + ' crollando sulle ginocchia!'; }
    else if (target.libido >= target.libido_max) { target.culmine = true; badges.push('AL CULMINE!'); }
    addCombatLog('sera', txt, '🔥 Edging al Limite (Sub)', badges, target.genere);
  } else {
    pushFeed({ kind: 'choice', text: '💦 Cedi il Controllo dell\'Orgasmo a ' + N });
    const enemyMakesCum = Math.random() < 0.60;
    const wasC = target.culmine;
    if (enemyMakesCum) {
      state.stats.libido = 0; // Reset to 0% -> Freddo/Svuotato!
      const libHit = Math.round((44 + effStat('ep') * 0.65) * clothesLibMult(target.abiti));
      target.libido = Math.min(target.libido_max, target.libido + libHit);
      badges.push('Orgasmo Concesso! (Libido → 0% Freddo)', '+' + libHit + ' Libido ' + N);
      awardPgSubTrain('edging', 38, badges);
      awardPgSubTrain('servizio', 22, badges);
      let txt = 'Ti abbandoni del tutto agli occhi predatori di **' + N + '** sussurrando senza fiato: «Decidi tu se posso venire…»\n\nCon una risata carica di potere, **' + N + '** accelera il ritmo spietato strappandoti un orgasmo devastante che ti svuota le gambe (Libido → **0% Freddo!**) — ma lo spettacolo della tua resa totale manda **' + N + '** quasi fuori controllo!';
      if (wasC) { target.ko = true; badges.push(N + ' viene con te: KO!'); txt += '\nTravolt' + (target.genere === 'donna' ? 'a' : 'o') + ' dal tuo spasmo, **' + N + '** esplode a sua volta crollando senza forze!'; }
      else if (target.libido >= target.libido_max) { target.culmine = true; badges.push('AL CULMINE!'); }
      addCombatLog('sera', txt, '💦 Controllo Ceduto — Orgasmo!', badges, target.genere);
    } else {
      state.stats.libido = 96; // Kept hot in Subspace!
      const libHit = Math.round((32 + effStat('ep') * 0.55) * clothesLibMult(target.abiti));
      target.libido = Math.min(target.libido_max, target.libido + libHit);
      badges.push('Orgasmo Negato! (Resti in Subspace 96%)', '+' + libHit + ' Libido ' + N);
      awardPgSubTrain('edging', 45, badges);
      let txt = 'Implori **' + N + '** di farti venire, ma il tuo avversario scoppia in una risata crudele fermandosi a un millimetro dallo scoppio: «Non così presto, giocattolo — resti sul filo finché dico io!»\n\nLa negazione ti lascia bollente al **96% in Subspace** mentre il sadismo fa impennare la Libido di **' + N + '**!';
      if (wasC) { target.ko = true; badges.push(N + ' crolla eccitat' + (target.genere === 'donna' ? 'a' : 'o') + ': KO!'); }
      else if (target.libido >= target.libido_max) { target.culmine = true; badges.push('AL CULMINE!'); }
      addCombatLog('sera', txt, '🔥 Controllo Ceduto — Negazione!', badges, target.genere);
    }
  }

  if (c.enemies.every(x => x.ko)) {
    c.ended = 'vittoria';
    c.activeContact = null;
    addCombatLog('sera', '**Vittoria da Sub!** Hai svuotato completamente tutti gli avversari in campo! Premi «Prosegui alla Scena di Vittoria» per continuare.', 'Scontro Vinto');
    renderHud(); renderCombat(); autoSave(); return;
  }
  runEnemyTurnPhase();
}

function execCombatMove(m) {
  const c = state.combat;
  const target = c.enemies[c.targetIdx];
  const vt = vogliaTier(state.stats.libido, state.stats.libido_max);
  const pMods = calcEquipMods(state.equip);
  c.defending = false;

  // Passive Voglia from equipped toys/plug/sounding (Narrative Prose!)
  if (pMods.lib_gen > 0) {
    const passiveLib = Math.max(2, Math.round(pMods.lib_gen / 8));
    state.stats.libido = clamp(state.stats.libido + passiveLib, 0, state.stats.libido_max);
    const wornKey = state.equip.posteriore ? 'plug' : state.equip.castita ? 'castita' : state.equip.giochi === 'sonda_sounding' ? 'sounding' : state.equip.seni ? 'morsetti' : state.equip.viso ? 'benda' : null;
    const rawWorn = (SCENES && SCENES.combat_worn_prose && wornKey) ? SCENES.combat_worn_prose[wornKey] : null;
    const wornLine = Array.isArray(rawWorn)
      ? pickFreshScene(rawWorn, 'worn_' + wornKey, {}, state.genere)
      : (rawWorn || 'Gli oggetti che porti addosso pulsano contro la pelle calda a ogni scatto del tuo corpo.');
    addCombatLog('sera', wornLine, 'Oggetti Indosso', ['+' + passiveLib + ' Voglia']);
  }

  const cm = (SCENES && SCENES.combat_moves) ? SCENES.combat_moves : {};
  const cr = (SCENES && SCENES.combat_reactions) ? SCENES.combat_reactions : {};

  if (m.id === 'break_free') {
    pushFeed({ kind: 'choice', text: 'Divincolati & Spezza la Presa' });
    const chance = clamp(55 + effStat('atk') * 2 + effStat('spd') * 2 - (pMods.fuga < 0 ? 15 : 0), 35, 92);
    if (Math.random() * 100 < chance) {
      c.playerPosture = 'In piedi'; c.pinCooldown = 3;
      addCombatLog('player', pickFreshScene(cm.break_free_ok, 'bf_ok') || 'Spezzi la presa con uno strattone violento e torni in piedi!', 'Presa Spezzata', ['Postura: In piedi']);
    } else {
      addCombatLog('player', pickFreshScene(cm.break_free_fail, 'bf_fail') || 'La presa regge ancora!', 'Bloccato', ['Ancora ' + c.playerPosture]);
    }
  } else if (m.id === 'flee') {
    pushFeed({ kind: 'choice', text: 'Tenta la Fuga' });
    if (Math.random() * 100 < (m.chance || 40)) {
      c.ended = 'fuga';
      addCombatLog('player', pickFreshScene(cm.flee_ok, 'fl_ok') || 'Riesci a fuggire nell\'ombra!', 'Fuga Riuscita', ['Ritirata']);
      renderHud(); renderCombat(); autoSave(); return;
    } else {
      c.playerPosture = 'Sbilanciato';
      addCombatLog('player', pickFreshScene(cm.flee_fail, 'fl_fail') || 'Ti tagliano la via di fuga!', 'Fuga Fallita', ['Sbilanciato']);
    }
  } else if (m.id === 'guard') {
    pushFeed({ kind: 'choice', text: 'Guardia & Respiro' });
    c.defending = true;
    state.stats.mp = clamp(state.stats.mp + 12, 0, state.stats.mp_max);
    const calm = pMods.castita ? 6 : 18;
    state.stats.libido = clamp(state.stats.libido - calm, 0, state.stats.libido_max);
    if (c.playerPosture === 'Sbilanciato') c.playerPosture = 'In piedi';
    addCombatLog('player', pickFreshScene(cm.guard, 'mv_guard') || 'Alzi la guardia e riprendi fiato.', 'Guardia Attiva', ['+12 MP', '-' + calm + ' Voglia', 'Danni dimezzati']);
  } else if (m.id === 'use_pozione') {
    pushFeed({ kind: 'choice', text: 'Bevi Fiala di Sangue Dolce' });
    removeBag('pozione_cura', 1);
    state.stats.hp = clamp(state.stats.hp + 60, 1, state.stats.hp_max);
    addCombatLog('player', 'Stappi al volo la **Fiala di Sangue Dolce** con i denti e la mandi giù d\'un fiato: un calore denso ti chiude i tagli e rimette subito in tiro i muscoli.', 'Tonico', ['+60 HP']);
  } else if (m.id === 'use_olio') {
    pushFeed({ kind: 'choice', text: 'Usa Olio Afrodisiaco su ' + target.nome.split(',')[0] });
    removeBag('olio_caldo', 1);
    target.libido = clamp(target.libido + 25, 0, target.libido_max);
    target.prepared = true;
    target.abiti = downgradeClothes(target.abiti);
    addCombatLog('player', 'Scagli il contenuto caldo della boccetta d\'**Olio Afrodisiaco** dritto sul petto e sui fianchi di **' + target.nome.split(',')[0] + '**: la pelle diventa subito lucida, scivolosa e bollente mentre gli abiti si incollano scivolando giù.', 'Olio Afrodisiaco', ['+25 Libido', 'Abiti: ' + target.abiti]);
  } else if (m.id === 'use_bag_toy') {
    const it = CAT_MAP[m.itemId];
    if (it && removeBag(it.id, 1)) {
      pushFeed({ kind: 'choice', text: 'Usa ' + it.nome + ' su ' + target.nome.split(',')[0] });
      c.lentItems = c.lentItems || [];
      c.lentItems.push(it.id);
      const badges = ['Oggetto: ' + it.nome];
      let storyTxt = '';
      if (it.slot === 'bocca') {
        target.statuses.push({ nome: fixGender('Imbavagliata', target.genere), turni: 2 });
        target.libido = clamp(target.libido + 18, 0, target.libido_max);
        storyTxt = 'Sfrutti un varco nella guardia per afferrare la mascella di **' + target.nome.split(',')[0] + '** e ficcargli a forza **' + it.nome + '** tra i denti, stringendo la fibbia dietro la nuca: le sue minacce si spengono in un mugolio roco e carico di saliva.';
        badges.push('Imbavagliato 2t', '+18 Libido');
      } else if (it.slot === 'polsi' || it.slot === 'caviglie' || it.slot === 'collo') {
        target.statuses.push({ nome: fixGender('Legata', target.genere), turni: 2 });
        target.libido = clamp(target.libido + 16, 0, target.libido_max);
        storyTxt = 'Scatti alle spalle di **' + target.nome.split(',')[0] + '** e gli chiudi di colpo **' + it.nome + '** addosso: uno scatto secco lo blocca sul posto, spezzandone la carica e lasciandolo esposto davanti a te.';
        badges.push('Legato 2t', '+16 Libido');
      } else {
        target.abiti = downgradeClothes(target.abiti);
        target.libido = clamp(target.libido + 32, 0, target.libido_max);
        storyTxt = 'Tiri fuori **' + it.nome + '** dalla Borsa e, bloccando i fianchi di **' + target.nome.split(',')[0] + '**, glielo premi a forza sulla pelle nuda: un brivido violento gli taglia il respiro mentre gli abiti cedono del tutto.';
        badges.push('+32 Libido', 'Abiti: ' + target.abiti);
      }
      if (target.libido >= target.libido_max && !target.culmine) { target.culmine = true; badges.push('AL CULMINE!'); }
      addCombatLog('player', storyTxt, 'Attrezzo dalla Borsa', badges);
    }
  } else if (m.isDomMove) {
    const targetN = target.nome.split(',')[0];
    const wItem = playerWeaponItem();
    const wName = wItem ? wItem.nome : 'le mani nude';
    const moveLabel = resolveGen(m.nome.replace(/\{N\}/g, targetN).replace(/\{W\}/g, wName));
    pushFeed({ kind: 'choice', text: '👑 ' + moveLabel + (m.aoe ? ' (Tutti)' : ' → ' + targetN) });
    if (m.mp) state.stats.mp = Math.max(0, state.stats.mp - m.mp);
    const seraBoost = c.seraBuffNext ? 1.4 : 1.0;
    c.seraBuffNext = false;
    const targets = m.aoe ? c.enemies.filter(x => !x.ko) : [target];
    const selfBadges = [];
    if (m.ds) { state.stats.dom_sub = clamp(state.stats.dom_sub + m.ds, -50, 50); selfBadges.push('+' + m.ds + ' Dom'); }
    awardPgDomTrain(m.area, 28, selfBadges);
    const aToySetDom = activeToySetOn(state);
    const toyDomBonus = (aToySetDom && aToySetDom.def.domMult) ? aToySetDom.def.domMult : 1.0;
    const whipBonus = ((wItem && wItem.weapon_cat === 'fruste') ? 1.20 : 1.0) * toyDomBonus;
    const stanceDomBonus = currentStance() === 'dom' ? 1.15 : 1.0;

    for (const en of targets) {
      const N = en.nome.split(',')[0];
      const isWeak = en.debolezze.includes(m.tipo);
      const mult = (isWeak ? 1.30 : 1.0) * seraBoost * stanceDomBonus * whipBonus;
      const hpDmg = m.hp > 0 ? Math.max(2, Math.round((m.hp + effStat('atk') * 0.45 - Math.max(0, en.def - en.defDown) * 0.35) * mult)) : 0;
      const libDmg = m.lib > 0 ? Math.max(6, Math.round((m.lib + effStat('ep') * vt.epMult * 0.52) * mult * clothesLibMult(en.abiti))) : 0;
      const wasCulmine = en.culmine;
      en.hp = Math.max(0, en.hp - hpDmg);
      en.libido = Math.min(en.libido_max, en.libido + libDmg);
      if (m.defDown) en.defDown = Math.min(6, en.defDown + m.defDown);
      const badges = selfBadges.slice();
      if (hpDmg > 0) badges.push('-' + hpDmg + ' HP ' + N);
      if (libDmg > 0) badges.push('+' + libDmg + ' Libido ' + N);
      if (isWeak) badges.push('Debolezza ' + m.tipo + '!');
      if (m.strip && en.abiti !== 'Esposto') { en.abiti = downgradeClothes(en.abiti); badges.push('Abiti → ' + en.abiti); }
      if (m.sbilancia) { en.postura = 'Sbilanciato'; badges.push(N + ' Sbilanciato'); }
      if (m.stato && Math.random() * 100 < m.stato.prob) {
        const stN = fixGender(m.stato.nome, en.genere);
        en.statuses.push({ nome: stN, turni: m.stato.turni });
        badges.push(stN + ' (' + m.stato.turni + 't)');
      }

      const proseRaw = pickFreshScene(m.proses || [m.prose || ''], 'dm_' + m.id, { N, W: wName }, en.genere);
      const paras = [composePlayerProse(proseRaw, en, 'dom')];
      if (en.hp <= 0) {
        en.ko = true;
        paras.push(pickFreshScene(cr.ko, 'cr_ko', { N }, en.genere));
        badges.push(N + ' PIEGAT' + (en.genere === 'donna' ? 'A' : 'O') + ': KO!');
      } else if (wasCulmine) {
        en.ko = true;
        paras.push(pickFreshScene(cr.climax_win, 'cr_clx', { N }, en.genere));
        badges.push(N + ' SVUOTAT' + (en.genere === 'donna' ? 'A' : 'O') + ': KO!');
      } else if (en.libido >= en.libido_max && !en.culmine) {
        en.culmine = true;
        paras.push(pickFreshScene(cr.culmine, 'cr_cul', { N }, en.genere));
        badges.push('AL CULMINE!');
      }
      addCombatLog('player', paras.join('\n'), '👑 ' + moveLabel + ' → ' + N, badges, en.genere);
    }
    if (c.enemies.every(x => x.ko)) {
      c.ended = 'vittoria';
      addCombatLog('player', '**Vittoria di Dominio!** Hai spezzato ogni resistenza in campo imponendo la tua volontà assoluta. Premi «Prosegui alla Scena di Vittoria» per continuare.', 'Scontro Vinto');
      renderHud(); renderCombat(); autoSave(); return;
    }
  } else if (m.isSubMove) {
    const targetN = target.nome.split(',')[0];
    pushFeed({ kind: 'choice', text: m.nome.replace(/\{N\}/g, targetN) + (m.aoe ? ' (Tutti)' : ' → ' + targetN) });
    if (m.mp) state.stats.mp = Math.max(0, state.stats.mp - m.mp);
    const seraBoost = c.seraBuffNext ? 1.4 : 1.0;
    c.seraBuffNext = false;
    const targets = m.aoe ? c.enemies.filter(x => !x.ko) : [target];
    const selfBadges = [];
    if (m.selfLib) { state.stats.libido = clamp(state.stats.libido + m.selfLib, 0, state.stats.libido_max); selfBadges.push('+' + m.selfLib + ' Tua Voglia'); }
    if (m.selfHp) { state.stats.hp = clamp(state.stats.hp + m.selfHp, 1, state.stats.hp_max); selfBadges.push('+' + m.selfHp + ' HP'); }
    if (m.ds) { state.stats.dom_sub = clamp(state.stats.dom_sub + m.ds, -50, 50); }
    awardPgSubTrain(m.area, 28, selfBadges);

    for (const en of targets) {
      const N = en.nome.split(',')[0];
      const isWeak = en.debolezze.includes(m.tipo);
      const mult = (isWeak ? 1.30 : 1.0) * seraBoost * (currentStance() === 'sub' ? 1.15 : 1.0);
      const hpDmg = m.hp > 0 ? Math.max(2, Math.round(m.hp * mult)) : 0;
      const libDmg = m.lib > 0 ? Math.max(6, Math.round((m.lib + effStat('ep') * vt.epMult * 0.58) * mult * clothesLibMult(en.abiti))) : 0;
      const wasCulmine = en.culmine;
      en.hp = Math.max(0, en.hp - hpDmg);
      en.libido = Math.min(en.libido_max, en.libido + libDmg);
      if (m.defDown) en.defDown = Math.min(6, en.defDown + m.defDown);
      const badges = selfBadges.slice();
      if (hpDmg > 0) badges.push('-' + hpDmg + ' HP ' + N);
      if (libDmg > 0) badges.push('+' + libDmg + ' Libido ' + N);
      if (m.strip && en.abiti !== 'Esposto') { en.abiti = downgradeClothes(en.abiti); badges.push('Abiti → ' + en.abiti); }
      if (m.sbilancia) { en.postura = 'Sbilanciato'; badges.push(N + ' Sbilanciato'); }

      const subRaw = Array.isArray(m.proses) && m.proses.length
        ? pickFreshScene(m.proses, 'sm_' + m.id, { N, W: playerWeaponLabel() }, en.genere)
        : resolveGen((m.prose || '').replace(/\{N\}/g, N), en.genere);
      const paras = [composePlayerProse(subRaw, en, 'sub')];
      if (wasCulmine) {
        en.ko = true;
        paras.push(pickFreshScene(cr.climax_win, 'cr_clx', { N }, en.genere));
        badges.push(N + ' SVUOTAT' + (en.genere === 'donna' ? 'A' : 'O') + ': KO!');
      } else if (en.libido >= en.libido_max && !en.culmine) {
        en.culmine = true;
        paras.push(pickFreshScene(cr.culmine, 'cr_cul', { N }, en.genere));
        badges.push('AL CULMINE!');
      } else if (en.hp <= 0) {
        en.ko = true;
        paras.push(pickFreshScene(cr.ko, 'cr_ko', { N }, en.genere));
        badges.push(N + ' KO!');
      }
      addCombatLog('sera', paras.join('\n'), m.nome.replace(/\{N\}/g, N) + ' → ' + N, badges, en.genere);
    }
    if (c.enemies.every(x => x.ko)) {
      c.ended = 'vittoria';
      addCombatLog('sera', '**Vittoria per Svuotamento!** Hai piegato tutti gli avversari col piacere! Premi «Prosegui alla Scena di Vittoria» per continuare.', 'Scontro Vinto');
      renderHud(); renderCombat(); autoSave(); return;
    }
  } else {
    pushFeed({ kind: 'choice', text: m.nome + (m.aoe ? ' (Tutti)' : ' → ' + target.nome.split(',')[0]) });
    if (vt.id === 'filo' && Math.random() < 0.2) {
      addCombatLog('sera', 'Il calore bruciante della tua Voglia **Sul Filo** ti fa mancare il respiro per un istante fatale: la mano trema e perdi il tempo della mossa!', 'Esitazione (Sul Filo)', ['Turno perso']);
    } else {
      if (m.mp) state.stats.mp = Math.max(0, state.stats.mp - m.mp);
      const seraBoost = c.seraBuffNext ? 1.4 : 1.0;
      c.seraBuffNext = false;
      const targets = m.aoe ? c.enemies.filter(x => !x.ko) : [target];
      for (const en of targets) {
        const N = en.nome.split(',')[0];
        const isWeak = en.debolezze.includes(m.tipo);
        const isRes = en.resistenze.includes(m.tipo);
        const mult = (isWeak ? 1.35 : isRes ? 0.72 : 1) * seraBoost;
        const bonus = m.tipo === 'Piacere' ? Math.round(effStat('ep') * vt.epMult * 0.65) : (m.cat === 'magia' ? Math.round(effStat('mag') * 0.65) : Math.round(effStat('atk') * 0.65));
        const hpDmg = m.hp > 0 ? Math.max(3, Math.round((m.hp + bonus - Math.max(0, en.def - en.defDown) * 0.48) * mult)) : 0;
        const clMult = clothesLibMult(en.abiti);
        const libDmg = m.lib > 0 ? Math.max(3, Math.round((m.lib + Math.round(effStat('ep') * vt.epMult * 0.45)) * mult * clMult)) : 0;
        const wasCulmine = en.culmine;
        const prevClothes = en.abiti;

        en.hp = Math.max(0, en.hp - hpDmg);
        en.libido = Math.min(en.libido_max, en.libido + libDmg);
        if (m.defDown) en.defDown = Math.min(6, en.defDown + m.defDown);
        if (m.prepara) en.prepared = true;

        const badges = [];
        if (hpDmg > 0) badges.push('-' + hpDmg + ' HP ' + N);
        if (libDmg > 0) badges.push('+' + libDmg + ' Libido ' + N);
        if (isWeak) badges.push('Debolezza ' + m.tipo + '!');
        if (m.strip && en.abiti !== 'Esposto') { en.abiti = downgradeClothes(en.abiti); badges.push('Abiti → ' + en.abiti); }
        if (m.sbilancia) { en.postura = 'Sbilanciato'; badges.push(N + ' Sbilanciato'); }
        if (m.stato && Math.random() * 100 < m.stato.prob) {
          const stN = fixGender(m.stato.nome, en.genere);
          en.statuses.push({ nome: stN, turni: m.stato.turni });
          badges.push(stN + ' (' + m.stato.turni + 't)');
        }

        // Pick Rich Narrative Prose from SCENES.combat_moves!
        let movePool = cm[m.id];
        if (movePool && !Array.isArray(movePool) && typeof movePool === 'object') {
          movePool = movePool[prevClothes] || movePool.Scomposto || movePool.Coperto;
        }
        let storyParas = [];
        const wLbl = playerWeaponLabel();
        const mainProse = pickFreshScene(movePool || cm.colpo_lama, 'mv_' + m.id + '_' + prevClothes, { N, W: wLbl }, en.genere);
        if (mainProse) storyParas.push(composePlayerProse(mainProse, en, m.cat));

        if (en.hp <= 0) {
          en.ko = true;
          storyParas.push(pickFreshScene(cr.ko, 'cr_ko', { N }, en.genere));
          badges.push(N + ' KO!');
        } else if (wasCulmine && (m.cat === 'erotico' || m.cat === 'bdsm' || m.tipo === 'Piacere')) {
          en.ko = true;
          storyParas.push(pickFreshScene(cr.climax_win, 'cr_clx', { N }, en.genere));
          badges.push(N + ' viene: KO!');
        } else if (en.libido >= en.libido_max && !en.culmine) {
          en.culmine = true;
          storyParas.push(pickFreshScene(cr.culmine, 'cr_cul', { N }, en.genere));
          badges.push('AL CULMINE!');
        } else {
          const rKey = en.statuses.some(s => /Imbavagliat/i.test(s.nome)) ? 'gagged'
            : en.statuses.some(s => /Legat/i.test(s.nome)) ? 'bound'
            : en.abiti === 'Esposto' ? 'exposed' : 'normal';
          storyParas.push(pickFreshScene(cr[rKey] || cr.normal, 'cr_' + rKey, { N }, en.genere));
        }

        addCombatLog('player', storyParas.join('\n'), m.nome + ' → ' + N, badges, en.genere);
      }
      if (c.enemies.every(x => x.ko)) {
        c.ended = 'vittoria';
        addCombatLog('sera', '**Vittoria!** Hai piegato tutti gli avversari in campo. Premi «Prosegui alla Scena di Vittoria» per continuare.', 'Scontro Vinto');
        renderHud(); renderCombat(); autoSave(); return;
      }
    }
  }

  runEnemyTurnPhase();
}

function runEnemyTurnPhase() {
  const c = state.combat;
  if (!c) return;
  const def = STORY.scontri[c.id];
  const isBossFight = c.id === 'boss_marrok';
  const living = c.enemies.filter(x => !x.ko);
  c.activeContact = null;

  for (const en of living) {
    const bound = en.statuses.find(s => /Legat|Shock/i.test(s.nome));
    if (bound) {
      const skipTxt = pickFreshScene(COMBAT_LAYERS.enemy_bound_skip, 'en_skip', { N: en.nome.split(',')[0] }, en.genere)
        || ('**' + en.nome + '** si dimena furiosamente ma è **' + fixGender(bound.nome, en.genere) + '** e non riesce a colpirti!');
      addCombatLog('enemy', skipTxt, 'Turno di ' + en.nome.split(',')[0], [fixGender(bound.nome, en.genere), 'Salta il turno']);
    } else {
      const isPinned = c.playerPosture === 'Bloccato' || c.playerPosture === 'In ginocchio';
      const isCombo = isPinned && (en.ruolo === 'Provocatore' || en.ruolo === 'Arcanista' || en.ruolo === 'Boss') && en.postura !== 'Sbilanciato';
      const em = pickEnemyMoveFromLibrary(en, isBossFight);
      const N = en.nome.split(',')[0];
      const ewLbl = enemyWeaponLabel(en);
      const moveDesc = (Array.isArray(em.descs) && em.descs.length)
        ? pickFreshScene(em.descs, 'em_' + (em.nome || 'mv'), { N, EW: ewLbl }, state.genere)
        : resolveGen((em.desc || '').replace(/\{N\}/g, N).replace(/\{EW\}/g, ewLbl), state.genere);

      if (state.stats.libido >= state.stats.libido_max && !c.defending && em.tipo === 'Piacere') {
        if (currentStance() !== 'sub') {
          c.ended = 'sconfitta';
          addCombatLog('enemy', moveDesc + '\n**' + N + '** approfitta del tuo stato **AL CULMINE**: il piacere esplode violento togliendoti il respiro e facendoti crollare in ginocchio senza più forze!', 'Turno di ' + N, ['Sconfitta per Piacere']);
          break;
        } else {
          // SUB NEVER LOSES FROM ORGASM! Enemy attack fuels Edging XP instead!
          const eb = ['SUB 100% — Resisti in Edging!'];
          awardPgSubTrain('edging', 22, eb);
          addCombatLog('enemy', moveDesc + '\nSei al **100% in modalità SUB**: il piacere ti scuote da capo a piedi ma invece di spezzarti alimenta il tuo **Edging**!', N + ' — ' + em.nome, eb);
          if (em.contatto) c.activeContact = { type: em.contatto, enemyIdx: c.enemies.indexOf(en) };
          en.statuses.forEach(s => { s.turni -= 1; });
          en.statuses = en.statuses.filter(s => s.turni > 0);
          continue;
        }
      }

      const aliveParty = (c.partyUnits || []).filter(u => !u.ko && !u.fled);
      if (aliveParty.length && Math.random() < 0.35) {
        const pu = aliveParty[Math.floor(Math.random() * aliveParty.length)];
        const U = pu.nome.split(',')[0];
        const uHp = em.hp ? Math.max(3, Math.round(em.hp * 0.85)) : 0;
        const uLib = em.lib ? Math.max(5, Math.round(em.lib * 0.9)) : 0;
        pu.hp = Math.max(0, pu.hp - uHp);
        pu.libido = clamp(pu.libido + uLib, 0, pu.libido_max);
        if (Math.random() < 0.30) pu.postura = 'Bloccata';
        const pb = [];
        if (uHp) pb.push('-' + uHp + ' HP ' + U);
        if (uLib) pb.push('+' + uLib + ' Libido ' + U);
        if (pu.hp <= 0 || pu.libido >= pu.libido_max) { pu.ko = true; pb.push(U + ' KO!'); }
        addCombatLog('enemy', '**' + N + '** si avventa sulla tua compagna **' + U + '** usando *' + em.nome + '*: ' + moveDesc, N + ' → ' + U, pb);
        en.statuses.forEach(s => { s.turni -= 1; });
        en.statuses = en.statuses.filter(s => s.turni > 0);
        continue;
      }

      const vtNow = vogliaTier(state.stats.libido, state.stats.libido_max);
      const defMult = (c.defending ? 0.5 : 1.0) * (isCombo ? 1.4 : 1.0) * (vtNow.dmgTakenMult || 1.0);
      const effDef = Math.round(effStat('def') * vtNow.defMult);
      const pHp = em.hp ? Math.max(2, Math.round((em.hp - effDef * 0.28) * defMult)) : 0;
      const pLib = em.lib ? Math.max(4, Math.round(em.lib * (c.defending ? 0.5 : 1.0) * clothesLibMult(c.playerClothes))) : 0;

      state.stats.hp = Math.max(0, state.stats.hp - pHp);
      state.stats.libido = clamp(state.stats.libido + pLib, 0, state.stats.libido_max);

      let extraEnemy = '';
      if (em.contatto) {
        c.activeContact = { type: em.contatto, enemyIdx: c.enemies.indexOf(en) };
      }
      if (!c.defending && (c.pinCooldown || 0) <= 0 && (en.ruolo === 'Bloccante' || en.ruolo === 'Boss') && c.playerPosture === 'In piedi' && Math.random() < 0.28) {
        c.playerPosture = Math.random() < 0.5 ? 'Bloccato' : 'In ginocchio';
        extraEnemy += ' Ti mette **' + c.playerPosture + '**!';
      }
      if (!c.defending && c.playerClothes !== 'Esposto' && Math.random() < 0.30) {
        c.playerClothes = downgradeClothes(c.playerClothes);
        const wornSl = state.equip.torace ? 'torace' : (state.equip.gambe ? 'gambe' : (state.equip.intimo ? 'intimo' : null));
        if (wornSl) {
          const wItem = CAT_MAP[state.equip[wornSl]];
          if (Math.random() < 0.45) {
            c.rippedClothes = c.rippedClothes || [];
            c.rippedClothes.push({ slot: wornSl, id: state.equip[wornSl] });
            state.equip[wornSl] = null;
            if (state.damagedEquip) delete state.damagedEquip[wornSl];
            extraEnemy += '\n' + (pickFreshScene(COMBAT_LAYERS.clothes_ripped, 'cl_rip', { N, ITEM: wItem ? wItem.nome : 'i tuoi abiti' }, state.genere) || ('**TI STRAPPA ' + (wItem ? wItem.nome : 'gli abiti') + '!**')).replace(/\*\(Distrutto[^)]*\)\*/g, '*(Strappato: se vinci lo recuperi danneggiato e puoi farlo riparare dal Sarto!)*');
          } else {
            c.removedClothes = c.removedClothes || [];
            c.removedClothes.push({ slot: wornSl, id: state.equip[wornSl] });
            state.equip[wornSl] = null;
            extraEnemy += '\n' + (pickFreshScene(COMBAT_LAYERS.clothes_stripped, 'cl_str', { N, ITEM: wItem ? wItem.nome : 'i tuoi abiti' }, state.genere) || ('**Ti sfila ' + (wItem ? wItem.nome : 'i vestiti') + '!**'));
          }
        } else {
          extraEnemy += ' Resti ancora più **' + c.playerClothes + '**!';
        }
      }
      if (isCombo && Math.random() < 0.45) {
        const applied = forceEnemyItemOnPlayer(en);
        if (applied) extraEnemy += ' **COMBO! Ti chiude addosso: ' + applied.nome + '**!';
      }

      const enBadges = [];
      if (isCombo) enBadges.push('🔥 COMBO!');
      if (pHp) enBadges.push('-' + pHp + ' HP');
      if (pLib) enBadges.push('+' + pLib + ' Voglia');
      if (em.contatto) enBadges.push('⚡ Reazione Disponibile!');
      // Auto-train PG Sub bars based on what the enemy did to you!
      if (pHp >= 4) awardPgSubTrain('dolore', Math.min(24, pHp + 8), enBadges);
      if (em.tipo === 'Vincolo' || c.playerPosture === 'Bloccato' || c.playerPosture === 'In ginocchio') awardPgSubTrain('bondage', 20, enBadges);
      if (em.contatto === 'ginocchio_bocca' || em.contatto === 'pacco_faccia') awardPgSubTrain('gola', 24, enBadges);
      else if (em.contatto === 'facesit_figa' || em.contatto === 'petto_schiacciato') awardPgSubTrain('servizio', 20, enBadges);
      else if (em.contatto === 'piegato_tavolo') awardPgSubTrain('anale', 26, enBadges);
      else if (em.contatto === 'spanking_aperto') awardPgSubTrain('dolore', 22, enBadges);
      const fullEnemyTxt = composeEnemyProse(em, en, extraEnemy ? [extraEnemy.trim()] : []);
      addCombatLog('enemy', fullEnemyTxt, (isCombo ? '🔥 COMBO · ' : '') + N + ' — ' + em.nome, enBadges);
      if (en.postura === 'Sbilanciato') en.postura = 'In piedi';
    }
    en.statuses.forEach(s => { s.turni -= 1; });
    en.statuses = en.statuses.filter(s => s.turni > 0);
    if (state.stats.hp <= 0 || c.ended) break;
  }

  if (!c.ended) {
    if (state.stats.hp <= 0) {
      c.ended = 'sconfitta';
      addCombatLog('enemy', 'Le forze ti abbandonano del tutto e crolli a terra sopraffatto.', 'Sconfitta');
    } else {
      // Subspace automatic HP/MP regeneration + Edging training!
      const vtEnd = vogliaTier(state.stats.libido, state.stats.libido_max);
      if (currentStance() === 'sub' && vtEnd.regenHp > 0) {
        state.stats.hp = clamp(state.stats.hp + vtEnd.regenHp, 1, state.stats.hp_max);
        state.stats.mp = clamp(state.stats.mp + vtEnd.regenMp, 0, state.stats.mp_max);
        const rb = ['+' + vtEnd.regenHp + ' HP', '+' + vtEnd.regenMp + ' MP'];
        awardPgSubTrain('edging', 16, rb);
        addCombatLog('sera', pickFreshScene(COMBAT_LAYERS.subspace_regen, 'sub_reg', {}, state.genere) || 'Il calore del **Subspace** trasforma il dolore in endorfine rigenerandoti corpo e mente!', 'Rigenerazione Subspace', rb);
      }
      c.turn += 1;
      const wLib = Math.round((currentWeatherObj().libTurn || 0) * weatherMitigationMult());
      if (wLib > 0) state.stats.libido = clamp(state.stats.libido + wLib, 0, state.stats.libido_max);
      if (c.pinCooldown > 0) c.pinCooldown -= 1;
      (c.partyUnits || []).forEach(u => { u.acted = false; if (u.postura !== 'In piedi' && Math.random() < 0.5) u.postura = 'In piedi'; });
      addCombatLog('sep', '✦ TURNO ' + c.turn + ' ✦');
      if (state.sera.sveglia) c.seraCharge = Math.min(2, c.seraCharge + 1);
    }
  }
  renderHud(); renderCombat(); autoSave();
}

function finishCombat(won) {
  const c = state.combat;
  const def = STORY.scontri[c.id];
  const lent = (c && c.lentItems) ? c.lentItems.slice() : [];
  const remCl = (c && c.removedClothes) ? c.removedClothes.slice() : [];
  const ripCl = (c && c.rippedClothes) ? c.rippedClothes.slice() : [];
  state.combat = null;
  advanceMinutes(25);
  spendEnergy(8, false);
  setMusic('hub');

  state.lastCombatWonAsSub = !!(won && (currentStance() === 'sub' || (c && c.enemies && c.enemies.every(e => e.culmine || e.libido >= e.libido_max))));
  if (won) {
    sfx('win');
    unlockColl('bestiario', def.id);
    if (state.chastityKeyHolder === 'enemy:' + def.id) { state.chastityKeyHolder = null; toast('Hai recuperato la Chiave della tua Castità!'); }
    lent.forEach(id => addBag(id, 1));
    if (remCl.length) {
      remCl.forEach(rc => {
        if (!state.equip[rc.slot] && !isClothesLockedBySera()) state.equip[rc.slot] = rc.id;
        else addBag(rc.id, 1);
      });
      toast('Hai recuperato e rimesso gli abiti che ti avevano sfilato!');
    }
    if (ripCl.length) {
      ensureDamageState();
      ripCl.forEach(rc => {
        if (!state.equip[rc.slot] && !isClothesLockedBySera()) {
          state.equip[rc.slot] = rc.id;
          state.damagedEquip[rc.slot] = true;
        } else {
          addBag(rc.id, 1);
          state.damagedWardrobe[rc.id] = (state.damagedWardrobe[rc.id] || 0) + 1;
        }
      });
      toast('⚠ ' + ripCl.length + ' abiti strappati recuperati DANNEGGIATI: riparali dal Sarto o nel Covo!');
    }
    const skB = getSkillBonuses();
    addRep(Math.round(4 * (1 + (skB.timorePct || 0) / 100)), 0);
    if (def.id === 'boss_marrok' || (c && c.pitMeta && c.pitMeta.champId) || /taglia_corvus/.test(def.id)) {
      grantBonusPaOnce('pa_win_' + def.id, 1, 'Prima vittoria su ' + def.nome);
    }
    addLog('Vittoria contro ' + def.nome + '.');
    if (c && c.dungeonMeta && activeDungeon) {
      activeDungeon.roomIdx += 1;
      autoSave(); renderHud(); renderDungeonRoom();
      return;
    }
    if (c && c.dailyContractMeta) {
      const dm = c.dailyContractMeta;
      if (!state.dailyContractsState.done.includes(dm.id)) state.dailyContractsState.done.push(dm.id);
      state.stats.oro += dm.oro;
      const db = ['+' + dm.oro + ' Oro'];
      awardXp(dm.xp, db);
      autoSave(); renderHub();
      setEvent('📜 Incarico Completato — ' + dm.titolo, 'Hai portato a termine l\'incarico **' + dm.titolo + '** con successo! Riscuoti subito la tua paga sonante e l\'esperienza guadagnata sul campo.', db);
      return;
    }
    if (c && c.pitMeta) {
      resolvePitFightResult(true, c.pitMeta);
      return;
    }
    const proceedWin = () => {
      if (def.nodo_vittoria && NODES[def.nodo_vittoria]) { enterStoryNode(def.nodo_vittoria); return; }
      autoSave(); renderHub();
    };
    if (c && c.enemies && c.enemies.length && ['fm_doppia', 'fm_pesante', 'fm_compatta', 'sucker_portatile'].some(id => bagQty(id) > 0)) {
      openPostCombatMachineModal(def, c.enemies, proceedWin);
      return;
    }
    if (def.nodo_vittoria && NODES[def.nodo_vittoria]) {
      enterStoryNode(def.nodo_vittoria);
      return;
    }
  } else {
    addRep(0, 6);
    if (remCl.length || ripCl.length) addLog('Sconfitta: hai perso gli abiti sfilati o strappati (' + (remCl.length + ripCl.length) + ' pezzi)!');
    const pUnits = (c && c.partyUnits) ? c.partyUnits : [];
    for (const u of pUnits) {
      const idxP = state.prigioniere.findIndex(x => x.id === u.id);
      if (idxP < 0) continue;
      const pr = state.prigioniere[idxP];
      if (u.ko || Math.random() < 0.45) {
        state.prigioniere.splice(idxP, 1);
        state.party = state.party.filter(id => id !== u.id);
        state.capturedCompanions.push(pr);
        addLog('⛓ SCONFITTA: ' + pr.nome + ' è stata CATTURATA dai nemici! Riscattala al Mercato Notturno degli Schiavi!');
        toast('⛓ ' + pr.nome.split(',')[0] + ' catturata! Vai al Mercato Notturno per riscattarla!');
      } else {
        state.party = state.party.filter(id => id !== u.id);
        pr.obbedienza = Math.max(10, (pr.obbedienza || 40) - 8);
        pr.stress = clamp((pr.stress || 0) + 18, 0, 100);
        if (pr.equip && pr.equip.torace) pr.equip.torace = null;
        addLog('🏃 ' + pr.nome + ' è fuggita nel caos tornando al Covo (-8% Obb., abiti strappati)!');
      }
    }
    addLog('Sconfitta contro ' + def.nome + '.');
    if (c && c.dungeonMeta) {
      openDungeonCellEscape(c.dungeonMeta);
      autoSave();
      return;
    }
    if (c && c.pitMeta) {
      resolvePitFightResult(false, c.pitMeta);
      return;
    }
    // Apply 4-phase CNC / Non-Sex defeat sequence coherently with enemy gender & filters (NO Game Over!)
    const leadEn = (c && c.enemies && c.enemies[0]) ? c.enemies[0] : { nome: def.nome || 'Avversario', genere: 'donna', arma: null };
    const cncOnEnemy = isCncForcedForEnemy(leadEn.genere);
    const nonSexOnEnemy = isNonSexEnemy(leadEn.genere);
    const lossRed = (getSkillBonuses().defeatLossRed || 0) / 100;
    const lostGold = Math.round(state.stats.oro * Math.max(0.08, 0.22 * (1 - lossRed)));
    state.stats.oro = Math.max(0, state.stats.oro - lostGold);
    state.stats.hp = Math.max(25, Math.round(state.stats.hp_max * 0.45));
    state.stats.libido = cncOnEnemy ? Math.min(85, Math.round(state.stats.libido_max * 0.65)) : 0;
    if (cncOnEnemy && state.equip && !state.equip.castita) {
      const lockId = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
      if (CAT_MAP[lockId] && isItemCompatible(CAT_MAP[lockId], state)) {
        state.equip.castita = lockId;
        state.chastityKeyHolder = 'enemy:' + def.id;
      }
    }
    if (CNC_DEFEATS && (cncOnEnemy || nonSexOnEnemy || !def.nodo_sconfitta || !NODES[def.nodo_sconfitta])) {
      const seqKey = cncOnEnemy
        ? (leadEn.genere === 'futa' ? 'cnc_futa' : (leadEn.genere === 'uomo' ? 'cnc_uomo' : 'cnc_donna'))
        : (nonSexOnEnemy ? (leadEn.genere === 'uomo' ? 'nonsex_uomo' : 'nonsex_donna') : (leadEn.genere === 'uomo' ? 'cnc_uomo' : 'cnc_donna'));
      openDefeatSequenceModal(seqKey, leadEn, def, lostGold, remCl.length, () => {
        if (def.nodo_sconfitta && NODES[def.nodo_sconfitta] && !cncOnEnemy && !nonSexOnEnemy) enterStoryNode(def.nodo_sconfitta);
        else renderHub();
      });
      autoSave();
      return;
    }
    if (def.nodo_sconfitta && NODES[def.nodo_sconfitta]) {
      enterStoryNode(def.nodo_sconfitta);
      return;
    }
  }
  autoSave();
  renderHub();
}


function openDefeatSequenceModal(seqKey, leadEn, def, lostGold, rippedN, onDone) {
  const seq = (CNC_DEFEATS && CNC_DEFEATS[seqKey]) || null;
  if (!seq || !seq.phases || !seq.phases.length) {
    if (onDone) onDone();
    return;
  }
  const N = (leadEn.nome || 'Avversario').split(',')[0];
  const EW = enemyWeaponLabel(leadEn);
  const W = playerWeaponLabel();
  const cond = rippedN > 0 ? ('strappati (' + rippedN + ' capi persi)') : 'in disordine';
  const subVars = (txt) => resolveGen(String(txt || '').replace(/\{N\}/g, N).replace(/\{EW\}/g, EW).replace(/\{W\}/g, W).replace(/\{LOST_GOLD\}/g, String(lostGold)).replace(/\{COND_ABITI\}/g, cond), state.genere);
  let idx = 0;
  const renderPhase = () => {
    const ph = seq.phases[idx];
    const isLast = idx >= seq.phases.length - 1;
    openModal(seq.titolo + ' · ' + def.nome,
      '<div class="defeat-phase-box">' +
        '<div class="m-row"><strong>' + esc(ph.head) + '</strong><span class="pill-gold">' + (idx + 1) + '/' + seq.phases.length + '</span></div>' +
        '<div class="scene-desc" style="font-size:15px">' + fmtProse(subVars(ph.text)) + '</div>' +
        (idx === 2 ? '<div class="debuff-txt">Oro perso dalla borsa: -' + lostGold + ' Oro (la cassa nel Covo è al sicuro!)' + (state.chastityKeyHolder === 'enemy:' + def.id ? ' · 🔒 Chiuso in castità (chiave trattenuta da ' + esc(N) + ')' : '') + '</div>' : '') +
      '</div>' +
      '<div class="chip-row">' +
        (isLast
          ? '<button type="button" class="btn-crimson" id="def-finish">Rialzati e Torna in Gioco →</button>'
          : '<button type="button" class="btn-crimson" id="def-next">' + esc(ph.btn || 'Continua →') + '</button>') +
      '</div>'
    );
    if ($('def-next')) $('def-next').onclick = () => { sfx('hit'); idx += 1; renderPhase(); };
    if ($('def-finish')) $('def-finish').onclick = () => { sfx('click'); closeModal(); if (onDone) onDone(); };
  };
  renderPhase();
}

