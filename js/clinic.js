/* ==========================================================================
   KHARVEN v2.2 — Modulo 3/8: Piercing, Keyholder, Fabbro, Sarto, Ambulatorio & Medical Play
   ========================================================================== */
'use strict';

// ================= KHARVEN V2.0 STEP 2: PIERCINGS, KEYHOLDER, LUBE & FABBRO =================
function ensurePiercingState(entity) {
  if (!entity) return;
  if (!entity.piercings || typeof entity.piercings !== 'object') entity.piercings = {};
  if (!Array.isArray(entity.piercingLinks)) entity.piercingLinks = [];
  if (typeof entity.piercingPadlockHolder === 'undefined') entity.piercingPadlockHolder = null;
}

function isPiercingCompatible(pDef, entity) {
  if (!pDef || !entity) return false;
  const g = entity.genere || 'uomo';
  if (pDef.anat === 'unisex') return true;
  if (pDef.anat === 'male') return g === 'uomo' || g === 'futa';
  if (pDef.anat === 'female') return g === 'donna';
  return true;
}

function getPiercingDef(pId) {
  return (PIERCINGS && PIERCINGS.items) ? (PIERCINGS.items.find(x => x.id === pId) || null) : null;
}

function hasPiercing(entity, pId) {
  return !!(entity && entity.piercings && entity.piercings[pId]);
}

function isPiercingFresh(entity, pId) {
  if (!hasPiercing(entity, pId)) return false;
  const now = (state && typeof state.totalMin === 'number') ? state.totalMin : 0;
  return (entity.piercings[pId].freshUntil || 0) > now;
}

function hasHealedPiercing(entity, pId) {
  return hasPiercing(entity, pId) && !isPiercingFresh(entity, pId);
}

function piercingFreshRemainingTxt(entity, pId) {
  if (!isPiercingFresh(entity, pId)) return '';
  const now = (state && typeof state.totalMin === 'number') ? state.totalMin : 0;
  const rem = Math.max(1, Math.ceil((entity.piercings[pId].freshUntil || 0) - now));
  const h = Math.floor(rem / 60), m = rem % 60;
  return h > 0 ? (h + 'h ' + m + 'm') : (m + ' min');
}

function canEquipItemWithPiercings(item, entity) {
  if (!item || !item.reqPiercing || !item.reqPiercing.length) return { ok: true };
  ensurePiercingState(entity);
  const missing = [];
  const fresh = [];
  for (const pid of item.reqPiercing) {
    const pd = getPiercingDef(pid);
    const pName = pd ? pd.nome.split(' (')[0] : pid;
    if (!hasPiercing(entity, pid)) missing.push(pName);
    else if (isPiercingFresh(entity, pid)) fresh.push(pName + ' (' + piercingFreshRemainingTxt(entity, pid) + ')');
  }
  if (missing.length) return { ok: false, reason: 'Richiede piercing: ' + missing.join(', ') + ' (vai in Ambulatorio!)' };
  if (fresh.length) return { ok: false, reason: 'Piercing ancora Freschi (impossibile agganciare): ' + fresh.join(', ') };
  return { ok: true };
}

function canApplyPiercingLink(linkDef, entity) {
  if (!linkDef || !entity) return { ok: false, reason: 'Dati non validi.' };
  ensurePiercingState(entity);
  const g = entity.genere || 'uomo';
  if (linkDef.anat === 'male' && g === 'donna') return { ok: false, reason: 'Incompatibile con anatomia femminile.' };
  if (linkDef.anat === 'female' && (g === 'uomo' || g === 'futa')) return { ok: false, reason: 'Richiede anatomia femminile (no uomo/futa).' };
  if (linkDef.reqCollar && !(entity.equip && entity.equip.collo)) return { ok: false, reason: 'Richiede un Collare indossato.' };
  for (const pid of (linkDef.req || [])) {
    const pd = getPiercingDef(pid);
    const pName = pd ? pd.nome.split(' (')[0] : pid;
    if (!hasPiercing(entity, pid)) return { ok: false, reason: 'Manca piercing: ' + pName };
    if (isPiercingFresh(entity, pid)) return { ok: false, reason: pName + ' ancora Fresco (' + piercingFreshRemainingTxt(entity, pid) + ')!' };
  }
  if (linkDef.reqAny && linkDef.reqAny.length) {
    const anyHealed = linkDef.reqAny.some(pid => hasHealedPiercing(entity, pid));
    const anyFresh = linkDef.reqAny.some(pid => isPiercingFresh(entity, pid));
    if (!anyHealed) {
      const names = linkDef.reqAny.map(pid => (getPiercingDef(pid)?.nome || pid).split(' (')[0]).join(' / ');
      return { ok: false, reason: anyFresh ? ('Uno dei piercing (' + names + ') è ancora Fresco!') : ('Serve almeno uno tra: ' + names) };
    }
  }
  return { ok: true };
}

function calcPiercingMods(entity) {
  const m = { ep: 0, res: 0, ctrl: 0, lib_gen: 0, stress: 0, freshCount: 0 };
  if (!entity || !PIERCINGS) return m;
  ensurePiercingState(entity);
  for (const pid of Object.keys(entity.piercings)) {
    const pd = getPiercingDef(pid);
    if (!pd) continue;
    m.ep += pd.ep || 0;
    m.res += pd.res || 0;
    if (isPiercingFresh(entity, pid)) {
      m.freshCount += 1;
      m.lib_gen += 12;
      m.stress += 4;
    }
  }
  for (const lid of (entity.piercingLinks || [])) {
    const ld = (PIERCINGS.links || []).find(x => x.id === lid);
    if (!ld) continue;
    m.ep += ld.ep || 0;
    m.ctrl += ld.ctrl || 0;
    m.lib_gen += ld.lib_gen || 0;
  }
  return m;
}

function getLubeInventoryCount() {
  if (!state) return 0;
  const sources = [state.bag || []];
  // Baule linked automatically when at Covo (full tie-in ready for Step 4 too!)
  if (state.hub === 'covo_sotterraneo') sources.push(state.baule || []);
  let tot = 0;
  for (const src of sources) {
    for (const b of src) {
      const it = CAT_MAP[b.id];
      if (it && it.lube_doses && b.qty > 0) tot += b.qty * it.lube_doses;
    }
  }
  return tot;
}

function keyholderDisplayName(kh) {
  if (!kh) return 'Tu (Chiave Libera)';
  if (kh === 'sera') return 'Sera (Demone del Marchio)';
  if (kh === 'ottavia') return adaptNpcText('Ottavia');
  if (kh === 'vespera') return adaptNpcText('Vespera');
  if (String(kh).startsWith('enemy:')) {
    const eid = String(kh).slice(6);
    const sd = STORY && STORY.scontri ? STORY.scontri[eid] : null;
    return sd ? ('Nemico (' + sd.nome.split('—')[0].trim() + ')') : 'Nemico';
  }
  return String(kh);
}

function openKeyholderChoiceModal(item, onChoose) {
  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>🔒 Chi detiene la Chiave di ' + esc(item.nome) + '?</strong><span class="pill-gold">Keyholder</span></div>' +
      '<div class="muted" style="font-size:12px">Se consegni la chiave a qualcuno, non potrai togliere la castità da solo finché non superi la sua <b>via obbediente</b> (o non paghi il <b>Fabbro Clandestino</b> di notte — con rischio!).</div>' +
    '</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-sm ok" data-kh="self">🔑 La tengo io (Libera)</button>' +
      (state.sera.sveglia ? '<button type="button" class="btn-crimson" data-kh="sera">🦇 Consegna a Sera</button>' : '') +
      '<button type="button" class="btn-sm pink" data-kh="ottavia">🍺 Consegna a ' + esc(adaptNpcText('Ottavia')) + '</button>' +
      '<button type="button" class="btn-sm pink" data-kh="vespera">🩺 Consegna a ' + esc(adaptNpcText('Vespera')) + '</button>' +
    '</div>';
  openModal('🔑 Scelta del Keyholder', html);
  $('modal-body').querySelectorAll('[data-kh]').forEach(b => b.onclick = () => {
    const v = b.dataset.kh;
    if (onChoose) onChoose(v === 'self' ? null : v);
  });
}

function openPiercingStudioModal(targetType, targetId) {
  ensureV1State();
  if (!PIERCINGS || !PIERCINGS.items) { openModal('Studio Piercing', '<div class="m-card">Dati piercing non caricati.</div>'); return; }
  pierceTargetType = targetType || pierceTargetType || 'pg';
  pierceTargetId = pierceTargetType === 'pg' ? null : (targetId || pierceTargetId || (state.prigioniere[0] && state.prigioniere[0].id));
  const isPg = pierceTargetType === 'pg';
  const target = isPg ? state : (state.prigioniere || []).find(p => p.id === pierceTargetId);
  if (!target) { pierceTargetType = 'pg'; return openPiercingStudioModal('pg', null); }
  ensurePiercingState(target);

  const whoRow = '<div class="m-card">' +
    '<div class="m-row"><strong>💎 Studio Piercing Intimi — ' + esc(adaptNpcText('Vespera')) + '</strong><span class="pill-gold">Oro: ' + state.stats.oro + '</span></div>' +
    '<div class="muted" style="font-size:12px">Scegli su chi eseguire il piercing. Ogni foro resta <b>Fresco (12–24h)</b>: niente pesi, catene, lucchetti o gabbia PA / Scudo di Castità finché non guarisce!</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="chip' + (isPg ? ' active' : '') + '" data-pt="pg">✦ Protagonista (' + esc(state.nome) + ' · ' + esc(state.genere) + ')</button>' +
      (state.prigioniere || []).map(p => '<button type="button" class="chip' + (!isPg && p.id === target.id ? ' active' : '') + '" data-pt="sub" data-pid="' + p.id + '">⛓ ' + esc(p.nome.split(',')[0]) + ' (' + esc(p.genere || 'donna') + ')</button>').join('') +
    '</div></div>';

  const compatible = PIERCINGS.items.filter(pd => isPiercingCompatible(pd, target));
  const cardsHtml = '<div class="pierce-grid">' + compatible.map(pd => {
    const has = hasPiercing(target, pd.id);
    const fresh = isPiercingFresh(target, pd.id);
    const price = effectivePrice(pd.costo);
    const badge = fresh
      ? '<span class="fresh-pill">⏳ Fresco ' + piercingFreshRemainingTxt(target, pd.id) + '</span>'
      : (has ? '<span class="owned-pill">✓ Guarito</span>' : '<span class="pill-gold">' + price + ' Oro</span>');
    return '<div class="pierce-card' + (fresh ? ' is-fresh' : (has ? ' is-healed' : '')) + (pd.estremo ? ' is-extreme' : '') + '">' +
      '<div class="m-row"><strong>' + window.KharvenMedia.thumb('piercings', pd.id, pd.nome) + esc(pd.nome) + '</strong>' + badge + '</div>' +
      '<div class="buff-txt">+' + pd.ep + ' EP' + (pd.res ? ', +' + pd.res + ' RES' : '') + ' · Dolore: ' + pd.dolore + ' · Guarigione: ' + pd.healHours + 'h' + (pd.estremo ? ' · <b style="color:#fda4af">ESTREMO</b>' : '') + '</div>' +
      '<div class="muted" style="font-size:12px">' + esc(pd.desc) + '</div>' +
      (has
        ? '<span class="muted" style="font-size:12px">Già presente su ' + esc(isPg ? state.nome : target.nome.split(',')[0]) + '</span>'
        : '<button type="button" class="btn-crimson" data-do-pierce="' + pd.id + '"' + (state.stats.oro < price ? ' disabled' : '') + '>Esegui Piercing (' + price + ' Oro)</button>') +
    '</div>';
  }).join('') + '</div>';

  openModal('💎 Studio Piercing Intimi (24 Tipi)', whoRow + cardsHtml);
  $('modal-body').querySelectorAll('[data-pt]').forEach(b => b.onclick = () => openPiercingStudioModal(b.dataset.pt, b.dataset.pid || null));
  $('modal-body').querySelectorAll('[data-do-pierce]').forEach(b => b.onclick = () => {
    const pd = getPiercingDef(b.dataset.doPierce);
    if (!pd) return;
    const price = effectivePrice(pd.costo);
    if (state.stats.oro < price || hasPiercing(target, pd.id)) return;
    state.stats.oro -= price;
    startPiercingPainScene(pd, target, isPg);
  });
}

function startPiercingPainScene(pd, target, isPg) {
  const V = adaptNpcText('Vespera');
  const T = isPg ? state.nome : target.nome.split(',')[0];
  const steps = (pd.scene && pd.scene.length) ? pd.scene : [
    V + ' prepara lo strumento sterile davanti a ' + T + '.',
    'L\'ago attraversa la pelle con un bruciore secco che strappa un gemito a ' + T + '!',
    'Il gioiello è inserito: stato **Fresco (' + pd.healHours + 'h)**.'
  ];
  let idx = 0;
  const renderStep = () => {
    const raw = steps[idx].replace(/\{V\}/g, V).replace(/\{T\}/g, T);
    const isLast = idx >= steps.length - 1;
    openModal('💎 Perforazione: ' + pd.nome + ' (' + (idx + 1) + '/' + steps.length + ')',
      '<div class="defeat-phase-box">' +
        '<div class="m-row"><strong>' + esc(idx === 0 ? 'Fase 1 · Preparazione & Pinza' : (idx === 1 ? 'Fase 2 · Perforazione & Dolore' : 'Fase 3 · Gioiello & Stato Fresco')) + '</strong><span class="fresh-pill">Dolore: ' + pd.dolore + ' · ' + pd.healHours + 'h Fresco</span></div>' +
        '<div class="scene-desc" style="font-size:15px">' + fmtProse(raw, target.genere || 'uomo') + '</div>' +
      '</div>' +
      '<div class="chip-row">' +
        (isLast
          ? '<button type="button" class="btn-crimson" id="prc-done">Concludi &amp; Torna allo Studio</button>'
          : '<button type="button" class="btn-crimson" id="prc-next">' + (idx === 0 ? 'Stringi i denti (Fora!) →' : 'Chiudi il gioiello →') + '</button>') +
      '</div>'
    );
    if ($('prc-next')) $('prc-next').onclick = () => { sfx('hit'); idx += 1; renderStep(); };
    if ($('prc-done')) $('prc-done').onclick = () => {
      ensurePiercingState(target);
      target.piercings[pd.id] = { freshUntil: (state.totalMin || 0) + (pd.healHours || 14) * 60, estremo: !!pd.estremo };
      advanceMinutes(25, true);
      if (isPg) {
        state.stats.hp = Math.max(10, state.stats.hp - Math.round((pd.dolore || 18) * 0.45));
        state.stats.libido = clamp(state.stats.libido + (pd.estremo ? 18 : 10), 0, state.stats.libido_max);
        awardPgSubTrain('dolore', pd.estremo ? 55 : 30);
      } else {
        target.stress = clamp((target.stress || 0) + Math.round((pd.dolore || 18) * 0.6), 0, 100);
        target.obbedienza = clamp((target.obbedienza || 40) + (pd.estremo ? 6 : 3), 0, 100);
        target.trainBonusVal = Math.min(350, (target.trainBonusVal || 0) + (pd.estremo ? 45 : 22));
      }
      sfx('win');
      toast('💎 Eseguito ' + pd.nome + ' su ' + T + '! (Fresco per ' + pd.healHours + 'h)');
      autoSave(); renderHud();
      openPiercingStudioModal(isPg ? 'pg' : 'sub', isPg ? null : target.id);
    };
  };
  renderStep();
}

function openFabbroModal() {
  ensureV1State();
  if (!isNightTime()) {
    openActivityBlockedModal('Fabbro Clandestino Chiuso', 'Il **Fabbro & Serraturiere dei Vicoli** lavora solo col favore del buio (**18:00–05:59**).', { needNight: true, retryFn: openFabbroModal });
    return;
  }
  const lockedCast = state.equip && state.equip.castita && state.chastityKeyHolder;
  const lockedLabia = (state.piercingLinks || []).includes('link_labia_padlock') && state.piercingPadlockHolder;
  const fabItems = CATALOG.filter(it => it.shop === 'fabbro');

  const cutHtml =
    '<div class="fabbro-card">' +
      '<div class="m-row"><strong>🔨 Taglio Lucchetti senza Chiave</strong><span class="fresh-pill">25% Rischio Fallimento!</span></div>' +
      '<div class="muted" style="font-size:12px">Il vecchio fabbro taglia gabbie, cinture, scudi o lucchetti labiali senza fare domande — ma la tenaglia può scivolare (<b>25% danno HP e denaro perso</b>) e <b>chi detiene la chiave si infurierà!</b></div>' +
      (lockedCast
        ? '<div class="set-row"><div><b>' + esc(CAT_MAP[state.equip.castita] ? CAT_MAP[state.equip.castita].nome : state.equip.castita) + '</b><div class="muted" style="font-size:12px">Chiave in mano a: ' + esc(keyholderDisplayName(state.chastityKeyHolder)) + '</div></div><button type="button" class="btn-crimson" id="fb-cut-cast"' + (state.stats.oro < 75 ? ' disabled' : '') + '>Taglia (75 Oro)</button></div>'
        : '<div class="muted" style="font-size:12px">Nessuna castità bloccata da terzi al momento.</div>') +
      (lockedLabia
        ? '<div class="set-row"><div><b>Lucchetto Labiale Diretto</b><div class="muted" style="font-size:12px">Chiave in mano a: ' + esc(keyholderDisplayName(state.piercingPadlockHolder)) + '</div></div><button type="button" class="btn-crimson" id="fb-cut-labia"' + (state.stats.oro < 65 ? ' disabled' : '') + '>Taglia (65 Oro)</button></div>'
        : '') +
    '</div>';

  const shopHtml = '<div class="m-card"><strong>Lucchetti &amp; Rinforzi del Fabbro</strong>' +
    fabItems.map(it => {
      const pr = effectivePrice(it.prezzo);
      return '<div class="set-row"><div><b>' + esc(it.nome) + '</b><div class="muted" style="font-size:12px">' + esc(it.desc) + '</div></div>' +
        '<button type="button" class="btn-sm ok" data-fb-buy="' + it.id + '"' + (state.stats.oro < pr ? ' disabled' : '') + '>Compra (' + pr + ' Oro)</button></div>';
    }).join('') + '</div>';

  openModal('🔨 Fabbro & Serraturiere Clandestino', cutHtml + shopHtml);

  const doCut = (cost, holder, onSuccess) => {
    if (state.stats.oro < cost) return;
    state.stats.oro -= cost;
    advanceMinutes(25, true);
    if (Math.random() < 0.25) {
      state.stats.hp = Math.max(8, state.stats.hp - 16);
      sfx('hit');
      toast('⚠ La tenaglia è scivolata! (-16 HP, -' + cost + ' Oro) — il lucchetto regge ancora!');
      pushFeed({ kind: 'enemy', title: '🔨 Fallimento dal Fabbro!', text: 'Le cesoie scivolano sul metallo lucido lasciandoti un taglio bruciante (**-16 HP**). Il fabbro sputa per terra: «Troppo duro… se vuoi ci riprovo, ma ripaghi.»' });
    } else {
      onSuccess();
      if (holder === 'sera') {
        state.sera.fiducia = Math.max(0, state.sera.fiducia - 18);
        state.sera.pendingRevenge = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
        toast('⚠ Sera ha sentito spezzarsi il suo lucchetto! (-18 Fiducia, vendetta in arrivo!)');
      } else if (holder === 'ottavia' && state.ottavia) {
        state.ottavia.affetto = Math.max(0, (state.ottavia.affetto || 0) - 15);
        toast('⚠ ' + adaptNpcText('Ottavia') + ' non prenderà bene il taglio del lucchetto (-15 Affetto)!');
      }
      sfx('win');
    }
    autoSave(); renderHud(); openFabbroModal();
  };

  if ($('fb-cut-cast')) $('fb-cut-cast').onclick = () => doCut(75, state.chastityKeyHolder, () => {
    const old = state.equip.castita;
    state.equip.castita = null;
    state.chastityKeyHolder = null;
    state.chastityDays = 0;
    if (old) addBag(old, 1);
    toast('🔓 Castità tagliata dal Fabbro!');
  });
  if ($('fb-cut-labia')) $('fb-cut-labia').onclick = () => doCut(65, state.piercingPadlockHolder, () => {
    state.piercingLinks = (state.piercingLinks || []).filter(x => x !== 'link_labia_padlock');
    state.piercingPadlockHolder = null;
    toast('🔓 Lucchetto Labiale tagliato dal Fabbro!');
  });
  $('modal-body').querySelectorAll('[data-fb-buy]').forEach(b => b.onclick = () => {
    const it = CAT_MAP[b.dataset.fbBuy];
    if (!it) return;
    const pr = effectivePrice(it.prezzo);
    if (state.stats.oro < pr) return;
    state.stats.oro -= pr;
    addBag(it.id, 1);
    sfx('equip'); toast('Acquistato dal Fabbro: ' + it.nome);
    autoSave(); renderHud(); openFabbroModal();
  });
}

// ================= KHARVEN V2.0 STEP 3: DAMAGED CLOTHES, TAILOR & GENDER FILTER =================
function ensureDamageState() {
  if (!state) return;
  if (!state.damagedEquip || typeof state.damagedEquip !== 'object') state.damagedEquip = {};
  if (!state.damagedWardrobe || typeof state.damagedWardrobe !== 'object') state.damagedWardrobe = {};
}

function isEquipSlotDamaged(sl) {
  return !!(state && state.damagedEquip && state.damagedEquip[sl] && state.equip && state.equip[sl]);
}

function hasAnyDamagedWorn() {
  return ['torace', 'intimo', 'gambe', 'calzature'].some(sl => isEquipSlotDamaged(sl));
}

function repairCostFor(itemId) {
  const it = CAT_MAP[itemId];
  return Math.max(5, Math.round(((it && it.prezzo) || 25) * 0.20));
}

function hasFreeTailorAtCovo() {
  if (!state || state.hub !== 'covo_sotterraneo') return false;
  const hasGreta = (state.prigioniere || []).some(p => p.id === 'sch_greta');
  const hasSpecchi = state.covo && Array.isArray(state.covo.stanze) && state.covo.stanze.includes('sala_specchi');
  return hasGreta || hasSpecchi;
}

function getDamagedList() {
  ensureDamageState();
  ensureStep5State();
  const out = [];
  for (const [sl, isDmg] of Object.entries(state.damagedEquip)) {
    if (isDmg && state.equip && state.equip[sl]) {
      const id = state.equip[sl];
      out.push({ where: 'worn', slot: sl, id, qty: 1, cost: repairCostFor(id) });
    }
  }
  for (const [id, qty] of Object.entries(state.damagedWardrobe)) {
    if (qty > 0 && wardrobeQty(id) > 0) {
      out.push({ where: 'wardrobe', slot: null, id, qty: Math.min(qty, wardrobeQty(id)), cost: repairCostFor(id) });
    }
  }
  return out;
}

function openTailorModal(freeMode) {
  ensureV1State();
  const isFree = !!freeMode || hasFreeTailorAtCovo();
  const list = getDamagedList();
  const totCost = isFree ? 0 : list.reduce((acc, x) => acc + x.cost * x.qty, 0);

  const head =
    '<div class="tailor-card">' +
      '<div class="m-row"><strong>🧵 ' + (isFree ? 'Tavolo da Cucito del Covo (Riparazione GRATIS!)' : 'Sarto dei Canali — Riparazione Abiti Strappati') + '</strong><span class="pill-gold">Oro: ' + state.stats.oro + '</span></div>' +
      '<div class="muted" style="font-size:12px">' +
        (isFree
          ? 'Grazie a <b>Greta</b> o alla <b>Sala Specchi &amp; Camerino</b> puoi ricucire gratis ogni capo danneggiato!'
          : 'Gli abiti strappati in una lotta vinta non sono persi: finché sono <b>⚠ Strappati</b> contano come <b>Scomposti</b> e dimezzano la DEF. Il sarto li ripara al 20% del prezzo.') +
      '</div>' +
      (list.length
        ? '<div><button type="button" class="btn-crimson" id="tl-rep-all"' + (!isFree && state.stats.oro < totCost ? ' disabled' : '') + '>' + (isFree ? '🧵 Ripara Tutto GRATIS (' + list.length + ' tipi)' : '🧵 Ripara Tutto (' + totCost + ' Oro)') + '</button></div>'
        : '') +
    '</div>';

  const rows = list.length ? list.map((x, idx) => {
    const it = CAT_MAP[x.id];
    const c = isFree ? 0 : x.cost;
    return '<div class="set-row"><div><b>' + esc(it ? it.nome : x.id) + (x.qty > 1 ? ' ×' + x.qty : '') + '</b> <span class="dmg-pill">⚠ Strappato' + (x.where === 'worn' ? ' · Indosso' : ' · Scorta') + '</span>' +
      '<div class="muted" style="font-size:12px">' + (isFree ? 'Riparazione gratuita nel Covo' : ('Costo sarto: ' + c + ' Oro per capo')) + '</div></div>' +
      '<button type="button" class="btn-sm ok" data-tl-fix="' + idx + '"' + (!isFree && state.stats.oro < c ? ' disabled' : '') + '>' + (isFree ? 'Ripara Gratis' : 'Ripara (' + c + 'g)') + '</button></div>';
  }).join('') : '<div class="m-card">Tutti i tuoi vestiti sono integri e perfetti!</div>';

  openModal('🧵 Sarto & Riparazione Vestiti', head + rows);
  if ($('tl-rep-all')) $('tl-rep-all').onclick = () => {
    if (!isFree && state.stats.oro < totCost) return;
    state.stats.oro -= totCost;
    state.damagedEquip = {};
    state.damagedWardrobe = {};
    sfx('win'); toast('🧵 Tutti gli abiti strappati sono stati riparati!');
    autoSave(); renderHud(); openTailorModal(freeMode);
  };
  $('modal-body').querySelectorAll('[data-tl-fix]').forEach(b => b.onclick = () => {
    const x = list[parseInt(b.dataset.tlFix, 10)];
    if (!x) return;
    const c = isFree ? 0 : x.cost;
    if (!isFree && state.stats.oro < c) return;
    state.stats.oro -= c;
    if (x.where === 'worn') {
      delete state.damagedEquip[x.slot];
    } else {
      const cur = state.damagedWardrobe[x.id] || 0;
      if (cur <= 1) delete state.damagedWardrobe[x.id];
      else state.damagedWardrobe[x.id] = cur - 1;
    }
    sfx('equip'); toast('🧵 Riparato: ' + (CAT_MAP[x.id] ? CAT_MAP[x.id].nome : x.id));
    autoSave(); renderHud(); openTailorModal(freeMode);
  });
}

function wardrobeQty(id) {
  const f = (state && state.wardrobe ? state.wardrobe : []).find(w => w.id === id);
  return f ? f.qty : 0;
}

function itemMatchesGenderFilter(it, gf) {
  if (!it) return false;
  const gt = it.gender_tag || 'unisex';
  if (gf === 'all') return true;
  if (gf === 'auto') {
    if (!state || state.genere === 'futa') return true;
    if (state.genere === 'uomo' && state.allowFemboy && it.femboy) return true;
    return gt === state.genere || gt === 'unisex';
  }
  return gt === gf;
}

function genderTagPill(gt) {
  if (gt === 'uomo') return '<span class="g-pill g-uomo">♂ Uomo</span>';
  if (gt === 'donna') return '<span class="g-pill g-donna">♀ Donna</span>';
  return '<span class="g-pill g-unisex">⚧ Unisex</span>';
}

// ================= KHARVEN V2.0 STEP 4: BAULE AUTO-LINK, 5 CHARACTERS, AUTO SUB CLINIC & SERVICES =================
const SUB_CHAR_KEYS = ['Ribelle', 'Timida', 'Masochista', 'Provocante', 'Stoica'];
const SUB_CHAR_MAP = {
  prig_nira: 'Provocante', prig_vex: 'Ribelle', prig_rossa: 'Masochista', prig_kora: 'Provocante',
  prig_leda: 'Stoica', prig_vael: 'Ribelle', sch_loren: 'Timida', sch_kuro: 'Masochista',
  sch_elena: 'Stoica', sch_mira: 'Ribelle', sch_selene: 'Timida', sch_dante: 'Stoica',
  sch_kiara: 'Provocante', sch_milo: 'Timida', sch_iris: 'Timida', sch_branko: 'Stoica',
  sch_nina: 'Masochista', sch_valerio: 'Timida', sch_vera: 'Ribelle', sch_tobia: 'Masochista',
  sch_clelia: 'Provocante', sch_soren: 'Stoica', sch_gaia: 'Ribelle', sch_nico: 'Provocante',
  sch_greta: 'Timida', sch_alessio: 'Ribelle', sch_noemi: 'Stoica', sch_yuri: 'Masochista',
  sch_amara: 'Stoica', sch_rocco: 'Stoica', sch_bianca: 'Provocante', sch_liam: 'Timida',
  sch_sasha: 'Ribelle', sch_matteo: 'Ribelle', sch_morgana: 'Provocante', sch_elias: 'Provocante'
};

function getSubCharacter(p) {
  if (!p) return 'Ribelle';
  if (p.carattere && SUB_CHAR_KEYS.includes(p.carattere)) return p.carattere;
  if (p.id && SUB_CHAR_MAP[p.id]) { p.carattere = SUB_CHAR_MAP[p.id]; return p.carattere; }
  let h = 0;
  const s = String(p.id || p.nome || 'sub');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  p.carattere = SUB_CHAR_KEYS[h % SUB_CHAR_KEYS.length];
  return p.carattere;
}

function isAtCovo() {
  if (!state) return false;
  return state.hub === 'covo_sotterraneo' || String(state.hub || '').startsWith('covo_');
}

function bauleQty(id) {
  if (!state || !Array.isArray(state.baule)) return 0;
  const f = state.baule.find(x => x.id === id);
  return f ? f.qty : 0;
}

function addToBaule(id, qty) {
  if (!state) return;
  if (!Array.isArray(state.baule)) state.baule = [];
  const add = qty || 1;
  const ex = state.baule.find(x => x.id === id);
  if (ex) ex.qty += add; else state.baule.push({ id, qty: add });
}

function removeFromBaule(id, qty) {
  if (!state || !Array.isArray(state.baule)) return false;
  const n = qty || 1;
  const ex = state.baule.find(x => x.id === id);
  if (!ex || ex.qty < n) return false;
  ex.qty -= n;
  if (ex.qty <= 0) state.baule = state.baule.filter(x => x.id !== id);
  return true;
}

// Unified available qty & take/return that seamlessly uses Baule when inside Covo!
function availEquipQty(id) {
  return bagQty(id) + (isAtCovo() ? bauleQty(id) : 0);
}

function takeEquipItem(id, qty) {
  const n = qty || 1;
  if (bagQty(id) >= n) return removeBag(id, n);
  if (isAtCovo() && bauleQty(id) >= n) return removeFromBaule(id, n);
  return false;
}

function returnUnequipItem(id, isPgTarget) {
  if (!id) return;
  // Unequipping a Sub while at Covo stores neatly into Baule so travel bag never overflows!
  if (!isPgTarget && isAtCovo()) addToBaule(id, 1);
  else addBag(id, 1);
}

function mergedEquipSourceList(slotTab) {
  const map = {};
  const primary = slotTab === 'vestiario' ? (state.wardrobe || []) : (state.bag || []);
  for (const b of primary) {
    if (b.qty > 0) map[b.id] = { id: b.id, qty: b.qty, fromBaule: false };
  }
  if (isAtCovo()) {
    for (const b of (state.baule || [])) {
      if (b.qty <= 0) continue;
      if (map[b.id]) map[b.id].qty += b.qty;
      else map[b.id] = { id: b.id, qty: b.qty, fromBaule: true };
    }
  }
  return Object.values(map);
}

// ---- AUTONOMOUS SUB CLINICAL VISIT (ZERO PLAYER CHOICE ON PROCEDURES!) ----
function startAutoSubClinicVisit(location) {
  ensureV1State();
  if (!CLINIC_SUB_VISITS || !CLINIC_SUB_VISITS.scenarios) {
    toast('Archivio visite Sub non caricato!');
    return;
  }
  setMusic('intimate');
  const g = state.genere || 'uomo';
  const eligible = CLINIC_SUB_VISITS.scenarios.filter(sc => {
    if (sc.anat === 'female' && g !== 'donna') return false;
    if (sc.anat === 'male' && g === 'donna') return false;
    if (sc.who === 'both' && !state.sera.sveglia) return false;
    return true;
  });
  const sc = eligible[Math.floor(Math.random() * eligible.length)] || CLINIC_SUB_VISITS.scenarios[0];
  const V = adaptNpcText('Vespera');
  let phaseIdx = 0;
  const logParas = [];
  let extraLib = 0;
  let extraDs = 0;

  // If Sera intrudes, she can also autonomously shift demon form!
  if (sc.who === 'both' && state.sera.sveglia) maybeSeraAutonomousShift(true);
  const seraFd = getSeraFormDef();

  const pushPhase = () => {
    const raw = (sc.phases[phaseIdx] || '').replace(/\{V\}/g, V);
    logParas.push(resolveGen(raw, g));
  };
  pushPhase();

  const renderAutoVisit = () => {
    const isLast = phaseIdx >= sc.phases.length - 1;
    const bodyLog = '<div class="clinic-auto-box" style="max-height:44dvh;overflow-y:auto">' +
      '<div class="m-row"><strong>🔒 ' + esc(sc.title) + '</strong><span class="pill-gold">Fase ' + (phaseIdx + 1) + '/' + sc.phases.length + ' · ' + esc(sc.tag) + '</span></div>' +
      (sc.who === 'both' ? '<div class="muted" style="font-size:12px">Operatori: <b>' + esc(V) + '</b> + <b>Sera (' + esc(seraFd.bigLabel) + ')</b> · Nessun controllo da parte tua!</div>' : '<div class="muted" style="font-size:12px">Operatore: <b>' + esc(V) + '</b> · Sei legato sulle staffe e decidi solo come reagire emotivamente!</div>') +
      logParas.map(p => '<div class="scene-desc" style="font-size:14.5px;margin:0">' + fmtProse(p, g) + '</div>').join('') +
    '</div>';

    const ctrl = isLast
      ? '<button type="button" class="btn-crimson w-full" id="asv-finish">Concludi Visita &amp; Scendi dalle Staffe →</button>'
      : '<div class="m-card"><strong>Sei legato — Scegli solo la tua reazione emotiva (non controlli gli strumenti!)</strong><div class="chip-row">' +
          (CLINIC_SUB_VISITS.reactions || []).map(rx => '<button type="button" class="btn-sm pink" data-asv-rx="' + rx.id + '">' + esc(rx.lbl) + '</button>').join('') +
        '</div></div>';

    openModal('🩺 Visita Clinica da Sub (A Sorpresa)', bodyLog + ctrl);
    $('modal-body').querySelectorAll('[data-asv-rx]').forEach(b => b.onclick = () => {
      const rx = (CLINIC_SUB_VISITS.reactions || []).find(x => x.id === b.dataset.asvRx);
      if (rx) {
        extraLib += rx.lib || 0;
        extraDs += rx.ds || 0;
        logParas.push('*' + rx.note + '*');
      }
      sfx('click');
      phaseIdx += 1;
      pushPhase();
      renderAutoVisit();
    });
    if ($('asv-finish')) $('asv-finish').onclick = () => {
      const fx = sc.effects || {};
      advanceMinutes(45, true);
      const badges = [];
      if (location === 'ambulatorio' && fx.oro) { state.stats.oro += fx.oro; badges.push('+' + fx.oro + ' Oro'); }
      if (fx.hp) { state.stats.hp = clamp(state.stats.hp + fx.hp, 1, state.stats.hp_max); badges.push('+' + fx.hp + ' HP'); }
      if (fx.igiene) { state.survival.igiene = 100; badges.push('Igiene 100%'); }
      const totLib = (fx.libido || 25) + extraLib;
      state.stats.libido = clamp(state.stats.libido + totLib, 0, state.stats.libido_max);
      badges.push('+' + totLib + ' Voglia');
      state.stats.dom_sub = clamp(state.stats.dom_sub - 4 + extraDs, -50, 50);
      if (fx.subArea && fx.subXp) awardPgSubTrain(fx.subArea, fx.subXp, badges);
      if (fx.seraFid && state.sera.sveglia) { state.sera.fiducia = clamp(state.sera.fiducia + fx.seraFid, 0, 100); state.sera.dominio = clamp((state.sera.dominio || 25) + (fx.seraDom || 4), 0, 100); badges.push('+' + fx.seraFid + ' Fiducia Sera'); }
      // Surprise chastity lock by Vespera/Vespero or Sera!
      if (fx.canLockChastity && !state.equip.castita && Math.random() < 0.38) {
        const cid = g === 'donna' ? 'cintura_castita' : 'gabbia_castita';
        if (CAT_MAP[cid] && isItemCompatible(CAT_MAP[cid], state)) {
          state.equip.castita = cid;
          state.chastityKeyHolder = (sc.who === 'both' && Math.random() < 0.5) ? 'sera' : 'vespera';
          state.chastityDays = 0;
          state.chastityLastDay = currentDayNumber();
          badges.push('🔒 Chiuso in Castità (Chiave: ' + keyholderDisplayName(state.chastityKeyHolder) + '!)');
        }
      }
      state.vesperaAff = clamp((state.vesperaAff || 0) + 12, 0, 100);
      syncSkillTreeMutations(false);
      closeModal(); setMusic('hub'); sfx('win');
      setEvent('Referto Visita Sub — ' + sc.title, 'Sei stato esaminato e usato senza scelta sulle staffe di **' + V + '**. Il corpo freme ancora del ricordo clinico.', badges);
      autoSave(); renderHud();
    };
  };
  renderAutoVisit();
}

// ---- LACTATION SERUM, VACUUM PUMPS & FEMINIZATION STUDIO ----
function openClinicServicesModal(targetType, targetId) {
  ensureV1State();
  if (!CLINIC_SERVICES) { toast('Servizi clinici non caricati.'); return; }
  const isPg = (targetType || 'pg') === 'pg';
  const target = isPg ? state : (state.prigioniere || []).find(p => p.id === targetId);
  if (!target) return openClinicServicesModal('pg', null);
  if (!target.pumps) target.pumps = [];
  const V = adaptNpcText('Vespera');
  const T = isPg ? state.nome : target.nome.split(',')[0];
  const disc = state.hub === 'covo_sotterraneo' ? 0.65 : 1.0;
  const pCost = (baseP) => Math.max(15, Math.round(effectivePrice(baseP) * disc));

  const whoHtml = '<div class="m-card">' +
    '<div class="m-row"><strong>🥛🎀 Siero Lattazione, Pompe &amp; Femminilizzazione</strong><span class="pill-gold">Oro: ' + state.stats.oro + '</span></div>' +
    '<div class="muted" style="font-size:12px">Soggetto: <b>' + esc(T) + '</b> (' + esc(target.genere || 'uomo') + ') · Lattazione: <b>' + (target.lactating ? '✓ ATTIVA' : 'No') + '</b> · Femminilizzazione: <b>' + (target.fem || 0) + '%</b></div>' +
    '<div class="chip-row">' +
      '<button type="button" class="chip' + (isPg ? ' active' : '') + '" data-cs-t="pg">✦ Protagonista (' + esc(state.nome) + ')</button>' +
      (state.prigioniere || []).map(p => '<button type="button" class="chip' + (!isPg && p.id === target.id ? ' active' : '') + '" data-cs-t="sub" data-cs-id="' + p.id + '">⛓ ' + esc(p.nome.split(',')[0]) + '</button>').join('') +
    '</div></div>';

  const lac = CLINIC_SERVICES.lactation;
  const lacPrice = pCost(lac.costo);
  const lacHtml = '<div class="m-card">' +
    '<div class="m-row"><strong>🥛 ' + esc(lac.nome) + '</strong>' + (target.lactating ? '<span class="owned-pill">✓ Attivo</span>' : '<span class="pill-gold">' + lacPrice + ' Oro</span>') + '</div>' +
    '<div class="muted" style="font-size:12px">' + fmtText(lac.desc) + '</div>' +
    (!target.lactating ? '<button type="button" class="btn-crimson" id="cs-do-lac"' + (state.stats.oro < lacPrice ? ' disabled' : '') + '>Inietta Siero di Lattazione (' + lacPrice + ' Oro)</button>' : '') +
  '</div>';

  const pumpsCompat = (CLINIC_SERVICES.pumps || []).filter(pm => pm.anat === 'unisex' || (pm.anat === 'female' && target.genere === 'donna') || (pm.anat === 'male' && target.genere !== 'donna'));
  const pumpsHtml = '<div class="m-card"><strong>⚙ Pompe a Vuoto Cliniche (Rigonfiamento &amp; Resa Fluidi)</strong>' +
    pumpsCompat.map(pm => {
      const own = target.pumps.includes(pm.id);
      const pr = pCost(pm.costo);
      return '<div class="set-row"><div><b>' + esc(pm.nome) + '</b><div class="muted" style="font-size:12px">' + esc(pm.desc) + '</div></div>' +
        (own ? '<span class="owned-pill">✓ Applicata</span>' : '<button type="button" class="btn-sm ok" data-cs-pump="' + pm.id + '"' + (state.stats.oro < pr ? ' disabled' : '') + '>Esegui (' + pr + 'g)</button>') +
      '</div>';
    }).join('') + '</div>';

  const canFem = target.genere !== 'donna';
  const femHtml = canFem ? '<div class="m-card">' +
    '<div class="m-row"><strong>🎀 Studio Femminilizzazione &amp; Sissy (' + (target.fem || 0) + '/100%)</strong>' +
      ((target.fem || 0) > 0 ? '<button type="button" class="btn-sm" id="cs-fem-rev">↺ Inverti Siero (-20%)</button>' : '') +
    '</div>' +
    '<div class="muted" style="font-size:12px">Raggiungendo il 25% sul PG uomo il tuo Ramo Abilità muta automaticamente in <b>Seduzione, Sissy &amp; Palco</b> (con rimborso PA!).</div>' +
    (CLINIC_SERVICES.feminization || []).map(fm => {
      const pr = pCost(fm.costo);
      return '<div class="set-row"><div><b>' + esc(fm.nome) + '</b><div class="muted" style="font-size:12px">' + esc(fm.desc) + '</div></div>' +
        '<button type="button" class="btn-sm pink" data-cs-fem="' + fm.id + '"' + (state.stats.oro < pr ? ' disabled' : '') + '>Fai (' + pr + 'g)</button></div>';
    }).join('') + '</div>' : '';

  openModal('🥛🎀 Siero Lattazione, Pompe & Femminilizzazione', whoHtml + lacHtml + pumpsHtml + femHtml);
  $('modal-body').querySelectorAll('[data-cs-t]').forEach(b => b.onclick = () => openClinicServicesModal(b.dataset.csT, b.dataset.csId || null));
  if ($('cs-do-lac')) $('cs-do-lac').onclick = () => {
    if (state.stats.oro < lacPrice) return;
    state.stats.oro -= lacPrice;
    target.lactating = true;
    state.vesperaAff = clamp((state.vesperaAff || 0) + 10, 0, 100);
    advanceMinutes(30, true);
    sfx('win');
    const fullTxt = (lac.scene || []).map(s => s.replace(/\{V\}/g, V).replace(/\{T\}/g, T)).join('\n\n');
    closeModal();
    setEvent('🥛 Siero di Lattazione — ' + T, fullTxt, ['Lattazione Attiva (Hucow!)', '-' + lacPrice + ' Oro']);
    autoSave(); renderHud();
  };
  $('modal-body').querySelectorAll('[data-cs-pump]').forEach(b => b.onclick = () => {
    const pm = (CLINIC_SERVICES.pumps || []).find(x => x.id === b.dataset.csPump);
    if (!pm || target.pumps.includes(pm.id)) return;
    const pr = pCost(pm.costo);
    if (state.stats.oro < pr) return;
    state.stats.oro -= pr;
    target.pumps.push(pm.id);
    if (isPg) state.stats.ep += pm.ep || 2;
    else target.trainBonusVal = Math.min(400, (target.trainBonusVal || 0) + 35);
    state.vesperaAff = clamp((state.vesperaAff || 0) + 8, 0, 100);
    advanceMinutes(25, true);
    sfx('magic');
    toast('⚙ ' + pm.nome + ' completata su ' + T + '!');
    pushFeed({ kind: 'sera', title: '⚙ ' + pm.nome, text: pm.prose.replace(/\{V\}/g, V).replace(/\{T\}/g, T) });
    autoSave(); renderHud(); openClinicServicesModal(isPg ? 'pg' : 'sub', isPg ? null : target.id);
  });
  $('modal-body').querySelectorAll('[data-cs-fem]').forEach(b => b.onclick = () => {
    const fm = (CLINIC_SERVICES.feminization || []).find(x => x.id === b.dataset.csFem);
    if (!fm) return;
    const pr = pCost(fm.costo);
    if (state.stats.oro < pr) return;
    state.stats.oro -= pr;
    target.fem = clamp((target.fem || 0) + (fm.femGain || 12), 0, 100);
    if (isPg) {
      if (fm.id === 'fem_tacchi') state.stats.spd += 1;
      syncSkillTreeMutations(false);
    } else {
      target.trainBonusVal = Math.min(400, (target.trainBonusVal || 0) + 25);
    }
    advanceMinutes(25, true);
    sfx('magic');
    toast('🎀 ' + fm.nome + ' → Fem ' + target.fem + '%!');
    pushFeed({ kind: 'sera', title: '🎀 ' + fm.nome, text: fm.prose.replace(/\{V\}/g, V).replace(/\{T\}/g, T) });
    autoSave(); renderHud(); openClinicServicesModal(isPg ? 'pg' : 'sub', isPg ? null : target.id);
  });
  if ($('cs-fem-rev')) $('cs-fem-rev').onclick = () => {
    target.fem = Math.max(0, (target.fem || 0) - 20);
    if (isPg) syncSkillTreeMutations(false);
    toast('↺ Siero attenuato: Fem ' + target.fem + '%');
    autoSave(); renderHud(); openClinicServicesModal(isPg ? 'pg' : 'sub', isPg ? null : target.id);
  };
}

// ---- PROGRESSIVE 3-STAGE RELATIONS WITH OTTAVIA/OTTAVIO & VESPERA/VESPERO ----
function openNpcRelationModal(npcKey) {
  ensureV1State();
  const isVesp = npcKey === 'vespera';
  const rels = (CLINIC_SERVICES && CLINIC_SERVICES.relations && CLINIC_SERVICES.relations[npcKey]) || [];
  const curStage = isVesp ? (state.vesperaStage || 0) : ((state.ottavia && state.ottavia.relStage) || 0);
  const aff = isVesp ? (state.vesperaAff || 0) : ((state.ottavia && state.ottavia.affetto) || 0);
  const npcName = adaptNpcText(isVesp ? 'Vespera' : 'Ottavia');
  if (curStage >= rels.length) {
    openModal('💋 Legame Massimo con ' + npcName, '<div class="m-card"><strong>★ Legame Intimo al Massimo (Grado 3/3)</strong><div class="muted" style="font-size:12px">Hai già sbloccato tutte le scene progressive e i bonus permanenti con <b>' + esc(npcName) + '</b>!</div></div>');
    return;
  }
  const nextRel = rels[curStage];
  const reqAff = (curStage + 1) * 15;
  if (aff < reqAff) {
    openModal('💋 Relazione con ' + npcName + ' (Grado ' + curStage + '/3)',
      '<div class="m-card"><strong>Prossima Scena: ' + esc(nextRel.titolo) + '</strong>' +
      '<div class="muted" style="font-size:12px">Serve almeno <b>' + reqAff + ' Affetto/Intesa</b> con <b>' + esc(npcName) + '</b> (attuale: <b>' + aff + '</b>). ' +
      (isVesp ? 'Esegui visite, piercing o servizi in Ambulatorio per aumentare l\'intesa!' : 'Parla, lavora in Taverna o passa del tempo con ' + esc(npcName) + ' per alzare l\'affetto!') + '</div></div>'
    );
    return;
  }
  let idx = 0;
  const renderStep = () => {
    const txt = nextRel.steps[idx].replace(/\{V\}/g, adaptNpcText('Vespera')).replace(/\{O\}/g, adaptNpcText('Ottavia'));
    const isLast = idx >= nextRel.steps.length - 1;
    openModal('💋 ' + npcName + ' · ' + nextRel.titolo + ' (' + (idx + 1) + '/' + nextRel.steps.length + ')',
      '<div class="defeat-phase-box"><div class="scene-desc" style="font-size:15px">' + fmtProse(txt, state.genere) + '</div></div>' +
      '<div class="chip-row"><button type="button" class="btn-crimson" id="rel-next">' + (isLast ? 'Concludi &amp; Registra Legame →' : 'Continua Scena →') + '</button></div>'
    );
    $('rel-next').onclick = () => {
      if (!isLast) { sfx('click'); idx += 1; renderStep(); return; }
      advanceMinutes(40, true);
      if (isVesp) {
        state.vesperaStage = curStage + 1;
        if (state.vesperaStage === 3) { state.stats.mag += 3; state.stats.ep += 3; }
      } else {
        if (!state.ottavia) state.ottavia = { affetto: 0, dom_rel: 0, stage: 0 };
        state.ottavia.relStage = curStage + 1;
        if (state.ottavia.relStage === 3) state.stats.ep += 3;
      }
      state.stats.libido = 0;
      closeModal(); sfx('win');
      toast('💋 Relazione con ' + npcName + ' salita al Grado ' + (curStage + 1) + '/3!');
      autoSave(); renderHud(); renderHub();
    };
  };
  renderStep();
}


// ---------------- 4-PHASE LONG-FORM MEDICAL PLAY ENGINE (600-950 WORDS PER VISIT) ----------------
let medSession = null;




// ---------------- V1.6.5 AMBULATORIO DI VESPERA — 6 REPARTI, 50 PROCEDURE & BONUS PERMANENTI ----------------
let clinicState = { loc: 'ambulatorio', dept: 'anale', subId: null };
let activeClinicProc = null;

function openCovoClinicLauncher() {
  ensureV1State();
  if (!state.covo.stanze.includes('sala_clinica')) {
    openModal('Sala Clinica Non Costruita', '<div class="m-card">Costruisci prima la **Sala Clinica (140 Oro)** dentro **Gestione Covo & Stanze** per accedere alle 50 Procedure (con sconto -35%!) e alle Visite Libere gratuite nel tuo Covo!</div>');
    return;
  }
  openModal('🩺 Sala Clinica Privata del Covo',
    '<div class="m-card"><strong>Scegli il tipo di sessione nella tua Sala Clinica</strong><div class="muted" style="font-size:12px">Nel tuo Covo tutte le procedure permanenti costano il **35% in meno** e le visite libere sono gratuite!</div></div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="cc-50">🩺 Apri i 6 Reparti — 50 Procedure Permanenti (-35% Oro!)</button>' +
      '<button type="button" class="btn-sm pink" id="cc-free">Visita Clinica Libera su una Sub (4 Fasi · Gratis)</button>' +
      '<button type="button" class="btn-sm" id="cc-pg">🔒 Visita da Sub a Sorpresa (Zero Controllo · Gratis)</button>' +
      '<button type="button" class="btn-sm ok" id="cc-serv">🥛🎀 Siero Lattazione, Pompe &amp; Femminilizzazione (-35%)</button>' +
    '</div>');
  $('cc-50').onclick = () => openClinicCatalogModal('covo');
  if ($('cc-serv')) $('cc-serv').onclick = () => openClinicServicesModal('pg', null);
  $('cc-free').onclick = () => openMedicalSetup('covo', 'dom');
  $('cc-pg').onclick = () => openMedicalSetup('covo', 'sub');
}

function clinicCost(baseCost, loc) {
  const covoMult = (loc === 'covo') ? 0.65 : 1.0;
  return Math.max(12, Math.round(baseCost * covoMult * shopDiscountMult()));
}

function openClinicCatalogModal(location, deptId, subId) {
  ensureV1State();
  if (!CLINIC) { toast('Archivio Clinico non caricato.'); return; }
  if (location) clinicState.loc = location;
  if (deptId) clinicState.dept = deptId;
  if (subId) clinicState.subId = subId;
  if (!state.prigioniere.some(p => p.id === clinicState.subId)) {
    clinicState.subId = state.prigioniere.length ? state.prigioniere[0].id : null;
  }
  // If no prisoners yet and user opens clinic, default to Reparto 6 (PG) cleanly
  if (!state.prigioniere.length && clinicState.dept !== 'pg' && !deptId) {
    clinicState.dept = 'pg';
  }

  const loc = clinicState.loc;
  const curDeptObj = (CLINIC.departments || []).find(d => d.id === clinicState.dept) || CLINIC.departments[0];
  const isPgDept = curDeptObj.target === 'pg';
  const curSub = !isPgDept ? state.prigioniere.find(p => p.id === clinicState.subId) : null;
  if (curSub) ensureSubStats(curSub);

  const deptTabs = '<div class="m-tabs">' + (CLINIC.departments || []).map(d =>
    '<button type="button" class="m-tab' + (d.id === curDeptObj.id ? ' active' : '') + '" data-cl-dept="' + d.id + '">' + d.ico + ' ' + esc(d.nome.split('·')[1] ? d.nome.split('·')[1].trim() : d.nome) + '</button>'
  ).join('') + '</div>';

  let subPicker = '';
  if (!isPgDept) {
    if (!state.prigioniere.length) {
      subPicker = '<div class="seal-banner">Non hai ancora catturato nessuna Prigioniera/Sub! Cattura una Sub per potenziarla qui, oppure passa al <b>Reparto 6 · Procedure sul PG</b>.</div>';
    } else {
      subPicker = '<div class="m-card"><div class="m-row"><strong>Paziente Selezionata: ' + esc(curSub.nome) + '</strong><span class="pill-gold">Potenziamenti: ' + curSub.clinicDone.length + '/42</span></div>' +
        '<div class="chip-row">' + state.prigioniere.map(p =>
          '<button type="button" class="chip' + (p.id === curSub.id ? ' active' : '') + '" data-cl-sub="' + p.id + '">' + esc(p.nome.split(',')[0]) + ' (' + (p.clinicDone ? p.clinicDone.length : 0) + ')</button>'
        ).join('') + '</div>' +
        '<div class="muted" style="font-size:12px">Anale Lv.' + (curSub.areaLv.anale || 0) + ' (Min El. ' + (curSub.clinicMods.minElAnale || 0) + '%) · Gola Lv.' + (curSub.areaLv.gola || 0) + ' · Impatto Lv.' + (curSub.areaLv.impatto || 0) + ' · Medical Lv.' + (curSub.areaLv.medical || 0) + ' · Edging Lv.' + (curSub.areaLv.edging || 0) + ' · Rec. Ene ×' + (curSub.clinicMods.eneRecMult || 1).toFixed(2) + '</div>' +
      '</div>';
    }
  } else {
    subPicker = '<div class="m-card"><div class="m-row"><strong>Paziente: ' + esc(state.nome) + ' (Lv.' + state.stats.lv + ')</strong><span class="pill-gold">Modifiche PG: ' + state.pgClinicDone.length + '/8 · Oro: ' + state.stats.oro + '</span></div>' +
      '<div class="muted" style="font-size:12px">Scegli se <b>Pagare per il Potenziamento Permanente</b> (1 volta ciascuno) oppure <b>Sottoporti come Paziente Pagato</b> per guadagnare Oro, Cure e XP Sub (cooldown 4h)!</div></div>';
  }

  const headerCard = '<div class="m-card"><div class="m-row"><strong>' + curDeptObj.ico + ' ' + esc(curDeptObj.nome) + '</strong><span class="pill-gold">Oro: ' + state.stats.oro + ' · ENE: ' + (state.stats.ene || 0) + '%' + (loc === 'covo' ? ' (-35% Covo!)' : '') + '</span></div>' +
    '<div class="muted" style="font-size:12px">' + esc(curDeptObj.desc) + '</div></div>';

  const procs = (CLINIC.procedures || []).filter(p => p.dept === curDeptObj.id);
  const cardsHtml = '<div class="clinic-grid">' + procs.map(pr => {
    const cost = clinicCost(pr.cost, loc);
    const done = isPgDept ? state.pgClinicDone.includes(pr.id) : (curSub ? curSub.clinicDone.includes(pr.id) : false);
    const lowPgLv = state.stats.lv < (pr.reqPgLv || 1);
    const lowAreaLv = !isPgDept && curSub && pr.reqArea && (curSub.areaLv[pr.reqArea] || 0) < (pr.reqAreaLv || 0);
    const noSub = !isPgDept && !curSub;
    const locked = noSub || lowPgLv || lowAreaLv;
    const reqStr = [];
    if (pr.reqPgLv > 1) reqStr.push('PG Lv.' + pr.reqPgLv);
    if (pr.reqArea && pr.reqAreaLv > 0) reqStr.push((TRAINING && TRAINING.areas[pr.reqArea] ? TRAINING.areas[pr.reqArea].split(' ')[0] : pr.reqArea) + ' Lv.' + pr.reqAreaLv);

    let actHtml = '';
    if (locked) {
      actHtml = '<span class="muted" style="font-size:12px">🔒 Richiede: ' + esc(noSub ? 'Almeno 1 Sub' : reqStr.join(' + ')) + '</span>';
    } else if (isPgDept) {
      const payCool = ((state.totalMin || 0) - (state.lastClinicPayMin || -9999)) < 240;
      actHtml = '<div class="chip-row">' +
        (!done
          ? '<button type="button" class="btn-crimson" data-cl-run="' + pr.id + '" data-cl-mode="upgrade"' + (state.stats.oro < cost ? ' disabled' : '') + '>Potenzia Perm. (' + cost + ' Oro)</button>'
          : '<span class="owned-pill">✓ Potenziamento Attivo</span>') +
        '<button type="button" class="btn-sm pink" data-cl-run="' + pr.id + '" data-cl-mode="paid"' + (payCool ? ' disabled' : '') + '>' + (payCool ? '⏳ Paziente (4h)' : 'Paziente (+' + (pr.payOro || 30) + ' Oro)') + '</button>' +
      '</div>';
    } else {
      actHtml = done
        ? '<span class="owned-pill">✓ Completata (Bonus Permanente Attivo)</span>'
        : '<button type="button" class="btn-crimson" data-cl-run="' + pr.id + '" data-cl-mode="upgrade"' + (state.stats.oro < cost ? ' disabled' : '') + '>Esegui Procedura (' + cost + ' Oro · -12% ENE)</button>';
    }

    return '<div class="clinic-card' + (done ? ' is-done' : '') + (locked ? ' is-locked' : '') + '">' +
      '<div class="m-row"><strong>' + esc(pr.nome) + '</strong><span class="clinic-badge">' + (done ? '✓ Attivo' : cost + ' Oro') + '</span></div>' +
      '<div class="buff-txt">' + esc(pr.bonus_txt) + '</div>' +
      (reqStr.length ? '<div class="muted" style="font-size:12px">Requisiti: ' + esc(reqStr.join(' · ')) + '</div>' : '') +
      actHtml +
    '</div>';
  }).join('') + '</div>';

  openModal('🩺 ' + (loc === 'covo' ? 'Sala Clinica Covo (-35%)' : 'Ambulatorio di Dottoressa Vespera') + ' · 50 Procedure', deptTabs + headerCard + subPicker + cardsHtml);

  $('modal-body').querySelectorAll('[data-cl-dept]').forEach(b => b.onclick = () => openClinicCatalogModal(loc, b.dataset.clDept, clinicState.subId));
  $('modal-body').querySelectorAll('[data-cl-sub]').forEach(b => b.onclick = () => openClinicCatalogModal(loc, curDeptObj.id, b.dataset.clSub));
  $('modal-body').querySelectorAll('[data-cl-run]').forEach(b => b.onclick = () => {
    const pr = CLINIC.procedures.find(x => x.id === b.dataset.clRun);
    const mode = b.dataset.clMode || 'upgrade';
    if (!pr) return;
    if ((state.stats.ene || 0) < 20) { toast('💤 Sei troppo Esausto (ENE < 20%)! Dormi prima.'); return; }
    const subj = isPgDept ? state : curSub;
    if (!subj) return;
    if (!subj.equip) subj.equip = emptyEquip();
    // STRICT SLOT COHERENCE CHECK BEFORE STARTING!
    if (pr.access === 'genital' && subj.equip.castita) {
      const lockedKey = isPgDept && !!state.chastityKeyHolder;
      toast(lockedKey ? '🔒 Bloccata dalla Castità (chiave non tua!)' : '🔒 Togli prima la Castità da Modifica (o aprila) prima di questa procedura genitale!');
      return;
    }
    const cost = clinicCost(pr.cost, loc);
    if (mode === 'upgrade') {
      if (state.stats.oro < cost) { toast('Oro insufficiente!'); return; }
      state.stats.oro -= cost;
    } else {
      state.lastClinicPayMin = state.totalMin || 0;
    }
    startClinicProcedure(pr, loc, subj, isPgDept, mode);
  });
}

function startClinicProcedure(proc, loc, subject, isPg, mode) {
  setMusic('intimate');
  sfx('click');
  const eq = subject.equip || (subject.equip = emptyEquip());
  const P = isPg ? state.nome : subject.nome.split(',')[0];
  const actor = isPg ? 'Dottoressa Vespera' : (loc === 'covo' ? 'Tu' : 'Tu & Dottoressa Vespera');

  // Slot coherence automatic handling (remove Plug on anal, remove Gag on oral, note Gag/Cuffs!)
  const slotNotes = [];
  if (proc.access === 'anal' && eq.posteriore) {
    const pn = CAT_MAP[eq.posteriore] ? CAT_MAP[eq.posteriore].nome : 'il plug';
    addBag(eq.posteriore, 1); eq.posteriore = null;
    slotNotes.push('Prima di procedere, ' + actor + ' sfila lento **' + pn + '** già inserito (riposto in Borsa), approfittando dell\'anello già tiepido.');
  }
  if (proc.access === 'oral' && eq.bocca) {
    const gn = CAT_MAP[eq.bocca] ? CAT_MAP[eq.bocca].nome : 'il bavaglio';
    addBag(eq.bocca, 1); eq.bocca = null;
    slotNotes.push('Viene slacciato **' + gn + '** dalla bocca (riposto in Borsa) per liberare completamente l\'accesso faringeo.');
  }
  if (eq.bocca) slotNotes.push('Con **' + (CAT_MAP[eq.bocca] ? CAT_MAP[eq.bocca].nome : 'il bavaglio') + '** stretto tra i denti, ogni reazione esce solo in mugolii strozzati.');
  if (eq.polsi) slotNotes.push('I polsi già vincolati da **' + (CAT_MAP[eq.polsi] ? CAT_MAP[eq.polsi].nome : 'vincoli') + '** accentuano l\'immobilità sul lettino.');

  const introTxt = resolveGen(proc.intro.replace(/\{P\}/g, P).replace(/\{A\}/g, actor), subject.genere);
  activeClinicProc = {
    proc, loc, subject, isPg, mode, actor, P,
    step: 1,
    chosenLimit: null,
    chosenAff: null,
    log: [introTxt + (slotNotes.length ? '\n\n' + slotNotes.join(' ') : '')]
  };
  renderClinicProcedureStep();
}

function renderClinicProcedureStep() {
  const cp = activeClinicProc;
  if (!cp) return;
  const pr = cp.proc, s = cp.subject;
  const header = '<div class="med-step-bar"><span>' + esc(pr.nome) + '</span><span>Fase ' + Math.min(cp.step, 2) + ' / 2 · ' + (cp.mode === 'paid' ? 'Paziente Pagato' : 'Potenziamento Perm.') + '</span></div>';
  const dossier = '<div class="med-dossier" id="cp-log">' + cp.log.map(p => '<p>' + fmtProse(p, s.genere) + '</p>').join('') + '</div>';

  let ctrl = '';
  if (cp.step === 1) {
    // If procedure removes a Hard Limit or adds a New Affinity on a Sub, let player pick WHICH area!
    if (!cp.isPg && cp.mode === 'upgrade' && pr.perm && pr.perm.removeLimit && s.limits && s.limits.length) {
      ctrl = '<div class="m-card"><strong>Scegli quale Limite Duro di ' + esc(cp.P) + ' vuoi spezzare per sempre:</strong><div class="chip-row">' +
        s.limits.map(lk => '<button type="button" class="btn-crimson" data-cp-lim="' + lk + '">Spezza Limite: ' + esc(TRAINING.areas[lk] || lk) + ' →</button>').join('') +
      '</div></div>';
    } else if (!cp.isPg && cp.mode === 'upgrade' && pr.perm && pr.perm.addAffinity) {
      const neutralAreas = Object.keys(TRAINING.areas || {}).filter(ak => !(s.affinities || []).includes(ak) && !(s.limits || []).includes(ak));
      const pool = neutralAreas.length ? neutralAreas : Object.keys(TRAINING.areas || {}).filter(ak => !(s.affinities || []).includes(ak));
      ctrl = '<div class="m-card"><strong>Scegli quale Area trasformare in nuova AFFINITÀ ★ per ' + esc(cp.P) + ':</strong><div class="chip-row">' +
        pool.map(ak => '<button type="button" class="btn-crimson" data-cp-aff="' + ak + '">★ Nuova Affinità: ' + esc(TRAINING.areas[ak] || ak) + ' →</button>').join('') +
      '</div></div>';
    } else {
      ctrl = '<button type="button" class="btn-crimson w-full" id="cp-next">Avvia Esecuzione Clinica (Fase 1/2) →</button>';
    }
  } else if (cp.step === 2) {
    ctrl = '<button type="button" class="btn-crimson w-full" id="cp-next2">Completa Protocollo &amp; Registra Risultato (Fase 2/2) →</button>';
  } else {
    ctrl = '<button type="button" class="btn-gold-outline w-full" id="cp-done">Sigilla Referto &amp; Applica Effetti Permanenti →</button>';
  }

  openModal('🩺 Procedura Clinica · ' + cp.P, header + dossier + ctrl);
  const l = $('cp-log'); if (l) l.scrollTop = l.scrollHeight;

  const advanceTo2 = () => {
    sfx('magic');
    const p1 = resolveGen(pr.phase1.replace(/\{P\}/g, cp.P).replace(/\{A\}/g, cp.actor), s.genere);
    cp.log.push(p1);
    cp.step = 2; renderClinicProcedureStep();
  };
  if ($('cp-next')) $('cp-next').onclick = advanceTo2;
  $('modal-body').querySelectorAll('[data-cp-lim]').forEach(b => b.onclick = () => { cp.chosenLimit = b.dataset.cpLim; advanceTo2(); });
  $('modal-body').querySelectorAll('[data-cp-aff]').forEach(b => b.onclick = () => { cp.chosenAff = b.dataset.cpAff; advanceTo2(); });

  if ($('cp-next2')) $('cp-next2').onclick = () => {
    sfx('win');
    const p2 = resolveGen(pr.phase2.replace(/\{P\}/g, cp.P).replace(/\{A\}/g, cp.actor), s.genere);
    cp.log.push(p2);
    cp.step = 3; renderClinicProcedureStep();
  };

  if ($('cp-done')) $('cp-done').onclick = () => {
    const badges = [];
    const pm = pr.perm || {};
    advanceMinutes(45);
    spendEnergy(12, false);
    badges.push('-12% ENE');

    if (cp.isPg) {
      if (cp.mode === 'paid') {
        const oroGain = pr.payOro || 30;
        state.stats.oro += oroGain;
        state.stats.hp = clamp(state.stats.hp + 35, 1, state.stats.hp_max);
        state.stats.libido = clamp(state.stats.libido + 28, 0, state.stats.libido_max);
        state.stats.dom_sub = clamp(state.stats.dom_sub - 4, -50, 50);
        addRep(0, 4);
        badges.push('+' + oroGain + ' Oro', '+35 HP', '+28 Voglia', '+4 Preda');
        if (pm.pgSubXp) awardPgSubTrain(pm.pgSubXp[0], pm.pgSubXp[1], badges);
      } else {
        if (!state.pgClinicDone.includes(pr.id)) state.pgClinicDone.push(pr.id);
        if (pm.pgHpMax) { state.stats.hp_max += pm.pgHpMax; state.stats.hp = clamp(state.stats.hp + pm.pgHpMax, 1, state.stats.hp_max); badges.push('+' + pm.pgHpMax + ' HP Max Perm.'); }
        if (pm.pgMpMax) { state.stats.mp_max += pm.pgMpMax; state.stats.mp = clamp(state.stats.mp + pm.pgMpMax, 0, state.stats.mp_max); badges.push('+' + pm.pgMpMax + ' MP Max Perm.'); }
        if (pm.pgEneMax) { state.stats.ene_max = (state.stats.ene_max || 100) + pm.pgEneMax; state.stats.ene = clamp(state.stats.ene + pm.pgEneMax, 0, state.stats.ene_max); badges.push('+' + pm.pgEneMax + ' ENE Max Perm.'); }
        if (pm.pgEp) { state.stats.ep += pm.pgEp; badges.push('+' + pm.pgEp + ' EP Perm.'); }
        if (pm.pgAtk) { state.stats.atk += pm.pgAtk; badges.push('+' + pm.pgAtk + ' ATK Perm.'); }
        if (pm.pgDef) { state.stats.def += pm.pgDef; badges.push('+' + pm.pgDef + ' DEF Perm.'); }
        if (pm.pgMag) { state.stats.mag += pm.pgMag; badges.push('+' + pm.pgMag + ' MAG Perm.'); }
        if (pm.pgRes) { state.stats.res += pm.pgRes; badges.push('+' + pm.pgRes + ' RES Perm.'); }
        if (pm.pgSpd) { state.stats.spd += pm.pgSpd; badges.push('+' + pm.pgSpd + ' SPD Perm.'); }
        if (pm.pgSubXp) awardPgSubTrain(pm.pgSubXp[0], pm.pgSubXp[1], badges);
      }
    } else {
      ensureSubStats(s);
      if (!s.clinicDone.includes(pr.id)) s.clinicDone.push(pr.id);
      const cm = s.clinicMods;
      if (pm.minElAnale) { cm.minElAnale = clamp(cm.minElAnale + pm.minElAnale, 0, 80); s.elasticity.anale = Math.max(s.elasticity.anale || 0, cm.minElAnale); badges.push('Min El. Anale ' + cm.minElAnale + '%'); }
      if (pm.minElGola) { cm.minElGola = clamp(cm.minElGola + pm.minElGola, 0, 80); s.elasticity.gola = Math.max(s.elasticity.gola || 0, cm.minElGola); badges.push('Min El. Gola ' + cm.minElGola + '%'); }
      if (pm.painRedArea) {
        const [ak, av] = pm.painRedArea;
        cm.painRed[ak] = (cm.painRed[ak] || 0) + av;
        badges.push('-' + av + ' Dolore ' + (ak === 'all' ? 'Globale' : ak));
      }
      if (pm.areaLv) {
        const [ak, av] = pm.areaLv;
        s.areaLv[ak] = clamp((s.areaLv[ak] || 0) + av, 0, 10);
        badges.push(ak + ' Lv.' + s.areaLv[ak]);
        checkSubMoveUnlocks(s, badges);
      }
      if (pm.eneRecMult) { cm.eneRecMult = Math.round((cm.eneRecMult + pm.eneRecMult) * 100) / 100; badges.push('Rec. Ene ×' + cm.eneRecMult.toFixed(2)); }
      if (pm.soreMult) { cm.soreMult = Math.max(0.35, Math.round((cm.soreMult + pm.soreMult) * 100) / 100); badges.push('Durata Stati ' + Math.round(cm.soreMult * 100) + '%'); }
      if (pm.bonusHp) { cm.bonusHp = (cm.bonusHp || 0) + pm.bonusHp; badges.push('+' + pm.bonusHp + ' HP Party'); }
      if (pm.forza) { s.forza = (s.forza || 10) + pm.forza; badges.push('+' + pm.forza + ' Forza Party'); }
      if (pm.magia) { s.magia = (s.magia || 8) + pm.magia; badges.push('+' + pm.magia + ' Magia Party'); }
      if (pm.voglia) { s.voglia = clamp((s.voglia || 20) + pm.voglia, 0, 100); }
      if (pm.fullEne) { s.energy = 100; badges.push('Energie Sub 100%'); }
      if (pm.clearStates) { s.sfinitaUntil = 0; s.soreUntil = {}; badges.push('Stati Guariti!'); }
      if (pm.stress) { s.stress = clamp((s.stress || 0) + pm.stress, 0, 100); }
      if (pm.ob) { s.obbedienza = clamp((s.obbedienza || 0) + pm.ob, 0, 100); s.asservimento = s.obbedienza; badges.push('+' + pm.ob + '% Asserv.'); }
      if (pm.removeLimit && cp.chosenLimit) {
        s.limits = (s.limits || []).filter(x => x !== cp.chosenLimit);
        badges.push('Limite Spezzato: ' + (TRAINING.areas[cp.chosenLimit] || cp.chosenLimit));
      }
      if (pm.addAffinity && cp.chosenAff) {
        s.limits = (s.limits || []).filter(x => x !== cp.chosenAff);
        if (!s.affinities.includes(cp.chosenAff)) s.affinities.push(cp.chosenAff);
        badges.push('★ Nuova Affinità: ' + (TRAINING.areas[cp.chosenAff] || cp.chosenAff));
      }
    }

    unlockColl('galleria', 'gal_ambulatorio');
    const finalProse = cp.log.join('\n\n');
    activeClinicProc = null;
    setMusic('hub');
    closeModal();
    pushFeed({ kind: 'player', title: '🩺 Referto Clinico · ' + pr.nome + ' (' + cp.P + ')', text: finalProse, badges });
    addLog('Procedura Clinica completata: ' + pr.nome + ' (' + cp.P + ').');
    autoSave(); renderHub();
  };
}


function openMedicalSetup(location, mode) {
  if (location === 'covo' && !state.covo.stanze.includes('sala_clinica')) {
    openModal('Sala Clinica Non Costruita', '<div class="m-card">Costruisci prima la **Sala Clinica (140 Oro)** dentro **Gestione Covo & Stanze** per eseguire visite, speculum, enema e sounding nel tuo Sotterraneo!</div>');
    return;
  }
  if ((state.stats.ene || 0) < 20) {
    toast('💤 Sei troppo Esausto (ENE < 20%) per affrontare una seduta clinica! Dormi prima.');
    return;
  }
  if (mode === 'sub') {
    if (location === 'ambulatorio') {
      const elap = (state.totalMin || 0) - (state.lastClinicPayMin || -9999);
      if (elap < 240) {
        toast('Dottoressa Vespera ha altri pazienti: torna fra ' + Math.ceil((240 - elap) / 60) + 'h.');
        return;
      }
      state.lastClinicPayMin = state.totalMin || 0;
    }
    startAutoSubClinicVisit(location);
    return;
  }
  if (!state.prigioniere.length) {
    openModal('Nessun Paziente Disponibile', '<div class="m-card">Non hai ancora nessuna Prigioniera o Sottomessa da portare sul lettino clinico. Cattura qualcuno nei Bassifondi oppure scegli la visita come Paziente (Sub)!</div>');
    return;
  }
  if (location === 'ambulatorio' && state.stats.oro < 30) {
    toast('Servono 30 Oro per la visita privata da Dottoressa Vespera!');
    return;
  }
  const html = '<div class="m-card"><strong>Scegli chi stendere sul Lettino Clinico (' + (location === 'ambulatorio' ? '30 Oro' : 'Gratis nel Covo') + ')</strong>' +
    '<div class="chip-row">' + state.prigioniere.map(p =>
      '<button type="button" class="btn-crimson" data-med-p="' + p.id + '">' + esc(p.nome) + ' (' + (p.genere === 'uomo' ? 'Uomo' : 'Donna') + ' · Obb. ' + p.obbedienza + '%)</button>'
    ).join('') + '</div></div>';
  openModal('Medical Play — Selezione Paziente', html);
  $('modal-body').querySelectorAll('[data-med-p]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.medP);
    if (!p) return;
    if (location === 'ambulatorio') state.stats.oro -= 30;
    startMedicalSession({ location, mode: 'dom', actor: location === 'ambulatorio' ? 'Tu & Dottoressa Vespera' : 'Tu', subject: p, isPg: false });
  });
}

function startMedicalSession(cfg) {
  setMusic('intimate');
  const s = cfg.subject;
  if (!s.equip) s.equip = emptyEquip();
  medSession = {
    location: cfg.location,
    mode: cfg.mode,
    actor: cfg.actor,
    subject: s,
    isPg: cfg.isPg,
    step: 1,
    log: [],
    effects: { ob: 0, stress: 0, hp: 0, libido: 0, dom: 0, igiene: 0, oro: 0 },
    itemToEquip: null
  };
  const nm = cfg.isPg ? 'tu' : s.nome.split(',')[0];
  const ob = cfg.isPg ? 50 : (s.obbedienza || 40);
  const introRoom = cfg.location === 'ambulatorio'
    ? 'La porta pesante dell\'**Ambulatorio della Cerusica** si chiude con un tonfo sordo. Le lampade a olio bianco gettano una luce fredda e spietata sul lettino in ferro battuto, sulle staffe d\'acciaio lucido e sul vassoio di strumenti appena sterilizzati. **Dottoressa Vespera** fa schioccare i guanti in lattice nero sulle dita sottili senza un accenno di sorriso.'
    : 'Chiudi il chiavistello della tua **Sala Clinica** nel Covo. L\'odore di erbe antisettiche, olio caldo e acciaio freddo riempie la stanza di pietra mentre disponi con calma speculum, sonde d\'argento e sacca da enema sul carrello accanto al lettino.';

  const wornNotes = [];
  if (s.equip.castita) wornNotes.push('**Castità rilevata:** ' + (CAT_MAP[s.equip.castita] ? CAT_MAP[s.equip.castita].nome : 'chiusura di castità') + ' blocca l\'accesso genitale diretto.');
  if (s.equip.posteriore) wornNotes.push('**Posteriore occupato:** indossa già **' + (CAT_MAP[s.equip.posteriore] ? CAT_MAP[s.equip.posteriore].nome : 'un plug') + '** (andrà sfilato o gestito prima di inserire nuovi strumenti).');
  if (s.equip.giochi) wornNotes.push('**Dispositivo intimo presente:** **' + (CAT_MAP[s.equip.giochi] ? CAT_MAP[s.equip.giochi].nome : 'gioco') + '** già in posizione.');
  if (s.equip.bocca) wornNotes.push('**Bocca già bloccata** da **' + (CAT_MAP[s.equip.bocca] ? CAT_MAP[s.equip.bocca].nome : 'bavaglio') + '** — potrà solo mugolare.');

  const react = cfg.isPg
    ? 'Senti il cuore accelerare mentre ti spogli fino alla pelle nuda davanti agli strumenti lucidi: ogni fibra del corpo percepisce la vulnerabilità assoluta di chi sta per salire sulle staffe senza poter muovere un dito.'
    : ob >= 80
      ? '**' + nm + '** (ormai devota) si spoglia senza farsi ripetere l\'ordine, lo sguardo basso e le guance accese di calore mentre aspetta di sapere in quale posizione vuoi immobilizzarl' + (s.genere === 'uomo' ? 'o' : 'a') + '.'
      : '**' + nm + '** trattiene il fiato fissando i ferri lucidi sul carrello, i muscoli tesi e gli occhi pieni di ribellione nervosa mentre le cinghie di cuoio vengono slacciate per accoglierl' + (s.genere === 'uomo' ? 'o' : 'a') + '.';
  medSession.log.push(introRoom + ' ' + react + (wornNotes.length ? '\n\n' + wornNotes.join(' ') : ''));
  renderMedicalStep();
}

function renderMedicalStep() {
  const ms = medSession;
  const s = ms.subject;
  const eq = s.equip || (s.equip = emptyEquip());
  const isFemale = s.genere === 'donna';
  const subName = ms.isPg ? 'il tuo corpo' : s.nome.split(',')[0];
  const castLocked = !!eq.castita && (!ms.isPg ? false : !!state.chastityKeyHolder);
  const hasCastita = !!eq.castita;
  const hasPlug = !!eq.posteriore;
  const hasGag = !!eq.bocca;
  const header = '<div class="med-step-bar"><span>' + (ms.step <= 4 ? 'Procedura Clinica · Fase ' + ms.step + ' / 4' : 'Referto Clinico Finale · Completato') + '</span><span>' + (ms.mode === 'sub' ? 'Modalità Paziente (Sub)' : 'Modalità Dominio (Dom)') + '</span></div>';
  const dossier = '<div class="med-dossier" id="med-dossier">' + ms.log.map(p => '<p>' + fmtProse(p, s.genere) + '</p>').join('') + '</div>';

  // Quick slot-coherence unlock/remove bar if patient wears Castita or Plug!
  let preBar = '';
  if (ms.step <= 4 && (hasCastita || hasPlug)) {
    preBar = '<div class="m-card"><strong>Stato Slot Paziente</strong><div class="chip-row">' +
      (hasCastita ? (castLocked
        ? '<span class="lim-pill">🔒 Castità Bloccata (chiave assente: procedure genitali chiuse!)</span>'
        : '<button type="button" class="btn-sm ok" id="med-rem-cast">🔓 Apri &amp; Togli ' + esc(CAT_MAP[eq.castita].nome) + ' (→ Borsa)</button>') : '') +
      (hasPlug ? '<button type="button" class="btn-sm ok" id="med-rem-plug">✕ Sfila ' + esc(CAT_MAP[eq.posteriore].nome) + ' già inserito (→ Borsa)</button>' : '') +
    '</div></div>';
  }

  let choicesHtml = '';
  if (ms.step === 1) {
    choicesHtml = '<div class="m-card"><strong>Fase 1 — Posizione &amp; Immobilizzazione</strong><div class="chip-row">' +
      '<button type="button" class="btn-sm" data-m1="staffe">Lettino Ginecologico con Staffe Spalancate</button>' +
      '<button type="button" class="btn-sm" data-m1="novanta">Panca Clinica a Novanta (Polsi &amp; Caviglie bloccati)</button>' +
      (!hasGag
        ? '<button type="button" class="btn-sm pink" data-m1="apribocca">Sedia Clinica + Apribocca Metallico a Vite</button>'
        : '<button type="button" class="btn-sm pink" data-m1="stringi_bav">Sedia Clinica — Stringi il Bavaglio già Indosso</button>') +
    '</div></div>';
  } else if (ms.step === 2) {
    choicesHtml = '<div class="m-card"><strong>Fase 2 — Ispezione &amp; Apertura (Speculum)</strong><div class="chip-row">' +
      (isFemale ? '<button type="button" class="btn-crimson" data-m2="spec_vag"' + (hasCastita ? ' disabled' : '') + '>' + (hasCastita ? '🔒 Speculum Vaginale (Bloccato da Castità)' : 'Speculum Vaginale a Vite (Apertura Progressiva &amp; Oli)') + '</button>' : '') +
      '<button type="button" class="btn-crimson" data-m2="spec_ana">' + (hasPlug ? 'Sfila il Plug &amp; Inserisci Speculum Anale a Vite' : 'Speculum Anale Dilatatore a Vite (Ispezione Profonda)') + '</button>' +
      '<button type="button" class="btn-sm pink" data-m2="esame_seno">Ispezione Sensoriale (Pinze, Ghiaccio &amp; Calore)</button>' +
    '</div></div>';
  } else if (ms.step === 3) {
    choicesHtml = '<div class="m-card"><strong>Fase 3 — Procedura Principale</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-m3="sounding"' + (hasCastita ? ' disabled' : '') + '>' + (hasCastita ? '🔒 Sounding (Bloccato da Castità)' : 'Sounding Forzato (Sonde Uretrali d\'Argento Progressive)') + '</button>' +
      '<button type="button" class="btn-sm ok" data-m3="enema_acqua">Enema Alchemico — Acqua Tiepida + Ritenzione con Plug</button>' +
      '<button type="button" class="btn-sm pink" data-m3="enema_afro">Enema Alchemico — Infuso Afrodisiaco Bollente</button>' +
      '<button type="button" class="btn-sm" data-m3="enema_tonico">Enema Alchemico — Tonico Curativo (+50 HP)</button>' +
      '<button type="button" class="btn-sm danger" data-m3="estim">' + (eq.giochi === 'sonda_estim_bipolare' ? 'Alza al Massimo la Sonda E-Stim già Indosso!' : 'Sonda E-Stim Clinica Bipolare (Scariche Ritmiche)') + '</button>' +
    '</div></div>';
  } else if (ms.step === 4) {
    choicesHtml = '<div class="m-card"><strong>Fase 4 — Valutazione, Culmine &amp; Chiusura</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-m4="culmine"' + (hasCastita ? ' disabled' : '') + '>' + (hasCastita ? '🔒 Culmine Diretto (Bloccato da Castità)' : 'Forza il Culmine sul Lettino (Mungitura / Vibrazione Estrema)') + '</button>' +
      '<button type="button" class="btn-sm pink" data-m4="nega">Nega l\'Orgasmo &amp; Sigilla (Lascia Sul Filo · +Obbedienza)</button>' +
      '<button type="button" class="btn-sm" data-m4="plug_uscita">' + (hasPlug ? 'Lascia il Dispositivo già Presente &amp; Sigilla il Referto' : 'Chiudi la Visita lasciando uno Strumento/Plug indosso') + '</button>' +
    '</div></div>';
  } else {
    choicesHtml = '<button type="button" class="btn-gold-outline w-full" id="med-finish">Chiudi il Referto Clinico e Torna all\'Hub →</button>';
  }

  openModal('Medical Play · ' + (ms.isPg ? 'Paziente: ' + state.nome : s.nome.split(',')[0]), header + dossier + preBar + choicesHtml);
  const dos = $('med-dossier');
  if (dos) dos.scrollTop = dos.scrollHeight;

  if ($('med-rem-cast')) $('med-rem-cast').onclick = () => {
    const cid = eq.castita;
    const cn = CAT_MAP[cid] ? CAT_MAP[cid].nome : 'Castità';
    addBag(cid, 1); eq.castita = null;
    ms.log.push('**Apertura Castità:** ' + ms.actor + ' fa girare la chiavetta sbloccando e sfilando **' + cn + '** (riposto in Borsa): la pelle compressa torna libera all\'aria fredda della sala clinica.');
    renderMedicalStep();
  };
  if ($('med-rem-plug')) $('med-rem-plug').onclick = () => {
    const pid = eq.posteriore;
    const pn = CAT_MAP[pid] ? CAT_MAP[pid].nome : 'Plug';
    addBag(pid, 1); eq.posteriore = null;
    ms.log.push('**Rimozione Dispositivo Posteriore:** ' + ms.actor + ' afferra la base di **' + pn + '** già indossato e lo sfila lentamente con uno schiocco umido (riposto in Borsa), lasciando l\'anello già tiepido e pronto.');
    renderMedicalStep();
  };

  const gagNote = hasGag ? ' Dietro il bavaglio già stretto tra i denti esce solo un mugolio strozzato e umido di saliva.' : '';

  $('modal-body').querySelectorAll('[data-m1]').forEach(b => b.onclick = () => {
    const k = b.dataset.m1;
    if (k === 'staffe') {
      ms.log.push('**Immobilizzazione sulle Staffe:** Le caviglie vengono sollevate e serrate con fibbie di cuoio spesso alle staffe laterali, costringendo le ginocchia a restare completamente divaricate. Le cinghie sui polsi inchiodano le braccia lungo i fianchi del lettino freddo: ogni centimetro dell\'inguine resta esposto alla luce cruda della lampada mentre le dita guantate in lattice nero scendono lente dall\'addome fino all\'interno coscia.' + gagNote);
      ms.effects.ob += 6; ms.effects.stress += 6;
    } else if (k === 'novanta') {
      ms.log.push('**Panca Clinica a Novanta:** ' + (ms.isPg ? 'Vieni piegato' : subName + ' viene piegat' + (isFemale ? 'a' : 'o')) + ' a pancia in giù sopra la panca imbottita, con polsi bloccati agli anelli inferiori e caviglie separate dalla barra divaricatrice. Un filo d\'olio sterile freddo scivola lungo il solco delle natiche sollevate strappando un sussulto trattenuto nelle cinghie.' + gagNote);
      ms.effects.ob += 8; ms.effects.stress += 7;
    } else if (k === 'stringi_bav') {
      ms.log.push('**Sedia Clinica — Bavaglio Serrato:** Sfruttando il **' + (CAT_MAP[eq.bocca] ? CAT_MAP[eq.bocca].nome : 'bavaglio') + '** già chiuso tra i denti, ' + ms.actor + ' tira di un buco la fibbia dietro la nuca fissando la testa allo schienale metallico: ogni tentativo di fiatare muore in un gorgoglio roco.');
      ms.effects.ob += 9; ms.effects.stress += 9;
    } else {
      ms.log.push('**Sedia Clinica & Apribocca Metallico:** Oltre alle cinghie strette su torso e cosce, ' + ms.actor + ' inserisce con calma chirurgica l\'**apribocca metallico a vite** tra i denti, girando lentamente il perno finché la mascella non resta bloccata spalancata. Ogni protesta si trasforma in un mugolio roco e umido mentre la saliva lucida il labbro inferiore.');
      ms.effects.ob += 10; ms.effects.stress += 10;
    }
    ms.step = 2; renderMedicalStep();
  });

  $('modal-body').querySelectorAll('[data-m2]').forEach(b => b.onclick = () => {
    const k = b.dataset.m2;
    if (k === 'spec_vag') {
      ms.log.push('**Speculum Vaginale a Vite:** ' + ms.actor + ' riscalda appena le valvole d\'acciaio lucido nell\'olio trasparente prima di appoggiarle contro le labbra intime già umide di tensione. La penetrazione del metallo è lenta, inesorabile, accompagnata dal clic secco della vite che apre progressivamente le pareti interne fino a bloccarle spalancate sotto il fascio diretto della lanterna.' + gagNote);
      ms.effects.ob += 8; ms.effects.libido += 25; ms.effects.stress += 8;
    } else if (k === 'spec_ana') {
      let plugRm = '';
      if (eq.posteriore) {
        const pn = CAT_MAP[eq.posteriore] ? CAT_MAP[eq.posteriore].nome : 'il plug';
        addBag(eq.posteriore, 1); eq.posteriore = null;
        plugRm = ms.actor + ' sfila prima con uno schiocco umido **' + pn + '** che era già inserito (riposto in Borsa), approfittando dell\'anello già aperto. ';
      }
      ms.log.push('**Speculum Anale Dilatatore:** ' + plugRm + 'Dopo aver cosparso generosamente l\'anello di olio denso con due dita in lattice nero, ' + ms.actor + ' introduce la punta conica dello **speculum anale** con pressione costante. Lo scatto della vite apre gradualmente il muscolo fino a una dilatazione piena e bloccata sotto lo sguardo clinico.' + gagNote);
      ms.effects.ob += 10; ms.effects.libido += 28; ms.effects.stress += 11;
    } else {
      ms.log.push('**Ispezione Sensoriale Estrema:** ' + ms.actor + ' alterna un cubetto di ghiaccio alchemico e olio bollente sui capezzoli e lungo i fianchi, applicando poi due pinze chirurgiche calibrate che stringono la carne sensibile con precisione millimetrica.' + gagNote);
      ms.effects.ob += 7; ms.effects.libido += 30; ms.effects.stress += 8;
    }
    ms.step = 3; renderMedicalStep();
  });

  $('modal-body').querySelectorAll('[data-m3]').forEach(b => b.onclick = () => {
    const k = b.dataset.m3;
    const clearPlugForEnema = () => {
      if (!eq.posteriore) return '';
      const pn = CAT_MAP[eq.posteriore] ? CAT_MAP[eq.posteriore].nome : 'il plug';
      addBag(eq.posteriore, 1); eq.posteriore = null;
      return 'Prima di inserire la cannula, ' + ms.actor + ' estrae con calma **' + pn + '** già presente (riposto in Borsa). ';
    };
    if (k === 'sounding') {
      let prevS = '';
      if (eq.giochi === 'sonda_sounding') prevS = 'Sfilata la sonda precedente, ' + ms.actor + ' passa subito a un calibro superiore: ';
      ms.log.push('**Sounding Forzato (Sonde Uretrali d\'Argento):** ' + prevS + 'Sul vassoio brillano tre sonde d\'argento sterile immerse nell\'olio scivoloso. ' + ms.actor + ' guida l\'asticella fredda nell\'uretra lasciando che il peso del metallo scivoli in profondità centimetro dopo centimetro, poi muove il secondo calibro avanti e indietro con tocchi calibrati che fanno inarcare la schiena tra spasmi di controllo assoluto.' + gagNote);
      ms.effects.ob += 14; ms.effects.libido += 35; ms.effects.stress += 14; ms.itemToEquip = 'sonda_sounding';
    } else if (k === 'enema_acqua') {
      const pre = clearPlugForEnema();
      ms.log.push('**Enema Alchemico (Cannula, Riempimento & Ritenzione):** ' + pre + ms.actor + ' appende la sacca di gomma scura all\'asta d\'acciaio sopra il lettino, cosparge la lunga cannula di olio trasparente e la spinge piano dentro il culo dilatato fino alla base. Appena apre la valvola d\'ottone, il getto tiepido scorre dentro con un gorgoglio sordo gonfiando il ventre centimetro dopo centimetro; vuotata la sacca, sfila la cannula e tappa subito il foro con un **plug d\'acciaio freddo** per lunghi minuti tremanti prima di permettere lo svuotamento completo.' + gagNote);
      ms.effects.ob += 12; ms.effects.igiene = 100; ms.effects.stress += 8; ms.itemToEquip = 'plug_piccolo';
    } else if (k === 'enema_afro') {
      const pre = clearPlugForEnema();
      ms.log.push('**Enema con Infuso Afrodisiaco:** ' + pre + 'Nel tubo d\'infusione scorre un liquido ambrato distillato dai fiori scuri di Kharven. Appena il fluido caldo si diffonde all\'interno, un\'ondata di calore liquido esplode dal basso ventre fino alla gola accendendo una Voglia travolgente.' + gagNote);
      ms.effects.ob += 13; ms.effects.libido += 45; ms.effects.stress += 12;
    } else if (k === 'enema_tonico') {
      const pre = clearPlugForEnema();
      ms.log.push('**Infusione Tonica Rigenerante:** ' + pre + 'Attraverso la cannula clinica viene somministrato un infuso verde-oro ad assorbimento immediato che chiude tagli, lividi e fatica accumulata negli scontri (+50 HP recuperati sul lettino).');
      ms.effects.hp += 50; ms.effects.ob += 8; ms.effects.stress += 5;
    } else {
      if (eq.giochi === 'sonda_estim_bipolare') {
        ms.log.push('**E-Stim — Sovraccarico sulla Sonda già Indosso:** Senza inserire altro, ' + ms.actor + ' collega i morsetti del condensatore alla **Sonda E-Stim** già posizionata sul paziente e gira la manopola al livello massimo! Una scarica ritmica violentissima manda subito i muscoli pelvici in contrazione involontaria.' + gagNote);
      } else {
        ms.log.push('**Elettro-Stimolazione Clinica (E-Stim):** Gli elettrodi bipolari vengono posizionati in profondità e collegati al condensatore d\'ottone. Al primo giro un ronzio basso fa vibrare i nervi; al secondo livello i muscoli interni si contraggono ritmicamente da soli trasformando il lettino in una macchina di estasi forzata.' + gagNote);
        ms.itemToEquip = 'sonda_estim_bipolare';
      }
      ms.effects.ob += 13; ms.effects.libido += 40; ms.effects.stress += 13;
    }
    ms.step = 4; renderMedicalStep();
  });

  $('modal-body').querySelectorAll('[data-m4]').forEach(b => b.onclick = () => {
    const k = b.dataset.m4;
    if (k === 'culmine') {
      const climaxDetail = isFemale
        ? ms.actor + ' spalanca le cosce bloccate nelle staffe e affonda due dita guantate di lattice lucido nella figa fradicia mentre preme la bacchetta vibrante dritta sul clitoride gonfio, cavalcando ogni spasmo finché la figa non si contrae furiosa schizzando caldo sui guanti neri.'
        : ms.actor + ' lubrifica due dita guantate di lattice nero, scivola a fondo nel culo caldo premendo ritmicamente dritto sulla **prostata** gonfia mentre l\'altra mano munge il cazzo duro dalla base al glande finché non spruzza sborra calda sul ventre nudo.';
      ms.log.push('**Chiusura — Orgasmo Clinico Forzato:** Senza sciogliere una sola cinghia, ' + climaxDetail + ' Quando gli ultimi tremiti si placano sul lettino d\'acciaio, ' + (ms.isPg ? 'crolli' : subName + ' crolla') + ' senza fiato e completamente docile. Le cinghie vengono infine allentate e il referto viene sigillato.');
      ms.effects.libido = -100; ms.effects.ob += 8; ms.effects.dom += (ms.mode === 'sub' ? -8 : 6);
      if (ms.mode === 'sub' && ms.location === 'ambulatorio') { ms.effects.hp += 40; ms.effects.oro += 25; }
    } else if (k === 'nega') {
      ms.log.push('**Chiusura — Orgasmo Negato & Controllo:** Proprio a un millimetro dal precipizio, ' + ms.actor + ' ritira le mani con freddezza assoluta, lasciando il corpo teso e tremante sul bordo del culmine senza concedere sollievo prima di sciogliere le cinghie.');
      ms.effects.ob += 15; ms.effects.libido += 20; ms.effects.dom += (ms.mode === 'sub' ? -10 : 8);
      if (ms.mode === 'sub' && ms.location === 'ambulatorio') { ms.effects.hp += 40; ms.effects.oro += 35; }
    } else {
      const eqId = ms.itemToEquip || 'plug_piccolo';
      const eqItem = CAT_MAP[eqId];
      if (eqItem && SLOTS_DEF.some(sl => sl.key === eqItem.slot)) {
        if (eq[eqItem.slot] === eqItem.id) {
          ms.log.push('**Chiusura — Dispositivo Confermato:** ' + ms.actor + ' verifica che **' + eqItem.nome + '** già indossato sia ancora ben fermo e sigilla il referto senza rimuoverlo.');
        } else {
          let swapTxt = '';
          if (eq[eqItem.slot]) {
            const oldNm = CAT_MAP[eq[eqItem.slot]] ? CAT_MAP[eq[eqItem.slot]].nome : 'il vecchio oggetto';
            addBag(eq[eqItem.slot], 1);
            swapTxt = 'Dopo aver sfilato **' + oldNm + '** (riposto in Borsa), ';
          }
          eq[eqItem.slot] = eqItem.id;
          ms.log.push('**Chiusura — Dispositivo Permanente:** ' + swapTxt + ms.actor + ' lascia **' + eqItem.nome + '** fissato al suo posto prima di sciogliere le staffe, così che ogni passo fuori dalla stanza ricordi chi detiene il controllo.');
        }
      }
      ms.effects.ob += 12; ms.effects.dom += (ms.mode === 'sub' ? -6 : 6);
      if (ms.mode === 'sub' && ms.location === 'ambulatorio') { ms.effects.hp += 35; ms.effects.oro += 30; }
    }
    ms.step = 5; renderMedicalStep();
  });

  if ($('med-finish')) $('med-finish').onclick = () => {
    const e = ms.effects;
    if (ms.isPg) {
      if (e.hp) state.stats.hp = clamp(state.stats.hp + e.hp, 1, state.stats.hp_max);
      if (e.oro) state.stats.oro += e.oro;
      if (e.libido < 0) state.stats.libido = 0; else state.stats.libido = clamp(state.stats.libido + e.libido, 0, state.stats.libido_max);
      if (e.igiene) state.survival.igiene = e.igiene;
    } else {
      s.obbedienza = clamp((s.obbedienza || 0) + e.ob, 0, 100);
      s.stress = clamp((s.stress || 0) + Math.round(e.stress * 0.7), 0, 100);
      state.stats.libido = 0;
    }
    state.stats.dom_sub = clamp(state.stats.dom_sub + e.dom, -50, 50);
    unlockColl('galleria', 'gal_ambulatorio');
    addLog('Completata visita Medical Play (' + (ms.isPg ? 'Paziente' : s.nome.split(',')[0]) + ').');
    closeModal();
    const badges = ['Galleria Sbloccata!'];
    if (!ms.isPg) badges.push(s.nome.split(',')[0] + ' +' + e.ob + '% Obbedienza');
    if (e.hp) badges.push('+' + e.hp + ' HP');
    if (e.oro) badges.push('+' + e.oro + ' Oro (Compenso Paziente)');
    setEvent('Referto Clinico Completato', 'La sessione clinica si è conclusa. Tutti gli effetti sono stati registrati su scheda ed equipaggiamento.', badges);
    medSession = null;
    advanceMinutes(60);
    spendEnergy(10, false);
    setMusic('hub');
    autoSave(); renderHub();
  };
}

// SHOP MODAL (CATEGORIZED + OWNED CHECKMARK EVERYWHERE + SLOT COMPARISON)
