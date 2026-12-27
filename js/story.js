/* ==========================================================================
   KHARVEN v2.2 — Modulo 5/8: Cronaca Narrativa, HUD, Hub, Viaggi, Incontri, Sera & Eventi Citta
   ========================================================================== */
'use strict';

// ---------------- RETURN JOURNEY (ESCAPE ON FOOT OR PHYSICAL PRISONER ESCORT) ----------------
function startReturnJourney(cfg) {
  ensureV1State();
  state.activeNode = null;
  state.activeEncounter = null;
  state.returnJourney = {
    mode: cfg.mode || 'flee', // 'flee' | 'escort'
    from: cfg.from || 'Bassifondi',
    stepsLeft: cfg.steps || 2,
    totalSteps: cfg.steps || 2,
    dest: cfg.dest || 'piazza_canali'
  };
  pushFeed({
    kind: 'divider',
    text: (cfg.mode === 'escort' ? '⛓ SCORTA AL GUINZAGLIO · RIENTRO A PIEDI' : cfg.mode === 'bounty_return' ? '📜 TAGLIA COMPLETATA · RIENTRO A PIEDI' : '🏃 FUGA A PIEDI · VIAGGIO DI RITORNO')
  });
  const intro = cfg.mode === 'escort'
    ? 'Stringi bene la corda attorno al collo di **' + (state.escorting ? state.escorting.nome.split(',')[0] : 'la tua preda') + '** e imbocchi i vicoli nebbiosi del ritorno verso la Piazza. Devi percorrere **' + (cfg.steps || 2) + ' tratti a piedi** tenendola al guinzaglio tra gli sguardi di Kharven prima di chiuderla al sicuro nel tuo Covo!'
    : cfg.mode === 'bounty_return'
      ? 'Con il bottino e le prove della taglia ben strette in tasca, lasci alle spalle **' + (cfg.from || 'il covo') + '** e imbocchi i vicoli nebbiosi del ritorno. Devi coprire **' + (cfg.steps || 2) + ' tratti a piedi** prima di rimettere piede in Piazza dei Canali!'
      : 'Riesci a sgusciare fuori dalla prigionia, ma sei ancora lontano dalla Piazza: devi ripercorrere **' + (cfg.steps || 2) + ' tratti a piedi** nei vicoli esattamente nello stato in cui sei ridott{o/a} — senza teletrasporto e col rischio di incontrare chiunque lungo la strada!';
  pushFeed({ kind: cfg.mode === 'flee' ? 'enemy' : 'player', title: 'Rientro da ' + (cfg.from || 'Spedizione'), text: intro });
  autoSave();
  renderHub();
}

function renderReturnJourneyPanel() {
  const rj = state.returnJourney;
  if (!rj) return;
  $('loc-zone').textContent = rj.mode === 'escort' ? 'SCORTA AL GUINZAGLIO' : (rj.mode === 'bounty_return' ? 'RIENTRO DA TAGLIA' : 'FUGA A PIEDI');
  $('loc-title').textContent = 'Rientro da ' + rj.from + ' (' + (rj.totalSteps - rj.stepsLeft + 1) + '/' + rj.totalSteps + ')';
  $('loc-sub').textContent = rj.mode === 'escort'
    ? 'Stai trascinando ' + (state.escorting ? state.escorting.nome : 'una prigioniera') + ' verso la Piazza'
    : (rj.mode === 'bounty_return' ? 'Rientra a piedi verso la Piazza dei Canali' : 'Ripercorri i vicoli nello stato in cui sei — nessun teletrasporto!');
  $('node-choices-lbl').textContent = rj.mode === 'escort' ? 'Scorta Prigioniera' : 'Viaggio di Ritorno';
  $('node-step-badge').textContent = rj.stepsLeft + ' tratti rimasti';

  const grid = $('node-choices-grid');
  grid.innerHTML = '';
  const opts = [
    {
      letter: 'A',
      title: 'Avanza nel tratto successivo verso la Piazza (' + rj.stepsLeft + ' tratti rimasti)',
      sub: rj.mode === 'escort' ? 'Tieni stretto il guinzaglio e attraversa i vicoli' : 'Rischio incontri lungo i vicoli nel tuo stato attuale',
      spicy: rj.mode === 'flee',
      fn: () => stepReturnJourney(false)
    },
    {
      letter: 'B',
      title: 'Procedi cauto rasente i muri nell\'ombra (+25 min, riduce il rischio di incontri)',
      sub: 'Più lento ma più prudente',
      spicy: false,
      fn: () => stepReturnJourney(true)
    }
  ];
  opts.forEach(o => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'node-choice-card' + (o.spicy ? ' is-spicy' : '');
    btn.innerHTML = '<span class="nc-letter">' + o.letter + '</span><span class="nc-body"><span class="nc-title">' + esc(o.title) + '</span><span class="nc-sub">' + esc(o.sub) + '</span></span>';
    btn.onclick = () => { sfx('click'); o.fn(); };
    grid.appendChild(btn);
  });
  renderStoryFeed(true);
}

function stepReturnJourney(cautious) {
  const rj = state.returnJourney;
  if (!rj) return;
  advanceMinutes(cautious ? 35 : 20);
  rj.stepsLeft -= 1;

  // Roll rich random encounter along the return route!
  const vuln = isPlayerNakedOrHalf() || areHandsBound() || !!state.equip.bocca || !!state.equip.castita || !!state.equip.posteriore;
  const encChance = rj.mode === 'escort' ? (cautious ? 0.55 : 0.80) : (vuln ? (cautious ? 0.65 : 0.90) : 0.45);
  if (ENCOUNTERS && Math.random() < encChance) {
    const pool = rj.mode === 'escort' ? ENCOUNTERS.escort_prisoner : (vuln ? ENCOUNTERS.return_vulnerable : (rj.mode === 'bounty_return' && BOUNTIES && BOUNTIES.road_events ? BOUNTIES.road_events.concat(ENCOUNTERS.general_travel) : ENCOUNTERS.general_travel));
    if (pool && pool.length) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      startRandomEncounter(pick);
      return;
    }
  }
  continueAfterReturnStep();
}

function continueAfterReturnStep() {
  const rj = state.returnJourney;
  if (!rj) { renderHub(); return; }
  if (rj.stepsLeft <= 0) {
    const dest = rj.dest || 'piazza_canali';
    const wasEscort = rj.mode === 'escort';
    state.returnJourney = null;
    if (wasEscort && state.escorting) {
      const p = state.escorting;
      state.escorting = null;
      if (!state.prigioniere.some(x => x.id === p.id)) state.prigioniere.push(p);
      addRep(6, 0);
      sfx('win');
      pushFeed({ kind: 'player', title: 'Prigioniera Consegnata al Sicuro!', text: 'Arrivi finalmente nei Bassifondi centrali trascinando **' + p.nome + '** al guinzaglio sotto gli sguardi ammirati della strada: ora è ufficialmente custodita tra le tue Prigioniere!', badges: ['+6 Timore', 'Nuova Prigioniera: ' + p.nome.split(',')[0]] });
    } else {
      pushFeed({ kind: 'story', title: 'Rientro Riuscito', text: 'Finalmente intravedi le lanterne calde della Piazza dei Canali davanti a te: sei riuscito a riportare a casa la pelle lungo tutti i vicoli!' });
    }
    travelTo(dest, true);
    return;
  }
  pushFeed({ kind: 'story', title: 'Lungo i Vicoli del Ritorno', text: 'Superi un altro pontile nebbioso senza che nessuno ti sbarri il passo. Manca sempre meno alla Piazza.' });
  autoSave();
  renderHub();
}

// ---------------- RANDOM ENCOUNTER RENDERER (MULTI-CHOICE IN STORY FEED) ----------------
function startRandomEncounter(enc) {
  if (!enc) return;
  state.activeEncounter = clone(enc);
  const pName = state.escorting ? state.escorting.nome.split(',')[0] : 'la tua preda';
  const txt = resolveGen((enc.testo || '').replace(/\{P\}/g, pName));
  pushFeed({ kind: 'divider', text: '✦ INCONTRO LUNGO IL CAMMINO ✦' });
  pushFeed({ kind: 'sera', title: enc.titolo, tag: 'Evento Casuale', text: txt });
  autoSave();
  renderHub();
}

function renderActiveEncounterPanel() {
  const enc = state.activeEncounter;
  if (!enc) return;
  const pName = state.escorting ? state.escorting.nome.split(',')[0] : 'la tua preda';
  $('node-choices-lbl').textContent = enc.titolo || 'Incontro Casuale';
  $('node-step-badge').textContent = 'Evento';
  const grid = $('node-choices-grid');
  grid.innerHTML = '';
  (enc.scelte || []).forEach((ch, idx) => {
    const missingGold = ch.cond && ch.cond.oro && state.stats.oro < ch.cond.oro;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'node-choice-card is-spicy' + (missingGold ? ' is-locked' : '');
    btn.disabled = !!missingGold;
    btn.innerHTML =
      '<span class="nc-letter">' + (LETTERS[idx] || (idx + 1)) + '</span>' +
      '<span class="nc-body">' +
        '<span class="nc-title">' + esc(resolveGen((ch.titolo || '').replace(/\{P\}/g, pName))) + '</span>' +
        '<span class="nc-sub">' + esc(missingGold ? '🔒 Oro insufficiente (' + ch.cond.oro + ' Oro)' : resolveGen((ch.sub || '').replace(/\{P\}/g, pName))) + '</span>' +
      '</span>';
    btn.onclick = () => { sfx('click'); resolveRandomEncounterChoice(ch); };
    grid.appendChild(btn);
  });
  renderStoryFeed(true);
}

function applyEncounterEff(eff, badges) {
  if (!eff) return;
  if (eff.oro) { state.stats.oro = Math.max(0, state.stats.oro + eff.oro); badges.push((eff.oro > 0 ? '+' : '') + eff.oro + ' Oro'); }
  if (eff.hp) { state.stats.hp = clamp(state.stats.hp + eff.hp, 1, state.stats.hp_max); badges.push((eff.hp > 0 ? '+' : '') + eff.hp + ' HP'); }
  if (eff.mp) { state.stats.mp = clamp(state.stats.mp + eff.mp, 0, state.stats.mp_max); badges.push((eff.mp > 0 ? '+' : '') + eff.mp + ' MP'); }
  if (eff.xp) awardXp(eff.xp, badges);
  if (eff.libido) { state.stats.libido = clamp(state.stats.libido + eff.libido, 0, state.stats.libido_max); badges.push(eff.libido < 0 ? 'Libido Azzerata' : '+' + eff.libido + ' Voglia'); }
  if (eff.dom_sub) { state.stats.dom_sub = clamp(state.stats.dom_sub + eff.dom_sub, -50, 50); badges.push((eff.dom_sub > 0 ? '+' : '') + eff.dom_sub + ' Dom/Sub'); }
  if (eff.timore) { addRep(eff.timore, 0); badges.push((eff.timore > 0 ? '+' : '') + eff.timore + ' Timore'); }
  if (eff.preda) { addRep(0, eff.preda); badges.push((eff.preda > 0 ? '+' : '') + eff.preda + ' Preda'); }
  if (eff.sera_fiducia) { state.sera.fiducia = clamp(state.sera.fiducia + eff.sera_fiducia, 0, 100); badges.push('+' + eff.sera_fiducia + ' Fiducia Sera'); }
  if (eff.sera_dom) { state.sera.dominio = clamp((state.sera.dominio || 25) + eff.sera_dom, 0, 100); badges.push('+' + eff.sera_dom + ' Dominio Sera'); }
  if (eff.item) { addBag(eff.item, 1); badges.push('+1 ' + (CAT_MAP[eff.item] ? CAT_MAP[eff.item].nome : eff.item)); }
  if (eff.items) eff.items.forEach(id => { addBag(id, 1); badges.push('+1 ' + (CAT_MAP[id] ? CAT_MAP[id].nome : id)); });
  if (eff.free_hands && areHandsBound()) {
    const id = state.equip.polsi;
    if (id) { addBag(id, 1); state.equip.polsi = null; badges.push('Mani Liberate!'); }
  }
  if (eff.equip_if_empty && !state.equip[eff.equip_if_empty.slot]) {
    if (isClothesLockedBySera()) addBag(eff.equip_if_empty.id, 1);
    else state.equip[eff.equip_if_empty.slot] = eff.equip_if_empty.id;
    badges.push('Ottenuto: ' + (CAT_MAP[eff.equip_if_empty.id] ? CAT_MAP[eff.equip_if_empty.id].nome : eff.equip_if_empty.id));
  }
  if (eff.strip_clothes) {
    ['torace', 'gambe'].forEach(sl => { if (state.equip[sl]) state.equip[sl] = null; });
    badges.push('Abiti Strappati!');
  }
  if (eff.sera_clothes_lock) { applySeraClothesLock(eff.sera_clothes_lock); badges.push('Sigillo Nudità Sera!'); }
  if (eff.prig_ob && state.escorting) { state.escorting.obbedienza = clamp((state.escorting.obbedienza || 40) + eff.prig_ob, 0, 100); badges.push('+' + eff.prig_ob + '% Obb. Prig.'); }
  if (eff.prig_stress && state.escorting) { state.escorting.stress = clamp((state.escorting.stress || 0) + eff.prig_stress, 0, 100); }
}

function resolveRandomEncounterChoice(ch) {
  const pName = state.escorting ? state.escorting.nome.split(',')[0] : 'la tua preda';
  pushFeed({ kind: 'choice', text: resolveGen((ch.titolo || '').replace(/\{P\}/g, pName)) });
  const badges = [];
  let outTxt = '';
  if (ch.test) {
    let val = 0;
    if (ch.test.stat === 'luck') val = Math.floor(Math.random() * 100);
    else if (ch.test.stat === 'timore_atk') val = Math.round((state.rep.timore || 0) * 0.4 + effStat('atk')) + Math.floor(Math.random() * 7);
    else val = effStat(ch.test.stat) + Math.floor(Math.random() * 6) - (areHandsBound() ? 4 : 0);
    const ok = val >= ch.test.dc;
    outTxt = ok ? ch.esito_ok : ch.esito_fail;
    applyEncounterEff(ok ? ch.eff_ok : ch.eff_fail, badges);
  } else {
    outTxt = ch.esito;
    applyEncounterEff(ch.eff, badges);
  }
  pushFeed({ kind: 'player', title: 'Esito Incontro', text: resolveGen((outTxt || '').replace(/\{P\}/g, pName)), badges });
  state.activeEncounter = null;
  autoSave();
  if (state.pendingNextNode && NODES[state.pendingNextNode]) {
    const nxt = state.pendingNextNode;
    state.pendingNextNode = null;
    enterStoryNode(nxt);
  } else if (state.returnJourney) continueAfterReturnStep();
  else renderHub();
}

// ---------------- HARD CAPTURE ESCAPE ENGINE ----------------
function handleHardEscape(cfg) {
  ensureV1State();
  const badges = [];
  if (cfg.kind === 'force') {
    const roll = Math.round((effStat('atk') + effStat('spd')) / 2) + Math.floor(Math.random() * 8) - (areHandsBound() ? 3 : 0);
    if (roll >= (cfg.dc || 10)) {
      if (cfg.force_equip && CAT_MAP[cfg.force_equip] && !state.equip[CAT_MAP[cfg.force_equip].slot]) {
        state.equip[CAT_MAP[cfg.force_equip].slot] = cfg.force_equip;
        badges.push('Addosso: ' + CAT_MAP[cfg.force_equip].nome);
      }
      if (cfg.force_castita_enemy) {
        const cid = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
        state.equip.castita = cid;
        state.chastityKeyHolder = 'enemy:' + cfg.force_castita_enemy;
        badges.push('Castità Chiusa (Chiave al Nemico)');
      }
      state.stats.hp = Math.max(25, Math.round(state.stats.hp_max * 0.40));
      state.stats.libido = 0;
      addRep(2, 4);
      pushFeed({ kind: 'player', title: 'Fuga Riuscita!', text: 'Con uno sforzo feroce fai saltare la serratura arrugginita e sgusci fuori dalla cella nel buio — ma sei ancora lontano da casa e dovrai fare tutto il percorso di ritorno a piedi così come sei!', badges });
      startReturnJourney({ mode: 'flee', from: cfg.from, steps: cfg.steps || 2, dest: cfg.dest || 'piazza_canali' });
    } else {
      state.stats.hp = Math.max(10, state.stats.hp - 12);
      state.stats.libido = clamp(state.stats.libido + 20, 0, state.stats.libido_max);
      addRep(0, 5);
      pushFeed({ kind: 'enemy', title: 'Tentativo di Fuga Fallito!', text: 'Il ferro scricchiola troppo forte: uno dei tuoi carcerieri sente il rumore, spalanca la porta ridendo cattivo e ti punisce con schiaffi e palpate umilianti prima di richiuderti dentro (-12 HP, +20 Voglia)! Riprova o implora Sera!', badges: ['-12 HP', '+20 Voglia', '+5 Preda'] });
      autoSave();
      renderHub();
    }
    return;
  }

  // Kind === 'sera'
  if (!state.sera.sveglia) {
    toast('Non hai ancora risvegliato Sera nella Stanza 3! Devi forzare la fuga da solo!');
    return;
  }
  const mood = state.sera.mood || 'Giocosa';
  if (mood === 'Sadica' && Math.random() < 0.42) {
    state.stats.libido = clamp(state.stats.libido + 25, 0, state.stats.libido_max);
    state.stats.dom_sub = clamp(state.stats.dom_sub - 5, -50, 50);
    addRep(0, 4);
    state.sera.mood = 'Giocosa'; // next attempt works so player never soft-locks!
    pushFeed({ kind: 'sera', title: 'Sera si Rifiuta (Mood Sadica!)', text: '**Sera** compare seduta sulle sbarre della cella ridendo crudele mentre dondola i piedi nudi: «Liberarti subito? Ma se stai così bene legato lì dentro! Prima lasciami guardare quanto soffri per altri dieci minuti… poi riprovaci a chiedermelo per favore!» (+25 Voglia, ora il suo Mood è cambiato).', badges: ['Sera rifiuta!', '+25 Voglia', '-5 Dom'] });
    autoSave();
    renderHub();
    return;
  }

  // Sera frees you, but demands a price / clothes seal if Giocosa/Sadica!
  if (cfg.force_equip && CAT_MAP[cfg.force_equip] && !state.equip[CAT_MAP[cfg.force_equip].slot]) {
    state.equip[CAT_MAP[cfg.force_equip].slot] = cfg.force_equip;
    badges.push('Rimasto addosso: ' + CAT_MAP[cfg.force_equip].nome);
  }
  if (cfg.force_castita_enemy) {
    const cid = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
    state.equip.castita = cid;
    state.chastityKeyHolder = 'enemy:' + cfg.force_castita_enemy;
    badges.push('Castità Chiusa');
  }
  let priceTxt = '';
  if (isPlayerNakedOrHalf() && (mood === 'Giocosa' || mood === 'Sadica')) {
    applySeraClothesLock('challenge');
    priceTxt = ' «Però come prezzo per il salvataggio, niente vestiti finché non arrivi a casa — voglio vedere la faccia di chi ti incontra!» (Sigillo di Nudità attivo!).';
    badges.push('Sigillo Nudità Sera!');
  } else {
    state.stats.dom_sub = clamp(state.stats.dom_sub - 4, -50, 50);
    priceTxt = ' Prima di aprire la porta pretende un bacio lungo e sottomesso tra le sbarre, poi scioglie il catenaccio in un lampo cremisi.';
  }
  state.stats.hp = Math.max(25, Math.round(state.stats.hp_max * 0.45));
  state.stats.libido = 0;
  addRep(0, 4);
  pushFeed({ kind: 'sera', title: 'Sera Apre la Cella — A un Prezzo!', text: '**Sera** scivola attraverso le sbarre ridacchiando del tuo stato.' + priceTxt + ' Ora però devi attraversare a piedi i vicoli del ritorno!', badges });
  startReturnJourney({ mode: 'flee', from: cfg.from, steps: cfg.steps || 2, dest: cfg.dest || 'piazza_canali' });
}



// ---------------- V1.1 NARRATIVE PROSE ENGINE & ANTI-REPETITION ----------------
function resolveGen(txt, genere) {
  if (!txt) return '';
  const g = genere || (state ? state.genere : 'uomo');
  return adaptNpcText(String(txt).replace(/\{([^{}\/]+)\/([^{}\/]+)\}/g, (_, m, f) => (g === 'donna' ? f : m)));
}

function fmtProse(raw, genere) {
  const clean = resolveGen(raw, genere);
  const paras = clean.split(/\n+/).map(s => s.trim()).filter(Boolean);
  return paras.map(p => {
    let h = esc(p)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/«([^»]+)»/g, '<span class="dlg-q">«$1»</span>');
    return '<p>' + h + '</p>';
  }).join('');
}

function pickFreshScene(pool, key, vars, genere) {
  if (!Array.isArray(pool) || !pool.length) return '';
  ensureV1State();
  const used = state.usedScenes[key] || (state.usedScenes[key] = []);
  let cands = pool.filter((_, idx) => !used.includes(idx));
  if (!cands.length) {
    state.usedScenes[key] = [];
    cands = pool.slice();
  }
  const chosen = cands[Math.floor(Math.random() * cands.length)];
  const origIdx = pool.indexOf(chosen);
  if (origIdx >= 0) state.usedScenes[key].push(origIdx);
  let out = chosen;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), v);
    }
  }
  return resolveGen(out, genere);
}

function pushFeed(entry) {
  ensureV1State();
  state.storyFeed.push(entry);
  if (state.storyFeed.length > 48) state.storyFeed.shift();
  renderStoryFeed(true);
}

function badgeCls(lbl) {
  const s = String(lbl || '');
  if (/^\+|Vittoria|Sbloccata|Sbloccato|Riposo|Recuperato|Attiva|Permanente|LIVELLO/i.test(s) && !/Libido|Voglia|Stress/i.test(s)) return 'pos';
  if (/^-|Sconfitta|Perso|Bloccata|Chiuso/i.test(s) && !/Dom/i.test(s)) return 'neg';
  if (/Libido|Voglia|Culmine|Sera|Castità/i.test(s)) return 'lib';
  return '';
}

function normTitle(t) {
  return String(t || '').toLowerCase().replace(/[«»"'“”]/g, '').replace(/\s+/g, ' ').trim();
}

function feedNpc(e) {
  const t = String(e.title || '');
  if (e.npc) return e.npc;
  if (/Ottavi[ao]/i.test(t)) return 'ottavia';
  if (/Vesper[ao]/i.test(t)) return 'vespera';
  return null;
}

function scrollCombatToLatest() {
  if (!state || !state.combat) return;
  const el = $('story-feed');
  if (!el) return;
  const cards = el.querySelectorAll('.chron-card');
  const latest = cards.length ? cards[cards.length - 1] : null;
  if (!latest) return;
  const containers = window.innerWidth <= 860 ? [$('story-col'), el, $('hub-stage')] : [el, $('story-col')];
  for (const c of containers) {
    if (!c) continue;
    const cs = getComputedStyle(c);
    if (!/(auto|scroll)/.test(cs.overflowY) || c.scrollHeight <= c.clientHeight + 1) continue;
    const cr = c.getBoundingClientRect();
    const lr = latest.getBoundingClientRect();
    if (lr.height <= c.clientHeight - 12) {
      c.scrollTo({ top: c.scrollHeight, behavior: 'instant' });
    } else {
      c.scrollTo({ top: c.scrollTop + lr.top - cr.top - 6, behavior: 'instant' });
    }
    break;
  }
}

function placeLocationHero() {
  const hero = $('loc-hero'), col = $('story-col'), el = $('story-feed');
  if (!hero || !col || !el) return;
  const current = el.querySelector('[data-current-scene]');
  if (window.innerWidth <= 860 && state && !state.combat && current && !document.body.classList.contains('kharven-v3')) {
    el.insertBefore(hero, current);
  } else if (hero.parentNode !== col) {
    col.insertBefore(hero, col.firstChild);
  }
}
window.addEventListener('resize', placeLocationHero);

function renderStoryFeed(scrollBottom) {
  const el = $('story-feed');
  if (!el || !state) return;
  ensureV1State();
  const hero = $('loc-hero');
  const storyCol = $('story-col');
  if (hero && storyCol && hero.parentNode !== storyCol) storyCol.insertBefore(hero, storyCol.firstChild);
  let lastScene = -1;
  state.storyFeed.forEach((entry, idx) => { if (entry.sceneStart && entry.kind !== 'divider') lastScene = idx; });
  // The first card of a scene is the first consecutive scene entry.
  if (lastScene >= 0) {
    while (lastScene > 0 && state.storyFeed[lastScene - 1].sceneStart && state.storyFeed[lastScene - 1].kind !== 'divider') lastScene--;
  }
  el.innerHTML = state.storyFeed.map((e, i, arr) => {
    if (e.kind === 'divider') {
      const next = arr[i + 1];
      const text = String(e.text || '');
      if (next && next.title) {
        const nt = normTitle(next.title);
        const nd = normTitle(text);
        if (nd === nt || nd.startsWith(nt + ' · ')) return '';
      }
      return '<div class="chron-divider">' + esc(e.text) + '</div>';
    }
    if (e.kind === 'choice') return '<div class="chron-choice">▸ ' + esc(e.text) + '</div>';
    const kCls = e.kind === 'enemy' ? 'k-enemy' : e.kind === 'player' ? 'k-player' : e.kind === 'sera' ? 'k-sera' : e.kind === 'flashback' ? 'k-flashback' : 'k-story';
    const tag = e.tag && normTitle(e.tag) !== normTitle(e.title) ? e.tag : '';
    const npc = feedNpc(e);
    const portrait = npc && window.KharvenMedia ? window.KharvenMedia.npc(npc) : '';
    const prev = arr[i - 1];
    const followsLocationDivider = prev && prev.kind === 'divider' && e.title &&
      (normTitle(prev.text) === normTitle(e.title) || normTitle(prev.text).startsWith(normTitle(e.title) + ' · '));
    const duplicateHeading = e.title && (followsLocationDivider || (e.sceneStart && prev && prev.kind === 'divider'));
    const headHtml = duplicateHeading
      ? (portrait ? '<div class="chron-head"><span class="chron-head-title">' + portrait + '</span></div>' : '')
      : e.title ? '<div class="chron-head"><span class="chron-head-title">' + portrait + esc(adaptNpcText(e.title)) + '</span>' + (tag ? '<span class="pill-muted">' + esc(tag) + '</span>' : '') + '</div>' : '';
    const badgesHtml = (e.badges && e.badges.length)
      ? '<div class="chron-badges">' + e.badges.map(b => '<span class="cbadge ' + badgeCls(b) + '">' + esc(b) + '</span>').join('') + '</div>'
      : '';
    let text = String(e.text || '');
    text = text.replace(/Clicca a destra per[^.!]*[.!]?/gi, 'Premi «Prosegui alla Scena di Vittoria» per continuare.')
               .replace(/Prosegui (?:dal pannello a destra|a destra) per la scena post-scontro\./gi, 'Premi «Prosegui alla Scena di Vittoria» per continuare.');
    return '<article class="chron-card ' + kCls + '"' + (i === lastScene ? ' data-current-scene="1"' : '') + '>' + headHtml + '<div class="chron-prose">' + fmtProse(text, e.genere) + '</div>' + badgesHtml + '</article>';
  }).join('');
  placeLocationHero();
  if (scrollBottom !== false) {
    requestAnimationFrame(() => {
      if (!state) return;
      if (state.combat) {
        scrollCombatToLatest();
        return;
      }
      if (window.innerWidth <= 860) {
        const stg = $('hub-stage');
        if (stg) {
          const feed = state.storyFeed || [];
          const last = feed[feed.length - 1];
          if (last && last.sceneStart) {
            const h = $('loc-hero');
            if (h && h.parentNode === el) {
              const top = h.getBoundingClientRect().top - stg.getBoundingClientRect().top + stg.scrollTop;
              stg.scrollTo({ top: Math.max(0, top - 8), behavior: 'instant' });
            } else {
              stg.scrollTo({ top: 0, behavior: 'instant' });
            }
            return;
          }
          const cards = el.querySelectorAll('.chron-card, .chron-divider');
          const latest = cards.length ? cards[cards.length - 1] : null;
          if (latest) {
            const cardTop = latest.getBoundingClientRect().top - stg.getBoundingClientRect().top + stg.scrollTop;
            stg.scrollTop = Math.max(0, cardTop - 10);
          }
        }
      } else {
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}

// ---------------- WORN ITEMS STRIP RIGHT UNDER STAT BARS ----------------
function renderWornStrip() {
  const strip = $('worn-strip');
  if (!strip || !state) return;
  const eq = state.equip || {};
  const chips = [];

  const ICONS_BY_SLOT = {
    viso: '👁', bocca: '🤐', collo: '⚙', polsi: '⛓', caviglie: '⛓',
    seni: '🎀', castita: '🔒', giochi: '💉', posteriore: '🔌'
  };
  const WATCH_SLOTS = ['castita', 'posteriore', 'giochi', 'seni', 'bocca', 'viso', 'polsi', 'caviglie', 'collo'];

  const aSet = activeSetOn(state);
  if (aSet) {
    chips.push({ slot: 'torace', ico: '★', label: aSet.def.nome, cls: 'is-set' });
  }
  if (eq.castita && (state.chastityDays || 0) > 0) {
    chips.push({ slot: 'castita', ico: '🔒', label: 'Castità: ' + state.chastityDays + 'g', cls: 'is-bound' });
  }
  if (hasAnyDamagedWorn()) {
    chips.push({ slot: 'torace', ico: '⚠', label: 'Abiti Strappati', cls: 'is-bound' });
  }
  const freshPCount = Object.keys(state.piercings || {}).filter(pid => isPiercingFresh(state, pid)).length;
  if (freshPCount > 0) {
    chips.push({ slot: 'piercing', ico: '💎', label: freshPCount + ' Piercing Freschi', cls: 'is-bound' });
  }
  if (state.stats && state.stats.ene < 30) {
    chips.push({ slot: 'ene', ico: '💤', label: state.stats.ene < 10 ? 'Collasso!' : 'Esausto (' + state.stats.ene + '%)', cls: 'is-bound' });
  }
  if (state.escorting) {
    chips.push({ slot: 'escort', ico: '⛓', label: 'Al guinzaglio: ' + state.escorting.nome.split(',')[0], cls: 'escort-chip' });
  }
  if (isClothesLockedBySera()) {
    const lk = state.sera.clothesLock;
    chips.push({ slot: 'seal', ico: '✦', label: 'Sigillo Nudità (' + (lk.mode === 'challenge' ? lk.movesLeft + ' tappe' : 'a tempo') + ')', cls: 'is-bound' });
  }
  if (!eq.torace && !eq.gambe) {
    chips.push({ slot: 'torace', ico: '🔥', label: 'Nudo / Esposto', cls: 'is-exposed' });
  } else if (!eq.torace || !eq.gambe) {
    chips.push({ slot: 'torace', ico: '🔥', label: 'Seminudo', cls: 'is-exposed' });
  }

  for (const sl of WATCH_SLOTS) {
    const id = eq[sl];
    if (!id) continue;
    const it = CAT_MAP[id];
    if (!it) continue;
    const isBound = (sl === 'polsi' && areHandsBound()) || (sl === 'castita' && !!state.chastityKeyHolder) || sl === 'bocca' || sl === 'caviglie';
    const isToy = sl === 'posteriore' || sl === 'giochi' || sl === 'seni' || sl === 'castita';
    const shortName = it.nome.split('(')[0].trim();
    chips.push({
      slot: sl,
      ico: ICONS_BY_SLOT[sl] || '✦',
      label: shortName + (sl === 'castita' && state.chastityKeyHolder ? ' [Bloccata]' : ''),
      cls: isBound ? 'is-bound' : (isToy ? 'is-toy' : '')
    });
  }

  if (!chips.length) {
    strip.classList.add('hidden');
    strip.innerHTML = '';
    return;
  }
  strip.classList.remove('hidden');
  strip.innerHTML = chips.map(c =>
    '<button type="button" class="worn-chip ' + c.cls + '" data-worn-slot="' + c.slot + '" title="Tocca per gestire questo slot">' + c.ico + ' ' + esc(c.label) + '</button>'
  ).join('');
  strip.querySelectorAll('[data-worn-slot]').forEach(b => {
    b.onclick = () => {
      sfx('click');
      const sl = b.dataset.wornSlot;
      if (sl === 'ene') { openStatModal('ene'); return; }
      if ((sl === 'castita' && state.chastityKeyHolder) || (sl === 'polsi' && areHandsBound())) {
        openAskHelpModal(sl);
      } else {
        const def = SLOTS_DEF.find(s => s.key === sl);
        if (def) equipTab = def.tab;
        openEquipModal('pg', null);
      }
    };
  });
}

function setEvent(title, text, badges, isFlashback) {
  const isSera = /Sera|Fata/i.test(title || '');
  pushFeed({ kind: isFlashback ? 'flashback' : (isSera ? 'sera' : 'story'), title: title, text: text, badges: badges || [] });
  renderHub();
}

// ---------------- HUD & HUB RENDERING ----------------
function renderHud() {
  if (!state) return;
  const s = state.stats;
  $('hud-name').textContent = state.nome;
  $('hud-cls').textContent = state.classe_nome + ' · Lv.' + s.lv;
  if ($('hud-lv-mob')) $('hud-lv-mob').textContent = 'Lv.' + s.lv;
  if ($('pg-avatar-init')) $('pg-avatar-init').textContent = (state.nome || 'V').charAt(0).toUpperCase();
  if (window.__khPgAvatarKey !== state.genere && window.KharvenMedia && state.genere) { window.__khPgAvatarKey = state.genere; window.KharvenMedia.resolveAny(['assets/pg/pg_' + state.genere, 'assets/pg/' + state.genere]).then(u => { const im = $('pg-avatar-img'); if (u && im) { im.src = u; im.hidden = false; const fb = $('pg-avatar-init'); if (fb) fb.hidden = true; } }); }
  $('hud-time').textContent = formatClock() + ' · ' + weatherHudBadge();
  const h = STORY.hubs[state.hub];
  $('hud-place').textContent = adaptNpcText(h ? h.nome : state.hub);

  $('st-hp').textContent = s.hp + '/' + s.hp_max;
  $('bar-hp').style.width = clamp((s.hp / s.hp_max) * 100, 0, 100) + '%';
  $('st-mp').textContent = s.mp + '/' + s.mp_max;
  $('bar-mp').style.width = clamp((s.mp / s.mp_max) * 100, 0, 100) + '%';
  $('st-lib').textContent = s.libido + '/' + s.libido_max;
  $('bar-lib').style.width = clamp((s.libido / s.libido_max) * 100, 0, 100) + '%';
  const eneVal = typeof s.ene === 'number' ? s.ene : 100;
  if ($('st-ene')) $('st-ene').textContent = eneVal + '%';
  if ($('bar-ene')) {
    $('bar-ene').style.width = clamp(eneVal, 0, 100) + '%';
    $('bar-ene').className = 'b-ene ' + energyTier(eneVal).cls;
  }
  const ep = effStat('ep');
  $('st-ep').textContent = String(ep);
  $('bar-ep').style.width = clamp(ep * 4, 0, 100) + '%';
  $('st-ds').textContent = (s.dom_sub > 0 ? '+' : '') + s.dom_sub;
  $('bar-ds').style.width = clamp(50 + s.dom_sub, 0, 100) + '%';
  $('st-oro').textContent = String(s.oro);
  $('dock-prig-n').textContent = String(state.prigioniere.length);
  if ($('btn-skills-pill')) {
    const pa = (state.skills && state.skills.pa) || 0;
    $('btn-skills-pill').textContent = '⚡ PA ' + pa;
    $('btn-skills-pill').classList.toggle('has-pa', pa > 0);
  }
  if ($('btn-rep-pill')) $('btn-rep-pill').textContent = '⚔ ' + (state.rep ? state.rep.timore : 0) + ' · 🔥 ' + (state.rep ? state.rep.preda : 0);

  if (state.sera.sveglia) {
    const fd = getSeraFormDef();
    const szLbl = state.sera.forma === 'umana' ? fd.bigLabel : fd.smallLabel;
    $('sera-state').textContent = fd.ico + ' ' + szLbl + ' · ' + (state.sera.mood || 'Giocosa') + ' · Fiducia ' + state.sera.fiducia;
    $('sera-buff').textContent = (window.innerWidth <= 860 ? 'Scheda ▸' : 'Tocca per Scheda Demoniaca & Richiama ▸');
    const seraKey = fd.genere === 'uomo' ? 'incubus' : (fd.genere === 'futa' ? 'futa' : 'succubus');
    const seraComb = seraKey + '_' + (state.sera.forma || 'piccola');
    if (window.__khSeraIconKey !== seraComb && window.KharvenMedia) { window.__khSeraIconKey = seraComb; window.KharvenMedia.resolveAny(['assets/sera/' + seraComb].concat(seraKey === 'succubus' ? ['assets/sera/sera_' + (state.sera.forma === 'umana' ? 'umana' : 'piccola'), 'assets/sera/sera_umana'] : [])).then(u => { const im = $('sera-bar-img'), em = $('sera-bar-emoji'); if (u && im) { im.src = u; im.hidden = false; if (em) em.hidden = true; } }); }
  } else {
    $('sera-state').textContent = 'Dormiente nel Marchio';
    $('sera-buff').textContent = 'Tocca il Marchio nella Stanza 3 per risvegliare Sera';
  }
  if ($('mhm-name')) $('mhm-name').textContent = state.nome;
  if ($('mhm-lv')) {
    const paM = (state.skills && state.skills.pa) || 0;
    $('mhm-lv').textContent = 'Lv.' + s.lv + (paM > 0 ? ' · ⚡' + paM : '');
  }
  if ($('mhm-time')) $('mhm-time').textContent = formatClock() + ' ' + (isNightTime() ? currentWeatherObj().ico : (currentWeatherObj().dayIco || currentWeatherObj().ico));
  if ($('mhm-hp')) $('mhm-hp').textContent = s.hp + '/' + s.hp_max;
  if ($('mhm-lib')) $('mhm-lib').textContent = s.libido + '%';
  if ($('mhm-ene')) $('mhm-ene').textContent = (typeof s.ene === 'number' ? s.ene : 100) + '%';
  if ($('mhm-oro')) $('mhm-oro').textContent = String(s.oro);
  renderWornStrip();
}

function hubDesc(h) {
  if (!h) return '';
  if (isNightTime() && h.descrizione_notte) return h.descrizione_notte;
  if (!isNightTime() && h.descrizione_giorno) return h.descrizione_giorno;
  return h.descrizione || '';
}

function checkCond(c) {
  if (!c) return true;
  if (c.vieta_flag && hasFlag(c.vieta_flag)) return false;
  if (c.richiede_flag && !hasFlag(c.richiede_flag)) return false;
  if (c.richiede_flag_any && !c.richiede_flag_any.some(f => hasFlag(f))) return false;
  if (c.solo_notte && !isNightTime()) return false;
  if (c.solo_giorno && isNightTime()) return false;
  return true;
}


// ---------------- V1.2 BOOK-LENGTH NARRATIVE NODE & MULTI-STEP ROUTE ENGINE ----------------
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function pickGenderText(obj, baseKey) {
  if (!obj) return '';
  const g = state ? state.genere : 'uomo';
  const gKey = g === 'donna' ? baseKey + '_donna' : baseKey + '_uomo';
  const raw = obj[gKey] != null ? obj[gKey] : (obj[baseKey] || '');
  return resolveGen(raw, g);
}

function checkNodeCond(c) {
  if (!c) return true;
  if (c.vieta_flag && hasFlag(c.vieta_flag)) return false;
  if (c.richiede_flag && !hasFlag(c.richiede_flag)) return false;
  if (typeof c.richiede_oro === 'number' && state.stats.oro < c.richiede_oro) return false;
  return true;
}

function enterStoryNode(nodeId) {
  const nd = NODES[nodeId];
  if (!nd) {
    state.activeNode = null;
    renderHub();
    return;
  }
  state.activeNode = nodeId;
  advanceMinutes(10);
  spendEnergy(4, false);
  pushFeed({ kind: 'divider', sceneStart: true, text: (nd.luogo || 'Kharven') + ' · ' + (nd.tratto || 'Scena') });
  pushFeed({
    kind: /CATTURAT/i.test(nd.tratto || '') ? 'enemy' : (/TRIONFO|Flashback/i.test(nd.tratto || '') ? 'flashback' : 'story'),
    sceneStart: true,
    title: nd.tratto || nd.luogo,
    tag: nd.luogo,
    text: pickGenderText(nd, 'testo')
  });
  autoSave();
  renderHub();
}

function renderActiveNode() {
  const nd = NODES[state.activeNode];
  if (!nd) { state.activeNode = null; renderHub(); return; }
  const matchingHub = Object.values(STORY.hubs).find(h => normTitle(h.nome) === normTitle(nd.luogo));
  if (matchingHub) {
    window.KharvenMedia.applyLocationBg($('loc-hero'), matchingHub.id, isNightTime(), nd.bg || 'assets/intro_bg.jpg');
  } else {
    window.KharvenMedia.applyBg($('loc-hero'), nd.bg || 'assets/intro_bg.jpg');
  }
  $('loc-zone').textContent = nd.luogo || 'KHARVEN';
  $('loc-title').textContent = nd.tratto || nd.luogo;
  $('loc-sub').textContent = 'Capitolo I · Percorso Narrativo';
  $('node-choices-lbl').textContent = 'Scegli come agire';
  $('node-step-badge').textContent = 'Storia';
  if ($('mobile-action-lbl')) $('mobile-action-lbl').textContent = 'Scelte · ' + (nd.tratto || 'Storia');

  const grid = $('node-choices-grid');
  grid.innerHTML = '';
  let visible = (nd.scelte || []).filter(ch => checkNodeCond(ch.condizioni));
  // Inject Sub-Coherent Post-Victory choices on victory nodes when won as SUB (or by Pleasure)!
  if (state.lastCombatWonAsSub && /_vittoria$/.test(state.activeNode || '') && visible.length) {
    const refEff = clone((visible[visible.length - 1] && visible[visible.length - 1].effetti) || {});
    delete refEff.cattura; delete refEff.escort_return;
    const subRetHub = visible[visible.length - 1].return_hub || null;
    const subNextNode = visible[visible.length - 1].next_node || null;
    const subChoice1 = {
      id: 'sub_win_slip',
      titolo: '🔥 [Finale SUB] Sfrutta il loro crollo post-orgasmo: ruba bottino & prove e fila via!',
      sub: 'Nessuna posa da padrone: li lasci tremanti e svuotati mentre incassi tutte le ricompense della vittoria',
      esito: 'Mentre i tuoi avversari giacciono stesi, fradici di sudore e completamente svuotati dall\'orgasmo che hai appena strappato loro, ti pulisci lentamente le labbra con un sorriso silenzioso. Raccogli indisturbat{o/a} monete, prove e tutto ciò che ti serve prima che riescano perfino a rimettersi in piedi!',
      effetti: Object.assign({}, refEff, { dom_sub: -3 }),
      return_hub: subRetHub,
      next_node: subNextNode
    };
    const subChoice2 = {
      id: 'sub_win_milk',
      titolo: '💦 [Finale SUB] Resta in ginocchio a svuotarli un\'altra volta per strappare +30 Oro extra!',
      sub: '+30 Oro extra · -5 Dom · Allena Servizio/Edging · Incassa tutte le ricompense',
      esito: 'Invece di scappare subito, resti tra le loro gambe approfittando della loro mente annebbiata dal piacere: li mungi con bocca e mani finché non esplodono una seconda volta lanciandoti altre **30 monete d\'oro** pur di tenerti ancora un minuto, prima di crollare svenuti sul posto!',
      effetti: Object.assign({}, refEff, { oro: (refEff.oro || 0) + 30, dom_sub: -5, libido: 20, preda: 4, sub_train_bonus: true }),
      return_hub: subRetHub,
      next_node: subNextNode
    };
    visible = [subChoice1, subChoice2].concat(visible);
  }
  visible.forEach((ch, idx) => {
    const needsTool = ch.condizioni && ch.condizioni.richiede_cattura_tool;
    const toolAvail = needsTool ? getAvailableCaptureTool() : true;
    const locked = needsTool && !toolAvail;
    const btn = document.createElement('button');
    btn.type = 'button';
    const isSpicy = /domina|cattura|anale|bocca|subisci|perquisizione|catturato|lega/i.test(ch.id + ' ' + ch.titolo);
    btn.className = 'node-choice-card' + (isSpicy ? ' is-spicy' : '') + (locked ? ' is-locked' : '');
    btn.disabled = !!locked;
    const subTxt = locked
      ? '🔒 Serve una Corda da Cattura / Collare / Manette in Borsa! (Comprala alla Bottega)'
      : (needsTool && toolAvail ? '⛓ Userà: ' + toolAvail.nome + ' · ' + resolveGen(ch.sub || '') : resolveGen(ch.sub || ''));
    btn.innerHTML =
      '<span class="nc-letter">' + (LETTERS[idx] || (idx + 1)) + '</span>' +
      '<span class="nc-body">' +
        '<span class="nc-title">' + esc(resolveGen(ch.titolo)) + '</span>' +
        (subTxt ? '<span class="nc-sub">' + esc(subTxt) + '</span>' : '') +
      '</span>';
    btn.onclick = () => { if (!locked) { sfx('click'); handleNodeChoice(ch); } };
    grid.appendChild(btn);
  });
  renderStoryFeed(true);
}

function handleNodeChoice(ch) {
  pushFeed({ kind: 'choice', text: resolveGen(ch.titolo) });
  const eff = ch.effetti || {};
  const badges = [];
  if (eff.oro) { state.stats.oro = Math.max(0, state.stats.oro + eff.oro); badges.push((eff.oro > 0 ? '+' : '') + eff.oro + ' Oro'); }
  if (eff.xp) awardXp(eff.xp, badges);
  if (eff.hp) { state.stats.hp = clamp(state.stats.hp + eff.hp, 1, state.stats.hp_max); badges.push((eff.hp > 0 ? '+' : '') + eff.hp + ' HP'); }
  if (eff.hp_pct) { state.stats.hp = Math.max(20, Math.round(state.stats.hp_max * (eff.hp_pct / 100))); badges.push('HP ' + eff.hp_pct + '%'); }
  if (eff.libido) { state.stats.libido = clamp(state.stats.libido + eff.libido, 0, state.stats.libido_max); badges.push(eff.libido < 0 ? 'Voglia Azzerata' : '+' + eff.libido + ' Voglia'); }
  if (eff.dom_sub) { state.stats.dom_sub = clamp(state.stats.dom_sub + eff.dom_sub, -50, 50); badges.push((eff.dom_sub > 0 ? '+' : '') + eff.dom_sub + ' Dom/Sub'); }
  if (eff.ep_perm) { state.stats.ep += eff.ep_perm; badges.push('+' + eff.ep_perm + ' EP Permanente'); }
  if (eff.item) { addBag(eff.item, 1); badges.push('+1 ' + (CAT_MAP[eff.item] ? CAT_MAP[eff.item].nome : eff.item)); }
  if (eff.mossa && !state.mosse.includes(eff.mossa)) { state.mosse.push(eff.mossa); badges.push('Mossa: ' + (STORY.mosse_sbloccabili[eff.mossa] ? STORY.mosse_sbloccabili[eff.mossa].nome : eff.mossa)); }
  if (eff.reliquia) { unlockColl('reliquie', eff.reliquia); badges.push('Reliquia Sbloccata!'); }
  if (eff.trofeo) { unlockColl('trofei', eff.trofeo); badges.push('Trofeo Sbloccato!'); }
  if (eff.galleria) { unlockColl('galleria', eff.galleria); badges.push('Galleria Sbloccata!'); }
  if (eff.flag) {
    if (Array.isArray(eff.flag)) eff.flag.forEach(addFlag);
    else addFlag(eff.flag);
  }
  if (eff.hard_escape) {
    handleHardEscape(eff.hard_escape);
    return;
  }
  if (eff.timore) { addRep(eff.timore, 0); badges.push('+' + eff.timore + ' Timore'); }
  if (eff.preda) { addRep(0, eff.preda); badges.push('+' + eff.preda + ' Preda'); }
  if (eff.sub_train_bonus) { awardPgSubTrain('servizio', 35, badges); awardPgSubTrain('edging', 25, badges); }
  if (eff.cattura && !state.prigioniere.some(p => p.id === eff.cattura.id)) {
    const p = clone(eff.cattura);
    p.equip = emptyEquip();
    p.mansione = 'covo';
    const usedTool = consumeCaptureToolForPrisoner(p);
    if (usedTool) badges.push('Applicato: ' + usedTool.nome);
    if (eff.escort_return) {
      state.escorting = p;
      badges.push('Al guinzaglio: ' + p.nome.split(',')[0] + ' (Portala in Piazza!)');
    } else {
      state.prigioniere.push(p);
      badges.push('Catturat' + (p.genere === 'uomo' ? 'o' : 'a') + ': ' + p.nome.split(',')[0]);
    }
    addLog('Catturat' + (p.genere === 'uomo' ? 'o' : 'a') + ': ' + p.nome + '!');
  }
  if (eff.force_equip && CAT_MAP[eff.force_equip]) {
    const it = CAT_MAP[eff.force_equip];
    if (state.equip[it.slot]) addBag(state.equip[it.slot], 1);
    state.equip[it.slot] = it.id;
    badges.push('Chiuso addosso: ' + it.nome);
  }
  if (eff.force_castita_enemy) {
    const cid = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
    if (state.equip.castita) addBag(state.equip.castita, 1);
    state.equip.castita = cid;
    state.chastityKeyHolder = 'enemy:' + eff.force_castita_enemy;
    badges.push('Chiuso in ' + CAT_MAP[cid].nome + ' (Chiave al Nemico!)');
  }

  const esitoTxt = pickGenderText(ch, 'esito');
  if (esitoTxt) {
    pushFeed({ kind: 'player', title: 'Esito', text: esitoTxt, badges });
    addLog(resolveGen(ch.titolo));
  }

  if (eff.avvia_scontro) {
    state.activeNode = null;
    startCombat(eff.avvia_scontro, eff.bonus_scontro || null);
    return;
  }
  if (ch.next_node && NODES[ch.next_node]) {
    if (eff.bounty_road_roll && BOUNTIES && BOUNTIES.road_events && BOUNTIES.road_events.length && Math.random() < 0.72) {
      state.pendingNextNode = ch.next_node;
      const pickEv = BOUNTIES.road_events[Math.floor(Math.random() * BOUNTIES.road_events.length)];
      startRandomEncounter(pickEv);
      return;
    }
    enterStoryNode(ch.next_node);
    return;
  }
  if (eff.escort_return && state.escorting) {
    startReturnJourney({ mode: 'escort', from: eff.escort_return.from, steps: eff.escort_return.steps || 2, dest: eff.escort_return.dest || 'piazza_canali' });
    return;
  }
  if (eff.walk_return) {
    startReturnJourney({ mode: 'bounty_return', from: eff.walk_return.from, steps: eff.walk_return.steps || 2, dest: eff.walk_return.dest || 'piazza_canali' });
    return;
  }
  if (ch.return_hub) {
    state.activeNode = null;
    travelTo(ch.return_hub);
    return;
  }
  state.activeNode = null;
  autoSave();
  renderHub();
}

function dedupeLocationHeadings() {
  const zone = $('loc-zone'), title = $('loc-title'), sub = $('loc-sub');
  if (!zone || !title || !sub) return;
  if (normTitle(zone.textContent) === normTitle(title.textContent)) zone.textContent = '';
  if (normTitle(sub.textContent) === normTitle(title.textContent) || (sub.textContent && normTitle(sub.textContent) === normTitle(zone.textContent))) sub.textContent = '';
  zone.style.display = zone.textContent ? '' : 'none';
  sub.style.display = sub.textContent ? '' : 'none';
}

function renderHub() {
  try { return renderHubInner(); }
  finally { dedupeLocationHeadings(); placeLocationHero(); }
}

function renderHubInner() {
  renderHud();
  const h = STORY.hubs[state.hub];
  if (h) {
    const locFallback = h.bg || 'assets/intro_bg.jpg';
    if (window.KharvenMedia) window.KharvenMedia.applyLocationBg($('loc-hero'), h.id === 'covo_sotterraneo' ? (state.covo && state.covo.tier || 'sotterraneo') : h.id, isNightTime(), locFallback);
    $('loc-zone').textContent = h.zona;
    $('loc-title').textContent = (h.id === 'covo_sotterraneo' ? currentCovoTier().nome : h.nome);
    $('loc-sub').textContent = h.sottotitolo;
  }

  // Seed initial room prose if feed is empty (fresh start!)
  if (!state.storyFeed.length && h) {
    pushFeed({ kind: 'divider', sceneStart: true, text: h.nome + ' · ' + formatClock() });
    pushFeed({ kind: 'story', sceneStart: true, title: h.nome, tag: h.zona, text: hubDesc(h) });
  } else {
    renderStoryFeed(false);
  }

  const shell = $('screen-game');
  const ctabs = $('mob-combat-tabs');
  const mEnemyStrip = $('mob-enemy-strip');
  if (state.combat) {
    if (shell) { shell.classList.add('in-combat'); shell.setAttribute('data-mob-ctab', mobCombatTab); }
    if (ctabs) ctabs.classList.add('hidden');
    if (mEnemyStrip) mEnemyStrip.classList.remove('hidden');
    $('panel-hub').classList.add('hidden');
    $('panel-node').classList.add('hidden');
    $('panel-combat').classList.remove('hidden');
    renderCombat();
    return;
  }
  if (shell) shell.classList.remove('in-combat');
  if (ctabs) ctabs.classList.add('hidden');
  if (mEnemyStrip) mEnemyStrip.classList.add('hidden');
  if (state.activePrelude) {
    $('panel-hub').classList.add('hidden');
    $('panel-combat').classList.add('hidden');
    $('panel-node').classList.remove('hidden');
    renderActivePreludePanel();
    return;
  }
  if (state.activeEncounter) {
    $('panel-hub').classList.add('hidden');
    $('panel-combat').classList.add('hidden');
    $('panel-node').classList.remove('hidden');
    renderActiveEncounterPanel();
    return;
  }
  if (state.returnJourney) {
    $('panel-hub').classList.add('hidden');
    $('panel-combat').classList.add('hidden');
    $('panel-node').classList.remove('hidden');
    renderReturnJourneyPanel();
    return;
  }
  if (state.activeNode && NODES[state.activeNode]) {
    $('panel-hub').classList.add('hidden');
    $('panel-combat').classList.add('hidden');
    $('panel-node').classList.remove('hidden');
    renderActiveNode();
    return;
  }
  $('panel-combat').classList.add('hidden');
  $('panel-node').classList.add('hidden');
  $('panel-hub').classList.remove('hidden');
  if (maybeTriggerSeraSubSlipWarning()) return;
  if ($('mobile-action-lbl')) $('mobile-action-lbl').textContent = 'Hub · ' + (h ? h.nome : 'Azioni');

  if (!h) return;
  function getPointCooldownInfo(pt) {
    const a = pt.azione || '';
    if (a === 'apri_club_vizio') {
      if (!isNightTime()) return { cd: true, lbl: '⏳ Sera 18:00' };
      const el = (state.totalMin || 0) - (state.lastClubMin || -9999);
      if (el < 60) return { cd: true, lbl: '⏳ ' + (60 - el) + ' min' };
    }
    if (a === 'apri_caccia_notte') {
      if (!isNightTime()) return { cd: true, lbl: '⏳ Sera 18:00' };
      const el = (state.totalMin || 0) - (state.lastNightHuntMin || -9999);
      if (el < 60) return { cd: true, lbl: '⏳ ' + (60 - el) + ' min' };
    }
    if (a === 'apri_fossa_lotte' || a === 'apri_bisca' || a === 'apri_mercato_schiavi' || a === 'shop_clandestino' || a === 'apri_fabbro') {
      if (!isNightTime()) return { cd: true, lbl: '⏳ Solo Notte' };
    }
    if (a === 'shop_bottega' || a === 'apri_fiera_giorno' || a === 'apri_corsa_pony') {
      if (isNightTime()) return { cd: true, lbl: '⏳ Solo Giorno' };
    }
    if (a === 'caffe_ottavia') {
      const td = currentDayNumber();
      const cnt = (state.coffeeState && state.coffeeState.day === td) ? state.coffeeState.count : 0;
      if (cnt >= 3) return { cd: true, lbl: '⏳ 0/3 oggi' };
      return { cd: false, lbl: (3 - cnt) + '/3 oggi' };
    }
    if (a === 'apri_incarichi') {
      const td = currentDayNumber();
      const dc = state.dailyContractsState;
      if (dc && dc.day === td && (dc.done || []).length >= 3 && dc.bonusClaimed) return { cd: true, lbl: '⏳ Domani' };
    }
    if (a === 'apri_asta') {
      if (!isAuctionOpenToday()) return { cd: true, lbl: '⏳ Fra ' + (4 - (currentDayNumber() % 4)) + 'g' };
    }
    if (a === 'apri_bagno_turco') {
      const el = (state.totalMin || 0) - (state.lastBathMin || -9999);
      if (el < 120) return { cd: true, lbl: '⏳ ' + (120 - el) + ' min' };
    }
    if (a === 'apri_sissy_walk') {
      const el = (state.totalMin || 0) - (state.lastSissyWalkMin || -9999);
      if (el < 90) return { cd: true, lbl: '⏳ ' + (90 - el) + ' min' };
    }
    if (a === 'buy_prop_tenuta_ossidiana' && !isNightTime()) return { cd: true, lbl: '⏳ Solo Notte' };
    return { cd: false, lbl: null };
  }

  const ONE_SHOT_DONE_HIDE = (p) => {
    if (p.una_volta && state.donePoints.includes(p.id)) return true;
    if (p.scontro_id && STORY.scontri[p.scontro_id] && hasFlag(p.scontro_id + '_vinto')) return true;
    if (p.azione === 'relazione_vespera' && (state.vesperaStage || 0) >= 3) return true;
    if (p.azione === 'relazione_ottavia' && state.ottavia && (state.ottavia.relStage || 0) >= 3) return true;
    if (p.reqRoom && !hasRoomUnlocked(p.reqRoom)) return true;
    if (p.azione === 'buy_prop_magazzino_darsena' && currentPropertyRank() >= 1) return true;
    if (p.azione === 'buy_prop_casa_pietra' && currentPropertyRank() >= 2) return true;
    if (p.azione === 'buy_prop_tenuta_ossidiana' && currentPropertyRank() >= 4) return true;
    if (p.azione === 'apri_dungeons' && DUNGEONS_WORLD && DUNGEONS_WORLD.dungeons && state.clearedDungeons && state.clearedDungeons.length >= DUNGEONS_WORLD.dungeons.length) return true;
    if (p.azione === 'apri_sissy_walk' && state.genere === 'uomo' && !state.allowFemboy) return true;
    return false;
  };
  const visiblePts = (h.punti || []).filter(p => checkCond(p.condizioni) && !ONE_SHOT_DONE_HIDE(p));
  $('points-count').textContent = visiblePts.length + ' disponibili';
  const grid = $('points-grid');
  grid.innerHTML = '';

  const ICONS = { esamina: '🔍', png: '💬', missione: '📜', scontro: '⚔', negozio: '⚖', uscita: '🚪', evento: '🔥' };
  for (const pt of visiblePts) {
    const cdInfo = getPointCooldownInfo(pt);
    const btn = document.createElement('button');
    btn.type = 'button';
    // 4-state rule: available/repeatable -> lit, one-shot done -> hidden (filtered above), cooldown -> darkened with timer!
    btn.className = 'point-card t-' + (pt.tipo || 'esamina') + (cdInfo.cd ? ' is-cooldown' : '');
    const tagTxt = cdInfo.lbl || (pt.tipo || 'Azione');
    btn.innerHTML =
      '<div class="pt-ico">' + (ICONS[pt.tipo] || '✦') + '</div>' +
      '<div class="pt-body">' +
        '<div class="pt-title"><span>' + esc(adaptNpcText(pt.titolo)) + '</span><span class="pt-tag' + (cdInfo.cd ? ' is-cd' : '') + '">' + esc(tagTxt) + '</span></div>' +
        '<div class="pt-sub">' + esc(adaptNpcText(pt.sottotitolo || '')) + '</div>' +
      '</div>';
    btn.onclick = () => { sfx('click'); handlePoint(pt); };
    grid.appendChild(btn);
  }
}

function travelTo(hubId, skipRandom, dedicatedOttavia) {
  if (!STORY.hubs[hubId]) return;
  ensureV92State();
  const prevHub = state.hub;
  const OUTDOOR_HUBS = ['piazza_canali', 'magazzino_sale', 'bagni_cenere', 'ponte_chiuse', 'darsena_mastini'];
  const INDOOR_HUBS = ['stanza_ottavia', 'taverna_ottavia', 'covo_sotterraneo', 'ambulatorio_cerusica'];
  const isOutdoorArrival = OUTDOOR_HUBS.includes(hubId);
  const isIndoorMove = INDOOR_HUBS.includes(hubId) && INDOOR_HUBS.includes(prevHub);
  if (isOutdoorArrival) state.hasSteppedOutside = true;
  state.hub = hubId;
  if (!state.discoveredHubs.includes(hubId)) state.discoveredHubs.push(hubId);
  advanceMinutes(15);
  if (hubId !== 'covo_sotterraneo' && hubId !== 'stanza_ottavia') {
    const wEne = isOutdoorArrival ? Math.round((currentWeatherObj().eneExtra || 0) * weatherMitigationMult()) : 0;
    if (spendEnergy(2 + wEne, true)) return;
  }
  if (state.sera.sveglia) state.sera.forma = 'piccola';
  const dest = STORY.hubs[hubId];
  if (dest) {
    const cleared = (dest.id === 'magazzino_sale' && hasFlag('magazzino_ripulito'))
      || (dest.id === 'bagni_cenere' && hasFlag('bagni_ripuliti'))
      || (dest.id === 'ponte_chiuse' && hasFlag('ponte_liberato'))
      || (dest.id === 'darsena_mastini' && hasFlag('capitolo_1_completato'));
    pushFeed({ kind: 'divider', sceneStart: true, text: dest.nome + ' · ' + formatClock() + ' (' + currentPhaseName() + ')' });
    pushFeed({ kind: 'story', sceneStart: true, npc: hubId === 'taverna_ottavia' ? (dedicatedOttavia ? undefined : 'ottavia') : (hubId === 'ambulatorio_cerusica' ? 'vespera' : undefined), title: dest.nome, tag: dest.zona, text: (cleared && dest.descrizione_ritorno) ? dest.descrizione_ritorno : dest.descrizione });
  }
  autoSave();
  renderHub();
  // Global live reactions to Gag, Complete BDSM Sets, Visible Tail/Castita & Nudity in Public Hubs!
  if (hubId === 'covo_sotterraneo' && !skipRandom) {
    if (maybeTriggerSubDrama()) return;
  }
  if (hubId === 'piazza_canali' && !skipRandom) {
    if (currentWeatherObj().id === 'pioggia' && state.equip && state.equip.torace && Math.random() < 0.35) {
      addRep(0, 2);
      pushFeed({ kind: 'sera', title: '🌧 Pioggia Battente sugli Abiti', text: 'La pioggia fitta ti incolla gli abiti addosso rendendoli quasi trasparenti sotto le lanterne della Piazza (+2 Fama da Preda!).' });
    }
    if (maybeTriggerBridgeCheckpoint()) return;
  }
  if (hubId === 'piazza_canali' || hubId === 'taverna_ottavia' || hubId === 'ambulatorio_cerusica') {
    const aSet = activeSetOn(state);
    const visToy = hasVisibleTailOrToy();
    if (state.equip.bocca) {
      addRep(0, 3);
      pushFeed({ kind: 'sera', title: 'Imbavagliat' + (state.genere === 'donna' ? 'a' : 'o') + ' in Pubblico', text: 'Entri tenendo **' + (CAT_MAP[state.equip.bocca] ? CAT_MAP[state.equip.bocca].nome : 'il bavaglio') + '** stretto tra i denti: i passanti e i mercanti si scambiano risate sporche vedendoti ridott' + (state.genere === 'donna' ? 'a' : 'o') + ' al silenzio e costrett' + (state.genere === 'donna' ? 'a' : 'o') + ' a farti capire a gesti e mugolii.', badges: ['Imbavagliato', '+3 Fama da Preda'] });
    } else if (hasAnyDamagedWorn() && Math.random() < 0.55) {
      addRep(0, 2);
      pushFeed({ kind: 'sera', title: 'Sguardi sugli Abiti Strappati', text: 'Cammini tra la gente con gli **abiti lacerati** che lasciano intravedere pelle calda ad ogni passo: fischi, occhiate sporche e risate basse si rincorrono fino al canale. *(Riparali dal Sarto o al Tavolo da Cucito del Covo!)*', badges: ['⚠ Abiti Strappati', '+2 Fama da Preda'] });
    } else if (aSet && Math.random() < 0.65) {
      if (aSet.def.kind === 'dom') {
        addRep(2, 0);
        pushFeed({ kind: 'player', title: 'Presenza da Padrone (' + aSet.def.nome + ')', text: 'Il tuo **' + aSet.def.nome + '** cattura subito ogni sguardo lungo il passaggio: gli sgherri abbassano gli occhi e un paio di mercanti si fanno da parte con rispetto evidente.', badges: ['+2 Timore', aSet.def.nome] });
      } else {
        addRep(0, 2);
        pushFeed({ kind: 'sera', title: 'Sguardi sul tuo ' + aSet.def.nome, text: 'Appena compari con addosso **' + aSet.def.nome + '**, i fischi e i commenti spudorati si rincorrono tra i tavoli e le bancarelle: qualcuno ti lancia già occhiate cariche di proposte.', badges: ['+2 Fama da Preda', aSet.def.nome] });
      }
    } else if (visToy && !isPlayerNakedOrHalf() && Math.random() < 0.55) {
      addRep(0, 2);
      pushFeed({ kind: 'sera', title: 'Dettaglio Visibile — ' + visToy.nome, text: 'Il tuo **' + visToy.nome + '** ben visibile non sfugge a chi ti incrocia: due passanti ridacchiano indicandolo apertamente con commenti osceni.', badges: ['+2 Fama da Preda'] });
    }
  }

  // Progress Sera Clothes Lock challenge & live Nudity Reactions in Public Hubs!
  if (isPlayerNakedOrHalf() && (hubId === 'piazza_canali' || hubId === 'taverna_ottavia' || hubId === 'ambulatorio_cerusica')) {
    addRep(0, 3);
    if (state.sera && state.sera.clothesLock && state.sera.clothesLock.mode === 'challenge') {
      state.sera.clothesLock.movesLeft = Math.max(0, (state.sera.clothesLock.movesLeft || 1) - 1);
      isClothesLockedBySera();
    }
    const nudeLines = {
      piazza_canali: 'Appena metti piede in **Piazza dei Canali** mezzo nud' + (state.genere === 'donna' ? 'a' : 'o') + ', metà delle bancarelle si blocca a fissarti tra fischi, risate e occhiate affamate dei mercanti (+3 Fama da Preda).',
      taverna_ottavia: 'Le risate della **Lanterna Spenta** esplodono appena entri senza vestiti! Ottavia ti squadra da dietro il bancone battendo il panno: «Un\'altra notte difficile o ti piace proprio farti guardare?» (+3 Fama da Preda).',
      ambulatorio_cerusica: 'Dottoressa Vespera alza appena gli occhiali d\'ottone vedendoti arrivare già spogliat' + (state.genere === 'donna' ? 'a' : 'o') + ': «Molto pratico. Risparmiamo tempo sulle staffe.» (+3 Fama da Preda).'
    };
    if (nudeLines[hubId] && !(dedicatedOttavia && hubId === 'taverna_ottavia')) pushFeed({ kind: 'sera', title: 'Reazione alla tua Nudità', text: nudeLines[hubId], badges: ['+3 Fama da Preda'] });
  }

  // Random Encounters on Travel: ONLY on real outdoor routes (NEVER Stanza 3 <-> Taverna <-> Covo!)
  if (!skipRandom && !isIndoorMove && hubId !== 'stanza_ottavia' && !state.activeEncounter && !state.activePrelude && !state.returnJourney) {
    if (state.sera.sveglia && !(prevHub === 'stanza_ottavia' && hubId === 'taverna_ottavia') && maybeTriggerSeraRandom('travel')) return;
    if (isOutdoorArrival && state.hasSteppedOutside && ENCOUNTERS && ENCOUNTERS.general_travel && Math.random() < 0.24) {
      let pool = ENCOUNTERS.general_travel;
      if ((state.rep.preda || 0) >= 25 && Math.random() < 0.45) {
        const b = pool.find(x => x.id === 'gt_bullo_preda');
        if (b) { startRandomEncounter(b); return; }
      } else if ((state.rep.timore || 0) >= 25 && Math.random() < 0.45) {
        const t = pool.find(x => x.id === 'gt_tributo_timore');
        if (t) { startRandomEncounter(t); return; }
      }
      startRandomEncounter(pool[Math.floor(Math.random() * pool.length)]);
    }
  }
}

function pickRandomConjuredItem() {
  const valid = CATALOG.filter(it => {
    if (it.slot === 'consumabile' || it.slot === 'attrezzo' || it.slot === 'borsa' || it.slot === 'borsa_pony') return false;
    if (state.genere === 'uomo' && it.id === 'speculum_vaginale') return false;
    return true;
  });
  return valid[Math.floor(Math.random() * valid.length)] || CAT_MAP['plug_piccolo'];
}

function maybeTriggerSeraRandom(triggerSrc) {
  ensureV1State();
  if (!state.sera.sveglia || state.combat) return false;
  if (state.sera.pendingRevenge && Math.random() < 0.65) {
    const revId = state.sera.pendingRevenge;
    state.sera.pendingRevenge = null;
    startSeraDominanceStruggle(CAT_MAP[revId] || pickRandomConjuredItem(), true);
    return true;
  }
  maybeSeraAutonomousShift(false);
  state.sera.lastEventTurn = (state.sera.lastEventTurn || 0) + 1;
  if (state.sera.lastEventTurn < 2) return false;
  const chance = triggerSrc === 'rest' ? 0.30 : 0.22;
  if (Math.random() > chance) return false;

  state.sera.lastEventTurn = 0;
  const domPenalty = Math.max(0, Math.round(((state.sera.dominio || 25) - 50) * 0.4));
  const subBias = state.stats.dom_sub < -8 ? 22 : (state.stats.dom_sub > 15 ? -15 : 0);
  const privateHubs = ['covo_sotterraneo', 'stanza_ottavia', 'ambulatorio_cerusica'];
  const isPrivatePlace = privateHubs.includes(state.hub) || triggerSrc === 'rest';
  const roll = Math.random() * 100;
  if (roll < clamp(44 + subBias - domPenalty, 16, 75)) {
    startSeraDominanceStruggle(null, false);
  } else if (isPrivatePlace || roll < 74) {
    openSeraSubTeaseEvent();
  } else {
    openSeraPublicMischiefEvent();
  }
  return true;
}

function openSeraRebellionEvent() {
  startSeraDominanceStruggle(null, false);
}

let seraStruggle = null;
function startSeraDominanceStruggle(forcedToy, isRevenge) {
  setMusic('intimate');
  sfx('magic');
  state.sera.forma = 'umana';
  const bagSteal = state.bag.filter(b => b.qty > 0 && CAT_MAP[b.id] && (CAT_MAP[b.id].tab === 'accessori' || CAT_MAP[b.id].tab === 'giochi'));
  let toy = forcedToy;
  let stolenFromBag = false;
  if (!toy && bagSteal.length && Math.random() < 0.50) {
    toy = CAT_MAP[bagSteal[Math.floor(Math.random() * bagSteal.length)].id];
    stolenFromBag = true;
  }
  if (!toy) toy = pickRandomConjuredItem();

  const seraRestr = state.sera.restraints || {};
  const seraBoundBonus = (seraRestr.polsi ? 8 : 0) + (seraRestr.collo ? 5 : 0) + (seraRestr.posteriore ? 5 : 0);
  const startBal = clamp(45 + seraBoundBonus + Math.round(((state.sera.dominio || 25) - 30) * 0.25) + Math.round(state.stats.dom_sub * 0.2) - Math.round(state.stats.libido * 0.15), 24, 65);
  const seraGagged = !!seraRestr.bocca;
  const introLine = isRevenge
    ? '✦ **IMBOSCATA DI VENDETTA DI SERA!** Un lampo cremisi ti taglia la strada e **Sera** ti piomba addosso in piena **forma umana**, facendo tintinnare proprio **' + toy.nome + '** da cui si è appena liberata: ' + (seraGagged ? '«Mmmph! Ngggh!» ringhia furiosa dietro il bavaglio!' : '«Pensavi di lasciarmi legata per sempre? Adesso questo lo chiudo addosso a TE — vediamo se hai davvero la forza di tenermi sotto!»')
    : '✦ **RIVOLTA DI SERA!** In un lampo di scintille viola **Sera** abbandona la tua spalla e atterra davanti a te in **forma umana**, facendo brillare **' + toy.nome + '**' + (stolenFromBag ? ' (appena sfilato dalla tua stessa Borsa!)' : ' (evocato dal nulla)') + ': ' + (seraGagged ? 'gli occhi d\'ambra fiammeggianti sopra il bavaglio parlano chiaro — stasera vuole ribaltarti!' : '«Basta fare il padrone: stasera voglio vedere se riesci a importi davvero su di me o se finisci legato sotto le mie ali!»');

  // Note worn items on PG or Sera right at start!
  const extraNotes = [];
  const sr = (SCENES && SCENES.sera_struggle) ? SCENES.sera_struggle : {};
  if (sr.player_worn_react) {
    if (isPlayerNakedOrHalf()) extraNotes.push(resolveGen(sr.player_worn_react.naked));
    else if (state.equip.castita) extraNotes.push(sr.player_worn_react.castita);
    else if (state.equip.posteriore) extraNotes.push(sr.player_worn_react.plug);
    if (areHandsBound()) extraNotes.push(sr.player_worn_react.bound);
  }
  if (sr.sera_worn_react) {
    if (seraRestr.polsi) extraNotes.push(sr.sera_worn_react.polsi);
    else if (seraRestr.posteriore) extraNotes.push(sr.sera_worn_react.posteriore);
    else if (seraRestr.bocca) extraNotes.push(sr.sera_worn_react.bocca);
    else if (seraRestr.collo) extraNotes.push(sr.sera_worn_react.collo);
  }

  seraStruggle = {
    step: 1, maxSteps: 10,
    balance: startBal,
    fiato: 88,
    pos: isRevenge ? 'al_muro' : 'in_piedi',
    usedCounters: [],
    toy, stolenFromBag, isRevenge,
    log: [introLine + (extraNotes.length ? '\n\n' + extraNotes.join(' ') : '')]
  };
  renderSeraStruggle();
}

function seraStrugglePosActions(pos, toyName) {
  const tShort = toyName.split('(')[0].trim();
  const map = {
    in_piedi: [
      { id: 'grab_wings', cls: 'btn-crimson', lbl: 'Scatta dentro e afferra la base delle sue ali (Test ATK · -15 Fiato)', stat: 'atk', dc: 12, fiato: -15, winD: 24, loseD: -12, winPos: 'ribaltata_sera', losePos: 'al_muro',
        okTxt: 'Anticipi il suo passo, le afferri entrambi i polsi e stringi la base sensibilissima delle sue ali scure: **Sera** caccia un gemito acuto e la scaraventi sotto di te!',
        failTxt: 'Sera schiva in un lampo viola e sfrutta il tuo slancio per sbatterti con le spalle contro il muro di pietra!' },
      { id: 'throne_cmd', cls: 'btn-sm ok', lbl: 'Imponi la Voce del Trono sul Collare (Test MAG/DOM · -10 Fiato)', stat: 'magdom', dc: 12, fiato: -10, winD: 22, loseD: -10, winPos: 'in_piedi', losePos: 'fili_ombra',
        okTxt: 'Il Collare Spezzato risuona alla tua voce glaciale da Signore di Kharven: **Sera** indietreggia di due passi col respiro corto, piegata dal tuo comando!',
        failTxt: 'Sera ride schioccando le dita: fili scarlatti d\'ombra scattano dal nulla serrandoti subito entrambi i polsi!' },
      { id: 'steal_toy', cls: 'btn-sm pink', lbl: 'Strappale ' + tShort + ' di mano (Test SPD · Rischioso +/-26%)', stat: 'spd', dc: 13, fiato: -14, winD: 28, loseD: -18, winPos: 'ribaltata_sera', losePos: 'a_cavalcioni',
        okTxt: 'Con uno scatto fulmineo le strappi **' + tShort + '** di mano e glielo premi freddo sulla pelle nuda: **Sera** sussulta arrossendo di colpo!',
        failTxt: 'Ti legge la finta un battito prima, ti fa lo sgambetto e ti salta subito a cavalcioni sul petto!' },
      { id: 'breath', cls: 'btn-sm', lbl: 'Pianta gli stivali e riprendi fiato (+26 Fiato, -10 Voglia)', isBreath: true }
    ],
    al_muro: [
      { id: 'wall_spin', cls: 'btn-crimson', lbl: 'Ruota di spalla e schiaccia lei contro il muro! (Test ATK · -15 Fiato)', stat: 'atk', dc: 12, fiato: -15, winD: 25, loseD: -12, winPos: 'ribaltata_sera', losePos: 'fili_ombra',
        okTxt: 'Punti un piede contro la pietra e ruoti di colpo tutto il peso: ribalti le posizioni schiacciando le spalle di **Sera** contro il muro e bloccandole i fianchi!',
        failTxt: 'Sera ti schiaccia di nuovo alla pietra avvolgendoti i polsi in fili d\'ombra freddi sopra la testa!' },
      { id: 'wall_kiss', cls: 'btn-sm pink', lbl: 'Afferrale la nuca e rispondile con un morso feroce al collo (Test DOM · -10 Fiato)', stat: 'magdom', dc: 11, fiato: -10, winD: 20, loseD: -12, winPos: 'in_piedi', losePos: 'a_cavalcioni',
        okTxt: 'Le affondi le dita tra i capelli mordendole duro il collo proprio sopra la clavicola: le ginocchia di **Sera** cedono di colpo liberandoti dal muro!',
        failTxt: 'Il tuo fiato caldo la eccita soltanto di più: ti sbilancia a terra salendoti a cavalcioni sul bacino!' },
      { id: 'breath', cls: 'btn-sm', lbl: 'Incassa la pressione contro la pietra e calma il respiro (+26 Fiato)', isBreath: true }
    ],
    a_cavalcioni: [
      { id: 'buck_off', cls: 'btn-crimson', lbl: 'Inarca il bacino, afferrale le ali e ribaltala di schiena! (Test ATK · -16 Fiato)', stat: 'atk', dc: 13, fiato: -16, winD: 26, loseD: -14, winPos: 'ribaltata_sera', losePos: 'a_terra_sotto',
        okTxt: 'Spari i fianchi verso l\'alto agganciandole le ali scure: **Sera** perde l\'equilibrio con un grido roco e ti ritrovi sopra di lei inchiodandola al tappeto!',
        failTxt: 'Sera serra le cosce come una morsa sul tuo petto scivolando ancora più in alto fino a schiacciarti completamente sotto di sé!' },
      { id: 'bite_thigh', cls: 'btn-sm pink', lbl: 'Mordile forte l\'interno coscia nudo! (Test SPD · -12 Fiato)', stat: 'spd', dc: 11, fiato: -12, winD: 22, loseD: -12, winPos: 'in_piedi', losePos: 'a_terra_sotto',
        okTxt: 'Affondi i denti nella carne bollente del suo interno coscia: **Sera** lancia un fischio acuto allentando la morsa quel tanto che ti basta per rotolare via e tornare in piedi!',
        failTxt: 'Sera geme per il morso invece di staccarsi e ti schiaccia ancora più forte contro il pavimento!' },
      { id: 'lick_sub', cls: 'btn-sm danger', lbl: 'Cedi all\'impulso: lecca la sua figa bollente dall\'alto (-16% Bilancia, +20 Voglia, +6 Fiducia)', isTeaseYield: true }
    ],
    fili_ombra: [
      { id: 'snap_threads', cls: 'btn-crimson', lbl: 'Tendi i muscoli e spezza i fili d\'ombra di forza! (Test ATK · -18 Fiato)', stat: 'atk', dc: 13, fiato: -18, winD: 26, loseD: -14, winPos: 'in_piedi', losePos: 'a_terra_sotto',
        okTxt: 'Con uno strappo feroce delle spalle fai esplodere i fili scarlatti in una pioggia di scintille: **Sera** spalanca gli occhi sorpresa mentre torni libero!',
        failTxt: 'I fili d\'ombra ti tagliano la pelle restando saldi: Sera ne approfitta per tirarti giù sulle ginocchia sotto di sé!' },
      { id: 'absorb_collar', cls: 'btn-sm ok', lbl: 'Assorbi i fili col Collare Spezzato! (Test MAG/DOM · -12 Fiato)', stat: 'magdom', dc: 11, fiato: -12, winD: 24, loseD: -10, winPos: 'ribaltata_sera', losePos: 'al_muro',
        okTxt: 'Risuoni col ferro del tuo Collare Spezzato risucchiando l\'ombra stessa di **Sera**: i fili svaniscono e la scarica di ritorno fa cadere la fata ai tuoi piedi!',
        failTxt: 'La magia ti sfugge tra le dita e Sera ti sbatte di nuovo contro il muro stringendoti la gola!' },
      { id: 'breath', cls: 'btn-sm', lbl: 'Non sprecare fiato contro i fili: respira e aspetta l\'apertura (+26 Fiato)', isBreath: true }
    ],
    a_terra_sotto: [
      { id: 'desperate_flip', cls: 'btn-crimson', lbl: 'Scatto disperato: rovesciala prima che ti chiuda ' + tShort + '! (Test ATK/SPD · -16 Fiato)', stat: 'atk', dc: 13, fiato: -16, winD: 28, loseD: -16, winPos: 'in_piedi', losePos: 'a_terra_sotto',
        okTxt: 'Trovi un ultimo guizzo di furia: le afferri vita e capelli strappandola via dal tuo viso e rimettendoti in piedi col fiato rovente!',
        failTxt: 'Sera ti schiaccia di nuovo giù ridendo trionfante mentre fa scattare la chiusura di **' + tShort + '**!' },
      { id: 'throne_roar', cls: 'btn-sm ok', lbl: 'Ruggisci il Decreto del Trono dal basso (Test MAG/DOM · -12 Fiato)', stat: 'magdom', dc: 12, fiato: -12, winD: 24, loseD: -14, winPos: 'al_muro', losePos: 'a_terra_sotto',
        okTxt: 'Un\'onda nera esplode dal tuo Collare Spezzato sbalzando **Sera** di mezzo metro e ridandoti subito respiro!',
        failTxt: 'Sera ti tappa la bocca schiacciandosi sul tuo viso finché la tua voce non muore in un gemito!' },
      { id: 'yield_now', cls: 'btn-sm danger', lbl: 'Smetti di lottare e consegnati a Sera (Chiudi in Sub)', isYield: true }
    ],
    ribaltata_sera: [
      { id: 'press_finish', cls: 'btn-crimson', lbl: 'Inchiodale le ali a terra e spezza l\'ultima resistenza! (Test ATK · -14 Fiato)', stat: 'atk', dc: 11, fiato: -14, winD: 28, loseD: -12, winPos: 'ribaltata_sera', losePos: 'in_piedi',
        okTxt: 'Le premi il petto contro il pavimento tenendole le ali bloccate sopra la testa: **Sera** geme arresa sotto il tuo peso, ormai a un soffio dalla resa totale!',
        failTxt: 'Con un lampo di scintille cremisi Sera riesce a scivolare via da sotto di te tornando in piedi!' },
      { id: 'use_her_toy', cls: 'btn-sm pink', lbl: 'Premile ' + tShort + ' sulla carne nuda per piegarla col piacere! (Test DOM · -12 Fiato)', stat: 'magdom', dc: 11, fiato: -12, winD: 26, loseD: -12, winPos: 'ribaltata_sera', losePos: 'al_muro',
        okTxt: 'Usi proprio **' + tShort + '** contro la sua proprietaria: **Sera** inarca la schiena con un urlo sporco perdendo ogni residuo di difesa!',
        failTxt: 'Sera si divincola mordendoti il polso e ti respinge contro la parete!' },
      { id: 'breath', cls: 'btn-sm', lbl: 'Tieni la posizione e riprendi fiato sopra di lei (+24 Fiato)', isBreath: true }
    ]
  };
  return map[pos] || map.in_piedi;
}

function renderSeraStruggle() {
  const ss = seraStruggle;
  if (!ss) return;
  const sr = (SCENES && SCENES.sera_struggle) ? SCENES.sera_struggle : {};
  const posInfo = (sr.positions && sr.positions[ss.pos]) ? sr.positions[ss.pos] : { label: 'Corpo a Corpo', desc: '' };
  const tugHtml =
    '<div class="tug-box">' +
      '<div class="m-row"><span class="pill-gold">Posizione: ' + esc(resolveGen(posInfo.label)) + '</span><span class="muted" style="font-size:12px">Step ' + Math.min(ss.step, ss.maxSteps) + ' / ' + ss.maxSteps + ' · Bilancia: <b>' + ss.balance + '%</b></span></div>' +
      '<div class="tug-labels"><span style="color:#fda4af">Sera ti piega (0%)</span><span style="color:#6ee7b7">Pieghi Sera (100%)</span></div>' +
      '<div class="tug-track"><div class="tug-marker" style="left:' + clamp(ss.balance, 2, 98) + '%"></div></div>' +
      '<div class="mg-bars" style="margin:2px 0 0">' +
        '<div class="mg-bar-box"><span>Tuo Fiato/Lucidità: <b>' + ss.fiato + '%</b></span><div class="s-bar"><i class="b-mp" style="width:' + ss.fiato + '%"></i></div></div>' +
        '<div class="mg-bar-box"><span>Tua Voglia: <b>' + state.stats.libido + '/100</b></span><div class="s-bar"><i class="b-lib" style="width:' + state.stats.libido + '%"></i></div></div>' +
      '</div>' +
    '</div>';

  const logHtml = '<div class="fairy-card" id="ss-log" style="max-height:38dvh;overflow-y:auto">' + ss.log.map(p => '<p style="margin:0 0 8px">' + fmtProse(p) + '</p>').join('') + '</div>';

  let ctrl = '';
  if (ss.balance >= 100 || (ss.step > ss.maxSteps && ss.balance >= 55)) {
    const seraRestr = state.sera.restraints || {};
    // Slot coherence: ONLY offer to lock items whose slot on Sera is currently EMPTY!
    const lockable = state.bag.filter(b => b.qty > 0 && CAT_MAP[b.id] && (CAT_MAP[b.id].tab === 'accessori' || CAT_MAP[b.id].tab === 'giochi') && !seraRestr[CAT_MAP[b.id].slot]).slice(0, 4);
    ctrl = '<div class="m-card"><strong>★ HAI PIEGATO SERA! (+12 Dominio su Sera · +6 Dom)</strong>' +
      '<div class="muted" style="font-size:12px">Sera giace ansante e arresa sotto di te con le ali tremanti. Puoi confiscarle l\'oggetto oppure chiuderle addosso un tuo vincolo su uno slot libero!</div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="ss-win-take">Dominala fino al culmine &amp; Confisca ' + esc(ss.toy.nome) + '</button>' +
        lockable.map(b => '<button type="button" class="btn-sm ok" data-lock-sera="' + b.id + '">⛓ Chiudile addosso: ' + esc(CAT_MAP[b.id].nome) + '</button>').join('') +
      '</div></div>';
  } else if (ss.balance <= 0 || ss.fiato <= 0 || (ss.step > ss.maxSteps && ss.balance < 55)) {
    ctrl = '<div class="m-card" style="border-left-color:var(--crimson-hi)"><strong>🔒 SERA TI HA PIEGATO! (-10 Dominio su Sera · -8 Dom)</strong>' +
      '<button type="button" class="btn-crimson w-full" id="ss-lose-apply">Subisci la vittoria di Sera (' + esc(ss.toy.nome) + ') →</button></div>';
  } else {
    const acts = seraStrugglePosActions(ss.pos, ss.toy.nome);
    ctrl = '<div class="m-card"><strong>' + esc(resolveGen(posInfo.label)) + ' — Scegli la tua mossa</strong>' +
      '<div class="muted" style="font-size:12px">' + esc(posInfo.desc) + '</div>' +
      '<div class="chip-row">' +
        acts.map(a => '<button type="button" class="' + a.cls + '" data-ss-act="' + a.id + '">' + esc(a.lbl) + '</button>').join('') +
      '</div></div>';
  }

  openModal('⚔ Sfida di Dominio con Sera · Step ' + Math.min(ss.step, ss.maxSteps), tugHtml + logHtml + ctrl);
  const l = $('ss-log'); if (l) l.scrollTop = l.scrollHeight;

  $('modal-body').querySelectorAll('[data-ss-act]').forEach(b => b.onclick = () => {
    const acts = seraStrugglePosActions(ss.pos, ss.toy.nome);
    const a = acts.find(x => x.id === b.dataset.ssAct);
    if (!a) return;
    sfx('click');
    if (a.isYield) {
      ss.balance = 0;
      ss.log.push('Smetti di opporre resistenza lasciando che **Sera** ti inchiodi completamente sotto di sé con un sorriso trionfante.');
      renderSeraStruggle(); return;
    }
    if (a.isTeaseYield) {
      ss.balance = clamp(ss.balance - 16, 0, 100);
      state.stats.libido = clamp(state.stats.libido + 20, 0, state.stats.libido_max);
      state.sera.fiducia = clamp(state.sera.fiducia + 6, 0, 100);
      ss.log.push('Cedi all\'impulso aprendo la bocca sotto **Sera** e affondando la lingua nella sua figa bollente: lei caccia un gemito estasiato stringendoti ancora di più la testa tra le cosce! (-16% Bilancia, +6 Fiducia Sera)');
      ss.step += 1; renderSeraStruggle(); return;
    }

    const libidoPen = Math.round(state.stats.libido * 0.14) + (areHandsBound() ? 3 : 0);
    const seraDebuff = Object.values(state.sera.restraints || {}).filter(Boolean).length * 2;
    let playerDelta = 0;

    if (a.isBreath) {
      ss.fiato = clamp(ss.fiato + 26, 0, 100);
      state.stats.libido = clamp(state.stats.libido - 10, 0, state.stats.libido_max);
      playerDelta = -6;
      ss.log.push('Pianti bene le spalle e regoli il respiro calmando il sangue caldo (+26 Fiato, -10 Voglia), mentre **Sera** cerca di approfittarne.');
    } else {
      ss.fiato = clamp(ss.fiato + (a.fiato || -14), 0, 100);
      let score = 0;
      if (a.stat === 'atk') score = effStat('atk') + Math.floor(Math.random() * 12);
      else if (a.stat === 'spd') score = effStat('spd') + Math.floor(Math.random() * 12);
      else score = effStat('mag') + Math.max(0, state.stats.dom_sub * 0.38) + Math.floor(Math.random() * 11);
      const ok = (score + seraDebuff - libidoPen) >= (a.dc || 12);
      if (ok) {
        playerDelta = a.winD || 24;
        ss.pos = a.winPos || ss.pos;
        ss.log.push(a.okTxt + ' *(+' + playerDelta + '% Bilancia)*');
      } else {
        playerDelta = a.loseD || -12;
        ss.pos = a.losePos || ss.pos;
        ss.log.push(a.failTxt + ' *(' + playerDelta + '% Bilancia)*');
      }
    }

    // Pick a FRESH anti-repetition Sera counter move for the CURRENT position!
    const cPoolAll = (sr.sera_counters && sr.sera_counters[ss.pos]) ? sr.sera_counters[ss.pos] : [];
    let freshC = cPoolAll.filter(txt => !ss.usedCounters.includes(txt));
    if (!freshC.length) freshC = cPoolAll;
    if (freshC.length) {
      const chosen = freshC[Math.floor(Math.random() * freshC.length)];
      ss.usedCounters.push(chosen);
      const cleanChosen = resolveGen(chosen.replace(/\{TOY\}/g, ss.toy.nome));
      const seraPush = Math.max(3, Math.round(5 + Math.random() * 7 + (state.sera.mood === 'Sadica' ? 3 : 0) - seraDebuff * 0.5));
      const libAdd = 9 + Math.floor(Math.random() * 5);
      state.stats.libido = clamp(state.stats.libido + libAdd, 0, state.stats.libido_max);
      ss.log.push(cleanChosen + ' *(+' + libAdd + ' Voglia, -' + seraPush + '% Bilancia)*');
      ss.balance = clamp(ss.balance + playerDelta - seraPush, 0, 100);
    } else {
      ss.balance = clamp(ss.balance + playerDelta - 7, 0, 100);
    }

    ss.step += 1;
    renderSeraStruggle();
  });

  if ($('ss-win-take')) $('ss-win-take').onclick = () => {
    state.sera.dominio = clamp((state.sera.dominio || 25) + 12, 0, 100);
    state.sera.fiducia = clamp(state.sera.fiducia + 5, 0, 100);
    state.stats.dom_sub = clamp(state.stats.dom_sub + 6, -50, 50);
    state.stats.libido = 0;
    if (!ss.stolenFromBag) addBag(ss.toy.id, 1);
    addRep(4, 0);
    sfx('win'); setMusic('hub'); closeModal();
    setEvent('Dominio Assoluto su Sera!', 'Hai spezzato la rivolta di **Sera** ribaltando ogni sua posizione! La tieni inchiodata sotto di te stringendole le ali scure fino a farla venire tremante tra le tue mani e le confischi **' + ss.toy.nome + '**!', ['+12 Dominio su Sera', '+6 Dom', 'Ottenuto: ' + ss.toy.nome]);
    seraStruggle = null; autoSave();
  };

  $('modal-body').querySelectorAll('[data-lock-sera]').forEach(b => b.onclick = () => {
    const id = b.dataset.lockSera;
    const it = CAT_MAP[id];
    if (!it || !removeBag(id, 1)) return;
    state.sera.restraints = state.sera.restraints || {};
    if (state.sera.restraints[it.slot]) addBag(state.sera.restraints[it.slot], 1);
    state.sera.restraints[it.slot] = it.id;
    state.sera.dominio = clamp((state.sera.dominio || 25) + 14, 0, 100);
    state.sera.fiducia = clamp(state.sera.fiducia + 4, 0, 100);
    state.stats.dom_sub = clamp(state.stats.dom_sub + 8, -50, 50);
    state.stats.libido = 0;
    sfx('equip'); setMusic('hub'); closeModal();
    setEvent('⛓ Vincolo Chiuso su Sera!', 'Sconfiggi **Sera** nella sfida di dominio e le serri addosso **' + it.nome + '**! La Demone del Marchio tira una volta sola poi arrossisce mordendosi il labbro: ' + (state.sera.restraints.bocca ? '«Mmmph! Ngh!»' : '«Maledizione… per ora lo tengo, ma appena trovo il modo di sfilarmelo te la farò pagare!»'), ['+14 Dominio su Sera', 'Indossato da Sera: ' + it.nome]);
    seraStruggle = null; autoSave();
  });

  if ($('ss-lose-apply')) $('ss-lose-apply').onclick = () => {
    state.sera.dominio = clamp((state.sera.dominio || 25) - 10, 0, 100);
    state.stats.dom_sub = clamp(state.stats.dom_sub - 8, -50, 50);
    state.stats.libido = clamp(state.stats.libido + 32, 0, state.stats.libido_max);
    if (ss.stolenFromBag) removeBag(ss.toy.id, 1);
    const prev = state.equip[ss.toy.slot];
    if (prev && prev !== ss.toy.id) addBag(prev, 1);
    state.equip[ss.toy.slot] = ss.toy.id;
    if (ss.toy.slot === 'castita') state.chastityKeyHolder = 'sera';
    let extra = '';
    if (isPlayerNakedOrHalf() || Math.random() < 0.35) {
      ['torace', 'gambe'].forEach(sl => { if (state.equip[sl]) { addBag(state.equip[sl], 1); state.equip[sl] = null; } });
      applySeraClothesLock('challenge');
      extra = ' Inoltre ti spoglia ridendo e lancia il **Sigillo di Nudità** sui tuoi vestiti!';
    }
    addRep(0, 6);
    setMusic('hub'); closeModal();
    setEvent('Sera Ti Ha Piegato!', 'Non riesci a reggere la presa delSera: **Sera** ti inchioda a terra, si gode la tua resa e ti chiude addosso **' + ss.toy.nome + '**!' + extra, ['-10 Dominio su Sera', 'Equipaggiato: ' + ss.toy.nome, '+32 Voglia']);
    seraStruggle = null; autoSave();
  };
}

function applySeraToyOnPlayer(toy, narrative) {
  if (!toy) return;
  const prev = state.equip[toy.slot];
  if (prev && prev !== toy.id) addBag(prev, 1);
  state.equip[toy.slot] = toy.id;
  if (toy.slot === 'castita') state.chastityKeyHolder = 'sera';
  if (narrative) setEvent('La Rivolta di Sera — ' + toy.nome, narrative, ['Equipaggiato: ' + toy.nome]);
}

function openSeraSubTeaseEvent() {
  // No more 2-line single-shot! Opens the full 3-phase progressive interactive Sera story directly!
  startSeraMinigame();
}

function openSeraPublicMischiefEvent() {
  setMusic('intimate');
  sfx('magic');
  const wornToyId = state.equip.posteriore || state.equip.giochi || state.equip.seni || state.equip.castita;
  const worn = wornToyId ? CAT_MAP[wornToyId] : null;
  const txt = worn
    ? 'Mentre cammini in mezzo alla gente, **Sera** svolazza invisibile vicino al tuo orecchio e accende una scarica magica dentro **' + worn.nome + '** che porti sotto gli abiti: «Vediamo quanto reggi senza piegare le ginocchia davanti a tutti! Se gemi o scappi, ti sigillo i vestiti!»'
    : 'Proprio mentre due mercanti e una guardia ti passano accanto, **Sera** ti soffia sul collo un **Ordine Sporco**: «Fermati qui, infila una mano sotto i tuoi panni e toccati finché non passi davanti a loro — oppure ribellati e affronta il mio dispetto!»';

  openModal('✦ Ordine Pubblico di Sera (Sfida Interattiva)',
    '<div class="fairy-card">' + fmtProse(txt) + '</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="sp-endure">Stringi i denti e resisti in piedi senza farti scoprire! (Test RES)</button>' +
      '<button type="button" class="btn-sm pink" id="sp-obey">Ubbidisci all\'ordine sporco davanti ai passanti (+28 Voglia, +6 Preda, +6 Fiducia Sera)</button>' +
      '<button type="button" class="btn-sm danger" id="sp-defy">«Zitta, fata!» — Spezza l\'incanto con forza di volontà (Test Dom)</button>' +
    '</div>');

  $('sp-endure').onclick = () => {
    closeModal(); setMusic('hub');
    if (effStat('res') + Math.floor(Math.random() * 8) >= 12) {
      state.stats.mp = clamp(state.stats.mp + 15, 0, state.stats.mp_max);
      state.sera.fiducia = clamp(state.sera.fiducia + 4, 0, 100);
      addRep(3, 0);
      setEvent('Ordine di Sera Superato!', 'Reggi l\'ondata bruciante senza battere ciglio finché i passanti non si allontanano. **Sera** ride ammirata ricaricandoti di magia (+15 MP, +4 Fiducia, +3 Timore).', ['+15 MP', '+4 Fiducia Sera', '+3 Timore']);
    } else {
      state.stats.libido = clamp(state.stats.libido + 32, 0, state.stats.libido_max);
      addRep(0, 6);
      if (isPlayerNakedOrHalf()) applySeraClothesLock('challenge');
      setEvent('Scoperto a Gemere!', 'Un gemito roco ti sfugge proprio davanti ai passanti che si voltano sbalorditi! Sera scoppia a ridere divertita (+32 Voglia, +6 Fama da Preda).', ['+32 Voglia', '+6 Preda']);
    }
    autoSave();
  };
  $('sp-obey').onclick = () => {
    closeModal(); setMusic('hub');
    state.stats.libido = clamp(state.stats.libido + 28, 0, state.stats.libido_max);
    state.stats.dom_sub = clamp(state.stats.dom_sub - 6, -50, 50);
    state.sera.fiducia = clamp(state.sera.fiducia + 6, 0, 100);
    state.stats.mp = clamp(state.stats.mp + 12, 0, state.stats.mp_max);
    addRep(0, 6);
    setEvent('Ordine di Sera Eseguito', 'Obbedisci al sussurro delSera lasciandoti sorprendere con le guance in fiamme e il respiro spezzato dai passanti: **Sera** ti premia con una carica calda d\'energia (+12 MP, +6 Fiducia Sera).', ['+28 Voglia', '+6 Fiducia Sera', '+6 Preda']);
    autoSave();
  };
  $('sp-defy').onclick = () => {
    closeModal(); setMusic('hub');
    if (state.stats.dom_sub >= 10 || Math.random() < 0.45) {
      addRep(4, 0);
      state.stats.dom_sub = clamp(state.stats.dom_sub + 4, -50, 50);
      setEvent('Sera Rimessa al Suo Posto', 'Spezzi il suo incanto con uno strattone mentale secco sul Collare Spezzato: Sera sibila sorpresa ritirandosi subito sulla tua spalla (+4 Timore, +4 Dom).', ['+4 Timore', '+4 Dom']);
    } else {
      applySeraClothesLock('timer');
      ['torace', 'gambe'].forEach(sl => { if (state.equip[sl]) { addBag(state.equip[sl], 1); state.equip[sl] = null; } });
      addRep(0, 5);
      setEvent('Vendetta di Sera — Sigillo di Nudità!', 'Sera ride furiosa al tuo rifiuto: in uno schiocco cremisi fa sparire i tuoi abiti nella Borsa lasciandoti completamente nud' + (state.genere === 'donna' ? 'a' : 'o') + ' e sigilla il tuo vestiario per 2 ore e mezza!', ['Nudo!', 'Sigillo Nudità Sera!', '+5 Preda']);
    }
    autoSave();
  };
}


function applyPointEffects(eff) {
  const badges = [];
  if (!eff) return badges;
  if (eff.hp) { state.stats.hp = clamp(state.stats.hp + eff.hp, 1, state.stats.hp_max); badges.push((eff.hp > 0 ? '+' : '') + eff.hp + ' HP'); }
  if (eff.oro) { state.stats.oro = Math.max(0, state.stats.oro + eff.oro); badges.push((eff.oro > 0 ? '+' : '') + eff.oro + ' Oro'); }
  if (eff.xp) awardXp(eff.xp, badges);
  if (eff.libido) { state.stats.libido = clamp(state.stats.libido + eff.libido, 0, state.stats.libido_max); badges.push((eff.libido > 0 ? '+' : '') + eff.libido + ' Libido'); }
  if (eff.dom_sub) { state.stats.dom_sub = clamp(state.stats.dom_sub + eff.dom_sub, -50, 50); badges.push((eff.dom_sub > 0 ? '+' : '') + eff.dom_sub + ' Dom/Sub'); }
  if (eff.igiene) { state.survival.igiene = clamp(eff.igiene, 0, 100); badges.push('Igiene ' + state.survival.igiene + '%'); }
  if (eff.sera_fiducia) { state.sera.fiducia = clamp(state.sera.fiducia + eff.sera_fiducia, 0, 100); badges.push('Sera +' + eff.sera_fiducia + ' Fiducia'); }
  if (eff.riposo) { state.stats.hp = state.stats.hp_max; state.stats.mp = state.stats.mp_max; state.survival.stanchezza = 0; badges.push('Riposo Completo'); }
  if (eff.avanza_tempo) advanceTime(eff.avanza_tempo);
  if (eff.item) { addBag(eff.item, 1); badges.push('+1 ' + (CAT_MAP[eff.item] ? CAT_MAP[eff.item].nome : eff.item)); }
  if (eff.flag) addFlag(eff.flag);
  if (eff.reliquia) { unlockColl('reliquie', eff.reliquia); badges.push('Reliquia Sbloccata!'); }
  if (eff.galleria) { unlockColl('galleria', eff.galleria); badges.push('Galleria Sbloccata!'); }
  return badges;
}

function handlePoint(pt) {
  if (!state.donePoints.includes(pt.id)) state.donePoints.push(pt.id);
  const MODAL_ACTIONS = ['apri_fossa_lotte', 'apri_bisca', 'apri_club_vizio', 'apri_caccia_notte', 'apri_fiera_giorno', 'apri_corsa_pony', 'apri_mercato_schiavi', 'apri_bacheca', 'apri_covo', 'apri_prigioniere', 'apri_tenda', 'apri_incarichi', 'apri_commissioni', 'apri_baule_covo', 'shop_bottega', 'shop_clandestino', 'shop_ambulatorio', 'caffe_ottavia'];
  if (!pt.scontro_id && pt.tipo !== 'negozio' && !MODAL_ACTIONS.includes(pt.azione)) {
    pushFeed({ kind: 'choice', text: pt.titolo });
  }

  if (pt.scontro_id) {
    openCombatIntro(pt.scontro_id);
    return;
  }

  // Special interactive hub actions
  if (pt.azione === 'apri_baule_iniziale') {
    if (!hasFlag('baule_st3_aperto')) {
      addFlag('baule_st3_aperto');
      ['tunica_logora', 'intimo_lino', 'pantaloni_viaggio', 'stivali_consumati', 'corda_guinzaglio', 'polsiere_cuoio', 'benda_stoffa', 'plug_piccolo'].forEach(id => addBag(id, 1));
      addLog('Hai aperto il baule nella Stanza 3: trovati abiti logori, Polsiere, Benda Scura e un Plug piccolo nascosto.');
      setEvent('Baule della Stanza 3', 'Sollevi il coperchio pesante: dentro trovi i tuoi **abiti da viaggio logori**, un paio di **Polsiere in Cuoio**, una **Benda Scura** e — nascosto nel doppiofondo — un **Plug Anale Piccolo in Acciaio**. Tutto è finito nella tua Borsa: ora puoi aprire **Modifica PG** e decidere esattamente come vestirti o cosa indossare.', ['+7 Oggetti in Borsa', 'Editor 14 Slot Pronto']);
      openEquipModal('pg', null);
    } else {
      openEquipModal('pg', null);
    }
    autoSave();
    return;
  }

  if (pt.azione === 'esamina_specchio') {
    const eq = state.equip;
    const dressed = eq.torace && eq.gambe;
    const naked = !eq.torace && !eq.gambe && !eq.intimo;
    const pieces = [];
    if (naked) pieces.push('sei completamente nud' + (state.genere === 'donna' ? 'a' : 'o') + ' davanti al vetro freddo, con cicatrici sottili lungo i fianchi');
    else if (dressed) pieces.push('indossi ' + CAT_MAP[eq.torace].nome + ' e ' + CAT_MAP[eq.gambe].nome);
    else pieces.push('sei vestit' + (state.genere === 'donna' ? 'a' : 'o') + ' solo a metà');
    if (eq.collo) pieces.push('al collo porti **' + CAT_MAP[eq.collo].nome + '**');
    if (eq.polsi) pieces.push('ai polsi stringi **' + CAT_MAP[eq.polsi].nome + '**');
    if (eq.castita) pieces.push('tra le gambe brilla **' + CAT_MAP[eq.castita].nome + '**');
    if (eq.posteriore) pieces.push('senti il peso discreto di **' + CAT_MAP[eq.posteriore].nome + '**');
    if (eq.giochi) pieces.push('hai equipaggiato **' + CAT_MAP[eq.giochi].nome + '**');

    let fbText = '';
    const badges = [];
    if (!hasFlag('fb_specchio')) {
      addFlag('fb_specchio');
      state.stats.ep += 1;
      badges.push('Flashback I Sbloccato', '+1 EP Permanente');
      fbText = '\n\n**Flashback I — Il Riflesso Spezzato:** Per un secondo nello specchio non vedi la Stanza 3, ma una sala di pietra nera e un Trono d\'Ossidiana sotto una luna spaccata. Qualcuno ti ha strappato tutto. E tu stai per riprendertelo.';
      addLog('Flashback I allo specchio incrinato: visione del Trono d\'Ossidiana.');
    }
    setEvent('Specchio Incrinato', 'Ti osservi nel vetro segnato dall\'umidità: ' + pieces.join('; ') + '.' + fbText, badges, !fbText ? false : true);
    autoSave();
    return;
  }

  if (pt.azione === 'risveglia_sera') {
    if (!state.sera.sveglia) {
      openModal('Il Marchio Spezzato — Risveglio di Sera',
        '<div class="m-card"><div class="scene-desc">Appena premi le dita sul ferro spezzato, una scia di fumo cremisi si stacca dal tuo collo e prende forma davanti al letto: è **Sera**, una **Demone del Marchio** dalle ali traslucide scure e dal corpo adulto e sinuoso, occhi d\'ambra e sorriso tagliente.<br><br>«Era ora. Tre giorni a guardarti dormire sopra una taverna puzzolente. Io sono legata al tuo Marchio: se vuoi risalire fino al Trono d\'Ossidiana dovremo spezzare i Quattro Vicari. Dimmi solo una cosa prima di scendere: che tipo di padrone sei?»</div></div>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-crimson" data-sera-pick="dom">Dom — «Riprendo tutto con la forza.»</button>' +
          '<button type="button" class="btn-sm" data-sera-pick="switch">Switch — «Uso ogni mezzo che serve.»</button>' +
          '<button type="button" class="btn-sm pink" data-sera-pick="sub">Sub — «Mi piace anche cedere il controllo.»</button>' +
        '</div>');
      $('modal-body').querySelectorAll('[data-sera-pick]').forEach(b => {
        b.onclick = () => {
          const p = b.dataset.seraPick;
          state.sera.sveglia = true;
          state.sera.forma = 'umana';
          state.sera.fiducia = 25;
          if (p === 'dom') state.stats.dom_sub = clamp(state.stats.dom_sub + 10, -50, 50);
          if (p === 'sub') state.stats.dom_sub = clamp(state.stats.dom_sub - 10, -50, 50);
          addFlag('sera_sveglia');
          unlockColl('galleria', 'gal_sera_camera');
          addLog('Hai risvegliato Sera, la tua Ombra Vincolata.');
          closeModal();
          setEvent('Sera è con te', 'Sera sfiora il tuo collare spezzato con le unghie fredde: «Perfetto. Da adesso ti seguo ovunque — e ogni tanto scenderò in carne e ossa a ricordarti chi hai al fianco.»', ['Compagna: Sera Attiva', '+1 EP in Lotta', 'Galleria Sbloccata!']);
          autoSave();
        };
      });
    } else {
      setEvent('Sera (Demone del Marchio)', 'Sera incrocia le braccia a mezz\'aria: «Stanza controllata? Quando vuoi scendiamo da Ottavia e iniziamo a far girare il tuo nome nei Bassifondi.»', ['Fiducia: ' + state.sera.fiducia]);
    }
    return;
  }

  if (pt.azione === 'scendi_da_ottavia') {
    const naked = !state.equip.torace && !state.equip.gambe;
    const gagged = !!state.equip.bocca;
    let react = 'Ottavia alza lo sguardo dal bancone della Lanterna Spenta: «Finalmente in piedi. Hai un debito con me: lavora in sala, caccia quei due strozzini o ripulisci il **Magazzino del Sale** dai Mastini del Canale.»';
    const exposed = isPlayerNakedOrHalf();
    if (naked) react = 'Appena scendi le scale completamente nud' + (state.genere === 'donna' ? 'a' : 'o') + ', metà della sala si zittisce di colpo! Ottavia scoppia a ridere battendo il panno sul bancone: «Hai fegato da vendere o la febbre ti ha fritto il cervello! Copriti col baule di sopra… oppure resta così se ti piace attirare guai.»';
    else if (exposed) react = 'Appena scendi le scale seminud' + (state.genere === 'donna' ? 'a' : 'o') + ', alcune teste si voltano verso di te. Ottavia ti squadra da dietro il bancone: «Ti manca qualche vestito, tesoro. Nel baule di sopra trovi di che coprirti… oppure resta così se ti piace attirare guai.»';
    else if (gagged) react = 'Ottavia fissa il bavaglio che indossi alzando un sopracciglio: «Interessante scelta per fare colazione. Toglilo quando vuoi parlare di affari, tesoro.»';
    addLog('Sei sceso nella Taverna «La Lanterna Spenta» da Ottavia.');
    travelTo('taverna_ottavia', false, exposed);
    pushFeed({ kind: 'story', sceneStart: true, npc: 'ottavia', title: 'Ottavia ti Squadra', text: react, badges: exposed ? ['Reazione: Nudità!', '+3 Fama da Preda'].concat(naked ? ['+2 EP Scena'] : []) : ['Nuovo Hub Sbloccato'] });
    return;
  }

  if (pt.azione === 'dormi_covo') {
    performSleep(7, 100, currentCovoTier().nome);
    return;
  }
  if (pt.azione === 'dormi_stanza3') {
    performSleep(7, 100, 'Stanza 3 — La Lanterna Spenta');
    return;
  }
  if (pt.azione === 'caffe_ottavia') {
    const today = currentDayNumber();
    if (!state.coffeeState || state.coffeeState.day !== today) state.coffeeState = { day: today, count: 0 };
    if (state.coffeeState.count >= 3) {
      toast('Hai già bevuto 3 Caffè Speziati oggi! Riposa per recuperare completamente.');
      return;
    }
    if (state.stats.oro < 12) { toast('Servono 12 Oro!'); return; }
    state.stats.oro -= 12;
    state.coffeeState.count += 1;
    state.lastCoffeeMin = state.totalMin || 0;
    state.stats.ene = clamp((state.stats.ene || 0) + 35, 0, state.stats.ene_max || 100);
    state.survival.stanchezza = 100 - state.stats.ene;
    advanceMinutes(15, true);
    sfx('equip');
    setEvent('Caffè Nero Speziato di Ottavia', 'Ottavia ti versa una tazza fumante di caffè nero corretto con spezie amare dei moli. Lo mandi giù bollente sentendo la nebbia della stanchezza sparire subito dagli occhi (+25% Energie/Sonno).', ['-12 Oro', '+25% ENE']);
    autoSave();
    return;
  }
  if (pt.azione === 'dialogo_ottavia') {
    if (state.equip && state.equip.bocca) {
      const gag = CAT_MAP[state.equip.bocca];
      openModal('🤐 Imbavagliat' + (state.genere === 'donna' ? 'a' : 'o') + ' davanti a Ottavia',
        '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
          'Provi a rivolgere la parola a **Ottavia**, ma con **' + (gag ? gag.nome : 'il bavaglio') + '** stretto tra i denti dalla tua bocca esce solo un mugolio umido: «Mmmph… nghh!»\n\nOttavia posa il boccale sul legno e scoppia in una risata divertita, appoggiando i gomiti sul bancone per godersi la scena: «Ah, fantastico! Finalmente un cliente che non fiata. Se vuoi che ti slacci quella cinghia dietro la nuca sgancia 10 monete… oppure lascia stare e ascolta solo quello che ho da dirti io.»'
        ) + '</div></div>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-crimson" id="og-unbuck"' + (state.stats.oro < 10 ? ' disabled' : '') + '>Fai cenno con 10 Oro per farti togliere il Bavaglio (-10 Oro)</button>' +
          '<button type="button" class="btn-sm" id="og-listen">Annuisci mugolando e ascolta le sue novità</button>' +
        '</div>');
      $('og-unbuck').onclick = () => {
        state.stats.oro -= 10;
        const bid = state.equip.bocca;
        if (bid) { addBag(bid, 1); state.equip.bocca = null; }
        closeModal(); toast('Ottavia ti ha sfilato il bavaglio (-10 Oro).'); autoSave(); renderHud();
      };
      $('og-listen').onclick = () => {
        closeModal();
        if (hasFlag('rissa_taverna_vinta') && !hasFlag('ottavia_ricompensa_rissa')) { enterStoryNode('ottavia_dopo_rissa'); return; }
        if (hasFlag('magazzino_ripulito') && !hasFlag('ottavia_ricompensa_mag')) { enterStoryNode('ottavia_dopo_magazzino'); return; }
        if (hasFlag('ponte_liberato') && !hasFlag('ottavia_ricompensa_ponte')) { enterStoryNode('ottavia_dopo_ponte'); return; }
        setEvent('Ottavia ride del tuo Bavaglio', 'Ottavia ti dà due pacche sulla guancia ridendo: «Quando ti stanchi di sbavare sul cuoio, sistema i Mastini nei quartieri esterni o torna a lavorare in sala — anche muto i boccali li porti lo stesso!»', ['+2 Fama da Preda']);
        addRep(0, 2); autoSave();
      };
      return;
    }
    // Living Ottavia memory: trigger dedicated reward/celebration story nodes for every completed milestone!
    if (hasFlag('rissa_taverna_vinta') && !hasFlag('ottavia_ricompensa_rissa')) {
      enterStoryNode('ottavia_dopo_rissa');
      return;
    }
    if (hasFlag('magazzino_ripulito') && !hasFlag('ottavia_ricompensa_mag')) {
      enterStoryNode('ottavia_dopo_magazzino');
      return;
    }
    if (hasFlag('ponte_liberato') && !hasFlag('ottavia_ricompensa_ponte')) {
      enterStoryNode('ottavia_dopo_ponte');
      return;
    }
    const magOk = hasFlag('magazzino_ripulito');
    const bossOk = hasFlag('capitolo_1_completato');
    const rissaOk = hasFlag('rissa_taverna_vinta');
    const night = isNightTime();
    const stc = currentStance();
    const aSet = activeSetOn(state);
    const bDone = (BOUNTIES && BOUNTIES.list) ? BOUNTIES.list.filter(b => hasFlag(b.flag_done)).length : 0;
    const isPitKing = hasFlag('fossa_c5_done');

    let openLine = night
      ? 'La fiamma del camino tinge di rosso i bicchieri mentre **Ottavia** si appoggia al bancone scrutando la sala piena di mercenari.'
      : 'Nel chiarore pulito del mattino **Ottavia** riordina i registri delle botti versando caffè nero fumante.';

    let outfitComment = '';
    if (isPlayerNakedOrHalf()) {
      outfitComment = ' Ti squadra divertita senza un velo di imbarazzo: «Ancora senza vestiti? Con la Bottega aperta di giorno e il Mercato Clandestino di notte non hai scuse… a meno che non ti piaccia farti guardare!»';
    } else if (aSet) {
      outfitComment = ' Alza un sopracciglio ammirata sul tuo **' + aSet.def.nome + '**: «Con addosso quello fai girare mezza Kharven — provalo al bancone o sul Palco del Vizio stanotte!»';
    } else if ((state.rep.preda || 0) >= 35) {
      outfitComment = ' Scuote la testa con un sorriso malizioso: «Mezzo quartiere chiacchiera di quanto sei facile da piegare nei vicoli… o ripulisci il nome, o fattelo pagare caro!»';
    } else if ((state.rep.timore || 0) >= 35 || isPitKing) {
      outfitComment = ' Ti fa un cenno pieno di rispetto: «' + (isPitKing ? 'Il Campione Indiscusso della Fossa Clandestina nella mia locanda! ' : '') + 'Quando entri tu, persino gli sgherri più ubriachi abbassano la cresta.»';
    }

    let mainLine = '';
    if (bossOk) {
      mainLine = ' «Hai strappato il **Primo Sigillo d\'Ossidiana** a Marrok' + (bDone >= 5 ? ' e hai persino smantellato la Torre Nord di Ser Corvus! Ormai i Bassifondi sono ai tuoi piedi: la salita verso la **Corte di Velluto** aspetta solo te.' : '. Prima di salire nella Corte di Velluto, finisci le **' + (5 - bDone) + ' Taglie** rimaste in Bacheca o conquista la **Fossa Clandestina** di notte!') + '»';
    } else if (magOk) {
      mainLine = ' «Il tuo Covo gira a meraviglia! Adesso spezza i Mastini ai **Bagni di Cenere** e sul **Ponte delle Chiuse**, poi va\' a prenderti il Sigillo di **Marrok** sulla Darsena.' + (night ? ' Di notte in Piazza trovi anche Fossa, Bisca, Club e Mercati Clandestini!' : ' Di giorno approfitta della Bottega, della Fiera e della Corsa Pony — poi aspetta le 18:00 per il sottobosco notturno!') + '»';
    } else if (rissaOk) {
      mainLine = ' «Dopo come hai sistemato Bram e Nira qui dentro si respira! Quando sei pront{o/a}, esci in Piazza e avvia la spedizione verso il **Magazzino del Sale** di Rossa: riportami il Registro e ti regalo il tuo primo Covo!»';
    } else {
      mainLine = ' «Comincia a darmi una mano con un turno in sala o caccia quei due strozzini al tavolo in fondo — poi parliamo del carico che Rossa mi ha rubato al **Magazzino del Sale**.»';
    }

    if (stc === 'sub') {
      mainLine += ' Ti strizza l\'occhio abbassando la voce: «E comunque… anche se combatti dal basso svuotando la gente col piacere, qui dentro porti risultati veri.»';
    }

    const msg = openLine + outfitComment + '\n\n' + mainLine;
    setEvent('Ottavia — La Locandiera', msg, rissaOk ? ['Birra / Caffè Gratis (+10 HP)', 'Taglie: ' + bDone + '/5'] : []);
    if (rissaOk) state.stats.hp = clamp(state.stats.hp + 10, 1, state.stats.hp_max);
    autoSave();
    return;
  }
  if (pt.azione === 'lavoro_taverna') {
    openTavernWorkShift();
    return;
  }
  if (pt.azione === 'ottavia_privato') {
    openOttaviaPrivateModal();
    return;
  }

  if (pt.azione === 'evento_vael') {
    openModal('Vael — Femboy in Gabbia di Castità',
      '<div class="m-card"><div class="scene-desc">Legato alla colonna termale c\'è **Vael**, snello, in calze a rete e una lucida **Gabbia di Castità in Acciaio** chiusa a chiave. «Kora mi teneva qui per debiti… la chiavetta d\'argento è sul tavolo. Ti prego, non lasciarmi qui!»</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="vael-claim">Reclamalo come tuo Prigioniero (Modificabile 14 Slot)</button>' +
        '<button type="button" class="btn-sm ok" id="vael-free">Liberalo e prendi +50 Oro e la Chiavetta Reliquia</button>' +
      '</div>');
    $('vael-claim').onclick = () => {
      addFlag('vael_risolto');
      unlockColl('galleria', 'gal_vael');
      unlockColl('reliquie', 'rel_chiave_castita');
      const eq = emptyEquip();
      eq.castita = 'gabbia_castita';
      eq.gambe = 'calze_rete';
      state.prigioniere.push({
        id: 'prig_vael', nome: 'Vael, Femboy in Castità', archetipo: 'Femboy', genere: 'uomo',
        forza: 9, magia: 13, obbedienza: 68, stress: 10, rango: 'prigioniera', mansione: 'covo',
        ruolo: 'Servizio Taverna / Club / Piacere',
        note: 'Snello, docile e già equipaggiato con Gabbia di Castità e Calze a Rete.',
        equip: eq
      });
      addLog('Hai reclamato Vael nei Bagni di Cenere (equipaggiato con Gabbia di Castità).');
      closeModal();
      setEvent('Vael si unisce a te', 'Vael china il capo con un brivido quando prendi il suo guinzaglio: puoi già modificare i suoi 14 slot (o rimuovergli la Gabbia di Castità, che finirà nella tua Borsa).', ['Nuovo Prigioniero: Vael', 'Galleria Sbloccata!']);
      autoSave();
    };
    $('vael-free').onclick = () => {
      addFlag('vael_risolto');
      state.stats.oro += 50;
      unlockColl('reliquie', 'rel_chiave_castita');
      addLog('Hai liberato Vael nei Bagni di Cenere (+50 Oro).');
      closeModal();
      setEvent('Vael Liberato', 'Sciogli Vael e gli restituisci la libertà: ti lascia 50 monete nascoste e la Chiavetta d\'Argento come ringraziamento.', ['+50 Oro', 'Reliquia Sbloccata!']);
      autoSave();
    };
    return;
  }

  if (pt.azione === 'shop_bottega') { openShopModal('bottega', 'Bottega del Cuoio & Vincoli'); return; }
  if (pt.azione === 'shop_clandestino') {
    if (!isNightTime()) {
      setEvent('Mercato Clandestino Chiuso', 'Il cancello del Mercato Clandestino è sprangato con la luce del giorno. Usa **Attendi il Cambio di Luce** per passare a Sera o Notte!', ['Aperto: Sera / Notte']);
      return;
    }
    openShopModal('clandestino', 'Mercato Clandestino Notturno');
    return;
  }
  if (pt.azione === 'cambia_ora') {
    advanceMinutes(180, true);
    const nowN = isNightTime();
    const chgTxt = nowN
      ? 'Il sole scompare dietro le guglie della Corte di Velluto e le lanterne cremisi si accendono una dopo l\'altra lungo i canali. Le botteghe diurne serrano le ante, mentre nel buio dei Bassifondi si spalancano **Mercato Clandestino**, **Mercato degli Schiavi**, **Fossa delle Lotte**, **Bisca del Pegno**, **Palco del Vizio** e **Caccia Notturna**!'
      : 'La nebbia della notte si alza lenta dall\'acqua scura mentre la luce chiara del giorno riporta in strada carri e mercanti. I locali clandestini spariscono dietro porte sprangate e aprono **Bottega del Cuoio & Abiti**, **Fiera dei Mercanti** e **Gara Diurna dei Pony**!';
    setEvent('Cambio di Luce — ' + formatClock() + ' (' + currentPhaseName() + ')', chgTxt, [formatClock() + ' · ' + currentPhaseName(), nowN ? '🌙 Sottobosco Notturno Aperto' : '☀ Commerci Diurni Aperti']);
    autoSave();
    return;
  }
  if (pt.azione === 'apri_fossa_lotte') { openFossaLotteModal(); return; }
  if (pt.azione === 'apri_incarichi') { openDailyContractsModal(); return; }
  if (pt.azione === 'apri_commissioni') { openCommissionsModal(); return; }
  if (pt.azione === 'apri_fabbro') { openFabbroModal(); return; }
  if (pt.azione === 'apri_piercing_studio') { openPiercingStudioModal('pg', null); return; }
  if (pt.azione === 'apri_clinic_services') { openClinicServicesModal('pg', null); return; }
  if (pt.azione === 'relazione_vespera') { openNpcRelationModal('vespera'); return; }
  if (pt.azione === 'relazione_ottavia') { openNpcRelationModal('ottavia'); return; }
  if (pt.azione === 'apri_stalla_hucow') { openStallaHucowModal('pg'); return; }
  if (pt.azione === 'apri_lab_alchemico') { openLabAlchemicoModal(); return; }
  if (pt.azione === 'apri_bagno_turco') { openBagnoTurcoModal(); return; }
  if (pt.azione === 'apri_sala_specchi') { openSalaSpecchiModal(); return; }
  if (pt.azione === 'apri_celle_iso') { openCelleIsolamentoModal(); return; }
  if (pt.azione === 'apri_salone_vip') { openSaloneVipModal(); return; }
  if (pt.azione === 'apri_cortile_5') { openCortile5Modal(); return; }
  if (pt.azione === 'buy_prop_magazzino_darsena') { openBuyPropertyNpcModal('magazzino_darsena'); return; }
  if (pt.azione === 'buy_prop_casa_pietra') { openBuyPropertyNpcModal('casa_pietra'); return; }
  if (pt.azione === 'buy_prop_tenuta_ossidiana') { openBuyPropertyNpcModal('tenuta_ossidiana'); return; }
  if (pt.azione === 'apri_asta') { openAstaModal(); return; }
  if (pt.azione === 'apri_sissy_walk') { openSissyWalkModal(); return; }
  if (pt.azione === 'apri_dungeons') { openDungeonsModal(); return; }
  if (pt.azione === 'apri_bisca') { openBiscaModal(); return; }
  if (pt.azione === 'apri_club_vizio') { openClubVizioModal(); return; }
  if (pt.azione === 'apri_caccia_notte') { openCacciaNotteModal(); return; }
  if (pt.azione === 'apri_fiera_giorno') { openFieraGiornoModal(); return; }
  if (pt.azione === 'apri_corsa_pony') { openCorsaPonyModal(); return; }
  if (pt.azione === 'apri_covo') { openCovoModal(); return; }
  if (pt.azione === 'apri_prigioniere') { openPrisonersModal(); return; }
  if (pt.azione === 'apri_tenda') { openTendaModal(); return; }
  if (pt.azione === 'shop_ambulatorio') { openShopModal('ambulatorio', 'Ambulatorio della Cerusica — Strumenti'); return; }
  if (pt.azione === 'clinic_catalog_amb') { openClinicCatalogModal('ambulatorio'); return; }
  if (pt.azione === 'medical_dom_ambulatorio') { openMedicalSetup('ambulatorio', 'dom'); return; }
  if (pt.azione === 'medical_sub_ambulatorio') { openMedicalSetup('ambulatorio', 'sub'); return; }
  if (pt.azione === 'medical_covo') { openCovoClinicLauncher(); return; }
  if (pt.azione === 'apri_baule_covo') { openBauleModal(); return; }
  if (pt.azione === 'mondo_vivo_piazza') { openMondoVivoPiazza(); return; }
  if (pt.azione === 'apri_bacheca') { openBachecaModal(); return; }
  if (pt.azione === 'apri_mercato_schiavi') { openSlaveMarketModal(); return; }
  if (pt.azione === 'avvia_rotta_magazzino') {
    if (!hasFlag('magazzino_ripulito')) enterStoryNode('mag_tratto1');
    else travelTo('magazzino_sale');
    return;
  }
  if (pt.azione === 'avvia_rotta_ponte') {
    if (!hasFlag('ponte_liberato')) enterStoryNode('ponte_tratto1');
    else travelTo('ponte_chiuse');
    return;
  }
  if (pt.azione === 'avvia_rotta_bagni') {
    if (!hasFlag('bagni_ripuliti')) enterStoryNode('bagni_tratto1');
    else travelTo('bagni_cenere');
    return;
  }
  if (pt.azione === 'avvia_rotta_darsena') {
    if (!hasFlag('capitolo_1_completato')) enterStoryNode('darsena_tratto1');
    else travelTo('darsena_mastini');
    return;
  }

  // Default point handling
  const badges = applyPointEffects(pt.effetti);
  if (pt.esito) {
    addLog(pt.titolo + ': ' + pt.esito.replace(/\*/g, '').slice(0, 120));
    setEvent(pt.titolo, pt.esito, badges, false);
  }
  if (pt.vai_a) {
    if (!pt.esito) activeEvent = null;
    travelTo(pt.vai_a);
  } else {
    autoSave();
    renderHub();
  }
}


// ---------------- V1.6.1 ANTI-SPAM TAVERN WORK (COOLDOWN + ENE + OUTFIT/SET/GAG/TOY SCENES) ----------------
function openTavernWorkShift() {
  ensureV1State();
  const elapsed = (state.totalMin || 0) - (state.lastTavernWorkMin || -9999);
  if (elapsed < 240) {
    const remH = Math.ceil((240 - elapsed) / 60);
    toast('Hai appena finito un turno! Ottavia ti richiama fra ' + remH + 'h.');
    return;
  }
  if ((state.stats.ene || 0) < 25) {
    toast('💤 Sei Esausto (ENE < 25%)! Dormi nel Covo o bevi un Caffè Nero prima di fare un turno.');
    return;
  }

  const aSet = activeSetOn(state);
  const gagged = !!(state.equip && state.equip.bocca);
  const naked = isPlayerNakedOrHalf();
  const visToy = hasVisibleTailOrToy();
  const setId = aSet ? aSet.def.id : null;

  const completeShift = (oro, xp, lib, preda, timore, ds, title, prose) => {
    state.lastTavernWorkMin = state.totalMin || 0;
    state.stats.oro += oro;
    state.stats.libido = clamp(state.stats.libido + lib, 0, state.stats.libido_max);
    state.stats.dom_sub = clamp(state.stats.dom_sub + ds, -50, 50);
    if (timore || preda) addRep(timore, preda);
    state.ottavia.affetto = clamp((state.ottavia.affetto || 0) + 5, 0, 100);
    const b = ['+' + oro + ' Oro', '-20% ENE', '+90 min'];
    if (preda) b.push('+' + preda + ' Preda');
    if (timore) b.push('+' + timore + ' Timore');
    awardXp(xp, b);
    advanceMinutes(90);
    spendEnergy(20, false);
    setMusic('hub');
    closeModal();
    setEvent(title, prose, b);
    autoSave();
  };

  // 1. GAGGED SHIFT
  if (gagged) {
    setMusic('intimate');
    const gagNm = CAT_MAP[state.equip.bocca] ? CAT_MAP[state.equip.bocca].nome : 'il bavaglio';
    openModal('🤐 Turno Imbavagliato alla Lanterna Spenta',
      '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
        'Ti presenti al turno con **' + gagNm + '** stretto tra i denti. **Ottavia** ti osserva divertita mentre ti mette in mano il vassoio pesante di boccali: «Almeno non risponderai male ai clienti. Vediamo quanto ci mettono a capire che non puoi nemmeno gridare.»\n\nAl tavolo dei mercanti un uomo tarchiato nota subito le cinghie attorno alla tua testa e si piega in avanti ridendo sporco, sventolando monete d\'argento davanti alla tua faccia: «Ehi mut{o/a}, versami la birra restando in ginocchio accanto alla sedia… e lasciati tenere per il collo mentre bevo!»'
      ) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="tw-g1">Mugola secco, posa il boccale con forza e passa al tavolo dopo (+26 Oro, +18 XP, +4 Preda)</button>' +
        '<button type="button" class="btn-sm pink" id="tw-g2">Inginocchiati accanto al mercante mentre ti palpa e ti tira il bavaglio (+48 Oro, +30 Voglia, +9 Preda, -5 Dom)</button>' +
      '</div>');
    $('tw-g1').onclick = () => completeShift(26, 18, 12, 4, 2, 0, 'Turno Silenzioso', 'Incassi le risate della sala sbattendo i boccali sul legno senza chinare lo sguardo. A fine turno hai la mascella indolenzita dal cuoio, ma Ottavia ti allunga 26 monete ridendo sotto i baffi.');
    $('tw-g2').onclick = () => completeShift(48, 22, 30, 9, 0, -5, 'Servizio Muto in Ginocchio', 'Ti inginocchi accanto alla sedia del mercante tra le risa dei suoi compagni: lui ti tiene la nuca ferma giocherellando con le cinghie del bavaglio e ti infila la mano sotto gli abiti prima di lasciarti piovere **48 Oro** nel grembiule.');
    return;
  }

  // 2. NAKED / HALF-NAKED SHIFT (3 varied stories, anti-repeat!)
  if (naked) {
    setMusic('intimate');
    const nakedIntros = [
      'Arrivi dietro il bancone completamente espost{o/a} all\'aria calda del camino. **Ottavia** scuote la testa divertita passandoti il vassoio: «Niente vestiti, niente scuse: i tavoli sul fondo sono pieni di scaricatori freschi di paga e hanno gli occhi incollati sul tuo corpo.»',
      'La sala ammutolisce un secondo quando spunti nudo tra le colonne con due brocche di birra scura, poi esplode in fischi e pacche sui tavoli. Un mercante di seta ti chiama col dito tintinnando un borsello pesante: «Vieni a versare qui, bellezza… pago bene ogni minuto che resti fermo davanti a noi.»',
      'Sotto la luce bassa delle lanterne a olio ogni passo nudo tra i tavoli attira mani ruvide e proposte sfacciate. Ottavia ti strizza l\'occhio da dietro il bancone: «Fatti furb{o/a}: stasera puoi uscire di qui con abbastanza oro da comprarti un armadio intero.»'
    ];
    const intro = pickFreshScene(nakedIntros, 'tav_naked_intro');
    openModal('🔥 Turno Nudo alla Lanterna Spenta (Hardcore)',
      '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(intro) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="nw-basic">Servi ai tavoli a testa alta ignorando fischi e mani (+28 Oro, +18 XP, +5 Preda)</button>' +
        '<button type="button" class="btn-sm pink" id="nw-touch">Lascia che i clienti ti palpeggino e ti infilino monete addosso (+48 Oro, +28 Voglia, +10 Preda)</button>' +
        '<button type="button" class="btn-sm danger" id="nw-kneel">Servi il mercante ubriaco in ginocchio sotto il tavolo (+72 Oro, +42 Voglia, +14 Preda, -7 Dom)</button>' +
      '</div>');
    $('nw-basic').onclick = () => completeShift(28, 18, 14, 5, 0, 0, 'Turno Nudo Completato', 'Ignori gli sguardi affamati portando birra tra i tavoli completamente espost{o/a}. A fine turno Ottavia ti getta 28 monete: «Coraggio non te ne manca — ora vai in Bottega a comprarti vestiti di scorta!»');
    $('nw-touch').onclick = () => completeShift(48, 22, 28, 10, 0, -4, 'Mance Sporche in Sala', 'Sorridi lasciando che mani ruvide ti palpeggino le chiappe e il petto nudo a ogni boccale servito: le monete d\'oro piovono sul vassoio fino a farti incassare **48 Oro** con le guance in fiamme!');
    $('nw-kneel').onclick = () => completeShift(72, 25, 42, 14, 0, -7, 'Servizio Sotto il Tavolo', 'Scendi sulle ginocchia sotto il tavolo scuro del mercante mentre la taverna ride intorno: lavori di bocca e di mani finché l\'uomo non esplode gettandoti **72 Oro** sul pavimento. Abbastanza per comprarti un guardaroba intero… ma ora mezza Kharven ti guarda come una preda!');
    return;
  }

  // 3. THEMED BDSM SET SHIFTS (BUNNY / MAID / SUORA)
  if (setId === 'bunny' || setId === 'maid' || setId === 'suora') {
    setMusic('intimate');
    const setTexts = {
      bunny: 'Entri in sala con il tuo **Set Coniglietta** lucido e le orecchie alte che catturano subito la luce rossa del camino. Un boato di fischi accoglie ogni tuo passo sui tacchi: Ottavia ride aprendo il registro delle mance: «Se giri vestit{o/a} così nei miei tavoli, stasera triplichiamo l\'incasso!» Due mercanti ti chiamano al tavolo privato tirandoti piano il bordo del body per farti sedere sulle loro ginocchia.',
      maid: 'Il grembiule bianco di pizzo del tuo **Set Maid Gotica** manda in delirio mezza Lanterna Spenta. Ogni volta che ti chini a raccogliere un boccale le calze autoreggenti e le giarrettiere attirano mani e monete d\'argento: un cliente ben vestito ti sussurra di servirgli la bottiglia nel separé dietro le tende in cambio di una mancia pesante.',
      suora: 'La tua **Tunica da Suora Oscura** spaccata sul petto crea un silenzio elettrizzato tra i tavoli prima che scoppino risate blasfeme e applausi: «Una novizia dell\'Eclissi che porta birra? Stasera voglio confessarmi con lei!» Un gruppo di mercenari fa tintinnare un mucchietto d\'oro sul legno chiedendoti una «benedizione privata».'
    };
    openModal('✦ Turno Speciale · ' + aSet.def.nome,
      '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(setTexts[setId]) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="ts-flirt">Sfrutta il costume: stuzzica i tavoli senza concedere troppo (+42 Oro, +22 XP, +4 Preda)</button>' +
        '<button type="button" class="btn-sm pink" id="ts-sep">Accetta la proposta nel separé per la mancia grossa (+66 Oro, +35 Voglia, +9 Preda, -5 Dom)</button>' +
      '</div>');
    $('ts-flirt').onclick = () => completeShift(42, 22, 16, 4, 0, 2, 'Mance d\'Oro (' + aSet.def.nome + ')', 'Giochi con gli sguardi della sala inclinandoti quanto basta per far piovere monete sul vassoio senza lasciare che ti mettano davvero le mani addosso. Ottavia applaude divertita contandoti **42 Oro** a fine turno!');
    $('ts-sep').onclick = () => completeShift(66, 26, 35, 9, 0, -5, 'Separé della Lanterna (' + aSet.def.nome + ')', 'Ti infili dietro la tenda di velluto scuro lasciando che le mani avide del cliente sollevino il costume e si sfoghino tra palpate e carezze bollenti: ne esci con le guance infuocate e **66 Oro** sonanti in tasca!');
    return;
  }

  // 4. MISTRESS / RIGGER / HIGH TIMORE SHIFT
  if (setId === 'mistress' || setId === 'rigger' || (state.rep && state.rep.timore >= 40)) {
    setMusic('intimate');
    openModal('⚔ Turno da Padrone alla Lanterna Spenta',
      '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
        'Quando attraversi la sala' + (aSet ? ' nel tuo **' + aSet.def.nome + '**' : ' con la tua fama da padrone dei Bassifondi') + ', il baccano cala di un\'ottava. Nessuno osa allungare una mano; anzi, un ricco commerciante di pellicce in un angolo continua a fissarti gli stivali con gli occhi umidi, poi ti ferma a mezza voce: «Ti pago **50 Oro** subito se mi umili cinque minuti nel corridoio e mi fai baciare lo stivale…»'
      ) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="tm-dom">Trascinalo nel corridoio, mettilo in ginocchio sotto lo stivale e prendi i 50 Oro (+50 Oro, +6 Timore, +5 Dom)</button>' +
        '<button type="button" class="btn-sm" id="tm-work">Ignoralo e finisci il turno di sorveglianza per Ottavia (+32 Oro, +20 XP, +3 Timore)</button>' +
      '</div>');
    $('tm-dom').onclick = () => completeShift(50, 24, 15, 0, 6, 5, 'Cliente Sottomesso (+50 Oro)', 'Lo spingi contro la parete del corridoio costringendolo in ginocchio a leccarti la punta dello stivale mentre gli tieni i capelli stretti nel pugno: l\'uomo trema di estasi umiliata lasciandoti **50 Oro** sull\'unghia!');
    $('tm-work').onclick = () => completeShift(32, 20, 0, 0, 3, 2, 'Ordine nella Sala', 'Basta la tua presenza tra i tavoli per tenere calmi i mercenari più ubriachi fino a chiusura. Ottavia ti paga 32 monete con un sorriso complice.');
    return;
  }

  // 5. VISIBLE TOY / TAIL / COLLAR SHIFT
  if (visToy) {
    setMusic('intimate');
    openModal('🔥 Turno con ' + visToy.nome + ' in Vista',
      '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
        'Lavori tra i tavoli portando addosso **' + visToy.nome + '** bene in vista. Non passa un quarto d\'ora che una coppia di mercenari al tavolo del camino nota il dettaglio e scoppia a ridere chiamandoti vicino: «Ehi! Ti danno 38 monete se fai un giro di sala sculettando per noi e lasci che ti tiriamo piano quello che hai addosso!»'
      ) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="tv-yes">Accetta la provocazione per i 38 Oro (+38 Oro, +24 Voglia, +6 Preda)</button>' +
        '<button type="button" class="btn-sm" id="tv-no">Sputa a terra e finisci il turno normale (+24 Oro, +18 XP)</button>' +
      '</div>');
    $('tv-yes').onclick = () => completeShift(38, 20, 24, 6, 0, -3, 'Provocazione in Taverna', 'Reggi il gioco mentre la coppia ride e ti sfiora il vincolo/coda davanti a mezza sala, strappandoti un brivido caldo e un mucchio di **38 Oro** in mance!');
    $('tv-no').onclick = () => completeShift(24, 18, 8, 2, 1, 1, 'Turno Completato', 'Ignori le battute sporche portando a termine il servizio in cantina e ai tavoli (+24 Oro).');
    return;
  }

  // 6. NORMAL CLOTHED SHIFT — 4 distinct atmospheric stories (anti-repeat!)
  const normalStories = [
    {
      t: 'Turno ai Tavoli — Voci sui Vicari',
      d: 'Spacchi legna per il camino, porti botti pesanti dalla cantina e servi birra scura ai mercenari. Un vecchio fabbro con le mani nere di fuliggine fissa il tuo collare spezzato e bisbiglia sopra il boccale: «Quell\'acciaio non viene dalle forge dei canali… è lega della Guglia. Qualcuno lassù trema sapendo che sei ancora vivo.» Ottavia ti versa 24 monete sul bancone.'
    },
    {
      t: 'Turno in Cantina — Contrabbandieri di Seta',
      d: 'Aiuti Ottavia a sistemare una partita di botti appena scaricate dal molo di notte. Due contrabbandieri mezzi brilli parlano dei convogli di schiavi diretti alla **Corte di Velluto** e di come Marrok prenda una fetta su ogni carro che passa dal Ponte delle Chiuse. Finisci il turno sudato ma più ricco di 24 monete.'
    },
    {
      t: 'Turno di Sera — Rissa Sventata',
      d: 'A metà serata due scaricatori ubriachi mettono mano ai coltelli per una cameriera: ti pianti in mezzo ai due appoggiando una mano pesante sul tavolo e basta il tuo sguardo freddo a farli risedere borbottando. Ottavia fischia ammirata da dietro il bancone e ti aggiunge un piccolo extra (+26 Oro).'
    },
    {
      t: 'Turno al Bancone — Clima nei Bassifondi',
      d: 'Asciugando boccali accanto a Ottavia osservi il via vai di Kharven: padroni col guinzaglio corto, mercanti d\'olio e agenti dei Vicari che scrutano le ombre. Tra una chiacchiera e una battuta tagliente con la locandiera, il turno scivola via lasciandoti 24 monete in tasca.'
    }
  ];
  const picked = normalStories[Math.floor(Math.random() * normalStories.length)];
  completeShift(picked.t.includes('Sventata') ? 26 : 24, 18, 0, 0, 1, 0, picked.t, picked.d);
}

// ---------------- OTTAVIA RELATIONSHIP PATH (12h COOLDOWN + ENE + 3 PROGRESSIVE STAGES!) ----------------
function openOttaviaPrivateModal() {
  ensureV1State();
  const elapsed = (state.totalMin || 0) - (state.lastOttaviaPrivMin || -9999);
  if (elapsed < 720) {
    const remH = Math.ceil((720 - elapsed) / 60);
    toast('Ottavia è occupata con la sala: torna nel retrobottega fra ' + remH + 'h.');
    return;
  }
  if ((state.stats.ene || 0) < 20) {
    toast('💤 Sei troppo Esausto per restare sveglio nel retrobottega! Dormi prima.');
    return;
  }

  setMusic('intimate');
  const aff = state.ottavia.affetto || 0;
  const stage = aff >= 70 ? 3 : (aff >= 35 ? 2 : 1);
  const stageLbl = stage === 3 ? 'Padroni della Lanterna' : (stage === 2 ? 'Complicità Bollente' : 'Intesa Nascente');

  const intros = {
    1: 'Ottavia chiude il chiavistello del retrobottega tra i barili di vino speziato, sciogliendosi i capelli scuri e squadrandoti con uno sguardo caldo e curioso: «Hai salvato la mia sala e hai dimostrato fegato. Qui dietro non ci guarda nessuno… vediamo di che pasta sei fatt{o/a} davvero.»',
    2: 'Appena varcate la porta del magazzino, **Ottavia** ti afferra per il bavero spingendoti contro le botti di quercia con un sorriso complice e affamato: «Ti aspettavo da un\'ora. Ogni volta che passi dietro quel bancone mi fai venire voglia di chiudere la taverna in anticipo… chi detta il ritmo stasera?»',
    3: 'La luce ambrata della lanterna accende la pelle nuda di **Ottavia**, che ti attende già sbottonata sul tavolo di cantina tra due calici di vino scuro e una corda di cuoio morbido: «Ormai questo quartiere parla solo di noi due. Nessun segreto, nessun freno — prendimi o lasciati prendere fino in fondo, mio {Signore/Signora}.»'
  };

  const html =
    '<div class="m-card"><div class="m-row"><strong>Ottavia — ' + stageLbl + '</strong><span class="pill-gold">Intesa: ' + aff + '/100 (Stadio ' + stage + '/3)</span></div>' +
    '<div class="scene-desc" style="font-size:15.5px">' + fmtProse(intros[stage]) + '</div></div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="ott-dom">Prendi Ottavia da Dom sui barili (+12 Intesa, +8 Dom, -15% ENE)</button>' +
      '<button type="button" class="btn-sm pink" id="ott-sub">Lasciati legare e disciplinare da Ottavia (+12 Intesa, -8 Dom, -15% ENE)</button>' +
      '<button type="button" class="btn-sm" id="ott-drink">Bevi la sua riserva segreta parlando dei Quattro Vicari (+30 HP, +15 MP, +8 Intesa)</button>' +
    '</div>';
  openModal('🍷 Retrobottega Privato · Ottavia', html);

  const domScenes = {
    1: 'La afferri per i fianchi sodi sollevandole la gonna pesante sui barili di quercia. **Ottavia** ride rauca mordendosi il labbro mentre la pieghi sotto il tuo ritmo pesante, schiaffeggiandole le chiappe piene finché la locandiera più tosta dei Bassifondi non esplode in un orgasmo lungo tra le tue mani: «Cazzo… hai davvero le mani di un padrone!»',
    2: 'Non perdi tempo in convenevoli: le torci entrambi i polsi dietro la schiena bloccandoli col suo stesso grembiule di cuoio e la sbatti prona sul tavolo dei vini. **Ottavia** geme sporca contro il legno mentre la scopi profonda e spietata alternando schiaffi sulle natiche a carezze sul clitoride, finché non ti graffia le braccia venendo due volte di fila tra spasmi bollenti.',
    3: 'Con la confidenza assoluta di chi condivide il potere sui Bassifondi, le fai indossare il collare morbido sul collo sudato e la guidi prima in ginocchio a usare la bocca fino in fondo, poi la sollevi di peso sui barili portandola al culmine tra morsi, spinte profonde e risate senza fiato: «Quando saliremo alla Corte di Velluto,» ansima baciandoti il collo, «bruceremo quel posto insieme.»'
  };
  const subScenes = {
    1: '**Ottavia** ti spinge di schiena sul tavolo di cantina con una forza sorprendente, ti slaccia gli abiti e ti blocca i polsi sopra la testa col suo grembiule di cuoio. Con la sicurezza di una donna che comanda i Bassifondi da vent\'anni ti cavalca e ti munge senza lasciarti tregua finché non vieni tremando sotto di lei.',
    2: 'Con un sorriso predatorio **Ottavia** ti fa scendere in ginocchio tra le sue cosce aperte sul bordo del barile: «Prima mi fai godere con quella lingua, poi decido io se puoi venire.» Ti tiene la testa stretta tra le mani guidando ogni tuo movimento finché non esplode sulla tua bocca, per poi premiarti portandoti al culmine con mani esperte.',
    3: 'Senza una parola **Ottavia** ti incatena con dolcezza spietata agli anelli della trave bassa, ti copre d\'olio caldo e ti fa edging lungo e tormentoso sussurrandoti nell\'orecchio quanto le piace vedere il terrore dei Bassifondi piegato e tremante sotto le sue mani — finché non ti concede un orgasmo devastante che ti svuota completamente.'
  };

  const finishOtt = (affGain, domRelDelta, dsDelta, title, prose, extraBadges) => {
    state.lastOttaviaPrivMin = state.totalMin || 0;
    state.ottavia.affetto = clamp((state.ottavia.affetto || 0) + affGain, 0, 100);
    state.ottavia.dom_rel = clamp((state.ottavia.dom_rel || 0) + domRelDelta, -50, 50);
    state.stats.dom_sub = clamp(state.stats.dom_sub + dsDelta, -50, 50);
    advanceMinutes(45);
    spendEnergy(15, false);
    sfx('win'); setMusic('hub'); closeModal();
    setEvent(title, prose, extraBadges);
    autoSave();
  };

  $('ott-dom').onclick = () => {
    state.stats.libido = 0; addRep(4, 0);
    finishOtt(12, 10, 8, 'Ottavia — Percorso Dom (Stadio ' + stage + ')', domScenes[stage], ['+12 Intesa Ottavia', '+8 Dom', '-15% ENE', 'Libido 0']);
  };
  $('ott-sub').onclick = () => {
    state.stats.libido = 0;
    finishOtt(12, -10, -8, 'Ottavia — Percorso Sub (Stadio ' + stage + ')', subScenes[stage], ['+12 Intesa Ottavia', '-8 Dom', '-15% ENE', 'Libido 0']);
  };
  $('ott-drink').onclick = () => {
    state.stats.hp = clamp(state.stats.hp + 30, 1, state.stats.hp_max);
    state.stats.mp = clamp(state.stats.mp + 15, 0, state.stats.mp_max);
    finishOtt(8, 0, 0, 'Riserva Segreta di Ottavia', 'Sorseggi vino scuro e caldo seduto accanto a Ottavia mentre ti racconta retroscena sui Quattro Vicari e sulla Corte di Velluto (+30 HP, +15 MP).', ['+30 HP', '+15 MP', '+8 Intesa Ottavia']);
  };
}

// ---------------- DEFINITIVE UPGRADEABLE TENT (TIERS 1/2/3 + PARTY-AWARE + AMBUSH RISK) ----------------
function openTendaModal() {
  ensureV1State();
  const atBase = state.hub === 'covo_sotterraneo' || state.hub === 'stanza_ottavia';
  const tier = state.tentTier || 0;
  const canCamp = tier > 0 || atBase;
  const tentNames = ['Nessuna', 'Tenda da Spedizione (Tier 1)', 'Tenda Rinforzata (Tier 2)', 'Padiglione della Corte (Tier 3)'];
  const sleepEne = atBase ? 100 : (tier === 3 ? 95 : tier === 2 ? 80 : 65);

  let html = '<div class="m-card"><div class="m-row"><strong>⛺ ' + (atBase ? 'Riposo & Alcova (' + (state.hub === 'covo_sotterraneo' ? currentCovoTier().nome : 'Stanza 3') + ')' : esc(tentNames[tier])) + '</strong><span class="pill-gold">ENE: ' + (state.stats.ene || 0) + '% · Igiene ' + state.survival.igiene + '%</span></div>' +
    '<div class="muted" style="font-size:12px">' + (tier > 0 ? 'La tua Tenda è **definitiva** (non si consuma mai). Recupero sonno: **+' + sleepEne + '% ENE**.' : 'Compra una Tenda alla Bottega o al Mercato Clandestino per accamparti definitivamente durante le spedizioni!') + '</div></div>';

  if (!canCamp) {
    openModal('⛺ Tenda & Accampamento', html + '<div class="m-card">Non hai ancora acquistato la **Tenda da Spedizione** alla Bottega in Piazza dei Canali (oppure torna al tuo Covo / Stanza 3 per dormire gratis).</div>');
    return;
  }

  // Outside base, only Active Party + Sera are with you! At Covo, all Subs + Sera are available!
  const availableCompanions = atBase ? state.prigioniere : getActivePartyMembers();
  const validIds = new Set(state.sera.sveglia ? ['sera'] : []);
  availableCompanions.forEach(p => validIds.add(p.id));
  tendaSelected = tendaSelected.filter(id => validIds.has(id));
  if (!tendaSelected.length && validIds.size) tendaSelected = [Array.from(validIds)[0]];

  const riskyPrig = !atBase ? availableCompanions.find(p => p.rango !== 'sottomessa' && (p.obbedienza || 0) < 65) : null;
  const riskPct = riskyPrig ? (tier === 3 ? 0 : tier === 2 ? 15 : 38) : 0;

  html += '<div class="m-card"><div class="chip-row">' +
    '<button type="button" class="btn-crimson" id="t-sleep">🌙 Dormi (' + (atBase ? '7h · Full 100% ENE' : '5h · +' + sleepEne + '% ENE') + ')</button>' +
    '<button type="button" class="btn-sm" id="t-eat"' + (bagQty('razioni_viaggio') ? '' : ' disabled') + '>🍖 Mangia Razione (' + bagQty('razioni_viaggio') + ')</button>' +
    '<button type="button" class="btn-sm" id="t-wash"' + (bagQty('otre_sapone') ? '' : ' disabled') + '>🧼 Lavati (' + bagQty('otre_sapone') + ')</button>' +
  '</div>' +
  (riskPct > 0 ? '<div class="debuff-txt" style="margin-top:4px">⚠ Attenzione: stai dormendo fuori città con **' + esc(riskyPrig.nome.split(',')[0]) + '** (Obbedienza ' + riskyPrig.obbedienza + '% < 65%): rischio imboscata/fuga notturna **' + riskPct + '%**!</div>' : '') +
  '</div>';

  const hasPortMach = ['fm_doppia', 'fm_pesante', 'fm_compatta', 'sucker_portatile', 'pompa_seno', 'pompa_cazzo'].some(id => availEquipQty(id) > 0);
  html += '<div class="ps-box">' +
    '<div class="m-row"><strong>🔥 Sessione Privata Sandbox v2.0 (3–4 Step Interattivi)</strong><span class="pill-gold">Dom · Sub · Gruppo · Baule Live</span></div>' +
    '<div class="muted" style="font-size:12px">Scegli la stanza/postazione, i partecipanti (1 Sub, Gruppo, Sera Demoniaca), cambia toys dal Baule in diretta, usa Fuck Machine &amp; Cavallina, e chiudi con Aftercare o lasciandola legata!</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="t-open-sandbox-dom">👑 Avvia Sessione Privata (DOM)</button>' +
      '<button type="button" class="btn-sm pink" id="t-open-sandbox-sub">🔥 Avvia Sessione Privata (SUB)</button>' +
      (!atBase && hasPortMach ? '<button type="button" class="btn-sm ok" id="t-port-mach">⚙ Usa Macchinari Portatili in Tenda (+Fluido)</button>' : '') +
    '</div>' +
  '</div>';

  if (validIds.size) {
    const chips = (state.sera.sveglia ? '<button type="button" class="chip' + (tendaSelected.includes('sera') ? ' active' : '') + '" data-tw="sera">✦ Sera (Forma Umana)</button>' : '') +
      availableCompanions.map(p => '<button type="button" class="chip' + (tendaSelected.includes(p.id) ? ' active' : '') + '" data-tw="' + p.id + '">⛓ ' + esc(p.nome.split(',')[0]) + '</button>').join('');
    html += '<div class="m-card"><strong>Intimità in ' + (atBase ? 'Alcova' : 'Tenda') + ' (' + (atBase ? 'Covo' : 'Scorta Attiva') + ')</strong>' +
      '<div class="muted" style="font-size:12px">Seleziona chi coinvolgere (singolo o scena a tre con Sera/scorta):</div>' +
      '<div class="chip-row">' + chips + '</div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-sm pink" data-ta="orale">👄 Orale / Deep Throat</button>' +
        '<button type="button" class="btn-sm pink" data-ta="penetrazione">🔥 Penetrazione &amp; Dominio</button>' +
        '<button type="button" class="btn-sm pink" data-ta="anale">⛓ Anale / Gioco Intenso</button>' +
        '<button type="button" class="btn-sm danger" data-ta="sottomissione">🔒 Cedi il Comando (Scena Sub)</button>' +
      '</div></div>';
  } else {
    html += '<div class="m-card"><div class="muted" style="font-size:12px">Nessuna compagna presente qui con te (porta 1–2 Sub al guinzaglio dalla scheda Sub o risveglia Sera).</div></div>';
  }

  openModal('⛺ ' + (atBase ? 'Alcova & Riposo' : tentNames[tier]), html);

  if ($('t-open-sandbox-dom')) $('t-open-sandbox-dom').onclick = () => openPrivateSessionSetup('dom');
  if ($('t-open-sandbox-sub')) $('t-open-sandbox-sub').onclick = () => openPrivateSessionSetup('sub');
  if ($('t-port-mach')) $('t-port-mach').onclick = () => {
    ensureStep5State();
    const fk = state.genere === 'donna' ? 'squirt_nettare' : 'essenza_sperma';
    state.fluids[fk] = (state.fluids[fk] || 0) + 1;
    advanceMinutes(30, true); awardXp(35);
    sfx('win'); closeModal();
    setEvent('⚙ Macchinari Portatili in Tenda', 'Monti la tua **Fuck Machine / Sucker portatile** sul tappeto della tenda raccogliendo una fiala calda da vendere o distillare al rientro al Covo!', ['+1 Fluido in Cantina', '+35 XP']);
    autoSave(); renderHud();
  };
  $('t-sleep').onclick = () => {
    closeModal();
    if (riskPct > 0 && Math.random() * 100 < riskPct) {
      openTentNightAmbush(riskyPrig);
      return;
    }
    performSleep(atBase ? 7 : 5, sleepEne, atBase ? (state.hub === 'covo_sotterraneo' ? currentCovoTier().nome : 'Stanza 3') : tentNames[tier]);
  };
  $('t-eat').onclick = () => {
    if (!removeBag('razioni_viaggio', 1)) return;
    state.survival.sazieta = 100;
    state.stats.hp = clamp(state.stats.hp + 25, 1, state.stats.hp_max);
    state.stats.ene = clamp((state.stats.ene || 0) + 10, 0, 100);
    toast('Razione consumata (+25 HP, +10% ENE)');
    autoSave(); renderHud(); openTendaModal();
  };
  $('t-wash').onclick = () => {
    if (!removeBag('otre_sapone', 1)) return;
    state.survival.igiene = 100;
    toast('Igiene ripristinata al 100%!');
    autoSave(); renderHud(); openTendaModal();
  };
  $('modal-body').querySelectorAll('[data-tw]').forEach(b => b.onclick = () => {
    const id = b.dataset.tw;
    if (tendaSelected.includes(id)) {
      if (tendaSelected.length > 1) tendaSelected = tendaSelected.filter(x => x !== id);
    } else tendaSelected.push(id);
    openTendaModal();
  });
  $('modal-body').querySelectorAll('[data-ta]').forEach(b => b.onclick = () => {
    const act = b.dataset.ta;
    const names = tendaSelected.map(id => id === 'sera' ? 'Sera' : (availableCompanions.find(p => p.id === id)?.nome.split(',')[0] || 'Compagna'));
    const whoStr = names.join(' e ');
    const isGroup = names.length >= 2;
    const placeStr = atBase ? 'sui cuscini scuri del tuo Covo' : 'al riparo stretto della tua Tenda da campo';

    const sceneMap = {
      orale: 'Sotto la lanterna bassa ' + placeStr + ', fai inginocchiare **' + whoStr + '** davanti a te.' + (isGroup ? ' Si alternano e collaborano con le bocche calde e le lingue lucide di saliva, gareggiando tra loro per strapparti il gemito più forte mentre tieni le loro teste tra le tue mani.' : ' Le afferri i capelli guidandole il ritmo profondo della gola finché la saliva non le bagna il mento e gli occhi lucidi non restano fissi sui tuoi fino allo scoppio finale.'),
      penetrazione: 'Spogli del tutto **' + whoStr + '** ' + placeStr + ' godendoti il calore della pelle nuda nel silenzio della notte.' + (isGroup ? ' Le pieghi fianco a fianco alternando spinte profonde e schiaffi secchi da una all\'altra, mentre una ti bacia il collo e lecca la compagna finché non esplodete insieme in un groviglio di sudore e fiati rotti.' : ' La blocchi sotto di te con spinte lunghe e profonde che le strappano gemiti rochi fino a farla venire stretta attorno a te proprio mentre ti svuoti completamente.'),
      anale: 'Scaldi bene le mani d\'olio ' + placeStr + ' e pieghi **' + whoStr + '** a pancia in giù esponendo le natiche nude alla luce tremolante. Dilati l\'anello stretto con pazienza feroce prima di affondare fino alla base: i muscoli tremano e cedono centimetro dopo centimetro finché non la/le porti a un orgasmo intenso e tremante.',
      sottomissione: 'Per una notte lasci cadere il peso del comando ' + placeStr + ' consegnando corde e iniziativa a **' + whoStr + '**. Con un sorriso affamato ti spogliano, ti bloccano i polsi sopra la testa e si prendono tutto il piacere che vogliono sul tuo corpo, alternando baci sporchi, morsi e cavalcate implacabili finché non crolli svuotat{o/a} e docile.'
    };

    state.stats.libido = 0;
    state.stats.dom_sub = clamp(state.stats.dom_sub + (act === 'sottomissione' ? -6 : 5), -50, 50);
    if (tendaSelected.includes('sera')) state.sera.fiducia = clamp(state.sera.fiducia + 4, 0, 100);
    tendaSelected.forEach(id => {
      const pr = state.prigioniere.find(x => x.id === id);
      if (pr) {
        ensureSubStats(pr);
        pr.obbedienza = clamp((pr.obbedienza || 0) + (act === 'sottomissione' ? 2 : 5), 0, 100);
        pr.voglia = clamp(pr.voglia + 20, 0, 100);
        pr.stress = clamp((pr.stress || 0) - 8, 0, 100);
      }
    });
    advanceMinutes(45);
    spendEnergy(10, false);
    closeModal();
    setEvent('Notte in ' + (atBase ? 'Alcova' : 'Tenda') + ' con ' + whoStr, sceneMap[act] || sceneMap.penetrazione, ['Libido Azzerata', '-10% ENE', '+45 min']);
    autoSave();
  });
}

function openTentNightAmbush(prig) {
  const P = prig.nome.split(',')[0];
  setMusic('combat');
  openModal('⚠ Imboscata Notturna in Tenda!',
    '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
      'Nel cuore della notte ti svegli di soprassalto sentendo il fruscio del telo e il clic metallico della corda: **' + P + '** (ancora poco obbediente!) è riuscita ad allentare il suo nodo e ti è già addosso con una fune tra le mani per legarti nel sonno e scappare!'
    ) + '</div></div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="ta-pin">Bloccala al volo e rimettila in riga sul tappeto! (Test ATK)</button>' +
      '<button type="button" class="btn-sm danger" id="ta-let">Troppo assonnato: subisci il suo contrattacco!</button>' +
    '</div>');
  $('ta-pin').onclick = () => {
    closeModal(); setMusic('hub');
    advanceMinutes(240, true);
    state.stats.ene = clamp((state.stats.ene || 0) + 45, 0, 100);
    if (effStat('atk') + Math.floor(Math.random() * 8) >= 12) {
      prig.obbedienza = clamp((prig.obbedienza || 0) + 10, 0, 100);
      setEvent('Ribellione Stroncata in Tenda!', 'La afferri al volo per il polso ribaltandola subito sul tappeto della tenda! Dopo una lezione severa e senza sconti, **' + P + '** china la testa tremante (+10% Obbedienza) e finisci la notte al sicuro.', ['+10% Obb. ' + P, '+45% ENE']);
    } else {
      state.party = state.party.filter(id => id !== prig.id);
      state.equip.polsi = state.equip.polsi || 'polsiere_cuoio';
      state.stats.oro = Math.max(0, state.stats.oro - 15);
      setEvent('Ti ha Legato nel Sonno!', '**' + P + '** ti coglie ancora intontito dal sonno: ti stringe le **Polsiere in Cuoio** ai polsi, ti sfila 15 monete e sguscia via nella nebbia rientrando poi spaventata al Covo (non è più in scorta).', ['Legato!', '-15 Oro', '+45% ENE']);
    }
    autoSave();
  };
  $('ta-let').onclick = () => {
    closeModal(); setMusic('hub');
    advanceMinutes(240, true);
    state.stats.ene = clamp((state.stats.ene || 0) + 40, 0, 100);
    state.equip.polsi = state.equip.polsi || 'polsiere_cuoio';
    state.stats.libido = clamp(state.stats.libido + 35, 0, 100);
    state.stats.dom_sub = clamp(state.stats.dom_sub - 6, -50, 50);
    setEvent('Ribaltato nella Tua Stessa Tenda', 'Troppo stanco per reagire, lasci che **' + P + '** ti leghi i polsi e ti cavalchi con ferocia vendicativa fino a farti gemere al buio, prima di crollare sazia al tuo fianco.', ['Legato!', '+35 Voglia', '-6 Dom', '+40% ENE']);
    autoSave();
  };
}

// ---------------- REWRITTEN MONDO VIVO IN PIAZZA (6 RICH MULTI-PARAGRAPH STORIES!) ----------------
function openMondoVivoPiazza() {
  ensureV1State();
  if ((state.stats.ene || 0) < 12) {
    toast('💤 Sei troppo Esausto per passeggiare in Piazza! Dormi prima.');
    return;
  }
  const party = getActivePartyMembers();
  const aSet = activeSetOn(state);
  const gagged = !!(state.equip && state.equip.bocca);
  const naked = isPlayerNakedOrHalf();

  const stories = [
    {
      id: 'mv_asta_strada',
      t: 'Sfilata dei Mercanti sul Ponte Grande',
      d: 'Sul Ponte Grande un convoglio di mercanti di spezie della Corte di Velluto ha bloccato metà carreggiata: due **ponygirl muscolose** in finimenti completi, morso lucido e stivali a zoccolo trainano un carro carico di sete cremisi mentre un banditore elogia la loro resistenza alla folla.\n\nAppena il banditore incrocia il tuo sguardo — ' + (aSet ? 'soffermandosi sul tuo **' + aSet.def.nome + '**' : (naked ? 'ridendo sfacciato della tua nudità' : 'notando il tuo Collare Spezzato')) + ' — ti fa cenno col frustino: «Ehi tu! Vuoi scommettere 20 monete che sai guidare una pariglia meglio dei miei stallieri, oppure preferisci metterti in mostra accanto al carro per far salire le offerte?»',
      opts: [
        { lbl: 'Prendi le redini con piglio da padrone e doma la pony ribelle! (+28 Oro, +5 Timore, +18 XP)', sub: 'Test Dominio/Forza · Impressioni la folla', fn: () => {
          addRep(5, 0); state.stats.oro += 28; state.stats.dom_sub = clamp(state.stats.dom_sub + 4, -50, 50);
          const b = ['+28 Oro', '+5 Timore', '+4 Dom', '-5% ENE']; awardXp(18, b);
          setEvent('Pariglia Domata sul Ponte', 'Stringi le redini di cuoio con una sicurezza fredda che zittisce subito la ponygirl più nervosa: bastano due comandi secchi e una carezza ferma sul collo per farla trottare a tempo. La folla applaude e il banditore ti paga **28 Oro** togliendosi il cappello.', b);
        }},
        { lbl: 'Sali sul bordo del carro mettendoti in posa per la folla (+35 Oro, +22 Voglia, +7 Preda)', sub: 'Sfrutti gli sguardi sporchi dei mercanti', fn: () => {
          addRep(0, 7); state.stats.oro += 35; state.stats.libido = clamp(state.stats.libido + 22, 0, 100); state.stats.dom_sub = clamp(state.stats.dom_sub - 4, -50, 50);
          setEvent('Spettacolo sul Carro', 'Stai al gioco posando sul legno del carro tra i fischi e le mani lunghe dei mercanti che ti infilano monete ovunque: ne scendi col sangue caldo e **35 Oro** in più in tasca.', ['+35 Oro', '+22 Voglia', '+7 Preda', '-5% ENE']);
        }}
      ]
    },
    {
      id: 'mv_pet_bottega',
      t: 'Il Pet Umano legato fuori dalla Bottega',
      d: 'Davanti alla Bottega del Cuoio un giovane **pet umano** con maschera di cuoio, guanti a zampa chiusi e plug con coda di volpe aspetta in ginocchio sui cuscini con il guinzaglio agganciato a un anello di ferro. Ogni volta che inclina la testa il campanello al collo tintinna piano.\n\nLa sua padrona, una mercante di pelli in corsetto nero, esce proprio in quel momento e ti squadra divertita: «Gli piace ricevere attenzioni dagli sconosciuti mentre aspetta. Per 15 monete puoi dargli gli ordini che vuoi per cinque minuti — oppure, se ti piace di più, puoi metterti tu in ginocchio accanto a lui e vedere quanto paga la strada.»',
      opts: [
        { lbl: 'Paga 15 Oro e usa il Pet davanti alla Bottega (-15 Oro, +20 Voglia, +5 Dom, +4 Timore)', sub: 'Scena esplicita di dominio pubblico', condOro: 15, fn: () => {
          state.stats.oro -= 15; state.stats.libido = clamp(state.stats.libido + 20, 0, 100); state.stats.dom_sub = clamp(state.stats.dom_sub + 5, -50, 50); addRep(4, 0);
          setEvent('Ordini al Pet sulla Strada', 'Afferri il guinzaglio corto costringendo il pet a strisciare fino ai tuoi stivali e a leccarti la punta del cuoio e le dita tra gli applausi della strada: la mercante applaude ammirata dal tuo controllo.', ['-15 Oro', '+5 Dom', '+4 Timore', '+20 Voglia']);
        }},
        { lbl: 'Mettiti in ginocchio accanto al Pet sul cuscino per raccogliere le mance (+30 Oro, +24 Voglia, +8 Preda)', sub: 'Umiliazione pubblica pagata bene', fn: () => {
          state.stats.oro += 30; state.stats.libido = clamp(state.stats.libido + 24, 0, 100); state.stats.dom_sub = clamp(state.stats.dom_sub - 6, -50, 50); addRep(0, 8);
          setEvent('In Ginocchio sui Cuscini', 'Ti inginocchi sul tappeto accanto al pet lasciando che la mercante ti accarezzi i capelli e ti tratti davanti ai passanti come un cucciolo appena preso: la gente ride e getta **30 Oro** nella ciotola.', ['+30 Oro', '+24 Voglia', '+8 Preda', '-6 Dom']);
        }}
      ]
    },
    {
      id: 'mv_vicolo_scambio',
      t: 'Sussurri nel Porticato dei Profumieri',
      d: 'Sotto gli archi bassi dove bruciano incensi d\'ambra e muschio, una donna velata che commercia oli alchemici ti ferma per il braccio osservandoti con occhi acuti: «Hai l\'odore di chi frequenta le sale private dei Bassifondi. Ho due boccette di **Olio Lubrificante Alchemico** appena distillate — 24 monete per tutte e due, ma solo adesso prima che arrivino gli agenti della Corte.»',
      opts: [
        { lbl: 'Compra subito le 2 boccette di Olio Lubrificante (-24 Oro → +2 Olio Lubrificante)', sub: 'Affare scontato (valgono 36 Oro in Bottega!)', condOro: 24, fn: () => {
          state.stats.oro -= 24; addBag('lubrificante_alchemico', 2);
          setEvent('Affare Sotto i Portici', 'Scambi 24 monete con due boccette ancora tiepide di **Olio Lubrificante Alchemico** (12 turni totali di lubrificazione per i tuoi addestramenti!).', ['-24 Oro', '+2 Olio Lubrificante']);
        }},
        { lbl: 'Chiedile invece voci sui Quattro Vicari e sulla Corte di Velluto (+25 XP, +10 MP)', sub: 'Lore & atmosfera gratuita', fn: () => {
          const b = ['+10 MP']; state.stats.mp = clamp(state.stats.mp + 10, 0, state.stats.mp_max); awardXp(25, b);
          setEvent('Voci della Corte di Velluto', 'La donna abbassa la voce dietro il velo: «Lassù nella Corte di Velluto nessuno ti affronta a viso aperto: usano contratti, aste e veleni afrodisiaci. Quando salirai oltre la Darsena, preparati con più di una semplice lama.»', b);
        }}
      ]
    },
    {
      id: 'mv_parata_party',
      t: party.length ? 'Passeggiata al Guinzaglio con ' + party.map(p => p.nome.split(',')[0]).join(' e ') : 'Sfilata della Nobildonna di Velluto',
      d: party.length
        ? 'Attraversi il cuore della Piazza tenendo saldamente al guinzaglio **' + party.map(p => p.nome.split(',')[0]).join(' e ') + '**. Le bancarelle si voltano al vostro passaggio: i mercanti valutano con ammirazione la postura della tua scorta mentre un paio di clienti ricchi si avvicinano offrendo monete per vederla/e obbedire a un tuo comando sul posto.'
        : 'Una nobildonna della Corte di Velluto in corsetto cremisi attraversa la piazza con due schiavi in catene d\'argento al seguito. Incrociando il tuo sguardo si ferma un istante fiutando l\'aura del tuo **Collare Spezzato**: «Interessante… un pezzo d\'ossidiana della Guglia nei Bassifondi. Vedremo se finirai sul nostro palco o tra i nostri compratori.»',
      opts: party.length ? [
        { lbl: 'Imponi una dimostrazione di obbedienza in mezzo alla Piazza (+35 Oro, +6 Timore, +6% Obb.)', sub: 'Sfrutti la tua scorta attiva per oro e rispetto', fn: () => {
          state.stats.oro += 35; addRep(6, 0);
          party.forEach(p => { p.obbedienza = clamp((p.obbedienza || 0) + 6, 0, 100); });
          setEvent('Dimostrazione in Piazza', 'A un solo strattone secco **' + party.map(p => p.nome.split(',')[0]).join(' e ') + '** scendono in ginocchio a mani dietro la schiena baciandoti lo stivale davanti ai mercanti: gli applausi e **35 Oro** di scommesse piovono ai tuoi piedi!', ['+35 Oro', '+6 Timore', '+6% Obb. Scorta']);
        }},
        { lbl: 'Prosegui fiero senza dar corda ai curiosi (+4 Timore, +15 XP)', sub: 'Aumenta il rispetto nei quartieri', fn: () => {
          addRep(4, 0); const b = ['+4 Timore']; awardXp(15, b);
          setEvent('Rispetto lungo i Canali', 'Tiri dritto a testa alta con la tua scorta al passo: i mercanti si scostano lasciandovi strada libera.', b);
        }}
      ] : [
        { lbl: 'Sostieni lo sguardo della nobildonna senza abbassare gli occhi (+5 Timore, +20 XP)', sub: 'Atteggiamento da vecchio Signore', fn: () => {
          addRep(5, 0); const b = ['+5 Timore']; awardXp(20, b);
          setEvent('Sguardo contro Sguardo', 'La nobildonna sorride fredda, poi fa un cenno minimo col capo prima di sparire verso la salita della Corte: «Ci rivedremo nel Capitolo 2, fantasma.»', b);
        }},
        { lbl: 'Falle un inchino provocante baciandole il guanto (+20 Oro di mancia, +5 Preda, +14 Voglia)', sub: 'Gioco sfrontato da Sub/Switch', fn: () => {
          state.stats.oro += 20; addRep(0, 5); state.stats.libido = clamp(state.stats.libido + 14, 0, 100);
          setEvent('Mancia della Corte', 'La nobildonna ridacchia lasciandoti cadere 20 monete d\'oro nel palmo mentre ti accarezza il collare spezzato con le unghie lunghe.', ['+20 Oro', '+5 Preda', '+14 Voglia']);
        }}
      ]
    }
  ];

  const pick = stories[Math.floor(Math.random() * stories.length)];
  let html = '<div class="m-card"><strong>' + esc(pick.t) + '</strong><div class="scene-desc" style="font-size:15.5px">' + fmtProse(pick.d) + '</div></div>';
  html += '<div class="m-card"><div class="chip-row">' + pick.opts.map((o, idx) => {
    const noGold = o.condOro && state.stats.oro < o.condOro;
    return '<button type="button" class="' + (idx === 0 ? 'btn-crimson' : 'btn-sm pink') + '" data-mvo="' + idx + '"' + (noGold ? ' disabled' : '') + '>' + esc(o.lbl) + '</button>';
  }).join('') + '</div></div>';

  openModal('✦ Kharven Viva — Piazza dei Canali', html);
  $('modal-body').querySelectorAll('[data-mvo]').forEach(b => b.onclick = () => {
    const opt = pick.opts[Number(b.dataset.mvo)];
    if (!opt) return;
    advanceMinutes(20);
    spendEnergy(5, false);
    closeModal();
    opt.fn();
    autoSave();
  });
}

