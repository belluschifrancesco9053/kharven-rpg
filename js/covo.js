/* ==========================================================================
   KHARVEN v2.2 — Modulo 4/8: 5 Proprieta, Stanze Covo, Fluidi, Cortile #5, Asta, 4 Dungeon, Sandbox & Training
   ========================================================================== */
'use strict';

// ================= KHARVEN V2.0 STEP 5: 5 PROPERTIES, ROOMS, FLUIDS, COURTYARD #5, WEATHER, AUCTION & 4 DUNGEONS =================
function ensureStep5State() {
  if (!state) return;
  if (!state.covo) state.covo = { tier: 'sotterraneo', stanze: ['celle'], forniture: [], livello: 1 };
  if (state.covo.tier === 'palazzetto_velluto') state.covo.tier = 'villa_lanterne';
  if (typeof state.covo.totalPaid !== 'number') {
    const t = currentCovoTier();
    state.covo.totalPaid = (t && t.costo) || 0;
  }
  if (!state.fluids || typeof state.fluids !== 'object') {
    state.fluids = { essenza_prostatica: 0, essenza_sperma: 0, latte_hucow: 0, squirt_nettare: 0 };
  }
  if (!state.mannequins || !Array.isArray(state.mannequins)) state.mannequins = [null, null, null];
  if (!state.isolationCells || typeof state.isolationCells !== 'object') state.isolationCells = {};
  if (!state.vipFurniture || typeof state.vipFurniture !== 'object') state.vipFurniture = {};
  if (!state.courtyard || typeof state.courtyard !== 'object') {
    state.courtyard = { built: [], slots: {}, bankOro: 0, lastDay: currentDayNumber(), pendingOffer: null };
  }
  if (!Array.isArray(state.courtyard.built)) state.courtyard.built = [];
  if (!state.courtyard.slots) state.courtyard.slots = {};
  if (!state.weather) state.weather = 'limpido';
  if (typeof state.weatherLastDay !== 'number') state.weatherLastDay = currentDayNumber();
  if (!Array.isArray(state.clearedDungeons)) state.clearedDungeons = [];
  if (!Array.isArray(state.boughtAuctionIds)) state.boughtAuctionIds = [];
  if (typeof state.lastBathMin !== 'number') state.lastBathMin = -9999;
  if (typeof state.lastSissyWalkMin !== 'number') state.lastSissyWalkMin = -9999;
  if (typeof state.auctionForceOpen !== 'boolean') state.auctionForceOpen = false;
}

function currentWeatherObj() {
  const list = (DUNGEONS_WORLD && DUNGEONS_WORLD.weather_types) || [{ id: 'limpido', nome: 'Cielo Limpido', ico: '🌙', dayIco: '☀', spdPen: 0, eneExtra: 0, libTurn: 0, accPen: 0, desc: '' }];
  const wid = (state && state.weather) || 'limpido';
  return list.find(w => w.id === wid) || list[0];
}

function weatherHudBadge() {
  const w = currentWeatherObj();
  return (isNightTime() ? w.ico : (w.dayIco || w.ico)) + ' ' + w.nome.split(' ')[0];
}

function rollDailyWeather() {
  if (!state || !DUNGEONS_WORLD || !DUNGEONS_WORLD.weather_types) return;
  const today = currentDayNumber();
  if (state.weatherLastDay === today) return;
  state.weatherLastDay = today;
  const pool = ['limpido', 'limpido', 'pioggia', 'nebbia', 'caldo'];
  state.weather = pool[Math.floor(Math.random() * pool.length)];
}

function weatherMitigationMult() {
  const sk = getSkillBonuses();
  let red = (sk.weatherRed || 0) / 100;
  if (state && state.equip && state.equip.torace === 'ext_mantello_notte') red += 0.35;
  return Math.max(0.25, 1 - red);
}

function getPropertyTier(tierId) {
  const list = (PROPERTIES && PROPERTIES.tiers) || (STORY && STORY.covi_tiers) || [];
  return list.find(t => t.id === tierId) || list[0];
}

function currentPropertyRank() {
  const t = getPropertyTier(state && state.covo ? state.covo.tier : 'sotterraneo');
  return (t && typeof t.rank === 'number') ? t.rank : 0;
}

function hasRoomUnlocked(roomId) {
  if (!state || !state.covo) return false;
  if (roomId === 'cortile_esposizione') return currentPropertyRank() >= 4;
  return (state.covo.stanze || []).includes(roomId);
}

function canBuyPropertyTier(tierDef) {
  if (!tierDef) return { ok: false, reason: 'Non trovato' };
  const curR = currentPropertyRank();
  if (curR >= tierDef.rank) return { ok: false, owned: true, reason: 'Già posseduta o superata!' };
  const req = tierDef.req;
  if (req) {
    let met = false;
    const totRep = ((state.rep && state.rep.timore) || 0) + ((state.rep && state.rep.preda) || 0);
    if (req.lv_or_rep && ((state.stats.lv || 1) >= req.lv_or_rep[0] || totRep >= req.lv_or_rep[1])) met = true;
    if (req.or_flag && hasFlag(req.or_flag)) met = true;
    if (!met) return { ok: false, reason: 'Requisito: ' + tierDef.req_txt };
  }
  const netCost = Math.max(0, tierDef.costo - (state.covo.totalPaid || 0));
  return { ok: true, netCost, tradeIn: state.covo.totalPaid || 0 };
}

function openBuyPropertyNpcModal(tierId) {
  ensureStep5State();
  const td = getPropertyTier(tierId);
  if (!td) return;
  if (tierId === 'tenuta_ossidiana' && !isNightTime()) {
    openActivityBlockedModal('Emissario della Corte Assente', 'L\'**Emissario della Corte di Velluto** riceve solo di notte (**18:00–05:59**) per negoziare **La Tenuta d\'Ossidiana (#5)**.', { needNight: true, retryFn: () => openBuyPropertyNpcModal(tierId) });
    return;
  }
  const chk = canBuyPropertyTier(td);
  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>🏠 ' + esc(td.nome) + '</strong><span class="pill-gold">Max ' + td.cap + ' Sub · +' + td.ep_bonus + ' EP</span></div>' +
      '<div class="muted" style="font-size:12px">Venditore PNG: <b>' + esc(adaptNpcText(td.npc)) + '</b> (' + esc(td.npc_where) + ')</div>' +
      '<div class="scene-desc" style="font-size:14.5px">' + fmtProse(td.desc) + '</div>' +
      '<div class="buff-txt">Prezzo listino: ' + td.costo + ' Oro · Permuta 100% sede precedente: -' + (state.covo.totalPaid || 0) + ' Oro → <b>Prezzo Netto: ' + (chk.netCost || 0) + ' Oro</b></div>' +
      '<div class="muted" style="font-size:12px">Tutte le Sub, il Baule, i mobili e le stanze già comprate si trasferiscono automaticamente gratis!</div>' +
    '</div>' +
    (chk.owned
      ? '<span class="owned-pill">✓ Possiedi già questa sede o una superiore!</span>'
      : (!chk.ok
        ? '<div class="debuff-txt">🔒 ' + esc(chk.reason) + '</div>'
        : '<button type="button" class="btn-crimson w-full" id="npc-buy-prop"' + (state.stats.oro < chk.netCost ? ' disabled' : '') + '>Firma l\'Atto &amp; Trasferisciti (' + chk.netCost + ' Oro netti)</button>'));

  openModal('🏠 Trattativa Immobiliare · ' + adaptNpcText(td.npc), (tierId === 'tenuta_ossidiana' ? window.KharvenMedia.npcCard('emissario_corte') : '') + html);
  if ($('npc-buy-prop')) $('npc-buy-prop').onclick = () => {
    if (state.stats.oro < chk.netCost) return;
    state.stats.oro -= chk.netCost;
    state.covo.tier = td.id;
    state.covo.totalPaid = Math.max(state.covo.totalPaid || 0, td.costo);
    // Automatically unlock base rooms included in tier!
    if (td.rank >= 4 && !state.covo.stanze.includes('cortile_esposizione')) state.covo.stanze.push('cortile_esposizione');
    if (td.rank >= 1 && !state.covo.stanze.includes('alcova')) state.covo.stanze.push('alcova');
    sfx('win');
    closeModal();
    setEvent('🏠 Nuova Proprietà Acquisita: ' + td.nome, 'Firmi il contratto con **' + adaptNpcText(td.npc) + '** versando solo la differenza permutata (**' + chk.netCost + ' Oro**). Tutte le tue Sub, le strutture, le stanze già costruite e il Baule sono stati trasferiti senza costi nella tua nuova base!', ['Capienza: ' + td.cap + ' Sub', '+' + td.ep_bonus + ' EP']);
    autoSave(); renderHud(); renderHub();
  };
}

// ---- FLUID ECONOMY & HUCOW MILKING STATION (CAVALLINA A 4 ZAMPE!) ----
function fluidSellPrice(fKey) {
  const fd = PROPERTIES && PROPERTIES.fluids ? PROPERTIES.fluids[fKey] : null;
  if (!fd) return 40;
  const sk = getSkillBonuses();
  const mult = 1 + ((sk.fluidValPct || 0) / 100);
  return Math.round(fd.baseVal * mult);
}

function hasAnyPortableFm() {
  return ['fm_doppia', 'fm_pesante', 'fm_compatta'].some(id => countToolInCovoOrBag(id) > 0);
}

function openStallaHucowModal(selId) {
  ensureStep5State();
  const targetId = selId || 'pg';
  const isPg = targetId === 'pg';
  const target = isPg ? state : (state.prigioniere || []).find(p => p.id === targetId);
  if (!target) return openStallaHucowModal('pg');
  const g = target.genere || 'uomo';
  const T = isPg ? state.nome : target.nome.split(',')[0];
  const hasFm = hasAnyPortableFm();
  const hasSucker = countToolInCovoOrBag('sucker_portatile') > 0 || countToolInCovoOrBag('pompa_cazzo') > 0;
  const hasMilkPump = countToolInCovoOrBag('pompa_seno') > 0;
  const lockedCage = !!(target.equip && target.equip.castita && g !== 'donna');
  const aSet = activeSetOn(target);
  const hasHucowSet = aSet && (aSet.def.id === 'hucow_vacca' || aSet.def.id === 'hucow_toro');

  const head =
    '<div class="m-card">' +
      '<div class="m-row"><strong>🐄 Stalla Hucow &amp; Cavallina a 4 Zampe</strong><span class="pill-gold">' + (hasFm ? '⚙ Fuck Machine Pronta!' : 'Senza Fuck Machine') + '</span></div>' +
      '<div class="muted" style="font-size:12px">Lega una Sub (donna, uomo o Futa) o te stesso sulla <b>cavallina a 4 zampe</b>: la <b>Fuck Machine</b> dietro potenzia la mungitura! Valore: <b>Essenza Prostatica (in gabbietta/Futa) &gt; Sperma &gt; Latte Hucow &gt; Squirt (coppa di vetro)</b>.</div>' +
      '<div class="chip-row">' +
        '<button type="button" class="chip' + (isPg ? ' active' : '') + '" data-hc-who="pg">✦ Protagonista (' + esc(state.nome) + ' · ' + esc(g) + ')</button>' +
        (state.prigioniere || []).map(p => '<button type="button" class="chip' + (!isPg && p.id === target.id ? ' active' : '') + '" data-hc-who="' + p.id + '">⛓ ' + esc(p.nome.split(',')[0]) + ' (' + esc(p.genere || 'donna') + (p.lactating ? ' 🥛' : '') + ')</button>').join('') +
      '</div>' +
    '</div>';

  const info =
    '<div class="m-card">' +
      '<strong>Soggetto sulla Cavallina: ' + esc(T) + ' (' + esc(g.toUpperCase()) + ')</strong>' +
      '<div class="muted" style="font-size:12px">Lattazione: <b>' + (target.lactating ? '✓ Attiva (produce Latte!)' : 'No — fai il Siero in Clinica') + '</b> · Gabbietta: <b>' + (lockedCage ? '🔒 Chiusa (Essenza Prostatica ×2!)' : 'Aperta') + '</b>' + (hasHucowSet ? ' · <b style="color:#fde68a">★ Set Hucow/Toro +35%!</b>' : '') + '</div>' +
      '<div class="chip-row">' +
        (g !== 'donna' ? '<button type="button" class="btn-crimson" data-hc-act="sperma">🧪 Mungi ' + (lockedCage || g === 'futa' ? 'Essenza Prostatica Pregiata' : 'Sperma / Essenza') + (hasFm ? ' (+Fuck Machine!)' : '') + '</button>' : '') +
        (target.lactating ? '<button type="button" class="btn-sm ok" data-hc-act="latte">🥛 Mungi Latte Caldo Hucow' + (hasMilkPump ? ' (+Pompa Seno)' : '') + '</button>' : '') +
        (g === 'donna' ? '<button type="button" class="btn-sm pink" data-hc-act="squirt">💧 Raccogli Squirt in Coppa di Vetro' + (hasFm ? ' (+Fuck Machine!)' : '') + '</button>' : '') +
        '<button type="button" class="btn-sm" id="hc-go-lab">⚗ Apri Laboratorio &amp; Vendi Fluidi</button>' +
      '</div>' +
    '</div>';

  openModal('🐄 Stalla Hucow & Cavallina a 4 Zampe', head + info);
  $('modal-body').querySelectorAll('[data-hc-who]').forEach(b => b.onclick = () => openStallaHucowModal(b.dataset.hcWho));
  if ($('hc-go-lab')) $('hc-go-lab').onclick = () => openLabAlchemicoModal();
  $('modal-body').querySelectorAll('[data-hc-act]').forEach(b => b.onclick = () => {
    const act = b.dataset.hcAct;
    if ((state.stats.ene || 0) < 8) { toast('💤 Troppo esausto (servono 8% ENE)!'); return; }
    spendEnergy(6, false);
    advanceMinutes(35, true);
    let fKey = 'squirt_nettare', qty = 1, prose = '';
    const bonusQty = (hasFm ? 1 : 0) + (hasHucowSet && Math.random() < 0.5 ? 1 : 0);
    if (act === 'sperma') {
      const isHigh = lockedCage || g === 'futa';
      fKey = isHigh ? 'essenza_prostatica' : 'essenza_sperma';
      qty = 1 + bonusQty;
      prose = 'Leghi **' + T + '** a quattro zampe sulla **cavallina imbottita**, fissando polsi e caviglie agli anelli d\'acciaio' +
        (hasFm ? ' e allineando dietro il pistone oliato della **Fuck Machine**!' : '.') +
        (isHigh
          ? ' Con il davanti negato (o la doppia natura Futa) e la spinta ritmata dritta sulla prostata, **' + T + '** crolla in spasmi profondi riempiendo la fiala graduata di **Essenza Prostatica Pregiata**!'
          : ' Il **Sucker / Milker** avvolge ritmico l\'asta mentre le spinte posteriori portano **' + T + '** a un rilascio copioso nella fiala di raccolta!');
    } else if (act === 'latte') {
      fKey = 'latte_hucow';
      qty = 1 + (hasMilkPump ? 1 : 0) + (hasHucowSet ? 1 : 0);
      prose = 'Fissi **' + T + '** sulla cavallina a petto esposto e agganci le coppe trasparenti a vuoto sui capezzoli gonfi. ' +
        (hasFm ? 'La **Fuck Machine** dietro tiene un ritmo basso e costante che fa scorrere un flusso continuo di **Latte Caldo Hucow** nelle bottiglie!' : 'Ad ogni ciclo di suzione il **Latte Caldo Hucow** scende copioso e tiepido nelle bottiglie di vetro!');
    } else {
      fKey = 'squirt_nettare';
      qty = 1 + bonusQty;
      prose = 'Posizioni la **coppa graduata di raccolta in vetro** sotto la cavallina e leghi **' + T + '** a quattro zampe, accendendo ' +
        (hasFm ? 'la **Fuck Machine** a ritmo serrato insieme alla stimolazione clitoridea!' : 'la stimolazione intensa con il Wand e le dita!') +
        ' Tra schiocchi bagnati e tremiti violenti, **' + T + '** esplode in uno spruzzo limpido che l\'imbuto di vetro convoglia pulito nella fiala!';
    }
    state.fluids[fKey] = (state.fluids[fKey] || 0) + qty;
    if (!isPg) {
      target.voglia = clamp((target.voglia || 25) + 25, 0, 100);
      target.obbedienza = clamp((target.obbedienza || 40) + 3, 0, 100);
      target.stress = clamp((target.stress || 0) + 8, 0, 100);
    } else {
      state.stats.libido = lockedCage ? clamp(state.stats.libido + 15, 0, state.stats.libido_max) : 0;
      awardPgSubTrain('anale', 28);
    }
    const fName = (PROPERTIES.fluids[fKey] && PROPERTIES.fluids[fKey].nome) || fKey;
    sfx('win');
    closeModal();
    setEvent('🐄 Mungitura sulla Cavallina — ' + T, prose, ['+' + qty + ' ' + fName]);
    autoSave(); renderHud();
  });
}

// ---- ALCHEMY LAB & FLUID VAULT (SELL OR DISTILL ONLY — NEVER DRINKABLE!) ----
function openLabAlchemicoModal() {
  ensureStep5State();
  const fl = state.fluids;
  const fDef = (PROPERTIES && PROPERTIES.fluids) || {};
  const sk = getSkillBonuses();

  const sellRows = Object.entries(fDef).map(([fk, fv]) => {
    const cnt = fl[fk] || 0;
    const pr = fluidSellPrice(fk);
    return '<div class="fluid-row"><div><b>' + fv.ico + ' ' + esc(fv.nome) + '</b><div class="muted" style="font-size:12px">In cantina: <b>×' + cnt + '</b> · Valore unitario: <b>' + pr + ' Oro</b></div></div>' +
      '<div class="chip-row"><button type="button" class="btn-sm ok" data-sell-fl="' + fk + '"' + (cnt <= 0 ? ' disabled' : '') + '>Vendi 1 (+' + pr + 'g)</button>' +
      (cnt > 1 ? '<button type="button" class="btn-crimson" data-sell-fl-all="' + fk + '">Vendi Tutti (+' + (pr * cnt) + 'g)</button>' : '') + '</div></div>';
  }).join('');

  const recRows = ((PROPERTIES && PROPERTIES.alchemy_recipes) || []).map(rec => {
    const can = Object.entries(rec.req || {}).every(([k, q]) => (fl[k] || 0) >= q);
    const bonus = sk.alchemyBonus || 0;
    return '<div class="set-row"><div><b>⚗ ' + esc(rec.nome) + (bonus ? ' (+' + bonus + ' bonus Maestro!)' : '') + '</b><div class="muted" style="font-size:12px">' + esc(rec.desc) + '</div></div>' +
      '<button type="button" class="btn-sm pink" data-alc-craft="' + rec.id + '"' + (can ? '' : ' disabled') + '>Distilla</button></div>';
  }).join('');

  openModal('⚗ Laboratorio Alchemico & Cantina Fluidi',
    '<div class="m-card"><strong>🧪 Vendita Fluidi Pregiati (Non consumabili direttamente)</strong><div class="muted" style="font-size:12px">I fluidi raccolti nella Stalla Hucow o col Sucker portatile possono essere venduti a peso d\'oro oppure distillati qui sotto.</div>' + sellRows + '</div>' +
    '<div class="m-card"><strong>⚗ Distillazione Alchemica</strong>' + recRows + '</div>'
  );
  $('modal-body').querySelectorAll('[data-sell-fl]').forEach(b => b.onclick = () => {
    const fk = b.dataset.sellFl;
    if ((state.fluids[fk] || 0) <= 0) return;
    const pr = fluidSellPrice(fk);
    state.fluids[fk] -= 1;
    state.stats.oro += pr;
    sfx('win'); toast('💰 Venduto 1 fluido per +' + pr + ' Oro!');
    autoSave(); renderHud(); openLabAlchemicoModal();
  });
  $('modal-body').querySelectorAll('[data-sell-fl-all]').forEach(b => b.onclick = () => {
    const fk = b.dataset.sellFlAll;
    const cnt = state.fluids[fk] || 0;
    if (cnt <= 0) return;
    const tot = fluidSellPrice(fk) * cnt;
    state.fluids[fk] = 0;
    state.stats.oro += tot;
    sfx('win'); toast('💰 Venduti ' + cnt + ' fluidi per +' + tot + ' Oro!');
    autoSave(); renderHud(); openLabAlchemicoModal();
  });
  $('modal-body').querySelectorAll('[data-alc-craft]').forEach(b => b.onclick = () => {
    const rec = (PROPERTIES.alchemy_recipes || []).find(r => r.id === b.dataset.alcCraft);
    if (!rec) return;
    if (!Object.entries(rec.req || {}).every(([k, q]) => (state.fluids[k] || 0) >= q)) return;
    for (const [k, q] of Object.entries(rec.req || {})) state.fluids[k] -= q;
    const outN = (rec.outQty || 1) + (sk.alchemyBonus || 0);
    addToBaule(rec.outId, outN);
    if (rec.bonusGold) state.stats.oro += rec.bonusGold;
    sfx('magic');
    toast('⚗ Distillato: ' + outN + '× ' + (CAT_MAP[rec.outId] ? CAT_MAP[rec.outId].nome : rec.outId) + ' (nel Baule!)');
    autoSave(); renderHud(); openLabAlchemicoModal();
  });
}

// ---- BAGNO TURCO / SALA VAPORE ----
function openBagnoTurcoModal() {
  ensureStep5State();
  const elap = (state.totalMin || 0) - (state.lastBathMin || -9999);
  const cd = elap < 120;
  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>♨ Bagno Turco &amp; Sala Vapore Privata</strong><span class="pill-gold">' + (cd ? '⏳ ' + (120 - elap) + ' min' : 'Pronto') + '</span></div>' +
      '<div class="scene-desc" style="font-size:14.5px">Vapore denso profumato di lavanda scura e oli caldi avvolge le panche in pietra. Perfetto per lavare e oliare sia te che le tue Sub prima degli allenamenti anali o di una Sessione Privata!</div>' +
      '<button type="button" class="btn-crimson" id="bt-use"' + (cd ? ' disabled' : '') + '>' + (cd ? '⏳ Attendi ' + (120 - elap) + ' min' : '♨ Bagno & Oliatura Completa (Igiene 100%, -25 Stress, +15% Elasticità)') + '</button>' +
    '</div>';
  openModal('♨ Bagno Turco / Sala Vapore', html);
  if ($('bt-use')) $('bt-use').onclick = () => {
    state.lastBathMin = state.totalMin || 0;
    advanceMinutes(35, true);
    state.survival.igiene = 100;
    state.stats.ene = clamp((state.stats.ene || 0) + 12, 0, state.stats.ene_max || 100);
    for (const p of (state.prigioniere || [])) {
      ensureSubStats(p);
      p.stress = Math.max(0, (p.stress || 0) - 25);
      p.elasticity.anale = clamp((p.elasticity.anale || 0) + 15, 0, 100);
    }
    sfx('win'); closeModal();
    setEvent('♨ Vapore Caldo & Oliatura', 'Tra il vapore caldo della sala privata lavi via sudore, fatica e tensione da te e dalle tue Sub, oliando la pelle finché non è morbida e pronta per qualsiasi sessione.', ['Igiene 100%', '+12% ENE', '-25 Stress Sub', '+15% Elasticità Anale']);
    autoSave(); renderHud();
  };
}

// ---- SALA SPECCHI, 3 MANICHINI 1-CLIC & TAVOLO DA CUCITO GRATIS ----
function openSalaSpecchiModal() {
  ensureStep5State();
  const worn = state.equip || {};
  const pCnt = Object.keys(state.piercings || {}).length;
  const mirrorLines = [];
  mirrorLines.push('Ti osservi nello specchio alto a figura intera con luce calda laterale.');
  if (worn.torace) mirrorLines.push('Indossi **' + (CAT_MAP[worn.torace] ? CAT_MAP[worn.torace].nome : worn.torace) + '**' + (isEquipSlotDamaged('torace') ? ' *(⚠ strappato!)*' : '') + '.');
  else mirrorLines.push('Hai il **torace completamente nudo** davanti al vetro lucido.');
  if (worn.castita) mirrorLines.push('Tra le gambe brilla **' + (CAT_MAP[worn.castita] ? CAT_MAP[worn.castita].nome : worn.castita) + '** *(chiuso da ' + (state.chastityDays || 0) + ' giorni)*.');
  if (pCnt > 0) mirrorLines.push('Conti **' + pCnt + ' piercing** scintillanti sulla pelle.');
  if ((state.fem || 0) >= 25) mirrorLines.push('Il tuo portamento e i tuoi tratti mostrano chiaramente il tuo grado di **Femminilizzazione (' + state.fem + '%)**.');

  const mannHtml = [0, 1, 2].map(idx => {
    const m = state.mannequins[idx];
    const lbl = m ? (m.nome + ' (' + Object.values(m.slots || {}).filter(Boolean).length + ' pezzi)') : 'Manichino Vuoto';
    return '<div class="set-row"><div><b>Manichino #' + (idx + 1) + '</b><div class="muted" style="font-size:12px">' + esc(lbl) + '</div></div>' +
      '<div class="chip-row"><button type="button" class="btn-sm" data-mn-save="' + idx + '">Salva Attuale</button>' +
      (m ? '<button type="button" class="btn-sm ok" data-mn-load="' + idx + '">Indossa 1-Clic</button>' : '') + '</div></div>';
  }).join('');

  openModal('🪞 Sala Specchi, Manichini & Cucito Gratis',
    '<div class="m-card"><strong>🪞 Riflesso allo Specchio</strong><div class="scene-desc" style="font-size:14px">' + fmtProse(mirrorLines.join(' ')) + '</div></div>' +
    '<div class="m-card"><strong>👗 3 Manichini Rapidi (Cambio Outfit 1-Clic)</strong>' + mannHtml + '</div>' +
    '<div class="m-card"><div class="m-row"><strong>🧵 Tavolo da Cucito Gratuito</strong><span class="pill-gold">' + getDamagedList().length + ' strappati</span></div>' +
    '<button type="button" class="btn-crimson" id="ss-tailor">Apri Riparazione Abiti GRATIS</button></div>'
  );
  if ($('ss-tailor')) $('ss-tailor').onclick = () => openTailorModal(true);
  $('modal-body').querySelectorAll('[data-mn-save]').forEach(b => b.onclick = () => {
    const idx = parseInt(b.dataset.mnSave, 10);
    const aSet = activeSetOn(state);
    const snap = {};
    ['torace', 'intimo', 'gambe', 'calzature', 'viso', 'collo'].forEach(sl => { if (state.equip[sl]) snap[sl] = state.equip[sl]; });
    state.mannequins[idx] = { nome: aSet ? aSet.def.nome : ('Outfit #' + (idx + 1)), slots: snap };
    sfx('equip'); toast('🪞 Salvato su Manichino #' + (idx + 1) + '!');
    autoSave(); openSalaSpecchiModal();
  });
  $('modal-body').querySelectorAll('[data-mn-load]').forEach(b => b.onclick = () => {
    const idx = parseInt(b.dataset.mnLoad, 10);
    const m = state.mannequins[idx];
    if (!m || !m.slots) return;
    let eqN = 0;
    for (const [sl, pid] of Object.entries(m.slots)) {
      if (state.equip[sl] === pid) { eqN++; continue; }
      if (availEquipQty(pid) > 0 && takeEquipItem(pid, 1)) {
        if (state.equip[sl]) returnUnequipItem(state.equip[sl], true);
        state.equip[sl] = pid;
        eqN++;
      }
    }
    sfx('win'); toast('🪞 Indossato Manichino #' + (idx + 1) + ' (' + eqN + ' pezzi)!');
    autoSave(); renderHud(); openSalaSpecchiModal();
  });
}

// ---- CELLE D'ISOLAMENTO (QUICK COMMAND 6h / 12h — NO MICRO-MANAGEMENT!) ----
function checkIsolationCompletions() {
  if (!state || !state.isolationCells) return;
  const now = state.totalMin || 0;
  for (const [pid, info] of Object.entries(state.isolationCells)) {
    if (info && now >= info.until) {
      const p = (state.prigioniere || []).find(x => x.id === pid);
      delete state.isolationCells[pid];
      if (p) {
        p.obbedienza = clamp((p.obbedienza || 40) + info.obGain, 0, 100);
        p.stress = clamp((p.stress || 0) + 10, 0, 100);
        pushFeed({ kind: 'sera', title: '🔒 Fine Isolamento: ' + p.nome.split(',')[0], text: 'Riapri lo sportello della cella buia dopo **' + info.hours + ' ore**: **' + p.nome.split(',')[0] + '** esce tremante e molto più mansueta, con l\'orgoglio visibilmente spezzato (**+' + info.obGain + '% Obbedienza**).' });
      }
    }
  }
}

function openCelleIsolamentoModal() {
  ensureStep5State();
  checkIsolationCompletions();
  const now = state.totalMin || 0;
  const rows = (state.prigioniere || []).map(p => {
    const iso = state.isolationCells[p.id];
    const rem = iso ? Math.max(1, Math.ceil((iso.until - now) / 60)) : 0;
    return '<div class="set-row"><div><b>' + esc(p.nome.split(',')[0]) + '</b> <span class="char-pill">' + esc(getSubCharacter(p)) + '</span> <span class="pill-muted">Obb. ' + (p.obbedienza || 40) + '%</span>' +
      (iso ? '<div class="fresh-pill">🔒 In isolamento: mancano ' + rem + 'h</div>' : '') + '</div>' +
      (iso
        ? '<button type="button" class="btn-sm" data-iso-free="' + p.id + '">Libera prima</button>'
        : '<div class="chip-row"><button type="button" class="btn-sm pink" data-iso-put="' + p.id + '" data-iso-h="6">Chiudi 6h (+12% Obb.)</button><button type="button" class="btn-crimson" data-iso-put="' + p.id + '" data-iso-h="12">Chiudi 12h (+18% Obb.)</button></div>') +
    '</div>';
  }).join('');
  openModal('🔒 Celle d\'Isolamento & Gabbie', '<div class="m-card"><strong>Spezza l\'Orgoglio delle Sub Ribelli</strong><div class="muted" style="font-size:12px">Comando rapido: chiudi una Sub al buio per 6h o 12h e ricevi il resoconto automatico allo scadere.</div>' + (rows || '<div class="muted">Nessuna Sub disponibile.</div>') + '</div>');
  $('modal-body').querySelectorAll('[data-iso-put]').forEach(b => b.onclick = () => {
    const pid = b.dataset.isoPut, h = parseInt(b.dataset.isoH, 10) || 6;
    state.isolationCells[pid] = { hours: h, until: (state.totalMin || 0) + h * 60, obGain: h >= 12 ? 18 : 12 };
    sfx('equip'); toast('🔒 Chiusa in cella d\'isolamento per ' + h + ' ore!');
    autoSave(); openCelleIsolamentoModal();
  });
  $('modal-body').querySelectorAll('[data-iso-free]').forEach(b => b.onclick = () => {
    delete state.isolationCells[b.dataset.isoFree];
    toast('🔓 Liberata in anticipo dalla cella.');
    autoSave(); openCelleIsolamentoModal();
  });
}

// ---- SALONE PRIVÉ VIP — MOBILI UMANI (NO THEME PARTIES!) ----
function openSaloneVipModal() {
  ensureStep5State();
  const roles = ['sgabello', 'poggiapiedi', 'tavolino'];
  const rows = (state.prigioniere || []).map(p => {
    const cur = state.vipFurniture[p.id] || '';
    const aSet = activeSetOn(p);
    const bonus = aSet && (aSet.def.id === 'human_furniture' || aSet.def.id === 'doll_vivente');
    return '<div class="set-row"><div><b>' + esc(p.nome.split(',')[0]) + '</b>' + (bonus ? ' <span class="owned-pill">★ +40% Set VIP!</span>' : '') +
      '<div class="muted" style="font-size:12px">' + (cur ? ('Assegnata come: <b>' + cur.toUpperCase() + ' VIVO</b> (+' + (bonus ? 78 : 55) + ' Oro/g)') : 'Non assegnata al Salone VIP') + '</div></div>' +
      '<div class="chip-row">' + roles.map(r => '<button type="button" class="chip' + (cur === r ? ' active' : '') + '" data-vip-sub="' + p.id + '" data-vip-role="' + r + '">' + r + '</button>').join('') +
      (cur ? '<button type="button" class="btn-sm danger" data-vip-sub="' + p.id + '" data-vip-role="">✕</button>' : '') + '</div></div>';
  }).join('');
  openModal('🛋 Salone Privé VIP — Mobili Umani', '<div class="m-card"><strong>Esposizione Mobili Umani per Clienti VIP</strong><div class="muted" style="font-size:12px">Assegna le tue Sub come sgabelli, poggiapiedi o tavolini vivi (+40% incassi con Set <b>Mobili Umani</b> o <b>Bambola Vivente</b>!). Gli introiti finiscono ogni giorno nella Cassa del Covo.</div>' + (rows || '<div class="muted">Nessuna Sub disponibile.</div>') + '</div>');
  $('modal-body').querySelectorAll('[data-vip-sub]').forEach(b => b.onclick = () => {
    const pid = b.dataset.vipSub, r = b.dataset.vipRole;
    if (!r) delete state.vipFurniture[pid]; else state.vipFurniture[pid] = r;
    sfx('equip'); autoSave(); openSaloneVipModal();
  });
}

// ---- GIARDINO & CORTILE D'ESPOSIZIONE (PROPRIETÀ #5 — 6 STRUTTURE, OFFERTE NOBILI, INGRESSO PG!) ----
function accrueCourtyardDaily() {
  ensureStep5State();
  if (!hasRoomUnlocked('cortile_esposizione')) return;
  const today = currentDayNumber();
  const last = state.courtyard.lastDay || today;
  if (today <= last) return;
  const days = Math.min(7, today - last);
  state.courtyard.lastDay = today;
  const sk = getSkillBonuses();
  const yMult = 1 + ((sk.yardYieldPct || 0) / 100);
  let earned = 0;
  const reports = [];
  for (const [stId, assign] of Object.entries(state.courtyard.slots || {})) {
    if (!assign || !assign.subId) continue;
    const p = (state.prigioniere || []).find(x => x.id === assign.subId);
    const stDef = (PROPERTIES.courtyard_structures || []).find(x => x.id === stId);
    if (!p || !stDef) continue;
    const basePay = assign.mode === 'use' ? stDef.useOro : stDef.viewOro;
    const got = Math.round(basePay * days * yMult);
    earned += got;
    if (assign.mode === 'use') {
      ensureSubStats(p);
      p.stress = clamp((p.stress || 0) + 12 * days, 0, 100);
      p.elasticity.anale = clamp((p.elasticity.anale || 0) + 10 * days, 0, 100);
    } else {
      p.stress = clamp((p.stress || 0) + 4 * days, 0, 100);
    }
    const rPool = (PROPERTIES.courtyard_reports && PROPERTIES.courtyard_reports[assign.mode]) || [];
    if (rPool.length) {
      const line = resolveGen(rPool[Math.floor(Math.random() * rPool.length)].replace(/\{P\}/g, p.nome.split(',')[0]).replace(/\{ST\}/g, stDef.nome), p.genere);
      reports.push(line + ' *(+' + got + ' Oro)*');
    }
  }
  if (earned > 0) {
    state.courtyard.bankOro = (state.courtyard.bankOro || 0) + earned;
    state.courtyard.lastReport = reports.join('\n\n');
    // 45% chance of a Noble Special Offer!
    const assignedSubs = Object.values(state.courtyard.slots || {}).filter(a => a && a.subId);
    if (assignedSubs.length && !state.courtyard.pendingOffer && Math.random() < 0.55) {
      const pickA = assignedSubs[Math.floor(Math.random() * assignedSubs.length)];
      const offers = PROPERTIES.noble_offers || [];
      const of = offers[Math.floor(Math.random() * offers.length)];
      if (of) state.courtyard.pendingOffer = { offerId: of.id, subId: pickA.subId };
    }
  }
}

function openCortile5Modal() {
  ensureStep5State();
  accrueCourtyardDaily();
  if (!hasRoomUnlocked('cortile_esposizione')) {
    openModal('🏛 Giardino & Cortile Bloccato', '<div class="m-card">Acquista **La Tenuta d\'Ossidiana (#5)** dall\'**Emissario della Corte di Velluto** in Piazza (di notte) per sbloccare il Giardino & Cortile d\'Esposizione!</div>');
    return;
  }
  const cy = state.courtyard;
  const bank = cy.bankOro || 0;
  const structs = (PROPERTIES && PROPERTIES.courtyard_structures) || [];
  const pend = cy.pendingOffer;
  const pendOffer = pend ? (PROPERTIES.noble_offers || []).find(o => o.id === pend.offerId) : null;
  const pendSub = pend ? (state.prigioniere || []).find(p => p.id === pend.subId) : null;

  const head =
    '<div class="covo-income-box">' +
      '<div class="m-row"><strong>🏛 Giardino &amp; Cortile d\'Esposizione (Tenuta #5)</strong><span class="pill-gold">Cassa Cortile: ' + bank + ' Oro</span></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="cy-collect"' + (bank <= 0 ? ' disabled' : '') + '>💰 Ritira ' + bank + ' Oro &amp; Leggi Resoconto</button>' +
        '<button type="button" class="btn-sm ok" id="cy-enter-dom">👑 Entra nel Cortile (Guarda / Unisciti)</button>' +
        '<button type="button" class="btn-sm pink" id="cy-self-sub">⛓ Fatti Legare Tu alla Gogna (+Oro &amp; Preda!)</button>' +
      '</div>' +
    '</div>';

  const offerHtml = (pendOffer && pendSub)
    ? '<div class="defeat-phase-box">' +
        '<div class="m-row"><strong>💎 Offerta Speciale di un Nobile: ' + esc(pendOffer.titolo) + '</strong><span class="pill-gold">+' + pendOffer.pay + ' Oro!</span></div>' +
        '<div style="font-size:13px">' + fmtText(pendOffer.desc.replace(/\{P\}/g, pendSub.nome.split(',')[0])) + '</div>' +
        '<div class="chip-row"><button type="button" class="btn-crimson" id="cy-acc-offer">Accetta (+' + pendOffer.pay + ' Oro)</button><button type="button" class="btn-sm" id="cy-ref-offer">Rifiuta</button></div>' +
      '</div>'
    : '';

  const cards = '<div class="yard-grid">' + structs.map(st => {
    const built = cy.built.includes(st.id);
    const asg = cy.slots[st.id] || null;
    const subP = asg ? (state.prigioniere || []).find(p => p.id === asg.subId) : null;
    return '<div class="yard-card' + (asg && asg.mode === 'use' ? ' is-public-use' : '') + '">' +
      '<div class="m-row"><strong>' + esc(st.nome) + '</strong>' + (built ? '<span class="owned-pill">✓ Installata</span>' : '<span class="pill-gold">' + st.costo + ' Oro</span>') + '</div>' +
      '<div class="muted" style="font-size:12px">' + esc(st.desc) + ' · Sguardi: <b>+' + st.viewOro + 'g/g</b> · Uso Pubblico: <b>+' + st.useOro + 'g/g</b></div>' +
      (!built
        ? '<button type="button" class="btn-crimson" data-cy-build="' + st.id + '"' + (state.stats.oro < st.costo ? ' disabled' : '') + '>Installa Struttura (' + st.costo + ' Oro)</button>'
        : (subP
          ? '<div><b>Esposta: ' + esc(subP.nome.split(',')[0]) + '</b> (' + (asg.mode === 'use' ? '🔥 Uso Pubblico' : '👁 Solo Sguardi') + ')</div>' +
            '<div class="chip-row"><button type="button" class="btn-sm pink" data-cy-tog="' + st.id + '">Cambia Regime</button><button type="button" class="btn-sm danger" data-cy-rem="' + st.id + '">Slega</button></div>'
          : ((state.prigioniere || []).length
            ? '<div class="chip-row"><select class="job-sel" id="cy-sel-' + st.id + '">' + state.prigioniere.map(p => '<option value="' + p.id + '">' + esc(p.nome.split(',')[0]) + '</option>').join('') + '</select>' +
              '<button type="button" class="btn-sm ok" data-cy-asg="' + st.id + '" data-cy-m="view">👁 Sguardi</button>' +
              '<button type="button" class="btn-crimson" data-cy-asg="' + st.id + '" data-cy-m="use">🔥 Uso Pubblico</button></div>'
            : '<span class="muted" style="font-size:12px">Servono Sub da esporre.</span>'))) +
    '</div>';
  }).join('') + '</div>';

  openModal('🏛 Giardino & Cortile d\'Esposizione (Tenuta #5)', head + offerHtml + cards);

  if ($('cy-collect')) $('cy-collect').onclick = () => {
    if ((cy.bankOro || 0) <= 0) return;
    const got = cy.bankOro;
    cy.bankOro = 0;
    state.stats.oro += got;
    const repTxt = cy.lastReport || 'Hai ritirato gli incassi dei biglietti dal giardino privato.';
    cy.lastReport = '';
    sfx('win'); closeModal();
    setEvent('🏛 Resoconto del Cortile d\'Esposizione', repTxt, ['+' + got + ' Oro']);
    autoSave(); renderHud();
  };
  if ($('cy-acc-offer') && pendOffer && pendSub) $('cy-acc-offer').onclick = () => {
    state.stats.oro += pendOffer.pay;
    pendSub.stress = clamp((pendSub.stress || 0) + (pendOffer.stress || 18), 0, 100);
    pendSub.obbedienza = clamp((pendSub.obbedienza || 40) + (pendOffer.ob || 5), 0, 100);
    if (pendOffer.id === 'no_milking_show') state.fluids.essenza_sperma = (state.fluids.essenza_sperma || 0) + 1;
    cy.pendingOffer = null;
    sfx('win'); closeModal();
    setEvent('💎 ' + pendOffer.titolo, pendOffer.prose.replace(/\{P\}/g, pendSub.nome.split(',')[0]), ['+' + pendOffer.pay + ' Oro']);
    autoSave(); renderHud();
  };
  if ($('cy-ref-offer')) $('cy-ref-offer').onclick = () => { cy.pendingOffer = null; toast('Offerta rifiutata.'); autoSave(); openCortile5Modal(); };
  if ($('cy-enter-dom')) $('cy-enter-dom').onclick = () => {
    const assigned = Object.entries(cy.slots || {}).filter(([,a]) => a && a.subId);
    if (!assigned.length) { toast('Lega prima almeno una Sub su una struttura del cortile!'); return; }
    const [stId, a] = assigned[0];
    const sp = (state.prigioniere || []).find(x => x.id === a.subId);
    const stD = structs.find(x => x.id === stId);
    if (!sp || !stD) return;
    advanceMinutes(40, true);
    state.stats.oro += 85; state.stats.libido = 0; addRep(4, 0);
    closeModal(); sfx('win');
    setEvent('👑 Ingresso nel Cortile d\'Esposizione', 'Scendi personalmente nel giardino illuminato dalle lanterne mentre due ospiti osservano **' + sp.nome.split(',')[0] + '** bloccata su **' + stD.nome + '**. Prendi il comando della scena unendoti agli ospiti in un\'esibizione di dominio e possesso totale che strappa applausi e mance extra!', ['+85 Oro', '+4 Timore', 'Libido 0']);
    autoSave(); renderHud();
  };
  if ($('cy-self-sub')) $('cy-self-sub').onclick = () => {
    if ((state.stats.ene || 0) < 12) { toast('💤 Servono almeno 12% ENE!'); return; }
    spendEnergy(10, false); advanceMinutes(60, true);
    const pay = 140 + (state.stats.lv || 1) * 10;
    state.stats.oro += pay; addRep(0, 8);
    state.stats.dom_sub = clamp(state.stats.dom_sub - 6, -50, 50);
    state.stats.libido = clamp(state.stats.libido + 40, 0, state.stats.libido_max);
    const badges = ['+' + pay + ' Oro', '+8 Fama da Preda'];
    awardPgSubTrain('bondage', 45, badges);
    closeModal(); sfx('win');
    setEvent('⛓ Esposto alla Gogna del tuo Cortile!', 'Fai chiudere i tuoi stessi polsi e il collo nella **Gogna del Giardino** aprendo i cancelli agli ospiti paganti della notte. Per un\'ora intera mani avide, commenti osceni, spanking e bocche affamate si alternano sul tuo corpo indifeso mentre il vassoio d\'oro si riempie davanti ai tuoi occhi lucidi di Subspace!', badges);
    autoSave(); renderHud();
  };
  $('modal-body').querySelectorAll('[data-cy-build]').forEach(b => b.onclick = () => {
    const st = structs.find(x => x.id === b.dataset.cyBuild);
    if (!st || state.stats.oro < st.costo || cy.built.includes(st.id)) return;
    state.stats.oro -= st.costo; cy.built.push(st.id);
    sfx('win'); toast('🏛 Installata: ' + st.nome + '!');
    autoSave(); renderHud(); openCortile5Modal();
  });
  $('modal-body').querySelectorAll('[data-cy-asg]').forEach(b => b.onclick = () => {
    const sid = b.dataset.cyAsg, mode = b.dataset.cyM;
    const sel = $('cy-sel-' + sid);
    if (!sel || !sel.value) return;
    cy.slots[sid] = { subId: sel.value, mode };
    sfx('equip'); toast('⛓ Sub legata in cortile (' + (mode === 'use' ? 'Uso Pubblico' : 'Solo Sguardi') + ')!');
    autoSave(); openCortile5Modal();
  });
  $('modal-body').querySelectorAll('[data-cy-tog]').forEach(b => b.onclick = () => {
    const sid = b.dataset.cyTog;
    if (cy.slots[sid]) cy.slots[sid].mode = cy.slots[sid].mode === 'use' ? 'view' : 'use';
    autoSave(); openCortile5Modal();
  });
  $('modal-body').querySelectorAll('[data-cy-rem]').forEach(b => b.onclick = () => {
    delete cy.slots[b.dataset.cyRem];
    toast('Sub slegata dal cortile.');
    autoSave(); openCortile5Modal();
  });
}

// ---- ASTA CLANDESTINA (OGNI 4 GIORNI: COMPRA RELIQUIE/SCHIAVI RARI + METTI ALL'ASTA UNA SUB!) ----
function isAuctionOpenToday() {
  ensureStep5State();
  return state.auctionForceOpen || (currentDayNumber() % 4 === 0);
}

function openAstaModal() {
  ensureStep5State();
  if (!isAuctionOpenToday()) {
    const rem = 4 - (currentDayNumber() % 4);
    openActivityBlockedModal('Asta Clandestina Non Attiva Oggi', 'L\'**Asta Clandestina dei Bassifondi** si tiene ogni **4 giorni di gioco** (prossima asta tra **' + rem + ' giorni**, Giorno ' + (currentDayNumber() + rem) + ').', {});
    return;
  }
  const relics = (DUNGEONS_WORLD && DUNGEONS_WORLD.auction_relics) || [];
  const slvs = (DUNGEONS_WORLD && DUNGEONS_WORLD.auction_slaves) || [];

  const relHtml = relics.map(r => {
    const bought = state.boughtAuctionIds.includes(r.id);
    const it = CAT_MAP[r.id];
    return '<div class="set-row"><div><b>★ ' + esc(r.nome) + '</b><div class="buff-txt">' + esc(it ? it.buff_txt : '') + '</div></div>' +
      (bought ? '<span class="owned-pill">✓ Aggiudicata</span>' : '<button type="button" class="btn-crimson" data-auc-rel="' + r.id + '"' + (state.stats.oro < r.baseBid ? ' disabled' : '') + '>Aggiudica (' + r.baseBid + ' Oro)</button>') + '</div>';
  }).join('');

  const slvHtml = slvs.filter(s => !(s.genere === 'futa' && !state.allowFuta) && !(/femboy/i.test(s.archetipo) && !state.allowFemboy)).map(s => {
    const bought = state.boughtAuctionIds.includes(s.id) || (state.prigioniere || []).some(p => p.id === s.id);
    const full = (state.prigioniere || []).length >= currentCovoTier().cap;
    return '<div class="set-row"><div><b>⛓ ' + esc(s.nome) + '</b> <span class="char-pill">' + esc(s.carattere) + '</span><div class="muted" style="font-size:12px">' + esc(s.note) + '</div></div>' +
      (bought ? '<span class="owned-pill">✓ Tua</span>' : '<button type="button" class="btn-crimson" data-auc-slv="' + s.id + '"' + (full || state.stats.oro < s.baseBid ? ' disabled' : '') + '>' + (full ? 'Covo pieno' : 'Offri (' + s.baseBid + 'g)') + '</button>') + '</div>';
  }).join('');

  const sellSubHtml = (state.prigioniere || []).length
    ? state.prigioniere.map(p => {
        const baseV = calcSlaveResaleValue(p);
        return '<div class="set-row"><div><b>' + esc(p.nome) + '</b> <span class="pill-muted">Base ' + baseV + 'g → Rilanci fino a ~' + Math.round(baseV * 2.2) + 'g!</span></div>' +
          '<button type="button" class="btn-sm pink" data-auc-sell="' + p.id + '">Metti all\'Asta!</button></div>';
      }).join('')
    : '<div class="muted" style="font-size:12px">Nessuna Sub da mettere all\'asta.</div>';

  openModal('🔨 Asta Clandestina — Giorno ' + currentDayNumber() + ' (Oro: ' + state.stats.oro + ')',
    '<div class="m-card"><strong>★ Reliquie Esclusive (Non comprabili nei negozi!)</strong>' + relHtml + '</div>' +
    '<div class="m-card"><strong>⛓ Schiavi Rari da Collezione</strong>' + (slvHtml || '<div class="muted">Nessun lotto compatibile coi tuoi filtri.</div>') + '</div>' +
    '<div class="m-card"><strong>💰 Metti all\'Asta una Tua Sub (Rilanci dal Vivo!)</strong>' + sellSubHtml + '</div>'
  );

  $('modal-body').querySelectorAll('[data-auc-rel]').forEach(b => b.onclick = () => {
    const r = relics.find(x => x.id === b.dataset.aucRel);
    if (!r || state.stats.oro < r.baseBid || state.boughtAuctionIds.includes(r.id)) return;
    state.stats.oro -= r.baseBid;
    state.boughtAuctionIds.push(r.id);
    addBag(r.id, 1);
    sfx('win'); toast('★ Reliquia aggiudicata all\'Asta: ' + r.nome + '!');
    autoSave(); renderHud(); openAstaModal();
  });
  $('modal-body').querySelectorAll('[data-auc-slv]').forEach(b => b.onclick = () => {
    const s = slvs.find(x => x.id === b.dataset.aucSlv);
    if (!s || state.stats.oro < s.baseBid || state.prigioniere.length >= currentCovoTier().cap) return;
    state.stats.oro -= s.baseBid;
    state.boughtAuctionIds.push(s.id);
    state.prigioniere.push(Object.assign({}, s, { equip: emptyEquip(), mansione: 'taverna', trainBonusVal: 60 }));
    sfx('win'); toast('⛓ Aggiudicato all\'Asta: ' + s.nome + '!');
    autoSave(); renderHud(); openAstaModal();
  });
  $('modal-body').querySelectorAll('[data-auc-sell]').forEach(b => b.onclick = () => {
    const p = (state.prigioniere || []).find(x => x.id === b.dataset.aucSell);
    if (!p) return;
    let curBid = Math.round(calcSlaveResaleValue(p) * 1.15);
    let round = 1;
    const runBid = () => {
      openModal('🔨 Asta dal Vivo — ' + p.nome.split(',')[0],
        '<div class="defeat-phase-box">' +
          '<div class="m-row"><strong>Round ' + round + '/3 · Offerta Corrente</strong><span class="pill-gold">' + curBid + ' Oro!</span></div>' +
          '<div class="scene-desc" style="font-size:14.5px">Sul palco illuminato i mercanti e i nobili della Corte alzano le palette per **' + esc(p.nome) + '** (Obbedienza ' + p.obbedienza + '%). Puoi battere il martello ora o spingere un altro rilancio (rischio che l\'offerente si ritiri al 25%)!</div>' +
        '</div>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-crimson" id="auc-accept">🔨 Aggiudica Ora (+' + curBid + ' Oro)</button>' +
          (round < 3 ? '<button type="button" class="btn-sm pink" id="auc-push">🔥 Spingi Rilancio (+35% Oro · 25% rischio ritiro)</button>' : '') +
          '<button type="button" class="btn-sm" id="auc-cancel">Ritira dal Palco</button>' +
        '</div>'
      );
      $('auc-cancel').onclick = () => openAstaModal();
      $('auc-accept').onclick = () => {
        const idx = state.prigioniere.findIndex(x => x.id === p.id);
        if (idx >= 0) {
          state.prigioniere.splice(idx, 1);
          state.party = (state.party || []).filter(id => id !== p.id);
          if (p.equip) Object.values(p.equip).filter(Boolean).forEach(iid => addToBaule(iid, 1));
          state.stats.oro += curBid;
          sfx('win'); closeModal();
          setEvent('🔨 Vendita Record all\'Asta!', 'Il martello batte tre volte: **' + p.nome + '** è stata aggiudicata per **' + curBid + ' Oro**! Tutti gli oggetti che indossava sono stati riposti nel Baule.', ['+' + curBid + ' Oro']);
          autoSave(); renderHud();
        }
      };
      if ($('auc-push')) $('auc-push').onclick = () => {
        round += 1;
        if (Math.random() < 0.25) {
          curBid = Math.round(curBid * 0.85);
          toast('⚠ Un compratore si è ritirato! Offerta scesa a ' + curBid + ' Oro.');
        } else {
          curBid = Math.round(curBid * 1.35);
          sfx('win'); toast('🔥 Nuovo rilancio! ' + curBid + ' Oro!');
        }
        runBid();
      };
    };
    runBid();
  });
}

// ---- SISSY WALK (PASSEGGIATA ESPOSTA COL TELECOMANDO!) ----
function openSissyWalkModal() {
  ensureStep5State();
  const elap = (state.totalMin || 0) - (state.lastSissyWalkMin || -9999);
  if (elap < 90) {
    openActivityBlockedModal('Sissy Walk in Cooldown', 'Hai appena attraversato la Piazza esposta! Attendi ancora **' + (90 - elap) + ' minuti** prima della prossima Sissy Walk.', {});
    return;
  }
  if ((state.stats.ene || 0) < 10) {
    openActivityBlockedModal('Troppo Esausto per la Sissy Walk', 'Servono almeno **10% ENE** per reggere i tacchi e il telecomando in pubblico.', { needEne: true, retryFn: openSissyWalkModal });
    return;
  }
  const steps = (DUNGEONS_WORLD && DUNGEONS_WORLD.sissy_walk_steps) || [];
  let idx = 0;
  const sk = getSkillBonuses();
  const hasRemote = state.equip && (state.equip.giochi === 'vibratore_remoto' || state.equip.castita);
  const renderWalk = () => {
    const st = steps[idx];
    const isLast = idx >= steps.length - 1;
    openModal('🎀 Sissy Walk — Passeggiata Esposta (' + (idx + 1) + '/' + steps.length + ')',
      '<div class="defeat-phase-box"><div class="m-row"><strong>' + esc(st.head) + '</strong><span class="pill-gold">' + (hasRemote ? '🔥 Bonus Gabbietta/Remoto!' : 'Passeggiata Base') + '</span></div>' +
      '<div class="scene-desc" style="font-size:15px">' + fmtProse(st.text, state.genere) + '</div></div>' +
      '<div class="chip-row"><button type="button" class="btn-crimson" id="sw-next">' + (isLast ? 'Arriva alla Lanterna &amp; Incassa Mance →' : 'Continua sui Tacchi →') + '</button></div>'
    );
    $('sw-next').onclick = () => {
      if (!isLast) { sfx('click'); idx += 1; renderWalk(); return; }
      state.lastSissyWalkMin = state.totalMin || 0;
      advanceMinutes(35); spendEnergy(8, false);
      const pay = Math.round((85 + (state.stats.lv || 1) * 14 + (hasRemote ? 35 : 0)) * (1 + ((sk.sissyWalkPct || 0) + (sk.tipsPct || 0)) / 100));
      state.stats.oro += pay;
      state.fem = clamp((state.fem || 0) + 10, 0, 100);
      state.stats.libido = clamp(state.stats.libido + 32, 0, state.stats.libido_max);
      addRep(0, 5);
      const b = ['+' + pay + ' Oro', '+10% Fem', '+5 Preda'];
      awardXp(65, b);
      awardPgSubTrain('edging', 38, b);
      syncSkillTreeMutations(false);
      closeModal(); sfx('win');
      setEvent('🎀 Sissy Walk Completata!', 'Arrivi fino in fondo al quartiere tra fischi, mance infilate nello scollo e gambe tremanti di Subspace!', b);
      autoSave(); renderHud(); renderHub();
    };
  };
  renderWalk();
}

// ---- 4 DUNGEON MULTI-STANZA NON RIPETIBILI (ONE-SHOT!) + FUGA DALLA CELLA ----
function openDungeonsModal() {
  ensureStep5State();
  const list = ((DUNGEONS_WORLD && DUNGEONS_WORLD.dungeons) || []).filter(d => !state.clearedDungeons.includes(d.id));
  if (!list.length) {
    openModal('🗝 Tutti i Dungeon Ripuliti!', '<div class="m-card">Hai già conquistato tutti e 4 i Dungeon Unici dei Bassifondi! Nuovi capitoli della storia aggiungeranno nuovi dungeon.</div>');
    return;
  }
  const cards = list.map(d => {
    const rel = CAT_MAP[d.relicDrop];
    return '<div class="dg-card">' +
      '<div class="m-row"><strong>🗝 ' + esc(d.nome) + '</strong><span class="pill-gold">' + esc(d.lvRec) + ' · ' + d.rooms.length + ' Stanze (One-Shot)</span></div>' +
      '<div style="font-size:12.5px">' + esc(d.desc) + '</div>' +
      '<div class="buff-txt">Ricompensa Boss: +' + d.goldWin + ' Oro · +' + d.xpWin + ' XP · +1 PA · ★ ' + esc(rel ? rel.nome : d.relicDrop) + '</div>' +
      '<button type="button" class="btn-crimson" data-dg-start="' + d.id + '">⚔ Entra nel Dungeon</button>' +
    '</div>';
  }).join('');
  openModal('🗝 Dungeon Multi-Stanza (Non Ripetibili · Lv.1–50)', cards);
  $('modal-body').querySelectorAll('[data-dg-start]').forEach(b => b.onclick = () => {
    if ((state.stats.ene || 0) < 15) {
      openActivityBlockedModal('Energia Bassa per il Dungeon', 'Servono almeno **15% ENE** per scendere in un Dungeon.', { needEne: true, retryFn: openDungeonsModal });
      return;
    }
    const dg = list.find(x => x.id === b.dataset.dgStart);
    if (!dg) return;
    activeDungeon = { id: dg.id, roomIdx: 0, lootGold: 0, lootItems: [] };
    renderDungeonRoom();
  });
}

function renderDungeonRoom() {
  if (!activeDungeon) return;
  const dg = (DUNGEONS_WORLD.dungeons || []).find(x => x.id === activeDungeon.id);
  if (!dg) { activeDungeon = null; return; }
  if (activeDungeon.roomIdx >= dg.rooms.length) {
    // DUNGEON CLEARED PERMANENTLY (ONE-SHOT!)
    if (!state.clearedDungeons.includes(dg.id)) state.clearedDungeons.push(dg.id);
    const totGold = dg.goldWin + (activeDungeon.lootGold || 0);
    state.stats.oro += totGold;
    const b = ['+' + totGold + ' Oro'];
    awardXp(dg.xpWin, b);
    grantBonusPaOnce('pa_dg_' + dg.id, dg.id === 'dg_sotterranei_velluto' ? 2 : 1, dg.nome);
    if (dg.relicDrop && CAT_MAP[dg.relicDrop]) { addBag(dg.relicDrop, 1); b.push('★ ' + CAT_MAP[dg.relicDrop].nome); }
    (activeDungeon.lootItems || []).forEach(iid => addBag(iid, 1));
    activeDungeon = null;
    closeModal(); sfx('win');
    setEvent('🏆 DUNGEON CONQUISTATO — ' + dg.nome, 'Hai superato ogni stanza, trappola e il Boss finale di **' + dg.nome + '**! Questo dungeon è ora ripulito definitivamente e scompare dalla lista.', b);
    autoSave(); renderHud(); renderHub();
    return;
  }

  const r = dg.rooms[activeDungeon.roomIdx];
  const dots = '<div class="dg-progress-dots">' + dg.rooms.map((rm, i) =>
    '<span class="dg-dot' + (i < activeDungeon.roomIdx ? ' is-done' : (i === activeDungeon.roomIdx ? ' is-cur' : '')) + '">S' + (i + 1) + '</span>'
  ).join('') + '</div>';

  let body = '<div class="dg-card">' + dots +
    '<div class="m-row"><strong>Stanza ' + (activeDungeon.roomIdx + 1) + '/' + dg.rooms.length + ' · ' + esc(r.titolo) + '</strong><span class="pill-gold">Bottino accumulato: ' + activeDungeon.lootGold + 'g</span></div>' +
    '<div class="scene-desc" style="font-size:14.5px">' + fmtProse(r.text, state.genere) + '</div></div>';

  let btns = '';
  if (r.type === 'fight' || r.type === 'boss') {
    btns = '<button type="button" class="btn-crimson" id="dg-fight">⚔ ' + (r.type === 'boss' ? 'Affronta il BOSS Finale!' : 'Combatti nella Stanza') + '</button>';
  } else if (r.type === 'trap') {
    btns = '<button type="button" class="btn-crimson" id="dg-trap-go">⚡ Prova a Disinnescare / Schivare la Trappola (' + (r.trapKind === 'gas' ? 'Gas Afrodisiaco' : 'Vincoli & Gabbia') + ')</button>';
  } else if (r.type === 'cell') {
    btns = '<button type="button" class="btn-crimson" id="dg-cell-cap">⛓ Cattura &amp; Porta al Covo (' + esc(r.slaveReward.nome.split(',')[0]) + ')</button>' +
           '<button type="button" class="btn-sm ok" id="dg-cell-free">🔓 Libera in Cambio di Bottino (+120 Oro)</button>';
  } else if (r.type === 'chest') {
    btns = '<button type="button" class="btn-crimson" id="dg-chest-open">💰 Apri Forziere (+' + r.gold + ' Oro &amp; Oggetto)</button>';
  } else if (r.type === 'camp') {
    const hasFm = hasAnyPortableFm();
    const hasSuck = countToolInCovoOrBag('sucker_portatile') > 0;
    btns = '<button type="button" class="btn-sm ok" id="dg-camp-rest">⛺ Riposa sul Posto (+50% HP/MP/ENE)</button>' +
           (hasFm || hasSuck ? '<button type="button" class="btn-sm pink" id="dg-camp-mach">⚙ Monta Macchinari Portatili (+Fluido &amp; XP!)</button>' : '') +
           '<button type="button" class="btn-crimson" id="dg-next">Prosegui alla Stanza Successiva →</button>';
  }
  btns += '<button type="button" class="btn-sm" id="dg-retreat">🚪 Ritirati in Piazza</button>';

  openModal('🗝 ' + dg.nome, body + '<div class="chip-row">' + btns + '</div>');

  if ($('dg-retreat')) $('dg-retreat').onclick = () => { activeDungeon = null; closeModal(); toast('Sei uscito dal Dungeon (potrai riprovarlo!).'); };
  if ($('dg-next')) $('dg-next').onclick = () => { activeDungeon.roomIdx += 1; renderDungeonRoom(); };
  if ($('dg-camp-rest')) $('dg-camp-rest').onclick = () => {
    state.stats.hp = clamp(state.stats.hp + Math.round(state.stats.hp_max * 0.5), 1, state.stats.hp_max);
    state.stats.mp = clamp(state.stats.mp + Math.round(state.stats.mp_max * 0.5), 0, state.stats.mp_max);
    state.stats.ene = clamp((state.stats.ene || 0) + 45, 0, state.stats.ene_max || 100);
    advanceMinutes(45, true); sfx('win'); toast('⛺ Riposo nel dungeon completato!');
    activeDungeon.roomIdx += 1; renderHud(); renderDungeonRoom();
  };
  if ($('dg-camp-mach')) $('dg-camp-mach').onclick = () => {
    const fk = state.genere === 'donna' ? 'squirt_nettare' : 'essenza_sperma';
    state.fluids[fk] = (state.fluids[fk] || 0) + 1;
    awardXp(45); sfx('magic'); toast('⚙ Macchinari portatili usati nell\'accampamento: +1 Fluido & +45 XP!');
    activeDungeon.roomIdx += 1; renderHud(); renderDungeonRoom();
  };
  if ($('dg-chest-open')) $('dg-chest-open').onclick = () => {
    activeDungeon.lootGold += r.gold || 150;
    if (r.item) activeDungeon.lootItems.push(r.item);
    sfx('win'); toast('💰 Trovati +' + r.gold + ' Oro!');
    activeDungeon.roomIdx += 1; renderDungeonRoom();
  };
  if ($('dg-cell-cap')) $('dg-cell-cap').onclick = () => {
    const s = r.slaveReward;
    if (state.prigioniere.length >= currentCovoTier().cap) { toast('Covo pieno! Libera in cambio di oro.'); return; }
    if (!state.prigioniere.some(p => p.id === s.id)) state.prigioniere.push(Object.assign({}, s, { equip: emptyEquip(), mansione: 'taverna' }));
    sfx('win'); toast('⛓ ' + s.nome + ' inviata al tuo Covo!');
    activeDungeon.roomIdx += 1; renderDungeonRoom();
  };
  if ($('dg-cell-free')) $('dg-cell-free').onclick = () => {
    activeDungeon.lootGold += 120; sfx('win'); toast('🔓 Liberata: +120 Oro di ricompensa!');
    activeDungeon.roomIdx += 1; renderDungeonRoom();
  };
  if ($('dg-trap-go')) $('dg-trap-go').onclick = () => {
    const sk = getSkillBonuses();
    const maskRed = (state.equip && (state.equip.viso === 'ext_maschera_antigas' || state.equip.viso === 'gmp_cappuccio')) ? 0.35 : 0;
    const okChance = clamp(0.42 + (effStat('spd') * 0.015) + ((sk.trapEsc || 0) / 100) + (r.trapKind === 'gas' ? ((sk.trapRes || 0) / 100 + maskRed) : 0), 0.25, 0.92);
    if (Math.random() < okChance) {
      sfx('win'); toast('✓ Trappola schivata alla perfezione!');
    } else if (r.trapKind === 'gas') {
      state.stats.libido = clamp(state.stats.libido + 45, 0, state.stats.libido_max);
      sfx('hit'); toast('💨 Gas Afrodisiaco inalato (+45 Voglia prima del prossimo scontro)!');
    } else {
      // Vincoli / Gabbia trap (NO patrol capture!)
      const cid = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
      if (!state.equip.castita && CAT_MAP[cid] && isItemCompatible(CAT_MAP[cid], state)) {
        state.equip.castita = cid; state.chastityKeyHolder = 'enemy:trap_' + dg.id;
        toast('🔒 La trappola ti ha chiuso in castità! (-14 HP)');
      } else {
        toast('⛓ Vincoli a scatto ti feriscono (-16 HP)!');
      }
      state.stats.hp = Math.max(12, state.stats.hp - 15);
      sfx('hit');
    }
    activeDungeon.roomIdx += 1; renderHud(); renderDungeonRoom();
  };
  if ($('dg-fight')) $('dg-fight').onclick = () => {
    const lv = Math.max(dg.lvNum, state.stats.lv || 1);
    const dynId = 'dg_sc_' + dg.id + '_' + activeDungeon.roomIdx;
    STORY.scontri[dynId] = {
      id: dynId, nome: dg.nome + ' — ' + r.titolo, descrizione: r.text,
      nemici: (r.nemici || []).map(e => ({
        nome: e.nome, livello: lv, genere: e.genere || 'donna', ruolo: e.ruolo || 'Combattente',
        arma: e.arma || 'arma_spada_mercenario', abiti: e.abiti || 'Coperto',
        hp_max: Math.round((r.type === 'boss' ? 58 : 38) + lv * 13),
        libido_max: Math.round((r.type === 'boss' ? 68 : 48) + lv * 9),
        atk: 9 + lv * 2, def: 5 + lv, erotic_pwr: 11 + lv * 2,
        debolezze: ['Piacere', 'Vincolo'], resistenze: []
      }))
    };
    closeModal();
    startCombat(dynId, { dungeonMeta: { dgId: dg.id, roomIdx: activeDungeon.roomIdx } });
  };
}

function openDungeonCellEscape(dgMeta) {
  ensureStep5State();
  const lostCarry = Math.round(state.stats.oro * 0.15);
  state.stats.oro = Math.max(0, state.stats.oro - lostCarry);
  if (activeDungeon) activeDungeon.lootGold = Math.round((activeDungeon.lootGold || 0) * 0.4);
  const hasSub = getActivePartyMembers().length > 0;
  const sk = getSkillBonuses();

  openModal('⛓ Prigionia Temporanea nel Dungeon — Fuga dalla Cella',
    '<div class="defeat-phase-box">' +
      '<div class="scene-desc" style="font-size:15px">Ti risvegli con i polsi indolenziti dentro una cella umida del dungeon: i nemici ti hanno preso **' + lostCarry + ' Oro** dalla borsa personale *(la cassa nel tuo Covo è 100% al sicuro!)* e una guardia sorveglia il corridoio fuori dalle sbarre. Come esci di qui?</div>' +
    '</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="esc-lock">🔓 Scassina la Serratura (Agilità &amp; Abilità)</button>' +
      '<button type="button" class="btn-sm pink" id="esc-sed">💋 Seduci la Guardia attraverso le Sbarre</button>' +
      (state.sera.sveglia ? '<button type="button" class="btn-sm ok" id="esc-sera">🦇 Chiama Sera (Forma Demoniaca)</button>' : '') +
      (hasSub ? '<button type="button" class="btn-sm ok" id="esc-sub">⛓ Fatti Liberare dalla tua Sub in Scorta</button>' : '') +
    '</div>'
  );
  const finishEsc = (msg) => {
    activeDungeon = null;
    state.stats.hp = Math.max(30, Math.round(state.stats.hp_max * 0.55));
    closeModal(); sfx('win');
    setEvent('🔓 Fuga dalla Cella del Dungeon', msg, ['Rientrato in Piazza', 'Cassa Covo al Sicuro']);
    autoSave(); renderHud(); renderHub();
  };
  $('esc-lock').onclick = () => finishEsc('Con un ferro piegato e sangue freddo fai scattare la vecchia serratura della cella prima del cambio turno, sgattaiolando fuori nei canali!');
  $('esc-sed').onclick = () => {
    state.stats.libido = clamp(state.stats.libido + 25, 0, state.stats.libido_max);
    finishEsc('Attiri la guardia contro le sbarre con voce bassa e mani bollenti: appena apre la porta per prenderti, le sfili le chiavi e la lasci ansimante sul pavimento!');
  };
  if ($('esc-sera')) $('esc-sera').onclick = () => finishEsc('**Sera** cresce in forma demoniaca tra le sbarre, mette fuori gioco il carceriere con un colpo d\'ala e ti trascina via nel buio ridendo.');
  if ($('esc-sub')) $('esc-sub').onclick = () => finishEsc('La tua Sub di scorta si infiltra silenziosa nel corridoio, distrae la guardia e ti apre la porta della cella prima di tornare insieme alla base!');
}

// ---- BRIDGE GUARD CHECKPOINT IN FOG / INDECENT ATTIRE ----
function maybeTriggerBridgeCheckpoint() {
  ensureStep5State();
  const w = currentWeatherObj();
  const indecent = isPlayerNakedOrHalf() || hasAnyDamagedWorn() || (state.equip && state.equip.bocca);
  const chance = (w.id === 'nebbia' ? 0.24 : 0.08) + (indecent ? 0.14 : 0);
  if (Math.random() > chance) return false;
  openModal('🛡 Posto di Blocco delle Guardie al Ponte',
    '<div class="m-card"><div class="scene-desc" style="font-size:14.5px">Nella ' + esc(w.nome.toLowerCase()) + ' due guardie del ponte alzano le lanterne bloccandoti il passo per una perquisizione!' + (indecent ? ' Squadrano subito il tuo aspetto provocante o gli abiti strappati con sorrisi pieni di malizia.' : '') + '</div></div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-sm ok" id="bg-bribe"' + (state.stats.oro < 20 ? ' disabled' : '') + '>💰 Paga Pedaggio (20 Oro)</button>' +
      '<button type="button" class="btn-sm pink" id="bg-flirt">💋 Seduci / Esibisciti (+Preda, Passi Gratis)</button>' +
      '<button type="button" class="btn-crimson" id="bg-intimidate">👑 Intimidisci (Timore / Forza)</button>' +
    '</div>'
  );
  $('bg-bribe').onclick = () => { state.stats.oro -= 20; closeModal(); toast('🛡 Pedaggio pagato: passi senza problemi.'); autoSave(); renderHud(); };
  $('bg-flirt').onclick = () => { addRep(0, 3); state.stats.libido = clamp(state.stats.libido + 12, 0, state.stats.libido_max); closeModal(); toast('💋 Le guardie ti lasciano passare con fischi e +3 Preda!'); autoSave(); renderHud(); };
  $('bg-intimidate').onclick = () => { addRep(2, 0); closeModal(); toast('👑 Abbassano le picche e ti fanno largo (+2 Timore)!'); autoSave(); renderHud(); };
  return true;
}

// ================= KHARVEN V2.0 STEP 6: SUB NICKNAMES, DRAMA, SANDBOX (3-4 STEP) & PORTABLE MACHINES =================
function subShortName(p) {
  if (!p) return 'Sub';
  return p.soprannome ? p.soprannome : (p.nome || 'Sub').split(',')[0];
}

function subDisplayName(p) {
  if (!p) return 'Sub';
  return p.soprannome ? (p.nome + ' «' + p.soprannome + '»') : p.nome;
}

function areSubsComplici(p1, p2) {
  if (!p1 || !p2) return false;
  return Array.isArray(p1.complici) && p1.complici.includes(p2.id);
}

function linkSubsComplici(p1, p2) {
  if (!p1 || !p2 || p1.id === p2.id) return;
  if (!Array.isArray(p1.complici)) p1.complici = [];
  if (!Array.isArray(p2.complici)) p2.complici = [];
  if (!p1.complici.includes(p2.id)) p1.complici.push(p2.id);
  if (!p2.complici.includes(p1.id)) p2.complici.push(p1.id);
}

function openRenameSubModal(subId) {
  const p = (state.prigioniere || []).find(x => x.id === subId);
  if (!p) return;
  const presets = ['Principessa', 'Toro #1', 'Vacca', 'Cagnolina', 'Sissy', 'Bambola', 'Mobile Vivo', 'Gattina'];
  const html =
    '<div class="m-card">' +
      '<strong>✏ Rinomina &amp; Soprannome — ' + esc(p.nome) + '</strong>' +
      '<div class="form-row"><label>Nome Completo</label><input type="text" id="rn-name" maxlength="38" value="' + esc(p.nome) + '"></div>' +
      '<div class="form-row"><label>Soprannome / Titolo (usato nei testi!)</label><input type="text" id="rn-nick" maxlength="24" placeholder="es. Principessa, Vacca, Toro #1..." value="' + esc(p.soprannome || '') + '"></div>' +
      '<div class="chip-row">' + presets.map(pr => '<button type="button" class="chip" data-rn-pre="' + esc(pr) + '">' + esc(pr) + '</button>').join('') + '</div>' +
      '<div class="chip-row" style="margin-top:8px"><button type="button" class="btn-crimson" id="rn-save">✓ Salva Nome &amp; Titolo</button><button type="button" class="btn-sm" id="rn-back">← Indietro</button></div>' +
    '</div>';
  openModal('✏ Rinomina Sub & Soprannome', html);
  $('modal-body').querySelectorAll('[data-rn-pre]').forEach(b => b.onclick = () => { if ($('rn-nick')) $('rn-nick').value = b.dataset.rnPre; });
  $('rn-back').onclick = () => openPrisonersModal();
  $('rn-save').onclick = () => {
    const nn = ($('rn-name').value || '').trim();
    const nk = ($('rn-nick').value || '').trim();
    if (nn) p.nome = nn;
    p.soprannome = nk || '';
    sfx('win'); toast('✏ Salvato: ' + subDisplayName(p));
    autoSave(); openPrisonersModal();
  };
}

// ---- GELOSIA, COMPLICITÀ & RIVOLTE TRA SUB ----
function maybeTriggerSubDrama() {
  ensureStep5State();
  if (!state || !isAtCovo() || !PRIVATE_SESSIONS || !PRIVATE_SESSIONS.sub_drama) return false;
  const subs = state.prigioniere || [];
  if (subs.length < 2) return false;
  const now = state.totalMin || 0;
  if (now - (state.lastSubDramaMin || -9999) < 360) return false;
  if (Math.random() > 0.35) return false;
  state.lastSubDramaMin = now;

  const rebel = subs.find(p => getSubCharacter(p) === 'Ribelle' && (p.stress || 0) >= 50 && (p.obbedienza || 40) < 68);
  if (rebel) {
    const dr = PRIVATE_SESSIONS.sub_drama.rivolta;
    openModal(dr.titolo,
      '<div class="defeat-phase-box"><div class="scene-desc" style="font-size:15px">' + fmtProse(dr.prose.replace(/\{A\}/g, subShortName(rebel)), rebel.genere) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="dr-whip">⛓ Disciplina Subito col Frustino (+12% Obb., +Timore)</button>' +
        (hasRoomUnlocked('celle_isolamento') ? '<button type="button" class="btn-sm pink" id="dr-iso">🔒 Chiudi in Cella d\'Isolamento (6h)</button>' : '') +
        (state.sera.sveglia ? '<button type="button" class="btn-sm ok" id="dr-sera">🦇 Lascia che Sera Demoniaca la Pieghi</button>' : '') +
      '</div>'
    );
    $('dr-whip').onclick = () => { rebel.obbedienza = clamp((rebel.obbedienza || 40) + 12, 0, 100); rebel.stress = Math.max(0, (rebel.stress || 0) - 10); addRep(3, 0); closeModal(); sfx('win'); toast('⛓ Rivolta sedata con la disciplina!'); autoSave(); };
    if ($('dr-iso')) $('dr-iso').onclick = () => { state.isolationCells[rebel.id] = { hours: 6, until: now + 360, obGain: 14 }; closeModal(); sfx('equip'); toast('🔒 ' + subShortName(rebel) + ' chiusa in isolamento per 6h!'); autoSave(); };
    if ($('dr-sera')) $('dr-sera').onclick = () => { rebel.obbedienza = clamp((rebel.obbedienza || 40) + 15, 0, 100); rebel.stress = Math.max(0, (rebel.stress || 0) - 18); closeModal(); sfx('magic'); toast('🦇 Sera ha messo in riga ' + subShortName(rebel) + '!'); autoSave(); };
    return true;
  }

  const sortedAtt = subs.slice().sort((a, b) => (b.attentionCount || 0) - (a.attentionCount || 0));
  const fav = sortedAtt[0], neg = sortedAtt[sortedAtt.length - 1];
  if (fav && neg && fav.id !== neg.id && ((fav.attentionCount || 0) - (neg.attentionCount || 0) >= 2) && Math.random() < 0.55) {
    const dr = PRIVATE_SESSIONS.sub_drama.gelosia;
    openModal(dr.titolo,
      '<div class="defeat-phase-box"><div class="scene-desc" style="font-size:15px">' + fmtProse(dr.prose.replace(/\{A\}/g, subShortName(neg)).replace(/\{B\}/g, subShortName(fav)), neg.genere) + '</div></div>' +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" id="jg-pair">💞 Mettile Insieme in Coppia (Forza Complicità!)</button>' +
        '<button type="button" class="btn-sm ok" id="jg-rew">💋 Dedica Attenzioni a ' + esc(subShortName(neg)) + ' (-18 Stress)</button>' +
        '<button type="button" class="btn-sm pink" id="jg-disc">⛓ Disciplinala (+8% Obb.)</button>' +
      '</div>'
    );
    $('jg-pair').onclick = () => { linkSubsComplici(fav, neg); neg.attentionCount = (neg.attentionCount || 0) + 1; closeModal(); sfx('win'); toast('💞 ' + subShortName(fav) + ' e ' + subShortName(neg) + ' sono diventate Complici!'); autoSave(); };
    $('jg-rew').onclick = () => { neg.stress = Math.max(0, (neg.stress || 0) - 18); neg.attentionCount = (neg.attentionCount || 0) + 2; neg.obbedienza = clamp((neg.obbedienza || 40) + 5, 0, 100); closeModal(); sfx('win'); toast('💋 ' + subShortName(neg) + ' rasserenata!'); autoSave(); };
    $('jg-disc').onclick = () => { neg.obbedienza = clamp((neg.obbedienza || 40) + 8, 0, 100); neg.stress = clamp((neg.stress || 0) + 6, 0, 100); closeModal(); sfx('hit'); toast('⛓ ' + subShortName(neg) + ' disciplinata (+8% Obb.)!'); autoSave(); };
    return true;
  }

  const pairCandidates = subs.filter(p => !Array.isArray(p.complici) || !p.complici.length);
  if (pairCandidates.length >= 2) {
    const a = pairCandidates[0], b = pairCandidates[1];
    linkSubsComplici(a, b);
    const dr = PRIVATE_SESSIONS.sub_drama.complici;
    openModal(dr.titolo,
      '<div class="ps-box"><div class="scene-desc" style="font-size:15px">' + fmtProse(dr.prose.replace(/\{A\}/g, subShortName(a)).replace(/\{B\}/g, subShortName(b))) + '</div></div>' +
      '<div class="chip-row"><button type="button" class="btn-crimson" id="cp-ok">Fantastico! (+25% Bonus di Coppia)</button></div>'
    );
    $('cp-ok').onclick = () => { closeModal(); autoSave(); };
    sfx('win');
    return true;
  }
  return false;
}

// ---- NEW INTERACTIVE MULTI-TURN PRIVATE SESSION SANDBOX (DOM / SUB / GRUPPO / 3-4 STEP!) ----
function getAvailableSandboxStations() {
  const all = (PRIVATE_SESSIONS && PRIVATE_SESSIONS.stations) || [];
  if (!isAtCovo()) return all.filter(s => s.id === 'tenda' || s.id === 'alcova');
  return all.filter(s => s.reqRoom !== 'OUTDOOR' && (!s.reqRoom || hasRoomUnlocked(s.reqRoom)));
}

function openPrivateSessionSetup(preMode) {
  ensureStep5State();
  if (!PRIVATE_SESSIONS) { toast('Modulo Sessione Privata non caricato.'); return; }
  const atBase = isAtCovo() || state.hub === 'stanza_ottavia';
  const availSubs = atBase ? (state.prigioniere || []) : getActivePartyMembers();
  const stations = getAvailableSandboxStations();

  if (!psState || psState.closed) {
    psState = {
      mode: preMode || (currentStance() === 'sub' ? 'sub' : 'dom'),
      stationId: stations[0] ? stations[0].id : 'alcova',
      selected: availSubs.length ? [availSubs[0].id] : (state.sera.sveglia ? ['sera'] : []),
      fmSpeed: 'Ritmata',
      fmDildo: 'XL',
      lubeTurns: 0,
      lubeQuality: 0,
      turns: 0,
      log: [],
      activeMini: null,
      closed: false
    };
  }
  if (preMode) psState.mode = preMode;

  const validIds = new Set(state.sera.sveglia ? ['sera'] : []);
  availSubs.forEach(p => validIds.add(p.id));
  psState.selected = (psState.selected || []).filter(id => validIds.has(id));
  if (!psState.selected.length && validIds.size) psState.selected = [Array.from(validIds)[0]];

  const modeTabs = '<div class="m-tabs">' +
    '<button type="button" class="m-tab' + (psState.mode === 'dom' ? ' active' : '') + '" data-psm="dom">👑 Modalità DOM (Tu Comandi)</button>' +
    '<button type="button" class="m-tab' + (psState.mode === 'sub' ? ' active' : '') + '" data-psm="sub">🔥 Modalità SUB (Subisci da Sera / Sub)</button>' +
  '</div>';

  const stChips = '<div class="m-card"><strong>1 · Scegli la Stanza / Postazione</strong><div class="chip-row">' +
    stations.map(st => '<button type="button" class="chip' + (psState.stationId === st.id ? ' active' : '') + '" data-ps-st="' + st.id + '">' + esc(st.nome) + '</button>').join('') +
  '</div></div>';

  const partChips = '<div class="m-card"><strong>2 · Scegli i Partecipanti (Singolo, Gruppo o Sera Demoniaca!)</strong>' +
    (validIds.size
      ? '<div class="chip-row">' +
          (state.sera.sveglia ? '<button type="button" class="chip' + (psState.selected.includes('sera') ? ' active' : '') + '" data-ps-p="sera">🦇 Sera (' + esc(getSeraFormDef().bigLabel) + ')</button>' : '') +
          availSubs.map(p => '<button type="button" class="chip' + (psState.selected.includes(p.id) ? ' active' : '') + '" data-ps-p="' + p.id + '">⛓ ' + esc(subShortName(p)) + ' (' + esc(p.genere || 'donna') + ')</button>').join('') +
        '</div>'
      : '<div class="muted" style="font-size:12px">Risveglia Sera nella Stanza 3 o porta una Sub con te per iniziare!</div>') +
  '</div>';

  openModal('🔥 Sessione Privata Sandbox — Configurazione',
    modeTabs + stChips + partChips +
    '<div class="chip-row"><button type="button" class="btn-crimson w-full" id="ps-launch"' + (!psState.selected.length ? ' disabled' : '') + '>🔥 Inizia Sessione Privata Interattiva →</button></div>'
  );
  $('modal-body').querySelectorAll('[data-psm]').forEach(b => b.onclick = () => { psState.mode = b.dataset.psm; openPrivateSessionSetup(); });
  $('modal-body').querySelectorAll('[data-ps-st]').forEach(b => b.onclick = () => { psState.stationId = b.dataset.psSt; openPrivateSessionSetup(); });
  $('modal-body').querySelectorAll('[data-ps-p]').forEach(b => b.onclick = () => {
    const id = b.dataset.psP;
    if (psState.selected.includes(id)) psState.selected = psState.selected.filter(x => x !== id);
    else psState.selected.push(id);
    openPrivateSessionSetup();
  });
  if ($('ps-launch')) $('ps-launch').onclick = () => {
    setMusic('intimate');
    psState.turns = 0;
    psState.activeMini = null;
    const stObj = getAvailableSandboxStations().find(s => s.id === psState.stationId) || { nome: 'Alcova' };
    if (psState.selected.includes('sera')) maybeSeraAutonomousShift(true);
    psState.log = ['Chiudi la porta di **' + stObj.nome + '** entrando in **Modalità ' + psState.mode.toUpperCase() + '** con: **' + psState.selected.map(id => id === 'sera' ? ('Sera (' + getSeraFormDef().bigLabel + ')') : subShortName(state.prigioniere.find(p => p.id === id))).join(', ') + '**. Qui hai controllo libero a turni multipli finché non decidi di chiudere!'];
    renderPrivateSessionSandbox();
  };
}

function renderPrivateSessionSandbox() {
  if (!psState) return;
  const ps = psState;
  const stObj = getAvailableSandboxStations().find(s => s.id === ps.stationId) || { nome: 'Alcova' };
  const subObjs = ps.selected.filter(id => id !== 'sera').map(id => (state.prigioniere || []).find(p => p.id === id)).filter(Boolean);
  const hasSera = ps.selected.includes('sera') && state.sera.sveglia;
  const leadSub = subObjs[0] || null;
  const isComplici = subObjs.length >= 2 && areSubsComplici(subObjs[0], subObjs[1]);
  const hasFm = hasAnyPortableFm() || hasRoomUnlocked('stalla_hucow');
  const lubeBase = countToolInCovoOrBag('lub_olio_base') + countToolInCovoOrBag('olio_caldo');
  const lubeAlc = countToolInCovoOrBag('lubrificante_alchemico');
  const lubeGel = countToolInCovoOrBag('lub_gel_afrodisiaco');

  const statusBar = '<div class="ps-box">' +
    '<div class="m-row"><strong>🔥 ' + esc(stObj.nome) + ' · Turno ' + ps.turns + '</strong><span class="pill-gold">' + (ps.mode === 'dom' ? '👑 DOM' : '🔥 SUB') + ' · Lube: ' + (ps.lubeTurns > 0 ? ps.lubeTurns + 't' : 'A SECCO') + '</span></div>' +
    (isComplici ? '<span class="complici-pill" style="align-self:flex-start">💞 Coppia Complice Attiva (+25% resa &amp; scene speciali!)</span>' : '') +
    '<div class="ps-log" id="ps-log-box">' + ps.log.slice(-10).map(p => '<div class="scene-desc" style="font-size:14px;margin:0">' + fmtProse(p, leadSub ? leadSub.genere : state.genere) + '</div>').join('') + '</div>' +
  '</div>';

  // If a 3-4 step progressive mini-scene is currently running:
  if (ps.activeMini) {
    const mn = ps.activeMini;
    const isLast = mn.stepIdx >= mn.steps.length - 1;
    const ctrl = '<div class="m-card">' +
      '<div class="m-row"><strong>' + esc(mn.title) + '</strong><span class="pill-gold">Step ' + (mn.stepIdx + 1) + ' / ' + mn.steps.length + '</span></div>' +
      '<div class="chip-row">' +
        (!isLast
          ? '<button type="button" class="btn-crimson" data-ps-step="soft">🔥 Prosegui Calibrato (Step ' + (mn.stepIdx + 2) + ')</button>' +
            '<button type="button" class="btn-sm pink" data-ps-step="hard">⚡ Spingi Più Duro (+Voglia &amp; Intensità)</button>'
          : '<button type="button" class="btn-crimson" id="ps-mini-done">★ Concludi Azione &amp; Torna al Sandbox →</button>') +
      '</div>' +
    '</div>';
    openModal('🔥 Sessione Privata Sandbox', statusBar + ctrl);
    const lb = $('ps-log-box'); if (lb) lb.scrollTop = lb.scrollHeight;
    $('modal-body').querySelectorAll('[data-ps-step]').forEach(b => b.onclick = () => {
      const hard = b.dataset.psStep === 'hard';
      mn.stepIdx += 1;
      ps.log.push((hard ? '⚡ *(Ritmo intenso!)* ' : '') + mn.steps[mn.stepIdx]);
      if (leadSub) leadSub.voglia = clamp((leadSub.voglia || 25) + (hard ? 16 : 10), 0, 100);
      sfx('click');
      renderPrivateSessionSandbox();
    });
    if ($('ps-mini-done')) $('ps-mini-done').onclick = () => {
      if (mn.onComplete) mn.onComplete();
      ps.activeMini = null;
      ps.turns += 1;
      sfx('win');
      renderPrivateSessionSandbox();
    };
    return;
  }

  // Main Sandbox Action Panel
  const lubeBar = '<div class="m-card"><strong>💧 Lubrificante &amp; Cambio Toys dal Baule in Diretta</strong><div class="chip-row">' +
    (lubeGel > 0 ? '<button type="button" class="btn-sm pink" data-ps-lube="gel">🔥 Gel Afrodisiaco (+4t · ×' + lubeGel + ')</button>' : '') +
    (lubeAlc > 0 ? '<button type="button" class="btn-sm ok" data-ps-lube="alc">💧 Lub. Alchemico (+6t · ×' + lubeAlc + ')</button>' : '') +
    (lubeBase > 0 ? '<button type="button" class="btn-sm" data-ps-lube="base">💧 Olio Base (+2t · ×' + lubeBase + ')</button>' : '') +
    (leadSub ? '<button type="button" class="btn-sm" id="ps-live-toys">⛓ Metti/Togli Toys dal Baule su ' + esc(subShortName(leadSub)) + '</button>' : '') +
    '<button type="button" class="btn-sm" id="ps-live-pg">✦ Modifica PG (Baule)</button>' +
  '</div></div>';

  let actsHtml = '';
  if (ps.mode === 'dom') {
    const dActs = PRIVATE_SESSIONS.actions_dom || {};
    actsHtml = '<div class="m-card"><strong>👑 Azioni Libere DOM (Mini-Scene Progressive da 4 Step)</strong>' +
      '<div class="chip-row" style="margin-bottom:6px">' +
        '<span class="muted" style="font-size:12px">Fuck Machine:</span>' +
        ['Lenta', 'Ritmata', 'Estrema'].map(sp => '<button type="button" class="chip' + (ps.fmSpeed === sp ? ' active' : '') + '" data-ps-fmsp="' + sp + '">' + sp + '</button>').join('') +
        ['Base', 'XL', 'Doppio'].map(dl => '<button type="button" class="chip' + (ps.fmDildo === dl ? ' active' : '') + '" data-ps-fmdl="' + dl + '">Dildo ' + dl + '</button>').join('') +
      '</div>' +
      '<div class="chip-row">' +
        Object.entries(dActs).map(([ak, av]) => {
          if (av.needsGroup && ps.selected.length < 2) return '';
          if (av.needsFm && !hasFm) return '<button type="button" class="btn-sm" disabled>⚙ Serve Fuck Machine o Stalla Hucow</button>';
          return '<button type="button" class="btn-crimson" data-ps-act="' + ak + '">' + esc(av.nome) + '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  } else {
    const sActs = PRIVATE_SESSIONS.actions_sub || {};
    const domName = hasSera ? ('Sera (' + getSeraFormDef().bigLabel + ')') : (leadSub ? subShortName(leadSub) : 'Sera');
    actsHtml = '<div class="m-card"><strong>🔥 Modalità SUB — ' + esc(domName) + ' Prende il Comando (4 Step)</strong><div class="chip-row">' +
      Object.entries(sActs).map(([ak, av]) => '<button type="button" class="btn-crimson" data-ps-subact="' + ak + '">' + esc(av.nome.replace(/\{DOM\}/g, domName)) + '</button>').join('') +
    '</div></div>';
  }

  const closeBar = '<div class="m-card"><strong>Chiusura Sessione Privata</strong><div class="chip-row">' +
    '<button type="button" class="btn-sm ok" id="ps-end-after">💞 Chiudi con Aftercare (-28 Stress Sub, +8% Obb., +Fiducia)</button>' +
    (ps.mode === 'dom' && leadSub ? '<button type="button" class="btn-sm pink" id="ps-end-tied">⛓ Lascia ' + esc(subShortName(leadSub)) + ' Legata su ' + esc(stObj.nome.split(' ')[1] || 'Postazione') + ' (+12% Asserv.)</button>' : '') +
    '<button type="button" class="btn-sm" id="ps-end-plain">Chiudi Semplicemente</button>' +
  '</div></div>';

  openModal('🔥 Sessione Privata Sandbox', statusBar + lubeBar + actsHtml + closeBar);
  const lb = $('ps-log-box'); if (lb) lb.scrollTop = lb.scrollHeight;

  $('modal-body').querySelectorAll('[data-ps-fmsp]').forEach(b => b.onclick = () => { ps.fmSpeed = b.dataset.psFmsp; renderPrivateSessionSandbox(); });
  $('modal-body').querySelectorAll('[data-ps-fmdl]').forEach(b => b.onclick = () => { ps.fmDildo = b.dataset.psFmdl; renderPrivateSessionSandbox(); });
  if ($('ps-live-toys') && leadSub) $('ps-live-toys').onclick = () => openEquipModal('prig', leadSub.id);
  if ($('ps-live-pg')) $('ps-live-pg').onclick = () => openEquipModal('pg', null);

  $('modal-body').querySelectorAll('[data-ps-lube]').forEach(b => b.onclick = () => {
    const lk = b.dataset.psLube;
    if (lk === 'gel' && consumeFromBagOrBaule('lub_gel_afrodisiaco', 1)) { ps.lubeTurns = 4; ps.lubeQuality = 3; ps.log.push('🔥 Applicato **Gel Afrodisiaco Caldo (+4 turni)** direttamente dal Baule/Borsa!'); }
    else if (lk === 'alc' && consumeFromBagOrBaule('lubrificante_alchemico', 1)) { ps.lubeTurns = 6; ps.lubeQuality = 2; ps.log.push('💧 Applicato **Lubrificante Alchemico (+6 turni)**!'); }
    else if (consumeFromBagOrBaule('lub_olio_base', 1) || consumeFromBagOrBaule('olio_caldo', 1)) { ps.lubeTurns = 2; ps.lubeQuality = 1; ps.log.push('💧 Applicato **Olio Base (+2 turni)**!'); }
    sfx('equip'); renderPrivateSessionSandbox();
  });

  const buildWornNote = (ent) => {
    if (!ent || !ent.equip) return '';
    const notes = [];
    if (ent.equip.bocca) notes.push('Il bavaglio stretto trasforma ogni sua protesta in mugolii umidi.');
    if (ent.equip.castita) notes.push('La chiusura di castità impedisce qualsiasi sfogo sul davanti moltiplicando la sua febbre.');
    if (ent.equip.posteriore) notes.push('Sfili un attimo il plug già tiepido trovando il passaggio pronto.');
    if (ent.equip.seni) notes.push('Le catene ai capezzoli tintinnano ad ogni sussulto.');
    return notes.length ? (' ' + notes.join(' ')) : '';
  };

  $('modal-body').querySelectorAll('[data-ps-act]').forEach(b => b.onclick = () => {
    const ak = b.dataset.psAct;
    const av = PRIVATE_SESSIONS.actions_dom[ak];
    if (!av) return;
    const tgt = leadSub || { nome: 'Sera', genere: getSeraFormDef().genere, equip: {} };
    const T = leadSub ? subShortName(leadSub) : ('Sera (' + getSeraFormDef().bigLabel + ')');
    const T2 = subObjs[1] ? subShortName(subObjs[1]) : (hasSera && leadSub ? 'Sera' : 'la compagna');
    // 3-out-of-5 (60%) DRY BLOCK on anal/FM actions when no lube!
    if (av.needsLube && ps.lubeTurns <= 0 && Math.random() < 0.60) {
      const ch = TRAINING && TRAINING.characters ? TRAINING.characters[leadSub ? getSubCharacter(leadSub) : 'Provocante'] : null;
      const bLine = ch && ch.dry_block ? ch.dry_block[Math.floor(Math.random() * ch.dry_block.length)].replace(/\{P\}/g, T) : ('Senza lubrificante **' + T + '** si contrae per l\'attrito bloccando l\'azione!');
      ps.log.push('🚫 **BLOCCO A SECCO (3 su 5)!** ' + resolveGen(bLine, tgt.genere) + ' *(Applica un Lubrificante qui sopra o riprova!)*');
      if (leadSub) leadSub.stress = clamp((leadSub.stress || 0) + 6, 0, 100);
      sfx('hit'); renderPrivateSessionSandbox(); return;
    }
    if (av.needsLube && ps.lubeTurns > 0) ps.lubeTurns = Math.max(0, ps.lubeTurns - 1);
    const wn = buildWornNote(tgt);
    const cn = isComplici ? ' Essendo **Complici**, si cercano subito con una sintonia spudorata!' : '';
    const steps = av.steps.map(s => resolveGen(
      s.replace(/\{T\}/g, T).replace(/\{T2\}/g, T2).replace(/\{ST\}/g, stObj.nome + (ak === 'fm_cavallina' ? ' [FM ' + ps.fmSpeed + ' · Dildo ' + ps.fmDildo + ']' : '')).replace(/\{WORN_NOTE\}/g, wn).replace(/\{COMPLICI_NOTE\}/g, cn),
      tgt.genere
    ));
    ps.log.push('**▶ ' + av.nome + '**\n' + steps[0]);
    ps.activeMini = {
      title: av.nome, steps, stepIdx: 0,
      onComplete: () => {
        subObjs.forEach(p => {
          p.obbedienza = clamp((p.obbedienza || 40) + (isComplici ? 6 : 4), 0, 100);
          p.voglia = clamp((p.voglia || 25) + 18, 0, 100);
          p.attentionCount = (p.attentionCount || 0) + 1;
        });
        if (hasSera) { state.sera.fiducia = clamp(state.sera.fiducia + 5, 0, 100); }
        if (ak === 'fm_cavallina') {
          const g = tgt.genere || 'donna';
          const fk = g === 'donna' ? 'squirt_nettare' : ((tgt.equip && tgt.equip.castita) || g === 'futa' ? 'essenza_prostatica' : 'essenza_sperma');
          state.fluids[fk] = (state.fluids[fk] || 0) + 1;
          toast('🧪 Raccolta +1 fiala in Cantina Fluidi!');
        }
        state.stats.libido = ak === 'orgasmo' ? 0 : Math.max(0, state.stats.libido - 25);
        awardXp(28);
      }
    };
    renderPrivateSessionSandbox();
  });

  $('modal-body').querySelectorAll('[data-ps-subact]').forEach(b => b.onclick = () => {
    const ak = b.dataset.psSubact;
    const av = PRIVATE_SESSIONS.actions_sub[ak];
    if (!av) return;
    const domName = hasSera ? ('Sera (' + getSeraFormDef().bigLabel + ')') : (leadSub ? subShortName(leadSub) : 'Sera');
    const tailArr = getSeraFormDef().tailProse || [];
    const seraTail = hasSera && tailArr.length ? (' ' + tailArr[Math.floor(Math.random() * tailArr.length)]) : '';
    const steps = av.steps.map(s => resolveGen(s.replace(/\{DOM\}/g, domName).replace(/\{ST\}/g, stObj.nome).replace(/\{SERA_TAIL\}/g, seraTail), state.genere));
    ps.log.push('**▶ ' + av.nome.replace(/\{DOM\}/g, domName) + '**\n' + steps[0]);
    ps.activeMini = {
      title: av.nome.replace(/\{DOM\}/g, domName), steps, stepIdx: 0,
      onComplete: () => {
        state.stats.dom_sub = clamp(state.stats.dom_sub - 4, -50, 50);
        state.stats.libido = clamp(state.stats.libido + 28, 0, state.stats.libido_max);
        awardPgSubTrain(ak === 'sub_fm' ? 'anale' : (ak === 'sub_edging' ? 'edging' : 'bondage'), 35);
        if (ak === 'sub_fm') {
          const fk = state.genere === 'donna' ? 'squirt_nettare' : ((state.equip && state.equip.castita) || state.genere === 'futa' ? 'essenza_prostatica' : 'essenza_sperma');
          state.fluids[fk] = (state.fluids[fk] || 0) + 1;
          toast('🧪 Fluido raccolto nella fiala!');
        }
        if (hasSera) { state.sera.fiducia = clamp(state.sera.fiducia + 6, 0, 100); state.sera.dominio = clamp((state.sera.dominio || 25) + 4, 0, 100); }
        syncSkillTreeMutations(false);
      }
    };
    renderPrivateSessionSandbox();
  });

  const finishSandbox = (kind) => {
    advanceMinutes(25 + ps.turns * 12, true);
    const badges = ['Turni Sandbox: ' + ps.turns];
    let msg = 'Concludi la Sessione Privata in **' + stObj.nome + '**.';
    if (kind === 'aftercare') {
      subObjs.forEach(p => { p.stress = Math.max(0, (p.stress || 0) - 28); p.obbedienza = clamp((p.obbedienza || 40) + 8, 0, 100); p.tiedOnStation = null; });
      if (hasSera) state.sera.fiducia = clamp(state.sera.fiducia + 6, 0, 100);
      badges.push('💞 Aftercare', '-28 Stress Sub', '+8% Obbedienza');
      msg = 'Sciogli con calma ogni vincolo in **' + stObj.nome + '**, portando acqua fresca, carezze lente e coperte calde: la tensione scivola via lasciando devozione profonda.';
    } else if (kind === 'tied' && leadSub) {
      leadSub.tiedOnStation = stObj.nome;
      leadSub.obbedienza = clamp((leadSub.obbedienza || 40) + 12, 0, 100);
      leadSub.stress = clamp((leadSub.stress || 0) + 12, 0, 100);
      badges.push('⛓ Lasciata Legata', '+12% Asservimento');
      msg = 'Lasci **' + subShortName(leadSub) + '** bloccata su **' + stObj.nome + '** a ripensare a ogni singolo brivido della sessione finché non deciderai di tornare a slegarla!';
    }
    psState.closed = true;
    closeModal(); setMusic('hub'); sfx('win');
    setEvent('🔥 Sessione Privata Completata', msg, badges);
    autoSave(); renderHud();
  };
  $('ps-end-after').onclick = () => finishSandbox('aftercare');
  if ($('ps-end-tied')) $('ps-end-tied').onclick = () => finishSandbox('tied');
  $('ps-end-plain').onclick = () => finishSandbox('plain');
}

// ---- PORTABLE FUCK MACHINE / SUCKER POST-COMBAT ACTION! ----
function openPostCombatMachineModal(def, enemies, onDone) {
  ensureStep5State();
  const tgt = (enemies && enemies[0]) || { nome: 'Nemico', genere: 'donna' };
  const hasFm = ['fm_doppia', 'fm_pesante', 'fm_compatta'].some(id => bagQty(id) > 0);
  const hasSuck = bagQty('sucker_portatile') > 0 || bagQty('pompa_cazzo') > 0 || bagQty('pompa_seno') > 0;
  if ((!hasFm && !hasSuck) || isNonSexEnemy(tgt.genere)) {
    if (onDone) onDone();
    return;
  }
  const N = (tgt.nome || 'Avversario').split(',')[0];
  openModal('⚙ Macchinari Portatili sul Campo — ' + N,
    '<div class="ps-box">' +
      '<div class="m-row"><strong>Hai ' + (hasFm ? 'Fuck Machine Portatile' : 'Sucker Portatile') + ' nello Zaino!</strong><span class="pill-gold">Post-Vittoria</span></div>' +
      '<div class="scene-desc" style="font-size:14.5px">**' + esc(N) + '** giace ancora ansimante e disarmat' + (tgt.genere === 'donna' ? 'a' : 'o') + ' ai tuoi piedi. Puoi montare subito i tuoi macchinari portatili sul posto per mungere un fluido pregiato prima di ripartire!</div>' +
    '</div>' +
    '<div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="pcm-use">⚙ Monta &amp; Mungi ' + esc(N) + ' (+1 Fluido, +45 XP, +15 Oro!)</button>' +
      '<button type="button" class="btn-sm" id="pcm-skip">Lascia Stare &amp; Prosegui →</button>' +
    '</div>'
  );
  $('pcm-skip').onclick = () => { closeModal(); if (onDone) onDone(); };
  $('pcm-use').onclick = () => {
    const fk = tgt.genere === 'donna' ? 'squirt_nettare' : (tgt.genere === 'futa' ? 'essenza_prostatica' : 'essenza_sperma');
    state.fluids[fk] = (state.fluids[fk] || 0) + 1;
    state.stats.oro += 15;
    awardXp(45);
    addRep(3, 0);
    closeModal(); sfx('win');
    toast('⚙ ' + N + ' munto/a sul posto: +1 Fluido in Cantina & +45 XP!');
    pushFeed({ kind: 'player', title: '⚙ Mungitura Post-Lotta: ' + N, text: 'Leghi **' + N + '** sul posto e azioni il tuo macchinario portatile raccogliendo una fiala calda e pregiata prima di rimetterlo nello zaino!' });
    autoSave(); renderHud();
    if (onDone) onDone();
  };
}

function fixGender(txt, genere) {
  if (!txt || genere !== 'uomo') return txt || '';
  return String(txt)
    .replace(/\bLegata\b/g, 'Legato').replace(/\bStordita\b/g, 'Stordito')
    .replace(/\bImbavagliata\b/g, 'Imbavagliato').replace(/\bFalla venire\b/g, 'Fallo venire')
    .replace(/\blei\b/g, 'lui').replace(/\bLei\b/g, 'Lui');
}


// ---------------- V1.5 REALISTIC 5/7/8/10/12-STEP BDSM TRAINING & ACTIVE PARTY (MAX 2) ----------------
function subTrainLevel(p) {
  ensureSubStats(p);
  const vals = Object.values(p.areaLv || {});
  const best = vals.length ? Math.max.apply(null, vals) : 0;
  return Math.max(best, Math.floor((p.obbedienza || 0) / 10));
}

function subUnlockInfo(p) {
  if (!TRAINING || !TRAINING.sub_profiles) return null;
  const u = TRAINING.sub_profiles[p.id];
  if (!u) return null;
  return {
    lv5Id: u.lv5, lv5Move: STORY.mosse_sbloccabili[u.lv5], area5: u.area5,
    lv10Id: u.lv10, lv10Move: STORY.mosse_sbloccabili[u.lv10], area10: u.area10
  };
}

function checkSubMoveUnlocks(p, badges, extraMoveId) {
  ensureSubStats(p);
  const info = subUnlockInfo(p);
  const unlockedNow = [];
  if (extraMoveId && STORY.mosse_sbloccabili[extraMoveId] && !state.mosse.includes(extraMoveId)) {
    state.mosse.push(extraMoveId);
    unlockedNow.push(STORY.mosse_sbloccabili[extraMoveId].nome);
    if (badges) badges.push('★★ MOSSA MASTER: ' + STORY.mosse_sbloccabili[extraMoveId].nome);
  }
  if (info) {
    const a5Lv = (p.areaLv[info.area5] || 0);
    const a10Lv = (p.areaLv[info.area10] || 0);
    if ((a5Lv >= 5 || p.obbedienza >= 55) && info.lv5Id && !state.mosse.includes(info.lv5Id)) {
      state.mosse.push(info.lv5Id);
      unlockedNow.push(info.lv5Move ? info.lv5Move.nome : info.lv5Id);
      if (badges) badges.push('★ NUOVA MOSSA: ' + (info.lv5Move ? info.lv5Move.nome : info.lv5Id));
    }
    if ((a10Lv >= 9 || p.obbedienza >= 95) && info.lv10Id && !state.mosse.includes(info.lv10Id)) {
      state.mosse.push(info.lv10Id);
      unlockedNow.push(info.lv10Move ? info.lv10Move.nome : info.lv10Id);
      if (badges) badges.push('★★ MOSSA MASTER: ' + (info.lv10Move ? info.lv10Move.nome : info.lv10Id));
    }
  }
  return unlockedNow;
}

function openPrisonersModal() {
  ensureV1State();
  if (!state.prigioniere.length) {
    openModal('Prigioniere & Sottomesse', '<div class="m-card">Non hai ancora catturato nessuno. Porta almeno una **Corda da Cattura** in Borsa e sconfiggi **Nira** in Taverna, **Vex** nella Bacheca, **Rossa** al Magazzino, **Kora/Vael** ai Bagni o **Leda** al Ponte!</div>');
    return;
  }
  const atCovo = state.hub === 'covo_sotterraneo';
  const partyHeader = '<div class="m-card"><div class="m-row"><strong>⛓ Scorta Attiva al Guinzaglio: ' + state.party.length + ' / 2</strong><span class="muted" style="font-size:12px">Le compagne in scorta combattono al tuo fianco (Opzione B) e portano le Bisacce Pony!</span></div></div>';

  const html = partyHeader + state.prigioniere.map(p => {
    ensureSubStats(p);
    const uInfo = subUnlockInfo(p);
    const inP = isInParty(p.id);
    const sfinita = isSubSfinita(p);
    const soreZones = Object.keys(p.soreUntil || {}).filter(k => isSubSore(p, k));
    const isSott = p.rango === 'sottomessa';
    const canPromote = !isSott && p.obbedienza >= 80;
    const m5Done = uInfo && state.mosse.includes(uInfo.lv5Id);
    const m10Done = uInfo && state.mosse.includes(uInfo.lv10Id);

    const statePills = (sfinita ? '<span class="state-pill">😴 SFINITA (' + hoursLeft(p.sfinitaUntil) + 'h — No lavoro/training)</span>' : '') +
      soreZones.map(z => '<span class="lim-pill">⚠ Indolenzita: ' + esc(TRAINING.areas[z] || z) + ' (' + hoursLeft(p.soreUntil[z]) + 'h)</span>').join('');

    const affPills = '<div class="aff-row">' +
      (p.affinities || []).map(a => '<span class="aff-pill">★ ' + esc(TRAINING.areas[a] || a) + '</span>').join('') +
      (p.limits || []).map(l => '<span class="lim-pill">✕ Limite: ' + esc(TRAINING.areas[l] || l) + '</span>').join('') +
    '</div>';

    const areaLine = Object.entries(p.areaLv).map(([k, v]) => (TRAINING.areas[k] || k).split(' ')[0] + ' Lv.' + v).join(' · ');

    return '<div class="m-card">' +
      '<div class="m-row"><strong>' + window.KharvenMedia.slave(p) + esc(subDisplayName(p)) + ' <span class="char-pill">' + esc(getSubCharacter(p)) + '</span>' + (inP ? ' <span class="owned-pill">⛓ IN SCORTA</span>' : '') + (p.tiedOnStation ? ' <span class="tied-pill">⛓ Legata: ' + esc(p.tiedOnStation.split(' ')[1] || 'Covo') + '</span>' : '') + ((p.complici && p.complici.length) ? ' <span class="complici-pill">💞 ' + p.complici.length + ' Complice</span>' : '') + '</strong><span class="pill-gold">' + (isSott ? '★ SOTTOMESSA' : 'PRIGIONIERA') + ' · Asserv. ' + p.obbedienza + '%</span></div>' +
      '<div class="tr-dash">' +
        '<div class="tr-meter"><span>Energie: <b>' + p.energy + '%</b></span><div class="s-bar"><i class="b-ene" style="width:' + p.energy + '%"></i></div></div>' +
        '<div class="tr-meter"><span>Voglia: <b>' + p.voglia + '%</b></span><div class="s-bar"><i class="b-lib" style="width:' + p.voglia + '%"></i></div></div>' +
      '</div>' +
      (statePills ? '<div class="aff-row">' + statePills + '</div>' : '') +
      affPills +
      '<div class="muted" style="font-size:12px;margin-top:3px">' + esc(areaLine) + ' · Elasticità Anale ' + Math.round(p.elasticity.anale || 0) + '% (min ' + (p.clinicMods.minElAnale || 0) + '%) / Gola ' + Math.round(p.elasticity.gola || 0) + '%</div>' +
      (p.clinicDone.length ? '<div class="aff-row"><span class="clinic-badge">🩺 ' + p.clinicDone.length + ' Potenz. Clinici · Rec. Ene ×' + (p.clinicMods.eneRecMult || 1).toFixed(2) + (p.clinicMods.bonusHp ? ' · +' + p.clinicMods.bonusHp + ' HP Party' : '') + '</span></div>' : '') +
      (uInfo ? '<div class="train-milestones">' +
        '<span class="tm-pill ' + (m5Done ? 'done' : 'next') + '">' + (m5Done ? '✓ ' : '🔒 ') + esc(uInfo.lv5Move ? uInfo.lv5Move.nome : 'Mossa 1') + '</span>' +
        '<span class="tm-pill ' + (m10Done ? 'done' : 'next') + '">' + (m10Done ? '✓ ' : '🔒 ') + esc(uInfo.lv10Move ? uInfo.lv10Move.nome : 'Mossa 2') + '</span>' +
      '</div>' : '') +
      (isSott && !inP ? '<div class="chip-row">' +
        [['covo', 'Riposo Covo'], ['taverna', 'Lavora Taverna'], ['bottega', 'Lavora Bottega']].map(([mk, ml]) =>
          '<button type="button" class="chip' + (p.mansione === mk ? ' active' : '') + '" data-job-p="' + p.id + '" data-job="' + mk + '">' + ml + '</button>'
        ).join('') + '</div>' : '') +
      '<div class="chip-row">' +
        '<button type="button" class="btn-crimson" data-train-hub="' + p.id + '">' + (atCovo ? '🔥 Sala Addestramento' : '🔒 Addestra (Solo al Covo)') + '</button>' +
        '<button type="button" class="btn-sm ' + (inP ? 'danger' : 'ok') + '" data-toggle-party="' + p.id + '">' + (inP ? 'Lascia al Covo' : '⛓ Porta al Guinzaglio (' + state.party.length + '/2)') + '</button>' +
        '<button type="button" class="btn-sm" data-mod-p="' + p.id + '">✦ Slot &amp; Piercing</button>' +
        '<button type="button" class="btn-sm" data-rename-p="' + p.id + '">✏ Rinomina</button>' +
        (p.tiedOnStation ? '<button type="button" class="btn-sm ok" data-untie-p="' + p.id + '">🔓 Slega</button>' : '') +
        (canPromote ? '<button type="button" class="btn-sm ok" data-promote-p="' + p.id + '">★ Consacra</button>' : '') +
        '<button type="button" class="btn-sm danger" data-free-p="' + p.id + '">Libera</button>' +
      '</div>' +
    '</div>';
  }).join('');
  openModal('Prigioniere & Sottomesse (' + state.prigioniere.length + ')', html);

  $('modal-body').querySelectorAll('[data-toggle-party]').forEach(b => b.onclick = () => {
    const id = b.dataset.toggleParty;
    const p = state.prigioniere.find(x => x.id === id);
    if (!p) return;
    if (isInParty(id)) {
      state.party = state.party.filter(x => x !== id);
      toast(p.nome.split(',')[0] + ' lasciata al Covo.');
    } else {
      if (state.party.length >= 2) { toast('Puoi portare al massimo 2 compagne al guinzaglio!'); return; }
      if (isSubSfinita(p)) { toast(p.nome.split(',')[0] + ' è Sfinita e non può combattere!'); return; }
      state.party.push(id);
      toast('⛓ ' + p.nome.split(',')[0] + ' aggiunta alla tua scorta attiva!');
    }
    autoSave(); renderHud(); openPrisonersModal();
  });
  $('modal-body').querySelectorAll('[data-train-hub]').forEach(b => b.onclick = () => {
    if (state.hub !== 'covo_sotterraneo') {
      toast('Puoi addestrare le Sub SOLO dentro il tuo Covo!');
      return;
    }
    openTrainingHub(b.dataset.trainHub);
  });
  $('modal-body').querySelectorAll('[data-mod-p]').forEach(b => b.onclick = () => openEquipModal('prig', b.dataset.modP));
  $('modal-body').querySelectorAll('[data-rename-p]').forEach(b => b.onclick = () => openRenameSubModal(b.dataset.renameP));
  $('modal-body').querySelectorAll('[data-untie-p]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.untieP);
    if (p) { p.tiedOnStation = null; toast('🔓 Slegata: ' + subShortName(p)); autoSave(); openPrisonersModal(); }
  });
  $('modal-body').querySelectorAll('[data-promote-p]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.promoteP);
    if (!p) return;
    p.rango = 'sottomessa'; p.mansione = 'taverna';
    addRep(6, 0); sfx('win');
    closeModal();
    setEvent('★ Consacrazione — ' + p.nome, p.nome + ' si inginocchia nuda baciandoti gli stivali: da oggi è una **Sottomessa** fedele (lavora al Covo e non disubbidisce in scorta!).', ['Nuovo Rango: Sottomessa', '+6 Timore']);
    autoSave();
  });
  $('modal-body').querySelectorAll('[data-job-p]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.jobP);
    if (p) { p.mansione = b.dataset.job; autoSave(); openPrisonersModal(); }
  });
  $('modal-body').querySelectorAll('[data-free-p]').forEach(b => b.onclick = () => {
    const idx = state.prigioniere.findIndex(x => x.id === b.dataset.freeP);
    if (idx < 0) return;
    const p = state.prigioniere.splice(idx, 1)[0];
    state.party = state.party.filter(id => id !== p.id);
    const ret = unequipAllToBag(p);
    toast(p.nome.split(',')[0] + ' liberata' + (ret ? ' (' + ret + ' oggetti tornati in Borsa!)' : ''));
    autoSave(); renderHud(); openPrisonersModal();
  });
}

function openTrainingHub(prigId) {
  const p = state.prigioniere.find(x => x.id === prigId);
  if (!p || !TRAINING) return;
  ensureSubStats(p);
  const sfinita = isSubSfinita(p);
  const subChar = getSubCharacter(p);
  const charObj = (TRAINING.characters && TRAINING.characters[subChar]) || { ico: '✦', desc: '' };
  const lubeCount = countToolInCovoOrBag('lub_olio_base') + countToolInCovoOrBag('lubrificante_alchemico') + countToolInCovoOrBag('lub_gel_afrodisiaco') + countToolInCovoOrBag('olio_caldo');
  const P = p.nome.split(',')[0];

  const headHtml =
    '<div class="train-progress">' +
      '<div class="m-row"><strong>' + esc(p.nome) + ' <span class="char-pill">' + charObj.ico + ' ' + esc(subChar) + '</span></strong><div class="chip-row"><button type="button" class="btn-sm" id="th-tog-mast">' + (showMasteredTrain ? 'Nascondi Padroneggiate' : 'Mostra ✓ Padroneggiate (' + (p.masteredDisciplines || []).length + ')') + '</button><button type="button" class="btn-sm" id="th-back">← Lista</button></div></div>' +
      '<div class="tr-dash">' +
        '<div class="tr-meter"><span>Energie: <b>' + p.energy + '%</b></span><div class="s-bar"><i class="b-ene" style="width:' + p.energy + '%"></i></div></div>' +
        '<div class="tr-meter"><span>Voglia Sub: <b>' + p.voglia + '%</b></span><div class="s-bar"><i class="b-lib" style="width:' + p.voglia + '%"></i></div></div>' +
        '<div class="tr-meter"><span>Elasticità Anale: <b>' + Math.round(p.elasticity.anale || 0) + '%</b></span><div class="s-bar"><i class="b-lube" style="width:' + (p.elasticity.anale || 0) + '%"></i></div></div>' +
        '<div class="tr-meter"><span>Asservimento: <b>' + p.obbedienza + '%</b> · Olio/Lube: <b>×' + lubeCount + '</b></span><div class="s-bar"><i class="b-ds" style="width:' + p.obbedienza + '%"></i></div></div>' +
      '</div>' +
      '<div class="chip-row" style="margin-top:4px">' +
        '<button type="button" class="btn-sm pink" id="th-warm"' + (sfinita ? ' disabled' : '') + '>🔥 Preliminari &amp; Stimolazione (+34% Voglia, -5 Energie, +20m)</button>' +
        '<span class="muted" style="font-size:12px">Le Sub recuperano Energie dormendo nel Covo o col passare del tempo!</span>' +
      '</div>' +
      (sfinita ? '<div class="seal-banner">😴 <b>' + esc(P) + ' è SFINITA</b> ancora per ' + hoursLeft(p.sfinitaUntil) + 'h! Deve riposare prima di qualsiasi addestramento.</div>' : '') +
    '</div>';

  const discList = TRAINING.disciplines.filter(d => {
    if (d.anatOnly === 'male' && p.genere === 'donna') return false;
    if (!showMasteredTrain && (p.masteredDisciplines || []).includes(d.id)) return false;
    return true;
  });
  const discHtml = '<div class="train-grid">' + (discList.length ? discList.map(d => {
    const aLv = p.areaLv[d.area] || 0;
    const isMastered = (p.masteredDisciplines || []).includes(d.id);
    const sore = isSubSore(p, d.area);
    const noEne = p.energy < d.energyCost;
    const lowArea = aLv < (d.minAreaLv || 0);
    const lowAss = p.obbedienza < (d.minAsserv || 0);
    const missingTool = !hasAnyToolFromList(d.reqTools);
    const missingStrapon = d.reqStraponIfFemale && state.genere === 'donna' && !(state.equip && state.equip.strapon);
    const missingDoubleF = d.reqDoubleToolsIfFemale && state.genere === 'donna' && state.equip.strapon !== 'strapon_doppio_xl' && (countToolInCovoOrBag('dildo_xl') + countToolInCovoOrBag('dildo_base')) < 2;
    const furn = covoHasFurnitureFor(d.area);
    const isAff = (p.affinities || []).includes(d.area);
    const isLim = (p.limits || []).includes(d.area);

    let lockWhy = '';
    if (sfinita) lockWhy = 'Sub Sfinita';
    else if (sore) lockWhy = 'Indolenzita (' + hoursLeft(p.soreUntil[d.area]) + 'h)';
    else if (noEne) lockWhy = 'Servono ' + d.energyCost + '% Energie';
    else if (lowArea) lockWhy = 'Serve ' + (TRAINING.areas[d.area] || d.area) + ' Lv.' + d.minAreaLv;
    else if (lowAss) lockWhy = 'Serve Asserv. ' + d.minAsserv + '%';
    else if (missingTool) lockWhy = 'Manca attrezzo (' + d.reqTools.map(id => CAT_MAP[id] ? CAT_MAP[id].nome.split('(')[0].trim() : id).slice(0, 2).join(' / ') + ')';
    else if (missingStrapon) lockWhy = 'PG Donna: indossa Strap-on!';
    else if (missingDoubleF) lockWhy = 'Servono 2 Falli o Strap-on Doppio XL!';

    return '<button type="button" class="train-card' + (isMastered ? ' is-mastered' : '') + '" data-disc="' + d.id + '"' + (lockWhy ? ' disabled' : '') + '>' +
      '<div class="m-row"><strong>' + esc(d.nome) + (isMastered ? ' <span class="mastered-pill">✓ Padroneggiato</span>' : '') + '</strong><span class="pill-gold">' + d.steps + ' Step · -' + d.energyCost + '% Ene' + (d.pgEneFree ? ' (0 PG!)' : '') + '</span></div>' +
      '<div class="aff-row">' +
        '<span class="tm-pill">Area: ' + esc((TRAINING.areas[d.area] || d.area).split(' ')[0]) + ' Lv.' + aLv + '/10</span>' +
        (isAff ? '<span class="aff-pill">★ Affinità</span>' : '') +
        (isLim ? '<span class="lim-pill">✕ Limite Duro</span>' : '') +
        (furn ? '<span class="owned-pill">⛓ ' + esc(furn.nome.split(' ')[0]) + '</span>' : '') +
        (d.needsLube ? '<span class="tm-pill next">💧 Serve Olio</span>' : '') +
      '</div>' +
      '<div class="muted" style="font-size:12px;line-height:1.35">' + (lockWhy ? '🔒 ' + esc(lockWhy) : esc(d.desc)) + '</div>' +
    '</button>';
  }).join('') : '<div class="m-card">Tutte le discipline disponibili su <b>' + esc(P) + '</b> sono già <b>✓ Padroneggiate</b>! Passa alla Sessione Privata o clicca <b>Mostra ✓ Padroneggiate</b> in alto.</div>') + '</div>';

  openModal('🔥 Sala Addestramento Covo · ' + P, headHtml + discHtml);
  if ($('th-tog-mast')) $('th-tog-mast').onclick = () => { showMasteredTrain = !showMasteredTrain; openTrainingHub(prigId); };
  $('th-back').onclick = () => openPrisonersModal();
  $('th-warm').onclick = () => {
    if (sfinita) return;
    p.voglia = clamp(p.voglia + 34, 0, 100);
    p.energy = clamp(p.energy - 5, 0, 100);
    advanceMinutes(20);
    sfx('click');
    toast(P + ' è ora calda e pronta (+34% Voglia)!');
    autoSave(); renderHud(); openTrainingHub(prigId);
  };

  $('modal-body').querySelectorAll('[data-disc]').forEach(b => b.onclick = () => {
    const d = TRAINING.disciplines.find(x => x.id === b.dataset.disc);
    if (d) startTrainingSession(p, d);
  });
}

let trSession = null;
function subVoiceLine(p, pain, gagged) {
  if (!TRAINING || !TRAINING.sub_voices) return '';
  const v = TRAINING.sub_voices[p.id] || TRAINING.sub_voices.default;
  const P = p.nome.split(',')[0];
  let raw = '';
  if (gagged) raw = v.gagged;
  else if (pain >= 70) raw = v.pain;
  else if ((p.obbedienza || 0) >= 80) raw = v.sub;
  else if ((p.obbedienza || 0) >= 45) raw = v.mid;
  else raw = v.reb;
  return resolveGen((raw || '').replace(/\{P\}/g, P), p.genere);
}

function subFatigueLine(p) {
  if (!TRAINING || !TRAINING.fatigue_prose) return '';
  const e = p.energy || 0;
  const P = p.nome.split(',')[0];
  let pool = null;
  if (e < 18) pool = TRAINING.fatigue_prose.critical;
  else if (e < 38) pool = TRAINING.fatigue_prose.heavy;
  else if (e < 62) pool = TRAINING.fatigue_prose.mild;
  if (!pool || !pool.length) return '';
  return resolveGen(pool[Math.floor(Math.random() * pool.length)].replace(/\{P\}/g, P), p.genere);
}

function startTrainingSession(p, disc) {
  if (areHandsBound()) { toast('Hai le mani legate! Fatti liberare prima.'); return; }
  if (!disc.pgEneFree) {
    if ((state.stats.ene || 0) < 20) { toast('💤 Sei troppo Esausto (ENE < 20%) per condurre un addestramento! Usa la Fuck Machine o dormi nel Covo.'); return; }
    const pgEneCost = disc.steps >= 10 ? 22 : (disc.steps >= 7 ? 16 : 10);
    spendEnergy(pgEneCost, false);
  }
  ensureSubStats(p);
  setMusic('intimate');
  const furn = covoHasFurnitureFor(disc.area);
  const P = p.nome.split(',')[0];

  // Slot coherence on Sub right at start of training!
  const slotNotes = [];
  if (disc.area === 'gola' && p.equip && p.equip.bocca) {
    const oldGag = CAT_MAP[p.equip.bocca];
    addBag(p.equip.bocca, 1);
    p.equip.bocca = null;
    slotNotes.push('Prima di iniziare le slacci **' + (oldGag ? oldGag.nome : 'il bavaglio') + '** che portava in bocca (riposto in Borsa) lasciandole la mascella umida e pronta.');
  }
  if (disc.area === 'anale' && p.equip && p.equip.posteriore) {
    const oldPlug = CAT_MAP[p.equip.posteriore];
    addBag(p.equip.posteriore, 1);
    p.equip.posteriore = null;
    p.elasticity.anale = clamp((p.elasticity.anale || 0) + 12, 0, 100);
    slotNotes.push('Sfili lento **' + (oldPlug ? oldPlug.nome : 'il plug') + '** che portava già inserito (riposto in Borsa): il muscolo è già tiepido e leggermente dilatato (+12% Elasticità iniziale!).');
  }
  if (p.equip && p.equip.bocca) {
    slotNotes.push('Con **' + (CAT_MAP[p.equip.bocca] ? CAT_MAP[p.equip.bocca].nome : 'il bavaglio') + '** stretto tra i denti non potrà parlare: risponderà solo con mugolii strozzati.');
  }
  if (p.equip && p.equip.polsi) {
    slotNotes.push('I suoi polsi sono già serrati da **' + (CAT_MAP[p.equip.polsi] ? CAT_MAP[p.equip.polsi].nome : 'i vincoli') + '**, rendendola ancora più impotente.');
  }

  const holdIntro = furn
    ? 'La blocchi saldamente su **' + furn.nome + '** al centro della sala, verificando cinghie e anelli finché non può sottrarsi di un millimetro.'
    : 'Non hai ancora installato la fornitura dedicata per quest\'area: dovrai tenerla ferma a mano (oppure chiamare **Sera** o una seconda Sottomessa ad aiutarti).';

  trSession = {
    p, disc,
    step: 1, maxSteps: disc.steps,
    pain: 8,
    lubeTurns: 0,
    heldBy: furn ? furn.nome : null,
    helperName: null,
    failed: false, stopped: false,
    log: ['Conduci **' + P + '** nella sala del tuo Covo per **' + disc.nome + '** (' + disc.steps + ' step · -' + pgEneCost + '% ENE PG). ' + holdIntro +
      (slotNotes.length ? '\n\n' + slotNotes.join(' ') : '') +
      (disc.needsLube ? '\n\nRicorda: **1 boccetta di Olio Lubrificante** copre **6 turni** — procedere a secco fa schizzare il Dolore!' : '') +
      '\n\n' + subVoiceLine(p, 10, !!(p.equip && p.equip.bocca))]
  };
  renderTrainingStep();
}

function renderTrainingStep() {
  const ts = trSession;
  if (!ts) return;
  const p = ts.p, d = ts.disc, P = p.nome.split(',')[0];
  const lubeBaseN = countToolInCovoOrBag('lub_olio_base') + countToolInCovoOrBag('olio_caldo');
  const lubeAlcN = countToolInCovoOrBag('lubrificante_alchemico');
  const lubeGelN = countToolInCovoOrBag('lub_gel_afrodisiaco');
  const lubeAvail = lubeBaseN + lubeAlcN + lubeGelN;
  const otherSubs = state.prigioniere.filter(x => x.id !== p.id && !isSubSfinita(x) && x.rango === 'sottomessa');
  const canForce2 = (ts.step + 1) <= ts.maxSteps;

  const dashHtml =
    '<div class="tr-dash">' +
      '<div class="tr-meter"><span>Step: <b>' + Math.min(ts.step, ts.maxSteps) + ' / ' + ts.maxSteps + '</b> · Supporto: <b>' + esc(ts.heldBy || ts.helperName || 'Mani nude') + '</b></span><div class="s-bar"><i class="b-ds" style="width:' + Math.round(((ts.step - 1) / ts.maxSteps) * 100) + '%"></i></div></div>' +
      '<div class="tr-meter"><span>Dolore / Tensione: <b style="color:' + (ts.pain >= 75 ? '#f87171' : '#fcd34d') + '">' + ts.pain + '/100</b></span><div class="s-bar"><i class="b-pain" style="width:' + ts.pain + '%"></i></div></div>' +
      '<div class="tr-meter"><span>Energie Sub: <b style="color:' + (p.energy < 35 ? '#f87171' : '#6ee7b7') + '">' + p.energy + '%</b> · Voglia: <b>' + p.voglia + '%</b></span><div class="s-bar"><i class="b-ene" style="width:' + p.energy + '%"></i></div></div>' +
      '<div class="tr-meter"><span>Lubrif.: <b>' + (d.needsLube ? (ts.lubeTurns > 0 ? ts.lubeTurns + 't' : 'A SECCO! ⚠') : 'No') + '</b> · PG ENE: <b>' + (state.stats.ene || 0) + '%</b></span><div class="s-bar"><i class="b-lube" style="width:' + (d.needsLube ? Math.min(100, ts.lubeTurns * 17) : 100) + '%"></i></div></div>' +
    '</div>';

  const logHtml = '<div class="med-dossier" id="tr-log" style="max-height:38dvh">' + ts.log.map(x => '<p>' + fmtProse(x, p.genere) + '</p>').join('') + '</div>';

  let ctrl = '';
  if (ts.failed) {
    ctrl = '<button type="button" class="btn-sm danger w-full" id="tr-finish">Sessione Fallita — Registra Stati (Sfinita &amp; Indolenzita) →</button>';
  } else if (ts.stopped || ts.step > ts.maxSteps) {
    ctrl = '<button type="button" class="btn-crimson w-full" id="tr-finish">' + (ts.stopped ? 'Chiudi in Sicurezza &amp; Salva Progresso Parziale →' : '★ ADDESTRAMENTO COMPLETATO! Registra Livello &amp; Mosse →') + '</button>';
  } else {
    ctrl = '<div class="m-card"><strong>Step ' + ts.step + ' / ' + ts.maxSteps + ' — Gestisci Ritmo, Lubrificazione, Fatica e Dolore</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-tra="push">Avanza Step ' + ts.step + ' (Ritmo Calibrato · -2% ENE PG)</button>' +
      (canForce2 ? '<button type="button" class="btn-sm pink" data-tra="force">Forza Brutale (Step ' + ts.step + ' + ' + (ts.step + 1) + ' insieme! · Alto Dolore · -4% ENE PG)</button>' : '') +
      '<button type="button" class="btn-sm ok" data-tra="soothe">Scalda &amp; Calma (-22 Dolore, +18% Voglia, -4% Ene Sub)</button>' +
      (d.needsLube ? (
        (lubeGelN > 0 ? '<button type="button" class="btn-sm pink" data-tra="lube_gel">🔥 Gel Afrodisiaco (+4t &amp; Picco · ×' + lubeGelN + ')</button>' : '') +
        (lubeAlcN > 0 ? '<button type="button" class="btn-sm ok" data-tra="lube_alc">💧 Lub. Alchemico (+6t · ×' + lubeAlcN + ')</button>' : '') +
        (lubeBaseN > 0 ? '<button type="button" class="btn-sm" data-tra="lube_base">💧 Olio Base (+2t · ×' + lubeBaseN + ')</button>' : '') +
        (lubeAvail <= 0 ? '<span class="dmg-pill">⚠ 0 Lubrificante (60% Blocco a secco!)</span>' : '')
      ) : '') +
      (!ts.heldBy && !ts.helperName && state.sera.sveglia ? '<button type="button" class="btn-sm pink" data-tra="call_sera">✦ Chiama Sera per Tenerla Ferma (-8 MP)</button>' : '') +
      (!ts.heldBy && !ts.helperName && otherSubs.length ? '<button type="button" class="btn-sm ok" data-tra="call_sub">⛓ Chiama ' + esc(otherSubs[0].nome.split(',')[0]) + ' ad Aiutare (Scena a 3!)</button>' : '') +
      '<button type="button" class="btn-sm danger" data-tra="stop">Fermati in Sicurezza (Salva Elasticità, evita Sfinita)</button>' +
    '</div></div>';
  }

  openModal('🔥 ' + d.nome + ' · ' + P, dashHtml + logHtml + ctrl);
  const tl = $('tr-log'); if (tl) tl.scrollTop = tl.scrollHeight;

  $('modal-body').querySelectorAll('[data-tra]').forEach(b => b.onclick = () => {
    const a = b.dataset.tra;
    sfx('click');
    if (a === 'lube_gel' || a === 'lube_alc' || a === 'lube_base' || a === 'lube') {
      let usedKind = 'base';
      if (a === 'lube_gel' && consumeFromBagOrBaule('lub_gel_afrodisiaco', 1)) {
        ts.lubeTurns = 4; ts.lubeQuality = 3; usedKind = 'gel';
        p.voglia = clamp(p.voglia + 24, 0, 100); ts.pain = Math.max(0, ts.pain - 22);
      } else if ((a === 'lube_alc' || a === 'lube') && consumeFromBagOrBaule('lubrificante_alchemico', 1)) {
        ts.lubeTurns = 6; ts.lubeQuality = 2; usedKind = 'alc';
        p.voglia = clamp(p.voglia + 14, 0, 100); ts.pain = Math.max(0, ts.pain - 18);
      } else if (consumeFromBagOrBaule('lub_olio_base', 1) || consumeFromBagOrBaule('olio_caldo', 1)) {
        ts.lubeTurns = 2; ts.lubeQuality = 1; usedKind = 'base';
        p.voglia = clamp(p.voglia + 8, 0, 100); ts.pain = Math.max(0, ts.pain - 10);
      } else {
        toast('Nessun Lubrificante disponibile in Borsa o nel Baule!'); return;
      }
      const ch = (TRAINING.characters && TRAINING.characters[getSubCharacter(p)]) || null;
      const chLine = usedKind === 'gel' && ch && ch.gel_peak
        ? ch.gel_peak[0].replace(/\{P\}/g, P)
        : (ch && ch.lube_ok ? ch.lube_ok[Math.floor(Math.random() * ch.lube_ok.length)].replace(/\{P\}/g, P) : '');
      ts.log.push((usedKind === 'gel' ? '🔥 **Gel Afrodisiaco Caldo (+4t)!** ' : (usedKind === 'alc' ? '💧 **Lubrificante Alchemico (+6t)!** ' : '💧 **Olio Base (+2t)!** ')) + resolveGen(chLine, p.genere));
      renderTrainingStep(); return;
    }
    if (a === 'call_sera') {
      if (state.stats.mp < 8) { toast('Servono 8 MP!'); return; }
      state.stats.mp -= 8;
      ts.helperName = 'Sera (Forma Umana)';
      p.voglia = clamp(p.voglia + 16, 0, 100);
      ts.log.push('✦ **Sera** scende in forma umana dietro **' + P + '**, le blocca entrambe le spalle con forza sorprendente e le passa la lingua calda sul collo e sui capezzoli mentre lavori con lei in una scena a tre bollente (-25% Dolore su tutti gli step!).');
      renderTrainingStep(); return;
    }
    if (a === 'call_sub') {
      const hSub = otherSubs[0];
      if (!hSub) return;
      ts.helperName = hSub.nome.split(',')[0];
      p.voglia = clamp(p.voglia + 14, 0, 100);
      ts.log.push('⛓ **' + ts.helperName + '** si inginocchia accanto a **' + P + '** tenendole fermi polsi e fianchi e stuzzicandole i seni e la bocca per aiutarla a reggere il tuo ritmo (-22% Dolore su tutti gli step!).');
      renderTrainingStep(); return;
    }
    if (a === 'soothe') {
      ts.pain = Math.max(0, ts.pain - 22);
      p.voglia = clamp(p.voglia + 18, 0, 100);
      p.energy = Math.max(0, p.energy - 4);
      const fNote = subFatigueLine(p);
      ts.log.push('Rallenti il ritmo per un minuto, accarezzi i fianchi sudati di **' + P + '** e la stimoli sul punto più sensibile finché la morsa muscolare non si scioglie (-22 Dolore, +18% Voglia).' + (fNote ? '\n' + fNote : ''));
      if (p.energy <= 0) { ts.failed = true; ts.log.push('**⚠ ENERGIE ESAURITE!** ' + P + ' crolla sfinita senza più riuscire a reggersi!'); }
      renderTrainingStep(); return;
    }
    if (a === 'stop') {
      ts.stopped = true;
      ts.log.push('Ti fermi con lucidità allo step ' + (ts.step - 1) + '/' + ts.maxSteps + ': **' + P + '** trema coperta di sudore ma evita il crollo fisico, conservando tutta l\'elasticità guadagnata!');
      renderTrainingStep(); return;
    }

    // Push (1 step) or Force (2 steps)
    const isForce = a === 'force' && (ts.step + 1) <= ts.maxSteps;
    if (!d.pgEneFree) spendEnergy(isForce ? 4 : 2, false);

    // 3-OUT-OF-5 (60%) DRY BLOCK when needsLube && lubeTurns <= 0!
    const isDryNow = !!(d.needsLube && ts.lubeTurns <= 0);
    const chDef = (TRAINING.characters && TRAINING.characters[getSubCharacter(p)]) || null;
    if (isDryNow && Math.random() < 0.60) {
      const dryRed = (getSkillBonuses().dryStressRed || 0) / 100;
      const blockPain = Math.round(14 * (1 - dryRed * 0.5));
      ts.pain = clamp(ts.pain + blockPain, 0, 100);
      p.energy = clamp(p.energy - 5, 0, 100);
      p.stress = clamp((p.stress || 0) + Math.round(8 * (1 - dryRed)), 0, 100);
      const bPool = (chDef && chDef.dry_block) ? chDef.dry_block : ['Senza lubrificante il corpo di **{P}** si serra per l\'attrito: impossibile andare oltre!'];
      const bLine = resolveGen(bPool[Math.floor(Math.random() * bPool.length)].replace(/\{P\}/g, P), p.genere);
      ts.log.push('🚫 **BLOCCO A SECCO (3 su 5) — Step ' + ts.step + ' non superato!**\n' + bLine + ' *(+' + blockPain + ' Dolore, -5% Ene Sub — applica Lubrificante o riprova!)*');
      if (ts.pain >= 100 || p.energy <= 0) ts.failed = true;
      sfx('hit');
      renderTrainingStep();
      return;
    }
    const isAff = (p.affinities || []).includes(d.area);
    const isLim = (p.limits || []).includes(d.area);
    const aLv = p.areaLv[d.area] || 0;
    const elBonus = d.elasticZone ? Math.round((p.elasticity[d.elasticZone] || 0) * 0.14) : 0;
    const dryPenalty = (d.needsLube && ts.lubeTurns <= 0) ? 28 : 0;
    const coldPenalty = p.voglia < 40 ? Math.round((40 - p.voglia) * 0.45) : 0;
    // REAL FATIGUE PENALTY: tired Sub hurts much more!
    const fatiguePenalty = p.energy < 20 ? 14 : (p.energy < 40 ? 8 : (p.energy < 60 ? 3 : 0));
    const holdReduction = (ts.heldBy || ts.helperName) ? 7 : 0;
    const cmTr = p.clinicMods || { painRed: {} };
    const clinicPainRed = ((cmTr.painRed && cmTr.painRed[d.area]) || 0) + ((cmTr.painRed && cmTr.painRed.all) || 0);
    const roomReduction = (state.covo.stanze.includes('stanza_bdsm') ? 3 : 0) + (state.covo.stanze.includes('camera_sospensioni') ? 4 : 0) + clinicPainRed;

    const stepPain = Math.max(4, Math.round(
      (d.basePain + dryPenalty + coldPenalty + fatiguePenalty + (isLim ? 6 : 0) - (isAff ? 5 : 0) - aLv * 1.2 - elBonus - holdReduction - roomReduction) * (isForce ? 1.75 : 1.0)
    ));
    const eneStep = Math.max(4, Math.round((d.energyCost / d.steps) * (isForce ? 1.55 : 1.0)));

    ts.pain = clamp(ts.pain + stepPain, 0, 100);
    p.energy = clamp(p.energy - eneStep, 0, 100);
    p.voglia = clamp(p.voglia + (isAff ? 10 : 5) - (dryPenalty ? 14 : 0), 0, 100);
    if (d.needsLube && ts.lubeTurns > 0) ts.lubeTurns = Math.max(0, ts.lubeTurns - (isForce ? 2 : 1));
    if (d.elasticZone) p.elasticity[d.elasticZone] = clamp((p.elasticity[d.elasticZone] || 0) + (isForce ? 15 : 9), 0, 100);

    const pool = (TRAINING.step_prose && TRAINING.step_prose[d.area]) ? TRAINING.step_prose[d.area] : ['Avanzi di uno step nell\'addestramento con **{P}**.'];
    const pFirst = resolveGen(pool[Math.min(pool.length - 1, ts.step - 1)].replace(/\{P\}/g, P), p.genere);
    let dryForceIntro = '';
    if (isDryNow && chDef && chDef.dry_forced) {
      dryForceIntro = '⚠ **FORZATO A SECCO (2 su 5)!** ' + resolveGen(chDef.dry_forced[Math.floor(Math.random() * chDef.dry_forced.length)].replace(/\{P\}/g, P), p.genere) + '\n\n';
    }
    let fullStepProse = dryForceIntro + '**[Step ' + ts.step + ']** ' + pFirst;

    if (isForce) {
      const bridges = (TRAINING.force_bridges && TRAINING.force_bridges.length) ? TRAINING.force_bridges : ['Senza darle un secondo di tregua la trascini subito nel passaggio successivo:'];
      const bridge = bridges[Math.floor(Math.random() * bridges.length)];
      const pSecond = resolveGen(pool[Math.min(pool.length - 1, ts.step)].replace(/\{P\}/g, P), p.genere);
      fullStepProse += '\n\n' + bridge + '\n\n**[Step ' + (ts.step + 1) + ']** ' + pSecond;
    }

    // Append Sub's unique voice + real physical fatigue description!
    const voice = subVoiceLine(p, ts.pain, !!(p.equip && p.equip.bocca));
    if (voice) fullStepProse += '\n\n' + voice;
    const fatTxt = subFatigueLine(p);
    if (fatTxt) fullStepProse += '\n\n' + fatTxt;

    fullStepProse += ' *(+' + stepPain + ' Dolore' + (fatiguePenalty ? ' [Fatica +' + fatiguePenalty + ']' : '') + ', -' + eneStep + '% Ene Sub)*';
    ts.log.push(fullStepProse);

    if (ts.pain >= 100 || p.energy <= 0) {
      ts.failed = true;
      ts.log.push('**❌ ADDESTRAMENTO FALLITO!** ' + (ts.pain >= 100 ? 'Il Dolore ha spezzato il limite sopportabile di **' + P + '**!' : 'Le Energie di **' + P + '** sono crollate a zero e le gambe cedono del tutto!') + ' La sessione si interrompe bruscamente: resta **Sfinita (8h)** e **Indolenzita (' + (TRAINING.areas[d.area] || d.area) + ')**!');
    } else {
      ts.step += (isForce ? 2 : 1);
    }
    renderTrainingStep();
  });

  if ($('tr-finish')) $('tr-finish').onclick = () => {
    const badges = [];
    const doneSteps = Math.min(ts.maxSteps, ts.step - 1);
    advanceMinutes(15 + doneSteps * 6);
    let aftermath = '';
    if (ts.failed) {
      const sMult = Math.max(0.35, (p.clinicMods && p.clinicMods.soreMult) || 1.0);
      p.sfinitaUntil = (state.totalMin || 0) + Math.round(480 * sMult);
      p.soreUntil[d.area] = (state.totalMin || 0) + Math.round(600 * sMult);
      p.obbedienza = Math.max(0, (p.obbedienza || 0) - 4);
      p.stress = clamp((p.stress || 0) + 22, 0, 100);
      aftermath = 'Sciogli le cinghie lasciando **' + P + '** accasciata sul tappeto col fiato a pezzi e i muscoli scossi da brividi: dovrà dormire a lungo nel Covo prima di poter reggere un\'altra prova.';
      badges.push('Sessione Fallita', 'Sfinita (8h)', 'Indolenzita: ' + (TRAINING.areas[d.area] || d.area));
    } else if (ts.stopped) {
      const gainOb = Math.max(2, Math.round((doneSteps / ts.maxSteps) * 6));
      p.obbedienza = clamp((p.obbedienza || 0) + gainOb, 0, 100);
      p.soreUntil[d.area] = (state.totalMin || 0) + Math.round(240 * Math.max(0.35, (p.clinicMods && p.clinicMods.soreMult) || 1.0));
      aftermath = 'Chiudi la sessione in tempo: **' + P + '** resta stesa ansimando, indolenzita ma lucida e con il corpo già più aperto per il prossimo tentativo.';
      badges.push('Chiusura Sicura (' + doneSteps + '/' + ts.maxSteps + ')', '+' + gainOb + '% Asservimento');
    } else {
      p.areaLv[d.area] = clamp((p.areaLv[d.area] || 0) + 1, 0, 10);
      if (!Array.isArray(p.masteredDisciplines)) p.masteredDisciplines = [];
      if (!p.masteredDisciplines.includes(d.id)) p.masteredDisciplines.push(d.id);
      if (d.femGain) { p.fem = clamp((p.fem || 0) + d.femGain, 0, 100); badges.push('+' + d.femGain + '% Fem'); }
      const obGain = d.steps >= 10 ? 15 : (d.steps >= 7 ? 12 : 10);
      p.obbedienza = clamp((p.obbedienza || 0) + obGain, 0, 100);
      p.asservimento = p.obbedienza;
      state.stats.libido = 0;
      if (d.steps >= 8) p.soreUntil[d.area] = (state.totalMin || 0) + Math.round(360 * Math.max(0.35, (p.clinicMods && p.clinicMods.soreMult) || 1.0));
      aftermath = 'Al termine di tutti gli step **' + P + '** crolla sfatta e appagata tra le tue mani, la pelle lucida di sudore e il respiro caldo: il condizionamento ha lasciato un segno indelebile.';
      badges.push('★ COMPLETATO!', (TRAINING.areas[d.area] || d.area) + ' Lv.' + p.areaLv[d.area], '+' + obGain + '% Asserv.');
      const unlocked = checkSubMoveUnlocks(p, badges, d.unlockMove);
      addRep(4, 0); badges.push('+4 Timore');
      if (unlocked.length) {
        sfx('win');
        toast('★ NUOVA MOSSA SBLOCCATA: ' + unlocked.join(', ') + '!');
      }
    }
    const lastTxt = ts.log[ts.log.length - 1] + '\n\n' + aftermath;
    trSession = null;
    setMusic('hub');
    closeModal();
    pushFeed({ kind: ts.failed ? 'enemy' : 'player', title: 'Addestramento · ' + P + ' (' + d.nome + ')', text: lastTxt, badges });
    autoSave(); renderHub();
  };
}


function openBauleModal() {
  ensureV1State();
  const cap = bagCapacityInfo();
  const used = bagUsedSlots();
  const wCap = wardrobeCapacityInfo();
  const wUsed = wardrobeUsedCount();
  let html = '<div class="m-card"><div class="m-row"><strong>🎒 Borsa: ' + used + '/' + cap.total + ' sl · 👗 Vestiti: ' + wUsed + '/' + wCap.total + '</strong><span class="pill-gold">Baule Covo: Infinito</span></div>' +
    '<div class="muted" style="font-size:12px">' + esc(cap.source) + (cap.ponyBonus ? ' + Soma Pony +' + cap.ponyBonus + ' sl' : '') + ' · Vestiti di scorta: ' + esc(wCap.source) + '</div></div>';

  html += '<div class="m-card"><strong>Deposita Attrezzi (Borsa → Baule)</strong>' +
    (state.bag.length
      ? '<div class="chip-row">' + state.bag.map(b => '<button type="button" class="chip" data-dep="' + b.id + '">→ ' + esc(CAT_MAP[b.id] ? CAT_MAP[b.id].nome : b.id) + ' ×' + b.qty + '</button>').join('') + '</div>'
      : '<div class="muted">Nessun attrezzo in Borsa.</div>') + '</div>';

  html += '<div class="m-card"><strong>Deposita Vestiti (Scorta → Baule)</strong>' +
    ((state.wardrobe || []).length
      ? '<div class="chip-row">' + state.wardrobe.map(b => '<button type="button" class="chip" data-dep="' + b.id + '">→ 👗 ' + esc(CAT_MAP[b.id] ? CAT_MAP[b.id].nome : b.id) + ' ×' + b.qty + '</button>').join('') + '</div>'
      : '<div class="muted">Nessun vestito di scorta.</div>') + '</div>';

  html += '<div class="m-card"><strong>Preleva dal Baule (→ Borsa / Vestiti di Scorta)</strong>' +
    (state.baule.length
      ? '<div class="chip-row">' + state.baule.map(b => '<button type="button" class="chip" data-take="' + b.id + '">← ' + esc(CAT_MAP[b.id] ? CAT_MAP[b.id].nome : b.id) + ' ×' + b.qty + '</button>').join('') + '</div>'
      : '<div class="muted">Baule vuoto.</div>') + '</div>';

  openModal('📦 Baule del Covo (Infinito)', html);
  $('modal-body').querySelectorAll('[data-dep]').forEach(b => b.onclick = () => {
    const id = b.dataset.dep;
    if (!removeBag(id, 1)) return;
    const ex = state.baule.find(x => x.id === id);
    if (ex) ex.qty += 1; else state.baule.push({ id, qty: 1 });
    autoSave(); openBauleModal();
  });
  $('modal-body').querySelectorAll('[data-take]').forEach(b => b.onclick = () => {
    const id = b.dataset.take;
    if (isWardrobeItem(id)) {
      if (wardrobeUsedCount() >= wardrobeCapacityInfo().total) { toast('Scomparto Vestiti pieno (' + wardrobeUsedCount() + '/' + wardrobeCapacityInfo().total + ')!'); return; }
    } else {
      const w = itemWeight(id);
      if (w > 0 && bagUsedSlots() + w > bagCapacityInfo().total) { toast('Borsa piena! Libera slot prima.'); return; }
    }
    const ex = state.baule.find(x => x.id === id);
    if (!ex || ex.qty < 1) return;
    ex.qty -= 1;
    if (ex.qty <= 0) state.baule = state.baule.filter(x => x.id !== id);
    addBag(id, 1);
    autoSave(); openBauleModal();
  });
}


// COVO MODAL (SINGLE PROGRESSIVE COVO + EXCLUSIVE ROOMS + BDSM FURNITURES!)
function openCovoModal() {
  ensureV1State();
  const curT = currentCovoTier();
  const curRank = currentPropertyRank();
  const tiersList = (PROPERTIES && PROPERTIES.tiers) || STORY.covi_tiers || [];
  const nextTier = tiersList.find(t => t.rank === curRank + 1) || null;

  const tiersHtml = '<div class="m-card">' +
    '<div class="m-row"><strong>🏰 Sede Attiva: ' + esc(curT.nome) + '</strong><span class="pill-gold">Max ' + curT.cap + ' Sub · +' + (curT.ep_bonus || 0) + ' EP</span></div>' +
    '<div class="muted" style="font-size:12px">' + fmtText(curT.desc) + '</div>' +
    (nextTier
      ? '<div class="buff-txt">Prossima proprietà: <b>' + esc(nextTier.nome) + '</b> — si acquista parlando con <b>' + esc(adaptNpcText(nextTier.npc)) + '</b> (' + esc(nextTier.npc_where) + ') con <b>Permuta 100%</b>!</div>'
      : '<div class="owned-pill">★ Possiedi la sede più grande di Kharven (Tenuta d\'Ossidiana #5)!</div>') +
  '</div>';

  const rooms = (PROPERTIES && PROPERTIES.rooms) || [];
  const roomsHtml = '<div class="m-card"><strong>Stanze &amp; Strutture del tuo Covo (Ogni stanza costruita appare come tasto diretto!)</strong>' + rooms.map(r => {
    const own = hasRoomUnlocked(r.id);
    const lockedRank = curRank < r.reqRank;
    return '<div class="set-row"><div><b>' + (r.ico || '✦') + ' ' + esc(r.nome) + '</b><div class="muted" style="font-size:12px">' + esc(r.desc) + '</div></div>' +
      (own ? '<span class="pill-gold">✓ Costruita</span>'
        : (lockedRank ? '<span class="muted" style="font-size:12px">🔒 Serve Sede #' + (r.reqRank + 1) + '</span>'
          : '<button type="button" class="btn-sm" data-room="' + r.id + '"' + (state.stats.oro < r.costo ? ' disabled' : '') + '>Costruisci (' + r.costo + ' Oro)</button>')) +
    '</div>';
  }).join('') + '</div>';

  const furns = (STORY.forniture_bdsm || []);
  const tierOrder = { sotterraneo: 0, magazzino_darsena: 1, casa_pietra: 2, villa_lanterne: 3, tenuta_ossidiana: 4 };
  const furnHtml = '<div class="m-card"><strong>⛓ Forniture BDSM (Tengono ferma la Sub da sole in Addestramento!)</strong>' + furns.map(f => {
    const own = (state.covo.forniture || []).includes(f.id);
    const lockedRank = curRank < (tierOrder[f.tier] || 0);
    return '<div class="set-row"><div><b>' + esc(f.nome) + '</b><div class="muted" style="font-size:12px">' + esc(f.desc) + '</div></div>' +
      (own ? '<span class="owned-pill">✓ Installata</span>'
        : (lockedRank ? '<span class="muted" style="font-size:12px">🔒 Sede sup.</span>'
          : '<button type="button" class="btn-sm ok" data-furn="' + f.id + '"' + (state.stats.oro < f.costo ? ' disabled' : '') + '>Installa (' + f.costo + ' Oro)</button>')) +
    '</div>';
  }).join('') + '</div>';

  accrueCovoDailyIncome();
  const dailyTot = (state.prigioniere || []).reduce((acc, p) => acc + calcSlaveDailyYield(p), 0);
  const bank = state.covo.bankOro || 0;
  const jobsHtml =
    '<div class="covo-income-box">' +
      '<div class="m-row"><strong>💰 Rendita Giornaliera del Covo &amp; Mansioni Schiavi</strong><span class="pill-gold">Stima: +' + dailyTot + ' Oro / giorno</span></div>' +
      '<div class="m-row"><span class="muted" style="font-size:12px">Cassa al sicuro nel Covo: <b style="color:#fde68a">' + bank + ' Oro</b></span>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-crimson" id="covo-collect-oro"' + (bank <= 0 ? ' disabled' : '') + '>💰 Ritira ' + bank + ' Oro</button>' +
          (hasFreeTailorAtCovo() ? '<button type="button" class="btn-sm ok" id="covo-tailor-free">🧵 Ripara Abiti GRATIS (' + getDamagedList().length + ')</button>' : '') +
        '</div>' +
      '</div>' +
      ((state.prigioniere && state.prigioniere.length)
        ? state.prigioniere.map(p => {
            const curJob = p.mansione || 'covo';
            const y = calcSlaveDailyYield(p);
            const rVal = calcSlaveResaleValue(p);
            return '<div class="set-row"><div><b>' + esc(p.nome.split(',')[0]) + '</b> <span class="pill-muted">Obb. ' + (p.obbedienza || 40) + '% · Valore ' + rVal + ' Oro</span>' +
              '<div class="muted" style="font-size:12px">Resa attuale: <b>+' + y + ' Oro/giorno</b>' + (curJob === 'valore' ? ' (+6% Obb. & +28 Oro valore/giorno!)' : '') + '</div></div>' +
              '<select class="job-sel" data-sub-job="' + p.id + '">' +
                Object.entries(COVO_JOBS).map(([jk, jv]) => '<option value="' + jk + '"' + (curJob === jk ? ' selected' : '') + '>' + esc(jv.nome) + '</option>').join('') +
              '</select>' +
            '</div>';
          }).join('')
        : '<div class="muted" style="font-size:12px">Acquista schiavi al Mercato Notturno o cattura avversari per assegnarli a mansioni redditizie!</div>') +
    '</div>';

  openModal('🏰 Gestione Covo · ' + curT.nome, jobsHtml + tiersHtml + roomsHtml + furnHtml);
  if ($('covo-tailor-free')) $('covo-tailor-free').onclick = () => openTailorModal(true);
  if ($('covo-collect-oro')) $('covo-collect-oro').onclick = () => {
    if ((state.covo.bankOro || 0) <= 0) return;
    const got = state.covo.bankOro;
    state.covo.bankOro = 0;
    state.stats.oro += got;
    sfx('win'); toast('💰 Ritirati +' + got + ' Oro dalla cassa del Covo!');
    autoSave(); renderHud(); openCovoModal();
  };
  $('modal-body').querySelectorAll('[data-sub-job]').forEach(sel => sel.onchange = () => {
    const p = (state.prigioniere || []).find(x => x.id === sel.dataset.subJob);
    if (!p) return;
    p.mansione = sel.value;
    toast(p.nome.split(',')[0] + ' → ' + (COVO_JOBS[sel.value] ? COVO_JOBS[sel.value].nome : sel.value));
    autoSave(); openCovoModal();
  });

  $('modal-body').querySelectorAll('[data-room]').forEach(b => b.onclick = () => {
    const r = rooms.find(x => x.id === b.dataset.room);
    if (!r || state.stats.oro < r.costo) return;
    state.stats.oro -= r.costo;
    state.covo.stanze.push(r.id);
    if (r.id === 'stanza_bdsm') state.stats.ep += 2;
    if (r.id === 'cortile_addestramento') state.stats.atk += 2;
    if (r.id === 'camera_sospensioni') state.stats.ep += 3;
    sfx('win'); toast('Costruita: ' + r.nome);
    autoSave(); renderHud(); openCovoModal();
  });
  $('modal-body').querySelectorAll('[data-furn]').forEach(b => b.onclick = () => {
    const f = furns.find(x => x.id === b.dataset.furn);
    if (!f || state.stats.oro < f.costo) return;
    state.stats.oro -= f.costo;
    state.covo.forniture.push(f.id);
    sfx('win'); toast('Fornitura installata: ' + f.nome);
    addLog('Installata nel Covo: ' + f.nome + '.');
    autoSave(); renderHud(); openCovoModal();
  });
}

