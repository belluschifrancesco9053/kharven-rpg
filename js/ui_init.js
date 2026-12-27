/* ==========================================================================
   KHARVEN v2.2 — Modulo 8/8: Modali UI, Shop, Borsa, Collezionabili, Minigiochi, Menu & Init
   ========================================================================== */
'use strict';

// ---------------- MODALS ----------------
function openModal(title, html) {
  let npc = null;
  const t = String(title || '');
  if (state) {
    if (t.includes('Fabbro & Serraturiere')) npc = 'fabbro';
    else if (t.includes('Sarto & Riparazione')) npc = 'sarto';
    else if (t.includes('Studio Piercing Intimi') || t.includes('Ambulatorio di Dottoressa')) npc = 'vespera';
    else if (t.includes('Retrobottega Privato')) npc = 'ottavia';
    else if (/^(💋|🩺)/.test(t)) {
      if (/Vesper[ao]/.test(t)) npc = 'vespera';
      else if (/Ottavi[ao]/.test(t)) npc = 'ottavia';
    }
  }
  const prefix = npc && window.KharvenMedia ? window.KharvenMedia.npcCard(npc) : '';
  $('modal-title').textContent = adaptNpcText(title);
  $('modal-body').innerHTML = adaptNpcText(prefix + (html || ''));
  $('modal-backdrop').classList.remove('hidden');
}
function closeModal() { $('modal-backdrop').classList.add('hidden'); }


// UNIFIED 13-SLOT CHARACTER CUSTOMIZATION (PG, PRIGIONIERE, SOTTOMESSE)
let equipQuery = '';
function openEquipModal(targetType, targetId, qFilter) {
  ensureV1State();
  if (typeof qFilter === 'string') equipQuery = qFilter;
  const isPg = targetType === 'pg';
  const target = isPg ? state : state.prigioniere.find(p => p.id === targetId);
  if (!target) return;
  if (!target.equip) target.equip = emptyEquip();
  const mods = calcEquipMods(target.equip);
  const activeSet = activeSetOn(target);
  const activeToySet = activeToySetOn(target);
  const castInfoLine = (isPg && target.equip && target.equip.castita)
    ? '<div class="chastity-day-pill">🔒 Giorni in castità: ' + (state.chastityDays || 0) + 'g · Chiave: ' + esc(keyholderDisplayName(state.chastityKeyHolder)) + '</div>'
    : '';

  const tabsHtml =
    '<div class="m-tabs">' +
      [['armi', '⚔ Armi (1)'], ['vestiario', 'Vestiario (4)'], ['accessori', 'Accessori & Vincoli (5)'], ['giochi', 'Giochi & Strap-on (5)'], ['piercing', '💎 Piercing (' + Object.keys((target.piercings || {})).length + ')']].map(([k, l]) =>
        '<button type="button" class="m-tab' + (equipTab === k ? ' active' : '') + '" data-eq-tab="' + k + '">' + l + '</button>'
      ).join('') +
    '</div>';

  const summaryHtml =
    '<div class="m-card">' +
      '<div class="m-row"><strong>' + (isPg ? '' : window.KharvenMedia.slave(target)) + esc(target.nome) + (isPg ? ' (Protagonista)' : ' (' + (target.rango === 'sottomessa' ? 'Sottomessa' : 'Prigioniera') + ')') + '</strong>' +
      '<div class="chip-row">' + (isAtCovo() ? '<span class="baule-link-pill">📦 Baule Collegato</span>' : '') + (!isPg ? '<button type="button" class="btn-sm" id="btn-back-prig">← Lista Sub</button>' : '<span class="pill-gold">👗 Scorta: ' + wardrobeUsedCount() + '/' + wardrobeCapacityInfo().total + '</span>') + '</div></div>' +
      (activeSet ? '<div class="owned-pill" style="align-self:flex-start">' + window.KharvenMedia.thumb('sets', activeSet.def.id, activeSet.def.nome, 'mini') + ' 👗 Set Vestiario: ' + esc(activeSet.def.nome) + ' — ' + esc(activeSet.def.bonusTxt) + '</div>' : '') +
      (activeToySet ? '<div class="toy-set-pill" style="align-self:flex-start">' + window.KharvenMedia.thumb('sets', activeToySet.def.id, activeToySet.def.nome, 'mini') + ' 🔥 Set Giocattoli: ' + esc(activeToySet.def.nome) + ' — ' + esc(activeToySet.def.bonusTxt) + '</div>' : '') + castInfoLine +
      '<div class="buff-txt">Buff: +' + mods.def + ' DEF · +' + mods.atk + ' ATK · +' + mods.mag + ' MAG · +' + mods.ep + ' EP · +' + mods.ctrl + '% Ctrl · +' + mods.lib_gen + '% Sens.</div>' +
      '<div class="debuff-txt">Debuff: +' + mods.stress + '% Stress · ' + (mods.spd < 0 ? mods.spd + ' SPD · ' : '') + (mods.castita ? 'Castità Chiusa · ' : '') + (mods.silenzio ? 'Imbavagliato' : 'Voce libera') + '</div>' +
      '<div class="shop-search-row"><input type="text" id="eq-search-in" class="shop-search-in" placeholder="Filtra i tuoi oggetti posseduti (es. bunny, lattice, stivali)..." value="' + esc(equipQuery) + '"></div>' +
    '</div>';

  // One-Tap "Indossa Set Completo" bar for sets where target/player owns >= 2 pieces!
  const ownedInInvOrTarget = (id) => {
    if (Object.values(target.equip || {}).includes(id)) return true;
    return availEquipQty(id) > 0;
  };
  const setCards = SET_DEFS.map(sd => {
    const ownedPieces = sd.pieces.filter(ownedInInvOrTarget);
    if (ownedPieces.length < 2) return '';
    const complete = ownedPieces.length >= sd.minFull;
    return '<div class="set-quick-card' + (complete ? ' is-complete' : '') + '">' +
      '<div class="m-row"><strong>' + window.KharvenMedia.thumb('sets', sd.id, sd.nome) + ' ' + esc(sd.nome) + '</strong><span class="pill-gold">' + ownedPieces.length + '/' + sd.pieces.length + '</span></div>' +
      '<div class="muted" style="font-size:12px">' + esc(sd.bonusTxt) + '</div>' +
      (complete
        ? '<button type="button" class="btn-sm ok" data-wear-set="' + sd.id + '">✦ Indossa Set Completo (' + ownedPieces.length + ' pezzi)</button>'
        : '<span class="muted" style="font-size:12px">Servono almeno ' + sd.minFull + ' pezzi per indossare il Set</span>') +
    '</div>';
  }).filter(Boolean).join('');

  const toySetCards = TOY_SET_DEFS.map(td => {
    const ownedPieces = td.pieces.filter(ownedInInvOrTarget);
    if (ownedPieces.length < 2) return '';
    const complete = ownedPieces.length >= td.minFull;
    return '<div class="set-quick-card' + (complete ? ' is-complete' : '') + '" style="border-color:rgba(244,114,182,0.45)">' +
      '<div class="m-row"><strong>' + window.KharvenMedia.thumb('sets', td.id, td.nome) + ' 🔥 ' + esc(td.nome) + '</strong><span class="toy-set-pill">' + ownedPieces.length + '/' + td.pieces.length + '</span></div>' +
      '<div class="muted" style="font-size:12px">' + esc(td.bonusTxt) + '</div>' +
      (complete
        ? '<button type="button" class="btn-sm pink" data-wear-toyset="' + td.id + '">🔥 Applica Set Giocattoli (' + ownedPieces.length + ' pezzi)</button>'
        : '<span class="muted" style="font-size:12px">Servono almeno ' + td.minFull + ' pezzi per il bonus Set Giocattoli</span>') +
    '</div>';
  }).filter(Boolean).join('');
  const setsBarHtml = (setCards || toySetCards)
    ? '<div class="m-card"><strong>✦ Set Completi Posseduti (Vestiario + Giocattoli cumulabili!)</strong><div class="set-quick-grid">' + setCards + toySetCards + '</div></div>'
    : '';

  const q = (equipQuery || '').trim().toLowerCase();
  const slots = SLOTS_DEF.filter(s => s.tab === equipTab);
  ensurePiercingState(target);
  const pModsT = calcPiercingMods(target);
  let cardsHtml = '';
  if (equipTab === 'piercing') {
    const compP = (PIERCINGS && PIERCINGS.items) ? PIERCINGS.items.filter(pd => isPiercingCompatible(pd, target)) : [];
    const installedP = compP.filter(pd => hasPiercing(target, pd.id));
    const linksList = (PIERCINGS && PIERCINGS.links) ? PIERCINGS.links.filter(ld => ld.anat === 'unisex' || (ld.anat === 'male' && target.genere !== 'donna') || (ld.anat === 'female' && target.genere === 'donna')) : [];
    cardsHtml =
      '<div class="m-card">' +
        '<div class="m-row"><strong>💎 Piercing Installati (' + installedP.length + '/' + compP.length + ')</strong><button type="button" class="btn-crimson" id="btn-go-pierce-studio">+ Nuovo Piercing in Ambulatorio</button></div>' +
        '<div class="buff-txt">Bonus Piercing &amp; Collegamenti: +' + pModsT.ep + ' EP · +' + pModsT.res + ' RES · +' + pModsT.ctrl + '% Ctrl · +' + pModsT.lib_gen + '% Sens.' + (pModsT.freshCount ? ' · ⏳ ' + pModsT.freshCount + ' Freschi!' : '') + '</div>' +
        (installedP.length
          ? '<div class="pierce-grid">' + installedP.map(pd => {
              const fr = isPiercingFresh(target, pd.id);
              return '<div class="pierce-card' + (fr ? ' is-fresh' : ' is-healed') + '">' +
                '<div class="m-row"><strong>' + window.KharvenMedia.thumb('piercings', pd.id, pd.nome) + esc(pd.nome) + '</strong>' + (fr ? '<span class="fresh-pill">⏳ Fresco ' + piercingFreshRemainingTxt(target, pd.id) + '</span>' : '<span class="owned-pill">✓ Guarito</span>') + '</div>' +
                '<div class="muted" style="font-size:12px">+' + pd.ep + ' EP · ' + esc(pd.desc) + '</div></div>';
            }).join('') + '</div>'
          : '<div class="muted" style="font-size:12px">Nessun piercing ancora. Vai in Ambulatorio → Studio Piercing Intimi!</div>') +
      '</div>' +
      '<div class="m-card"><strong>⛓ Collegamenti, Catene, Pesi &amp; Lucchetto Labiale</strong><div class="muted" style="font-size:12px">Ogni piercing deve essere <b>Guarito</b> prima di collegare catene, pesi, guinzaglio o lucchetti!</div>' +
        linksList.map(ld => {
          const active = (target.piercingLinks || []).includes(ld.id);
          const chk = canApplyPiercingLink(ld, target);
          const lockedByOther = active && ld.isPadlock && isPg && state.piercingPadlockHolder;
          return '<div class="set-row"><div><b>' + esc(ld.nome) + '</b><div class="muted" style="font-size:12px">' + esc(ld.desc) + '</div>' + (!active && !chk.ok ? '<div class="debuff-txt">' + esc(chk.reason) + '</div>' : '') + '</div>' +
            (active
              ? (lockedByOther ? '<span class="fresh-pill">🔒 Chiave: ' + esc(keyholderDisplayName(state.piercingPadlockHolder)) + '</span>' : '<button type="button" class="btn-sm danger" data-toggle-link="' + ld.id + '">Scollega</button>')
              : '<button type="button" class="btn-sm ok" data-toggle-link="' + ld.id + '"' + (chk.ok ? '' : ' disabled') + '>Collega</button>') +
          '</div>';
        }).join('') +
      '</div>';
  } else {
    cardsHtml = '<div class="slot-grid">' + slots.map(sl => {
    const curId = target.equip[sl.key];
    const cur = curId ? CAT_MAP[curId] : null;
    const srcList = mergedEquipSourceList(sl.tab);
    const avail = srcList.filter(b => b.qty > 0 && CAT_MAP[b.id] && CAT_MAP[b.id].slot === sl.key && isItemCompatible(CAT_MAP[b.id], target) && (!q || CAT_MAP[b.id].nome.toLowerCase().includes(q)));
    return '<div class="m-card">' +
      '<div class="m-row"><span class="pill-gold">' + sl.label + '</span>' +
        (cur ? (isPg && ((sl.key === 'castita' && state.chastityKeyHolder) || (areHandsBound() && sl.key !== 'polsi') || (sl.key === 'polsi' && areHandsBound())) ? '<button type="button" class="btn-sm pink" data-ask-help="' + sl.key + '">🔒 Chiedi Aiuto</button>' : '<button type="button" class="btn-sm danger" data-uneq="' + sl.key + '">Togli</button>') : '<span class="muted" style="font-size:12px">Vuoto</span>') +
      '</div>' +
      (cur
        ? '<strong>' + window.KharvenMedia.thumb('items', cur.id, cur.nome) + esc(cur.nome) + (isPg && isEquipSlotDamaged(sl.key) ? ' <span class="dmg-pill">⚠ Strappato (-50% DEF)</span>' : '') + '</strong><div class="buff-txt">' + esc(cur.buff_txt) + '</div><div class="debuff-txt">' + esc(cur.debuff_txt) + '</div>'
        : '<div class="muted" style="font-size:12px">Nessun oggetto in questo slot.</div>') +
      (avail.length
        ? '<div class="chip-row">' + avail.slice(0, 14).map(b => '<button type="button" class="chip" data-eq-slot="' + sl.key + '" data-eq-id="' + b.id + '">' + window.KharvenMedia.thumb('items', b.id, CAT_MAP[b.id].nome, 'mini') + esc(CAT_MAP[b.id].nome) + ' (×' + b.qty + ')</button>').join('') + (avail.length > 14 ? '<span class="muted" style="font-size:12px">+' + (avail.length - 14) + ' altri (usa il filtro sopra)</span>' : '') + '</div>'
        : '<div class="muted" style="font-size:12px">' + (q ? 'Nessuna corrispondenza.' : 'Nessun oggetto disponibile in scorta per questo slot.') + '</div>') +
    '</div>';
  }).join('') + '</div>';
  }

  openModal((isPg ? 'Modifica PG' : 'Modifica ' + target.nome.split(',')[0]) + ' — 15 Slot & Piercing', tabsHtml + summaryHtml + (equipTab === 'piercing' ? '' : setsBarHtml) + cardsHtml);
  if ($('btn-go-pierce-studio')) $('btn-go-pierce-studio').onclick = () => openPiercingStudioModal(targetType, targetId);
  $('modal-body').querySelectorAll('[data-toggle-link]').forEach(b => b.onclick = () => {
    const lid = b.dataset.toggleLink;
    const ld = (PIERCINGS.links || []).find(x => x.id === lid);
    if (!ld) return;
    ensurePiercingState(target);
    if (target.piercingLinks.includes(lid)) {
      if (ld.isPadlock && isPg && state.piercingPadlockHolder) { toast('🔒 Serve la chiave o il Fabbro Clandestino!'); return; }
      target.piercingLinks = target.piercingLinks.filter(x => x !== lid);
      toast('Scollegato: ' + ld.nome);
      autoSave(); renderHud(); openEquipModal(targetType, targetId);
    } else {
      const chk = canApplyPiercingLink(ld, target);
      if (!chk.ok) { toast(chk.reason); return; }
      if (ld.isPadlock && isPg) {
        openKeyholderChoiceModal(ld, (kh) => {
          target.piercingLinks.push(lid);
          state.piercingPadlockHolder = kh;
          sfx('equip'); toast('🔒 Applicato ' + ld.nome + '!');
          autoSave(); renderHud(); openEquipModal(targetType, targetId);
        });
        return;
      }
      target.piercingLinks.push(lid);
      sfx('equip'); toast('⛓ Collegato: ' + ld.nome);
      autoSave(); renderHud(); openEquipModal(targetType, targetId);
    }
  });

  if ($('btn-back-prig')) $('btn-back-prig').onclick = () => openPrisonersModal();
  if ($('eq-search-in')) $('eq-search-in').onchange = (e) => openEquipModal(targetType, targetId, e.target.value);
  $('modal-body').querySelectorAll('[data-eq-tab]').forEach(b => b.onclick = () => { equipTab = b.dataset.eqTab; openEquipModal(targetType, targetId); });
  $('modal-body').querySelectorAll('[data-ask-help]').forEach(b => { b.onclick = () => openAskHelpModal(b.dataset.askHelp); });

  // One-Tap Equip Complete Set!
  $('modal-body').querySelectorAll('[data-wear-toyset]').forEach(b => b.onclick = () => {
    if (isPg && areHandsBound()) { toast('⛓ Hai le mani bloccate! Fatti prima liberare.'); return; }
    const td = TOY_SET_DEFS.find(x => x.id === b.dataset.wearToyset);
    if (!td) return;
    let equippedN = 0;
    for (const pid of td.pieces) {
      const it = CAT_MAP[pid];
      if (!it) continue;
      if (target.equip[it.slot] === pid) { equippedN++; continue; }
      if (isPg && it.slot === 'castita' && state.chastityKeyHolder) continue;
      if (availEquipQty(pid) > 0 && takeEquipItem(pid, 1)) {
        if (target.equip[it.slot]) returnUnequipItem(target.equip[it.slot], isPg);
        target.equip[it.slot] = pid;
        equippedN++;
      }
    }
    sfx('equip');
    toast('🔥 Applicato ' + td.nome + ' (' + equippedN + ' pezzi)!');
    autoSave(); renderHud(); openEquipModal(targetType, targetId);
  });

  $('modal-body').querySelectorAll('[data-wear-set]').forEach(b => b.onclick = () => {
    if (isPg && areHandsBound()) { toast('⛓ Hai le mani bloccate! Fatti prima liberare.'); return; }
    if (isPg && isClothesLockedBySera()) { toast('✦ Sigillo di Nudità di Sera attivo!'); return; }
    const sd = SET_DEFS.find(x => x.id === b.dataset.wearSet);
    if (!sd) return;
    let equippedN = 0;
    for (const pid of sd.pieces) {
      const it = CAT_MAP[pid];
      if (!it) continue;
      if (target.equip[it.slot] === pid) { equippedN++; continue; }
      if (isPg && it.slot === 'castita' && state.chastityKeyHolder) continue;
      if (availEquipQty(pid) > 0 && takeEquipItem(pid, 1)) {
        if (target.equip[it.slot]) returnUnequipItem(target.equip[it.slot], isPg);
        target.equip[it.slot] = pid;
        equippedN++;
      }
    }
    sfx('equip');
    toast('✦ Indossato ' + sd.nome + ' (' + equippedN + ' pezzi)!');
    autoSave(); renderHud(); openEquipModal(targetType, targetId);
  });

  $('modal-body').querySelectorAll('[data-uneq]').forEach(b => {
    b.onclick = () => {
      const sl = b.dataset.uneq;
      const old = target.equip[sl];
      if (old) {
        returnUnequipItem(old, isPg);
        if (isPg && state.damagedEquip && state.damagedEquip[sl]) {
          delete state.damagedEquip[sl];
          state.damagedWardrobe[old] = (state.damagedWardrobe[old] || 0) + 1;
        }
        target.equip[sl] = null;
      }
      autoSave(); renderHud(); openEquipModal(targetType, targetId);
    };
  });
  $('modal-body').querySelectorAll('[data-eq-id]').forEach(b => {
    b.onclick = () => {
      const sl = b.dataset.eqSlot, id = b.dataset.eqId;
      if (isPg && ['torace', 'gambe', 'intimo'].includes(sl) && isClothesLockedBySera()) {
        toast('✦ Sigillo di Nudità di Sera attivo: ' + state.sera.clothesLock.desc);
        return;
      }
      if (isPg && areHandsBound()) {
        toast('⛓ Hai le mani bloccate! Non puoi cambiare equipaggiamento da solo.');
        return;
      }
      const itemToEq = CAT_MAP[id];
      if (!isItemCompatible(itemToEq, target)) { toast('Incompatibile con l\'anatomia di ' + target.nome + '!'); return; }
      const pChk = canEquipItemWithPiercings(itemToEq, target);
      if (!pChk.ok) { toast('💎 ' + pChk.reason); return; }
      if (isPg && sl === 'castita') {
        openKeyholderChoiceModal(itemToEq, (kh) => {
          if (!takeEquipItem(id, 1)) return;
          if (target.equip[sl]) returnUnequipItem(target.equip[sl], isPg);
          target.equip[sl] = id;
          state.chastityKeyHolder = kh;
          state.chastityDays = 0;
          state.chastityLastDay = currentDayNumber();
          sfx('equip'); toast('🔒 Chiuso in ' + itemToEq.nome + (kh ? ' (Chiave: ' + keyholderDisplayName(kh) + ')' : ''));
          autoSave(); renderHud(); openEquipModal(targetType, targetId);
        });
        return;
      }
      if (!takeEquipItem(id, 1)) return;
      if (target.equip[sl]) returnUnequipItem(target.equip[sl], isPg);
      target.equip[sl] = id;
      sfx('equip'); toast('Equipaggiato: ' + itemToEq.nome);
      autoSave(); renderHud(); openEquipModal(targetType, targetId);
    };
  });
}

function unequipAllToBag(p) {
  if (!p || !p.equip) return 0;
  let count = 0;
  for (const sl of Object.keys(p.equip)) {
    if (p.equip[sl]) { addBag(p.equip[sl], 1); p.equip[sl] = null; count += 1; }
  }
  return count;
}


let currentShopCat = 'Tutti';
let currentShopQuery = '';
let currentShopGender = 'auto';
function openShopModal(shopId, title, catFilter, queryStr) {
  if (typeof catFilter === 'string') currentShopCat = catFilter;
  if (typeof queryStr === 'string') currentShopQuery = queryStr;
  const allItems = CATALOG.filter(it => it.shop === shopId);
  const shopClothSets = SET_DEFS.filter(sd => sd.shop === shopId);
  const shopToySets = TOY_SET_DEFS.filter(td => td.shop === shopId);
  const hasAnySets = shopClothSets.length + shopToySets.length > 0;

  const rawCats = Array.from(new Set(allItems.map(i => i.shop_cat || 'Altro')));
  const cats = (hasAnySets ? ['✦ Set Completi', 'Tutti'] : ['Tutti']).concat(rawCats);
  if (!cats.includes(currentShopCat)) currentShopCat = hasAnySets ? '✦ Set Completi' : 'Tutti';
  const q = (currentShopQuery || '').trim().toLowerCase();
  const discPct = Math.round((1 - shopDiscountMult()) * 100);

  const dmgCountShop = getDamagedList().length;
  const gBarHtml = (shopId === 'bottega' || shopId === 'clandestino' || shopId === 'ambulatorio')
    ? '<div class="gender-filter-bar">' +
        [['auto', '✦ Il mio genere'], ['uomo', '♂ Uomo'], ['donna', '♀ Donna'], ['unisex', '⚧ Unisex'], ['all', 'Tutti i generi']].map(([gk, gl]) =>
          '<button type="button" class="chip' + (currentShopGender === gk ? ' active' : '') + '" data-sgender="' + gk + '">' + gl + '</button>'
        ).join('') +
        (shopId === 'bottega' ? '<button type="button" class="btn-sm' + (dmgCountShop > 0 ? ' pink' : '') + '" id="shop-open-tailor">🧵 Sarto (' + dmgCountShop + ' strappati)</button>' : '') +
      '</div>'
    : '';

  const tabsHtml = '<div class="m-tabs">' + cats.map(c =>
    '<button type="button" class="m-tab' + (currentShopCat === c ? ' active' : '') + '" data-scat="' + esc(c) + '">' + esc(c) + '</button>'
  ).join('') + '</div>';

  const searchRow = '<div class="shop-search-row"><input type="text" id="shop-search-in" class="shop-search-in" placeholder="Cerca tra ' + allItems.length + ' articoli o set (es. leather, femboy, hucow, militare)..." value="' + esc(currentShopQuery) + '"></div>';
  const wUsedS = wardrobeUsedCount(), wCapS = wardrobeCapacityInfo().total;
  const topCard = '<div class="m-card"><div class="m-row"><strong>Oro: ' + state.stats.oro + (discPct > 0 ? ' (-' + discPct + '% Timore)' : '') + '</strong><span class="pill-gold">👗 Scorta: ' + wUsedS + '/' + wCapS + ' · 🎒 ' + bagUsedSlots() + '/' + bagCapacityInfo().total + ' sl</span></div>' + (wUsedS === 0 ? '<div class="wardrobe-warn">⚠ 0 Vestiti di scorta in Borsa!</div>' : '') + gBarHtml + searchRow + '</div>';

  let bodyHtml = '';
  if (currentShopCat === '✦ Set Completi') {
    const renderSetCard = (sd, isToy) => {
      if (!isToy && !itemMatchesGenderFilter({ gender_tag: sd.gender_tag || 'unisex', femboy: sd.femboy }, currentShopGender)) return '';
      if (q && !(sd.nome + ' ' + sd.bonusTxt + ' ' + sd.pieces.map(id => CAT_MAP[id] ? CAT_MAP[id].nome : '').join(' ')).toLowerCase().includes(q)) return '';
      const ownedIds = sd.pieces.filter(pid => countOwnedEverywhere(pid) > 0);
      const missingIds = sd.pieces.filter(pid => countOwnedEverywhere(pid) === 0);
      const missingCost = missingIds.reduce((acc, pid) => acc + (CAT_MAP[pid] ? effectivePrice(CAT_MAP[pid].prezzo) : 0), 0);
      const fullOwned = missingIds.length === 0;
      const piecesHtml = sd.pieces.map(pid => {
        const it = CAT_MAP[pid];
        if (!it) return '';
        const own = countOwnedEverywhere(pid) > 0;
        const pr = effectivePrice(it.prezzo);
        return own
          ? '<span class="set-piece-chip is-owned">✓ ' + window.KharvenMedia.thumb('items', it.id, it.nome, 'mini') + esc(it.nome) + ' (' + esc(it.slot) + ')</span>'
          : '<button type="button" class="set-piece-chip can-buy" data-buy="' + pid + '"' + (state.stats.oro < pr ? ' disabled' : '') + '>+ ' + esc(it.nome) + ' · ' + pr + ' Oro</button>';
      }).join('');
      return '<div class="shop-set-card' + (isToy ? ' is-toy-set' : '') + (fullOwned ? ' is-owned-all' : '') + '">' +
        '<div class="m-row"><strong>' + window.KharvenMedia.thumb('sets', sd.id, sd.nome) + (isToy ? '🔥 ' : '✦ ') + esc(sd.nome) + ' ' + (!isToy ? genderTagPill(sd.gender_tag || 'unisex') : '') + '</strong><span class="' + (isToy ? 'toy-set-pill' : 'pill-gold') + '">' + ownedIds.length + '/' + sd.pieces.length + ' pezzi (min ' + sd.minFull + ')</span></div>' +
        '<div class="buff-txt">Bonus Set: ' + esc(sd.bonusTxt) + '</div>' +
        '<div class="chip-row">' + piecesHtml + '</div>' +
        (fullOwned
          ? '<span class="owned-pill" style="align-self:flex-start">✓ Set Completo Posseduto! Indossalo da PG → Set Completi</span>'
          : '<div><button type="button" class="' + (isToy ? 'btn-sm pink' : 'btn-crimson') + '" data-buy-set="' + sd.id + '" data-buy-set-toy="' + (isToy ? '1' : '0') + '"' + (state.stats.oro < missingCost ? ' disabled' : '') + '>Compra ' + missingIds.length + ' pezzi mancanti (' + missingCost + ' Oro)</button></div>') +
      '</div>';
    };

    const clothHtml = shopClothSets.map(sd => renderSetCard(sd, false)).filter(Boolean).join('');
    const toyHtml = shopToySets.map(td => renderSetCard(td, true)).filter(Boolean).join('');
    bodyHtml =
      (clothHtml ? '<div class="m-card"><strong>👗 Set Vestiario Completi in questo negozio (' + shopClothSets.length + ')</strong><div class="muted" style="font-size:12px">Tocca un singolo pezzo o compra tutti i pezzi mancanti in un colpo solo!</div></div>' + clothHtml : '') +
      (toyHtml ? '<div class="m-card"><strong>🔥 Set Giocattoli Completi — Cumulabili coi Vestiti! (' + shopToySets.length + ')</strong><div class="muted" style="font-size:12px">I Set Giocattoli si sommano al tuo Set Vestiario per raddoppiare i bonus!</div></div>' + toyHtml : '');
    if (!bodyHtml) bodyHtml = '<div class="m-card">Nessun set corrisponde alla ricerca.</div>';
  } else {
    const items = allItems.filter(it =>
      (currentShopCat === 'Tutti' || (it.shop_cat || 'Altro') === currentShopCat) &&
      (it.slot === 'arma' || it.slot === 'consumabile' || it.slot === 'attrezzo' || itemMatchesGenderFilter(it, currentShopGender)) &&
      (!q || (it.nome + ' ' + it.desc).toLowerCase().includes(q))
    );
    bodyHtml = items.map(it => {
      const ownedAll = countOwnedEverywhere(it.id);
      const curWornId = (state.equip && it.slot && state.equip[it.slot]) ? state.equip[it.slot] : null;
      const curWorn = curWornId ? CAT_MAP[curWornId] : null;
      const cmpHtml = (it.slot && SLOTS_DEF.some(s => s.key === it.slot))
        ? '<div class="cmp-line">Slot <b>' + esc(it.slot) + '</b> — Indosso ora: ' + (curWorn ? esc(curWorn.nome) + ' (' + esc(curWorn.buff_txt) + ')' : 'Vuoto') + '</div>'
        : '';
      return '<div class="m-card">' +
        '<div class="m-row"><strong>' + window.KharvenMedia.thumb('items', it.id, it.nome) + esc(it.nome) + (it.tab === 'vestiario' || it.tab === 'accessori' ? ' ' + genderTagPill(it.gender_tag || 'unisex') : '') + '</strong><div class="chip-row">' +
          (ownedAll > 0 ? '<span class="owned-pill">✓ Posseduto (×' + ownedAll + ')</span>' : '') +
          '<span class="pill-gold">' + effectivePrice(it.prezzo) + ' Oro</span>' +
        '</div></div>' +
        cmpHtml +
        '<div class="buff-txt">Buff: ' + esc(it.buff_txt) + '</div><div class="debuff-txt">Debuff: ' + esc(it.debuff_txt) + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(it.desc) + '</div>' +
        '<div><button type="button" class="btn-sm" data-buy="' + it.id + '"' + (state.stats.oro < effectivePrice(it.prezzo) ? ' disabled' : '') + '>' + (ownedAll > 0 ? 'Compra un altro (' + effectivePrice(it.prezzo) + ' Oro)' : 'Compra (' + effectivePrice(it.prezzo) + ' Oro)') + '</button></div>' +
      '</div>';
    }).join('');
  }

  const shopNpc = { ambulatorio: 'vespera', bottega: 'bottegaio', clandestino: 'bottegaio', fabbro: 'fabbro', sarto: 'sarto' }[shopId];
  openModal(title, (shopNpc ? window.KharvenMedia.npcCard(shopNpc) : '') + topCard + tabsHtml + bodyHtml);
  if ($('shop-search-in')) $('shop-search-in').onchange = (e) => openShopModal(shopId, title, currentShopCat, e.target.value);
  if ($('shop-open-tailor')) $('shop-open-tailor').onclick = () => openTailorModal(false);
  $('modal-body').querySelectorAll('[data-sgender]').forEach(b => b.onclick = () => {
    currentShopGender = b.dataset.sgender;
    openShopModal(shopId, title, currentShopCat, currentShopQuery);
  });
  $('modal-body').querySelectorAll('[data-scat]').forEach(b => b.onclick = () => openShopModal(shopId, title, b.dataset.scat, currentShopQuery));
  $('modal-body').querySelectorAll('[data-buy-set]').forEach(b => b.onclick = () => {
    const isToy = b.dataset.buySetToy === '1';
    const sd = (isToy ? TOY_SET_DEFS : SET_DEFS).find(x => x.id === b.dataset.buySet);
    if (!sd) return;
    const missingIds = sd.pieces.filter(pid => countOwnedEverywhere(pid) === 0 && CAT_MAP[pid]);
    if (!missingIds.length) return;
    const cost = missingIds.reduce((acc, pid) => acc + effectivePrice(CAT_MAP[pid].prezzo), 0);
    if (state.stats.oro < cost) { toast('Oro insufficiente! Servono ' + cost + ' Oro.'); return; }
    // Check wardrobe & gear bag space; overflow goes safely to Baule del Covo so player is never blocked buying a Set!
    let boughtN = 0, sentBaule = 0;
    state.stats.oro -= cost;
    for (const pid of missingIds) {
      const it = CAT_MAP[pid];
      if (isWardrobeItem(pid)) {
        if (wardrobeUsedCount() < wardrobeCapacityInfo().total) addBag(pid, 1);
        else {
          const ex = state.baule.find(x => x.id === pid);
          if (ex) ex.qty += 1; else state.baule.push({ id: pid, qty: 1 });
          sentBaule++;
        }
      } else {
        const w = itemWeight(pid);
        if (bagUsedSlots() + w <= bagCapacityInfo().total) addBag(pid, 1);
        else {
          const ex = state.baule.find(x => x.id === pid);
          if (ex) ex.qty += 1; else state.baule.push({ id: pid, qty: 1 });
          sentBaule++;
        }
      }
      boughtN++;
    }
    sfx('win');
    toast('✦ Acquistato ' + sd.nome + ' (' + boughtN + ' pezzi' + (sentBaule ? ', ' + sentBaule + ' nel Baule Covo' : '') + ')!');
    autoSave(); renderHud(); openShopModal(shopId, title, currentShopCat, currentShopQuery);
  });
  $('modal-body').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const it = CAT_MAP[b.dataset.buy];
    const price = effectivePrice(it.prezzo);
    if (!it || state.stats.oro < price) return;
    if (it.tent_tier) {
      if ((state.tentTier || 0) >= it.tent_tier) { toast('Possiedi già una Tenda di questo livello o superiore!'); return; }
    } else if (isWardrobeItem(it.id)) {
      if (wardrobeUsedCount() >= wardrobeCapacityInfo().total) {
        toast('Scomparto Vestiti pieno (' + wardrobeUsedCount() + '/' + wardrobeCapacityInfo().total + ')! Deposita vestiti nel Baule del Covo o compra uno Zaino!');
        return;
      }
    } else {
      const w = itemWeight(it.id);
      if (w > 0 && bagUsedSlots() + w > bagCapacityInfo().total) {
        toast('Borsa attrezzi piena (' + bagUsedSlots() + '/' + bagCapacityInfo().total + ')! Deposita nel Baule o usa un Pony in scorta!');
        return;
      }
    }
    state.stats.oro -= price;
    addBag(it.id, 1);
    sfx('equip');
    toast('Acquistato: ' + it.nome);
    autoSave(); renderHud(); openShopModal(shopId, title, currentShopCat, currentShopQuery);
  });
}

// BORSA MODAL (SEPARATE GEAR BAG + DEDICATED 10-20 SPARE CLOTHES WARDROBE COMPARTMENT!)
let bagModalTab = 'oggetti';
function openBagModal(tab) {
  ensureV1State();
  if (tab) bagModalTab = tab;
  if (areHandsBound()) {
    openModal('⛓ Borsa Bloccata', '<div class="seal-banner"><strong>Hai le mani bloccate (' + esc(CAT_MAP[state.equip.polsi].nome) + ')!</strong><br>Non puoi aprire la Borsa né usare oggetti finché non ti fai liberare da **Modifica PG → 🔒 Chiedi Aiuto**!</div>');
    return;
  }
  const cap = bagCapacityInfo();
  const used = bagUsedSlots();
  const pct = clamp((used / Math.max(1, cap.total)) * 100, 0, 100);
  const wCap = wardrobeCapacityInfo();
  const wUsed = wardrobeUsedCount();
  const wPct = clamp((wUsed / Math.max(1, wCap.total)) * 100, 0, 100);

  const tabsHtml = '<div class="m-tabs">' +
    '<button type="button" class="m-tab' + (bagModalTab === 'oggetti' ? ' active' : '') + '" data-btab="oggetti">🎒 Oggetti &amp; Attrezzi (' + used + '/' + cap.total + ' sl)</button>' +
    '<button type="button" class="m-tab' + (bagModalTab === 'vestiti' ? ' active' : '') + '" data-btab="vestiti">👗 Vestiti di Scorta (' + wUsed + '/' + wCap.total + ')</button>' +
  '</div>';

  const header = bagModalTab === 'oggetti'
    ? '<div class="m-card cap-bar-wrap">' +
        '<div class="m-row"><strong>Scomparto Oggetti: ' + used + ' / ' + cap.total + ' slot</strong>' +
        (state.hub === 'covo_sotterraneo' ? '<button type="button" class="btn-sm" id="bag-open-baule">📦 Baule Covo (' + state.baule.reduce((a, x) => a + x.qty, 0) + ')</button>' : '<span class="pill-gold">Soma Pony: +' + cap.ponyBonus + '</span>') +
        '</div>' +
        '<div class="cap-bar-track"><div class="cap-bar-fill' + (pct >= 90 ? ' full' : '') + '" style="width:' + pct + '%"></div></div>' +
        '<div class="muted" style="font-size:12px">' + esc(cap.source) + (cap.ponyBonus ? ' + Soma Pony Attiva (+' + cap.ponyBonus + ' sl)' : ' · Porta un Pony in scorta con Finimenti + Bisacce per +16/+30 slot') + (state.tentTier ? ' · ⛺ Tenda Tier ' + state.tentTier + ' (Permanente)' : '') + '</div>' +
      '</div>'
    : '<div class="m-card cap-bar-wrap">' +
        '<div class="m-row"><strong>👗 Scomparto Vestiti di Scorta: ' + wUsed + ' / ' + wCap.total + ' capi</strong>' +
        (state.hub === 'covo_sotterraneo' ? '<button type="button" class="btn-sm" id="bag-open-baule">📦 Baule Covo</button>' : '<button type="button" class="btn-sm ok" id="bag-go-eq">✦ Indossa da PG</button>') +
        '</div>' +
        '<div class="cap-bar-track"><div class="cap-bar-fill' + (wPct >= 90 ? ' full' : '') + '" style="width:' + wPct + '%"></div></div>' +
        '<div class="muted" style="font-size:12px">Scomparto dedicato solo al vestiario (' + esc(wCap.source) + ' — non occupa spazio agli attrezzi!).</div>' +
        (wUsed === 0 ? '<div class="wardrobe-warn">⚠ ATTENZIONE: 0 vestiti di scorta! Se un nemico ti strappa gli abiti in lotta resti nudo!</div>' : '') +
      '</div>';

  const list = bagModalTab === 'vestiti' ? (state.wardrobe || []) : state.bag;
  const itemsHtml = list.length ? list.map(b => {
    const it = CAT_MAP[b.id];
    if (!it) return '';
    const dmgN = (bagModalTab === 'vestiti' && state.damagedWardrobe && state.damagedWardrobe[b.id]) || 0;
    return '<div class="m-card"><div class="m-row"><strong>' + window.KharvenMedia.thumb('items', it.id, it.nome) + esc(it.nome) + ' ×' + b.qty + (dmgN > 0 ? ' <span class="dmg-pill">⚠ ' + dmgN + ' Strappat' + (dmgN > 1 ? 'i' : 'o') + '</span>' : '') + '</strong><span class="pill-muted" style="display:inline-flex">' + esc(it.slot) + (bagModalTab === 'vestiti' ? ' · 1 capo' : ' · ' + itemWeight(it.id) + ' sl') + '</span></div>' +
      '<div class="buff-txt">' + esc(it.buff_txt) + '</div><div class="muted" style="font-size:12px">' + esc(it.desc) + '</div>' +
      (it.slot === 'consumabile' ? '<div><button type="button" class="btn-sm ok" data-use-b="' + it.id + '">Usa ora</button></div>' : '') +
      (it.slot === 'arma' ? '<div><button type="button" class="btn-sm ok" data-wear-now="' + it.id + '">⚔ Impugna Arma</button></div>' : '') +
      (bagModalTab === 'vestiti' ? '<div><button type="button" class="btn-sm ok" data-wear-now="' + it.id + '">Indossa ora</button></div>' : '') +
    '</div>';
  }).join('') : '<div class="m-card">' + (bagModalTab === 'vestiti' ? 'Nessun vestito di scorta. Comprane di ricambio alla Bottega!' : 'La tua Borsa attrezzi è vuota.') + '</div>';

  openModal('🎒 Borsa & Vestiti di Scorta', tabsHtml + header + itemsHtml);
  $('modal-body').querySelectorAll('[data-btab]').forEach(b => b.onclick = () => openBagModal(b.dataset.btab));
  if ($('bag-open-baule')) $('bag-open-baule').onclick = () => openBauleModal();
  if ($('bag-go-eq')) $('bag-go-eq').onclick = () => { equipTab = 'vestiario'; openEquipModal('pg', null); };
  $('modal-body').querySelectorAll('[data-wear-now]').forEach(b => b.onclick = () => {
    const id = b.dataset.wearNow;
    const it = CAT_MAP[id];
    if (!it) return;
    if (['torace', 'gambe', 'intimo'].includes(it.slot) && isClothesLockedBySera()) {
      toast('✦ Sigillo di Nudità di Sera attivo: ' + state.sera.clothesLock.desc); return;
    }
    if (!removeBag(id, 1)) return;
    ensureDamageState();
    if (state.equip[it.slot]) {
      const oldId = state.equip[it.slot];
      addBag(oldId, 1);
      if (state.damagedEquip[it.slot]) {
        delete state.damagedEquip[it.slot];
        state.damagedWardrobe[oldId] = (state.damagedWardrobe[oldId] || 0) + 1;
      }
    }
    state.equip[it.slot] = id;
    if (state.damagedWardrobe[id] > 0 && wardrobeQty(id) < state.damagedWardrobe[id]) {
      state.damagedWardrobe[id] -= 1;
      if (state.damagedWardrobe[id] <= 0) delete state.damagedWardrobe[id];
      state.damagedEquip[it.slot] = true;
    }
    sfx('equip'); toast((it.slot === 'arma' ? 'Impugnata: ' : 'Indossato: ') + it.nome);
    autoSave(); renderHud(); openBagModal(it.slot === 'arma' ? 'oggetti' : 'vestiti');
  });
  $('modal-body').querySelectorAll('[data-use-b]').forEach(b => b.onclick = () => {
    const id = b.dataset.useB;
    if (id === 'pozione_cura' && removeBag(id, 1)) { state.stats.hp = clamp(state.stats.hp + 60, 1, state.stats.hp_max); toast('+60 HP!'); }
    else if (id === 'razioni_viaggio' && removeBag(id, 1)) { state.survival.sazieta = 100; state.stats.hp = clamp(state.stats.hp + 20, 1, state.stats.hp_max); state.stats.ene = clamp((state.stats.ene || 0) + 10, 0, 100); toast('Razione mangiata (+20 HP, +10% ENE)!'); }
    else if (id === 'otre_sapone' && removeBag(id, 1)) { state.survival.igiene = 100; toast('Igiene 100%!'); }
    else if (id === 'olio_caldo' && removeBag(id, 1)) { state.stats.libido = clamp(state.stats.libido + 25, 0, state.stats.libido_max); toast('+25 Voglia!'); }
    else if (id === 'lubrificante_alchemico') { toast('Usa l\'Olio Lubrificante durante gli addestramenti nel Covo (vale 6 turni)!'); return; }
    autoSave(); renderHud(); openBagModal('oggetti');
  });
}


// MAPPA MODAL (REAL EXPEDITIONS + UNLOCKABLE FAST TRAVEL ONLY FOR CLEARED ZONES!)
function openMapModal() {
  ensureV1State();
  const blockedReason = state.combat ? 'Sei nel mezzo di un combattimento!'
    : state.returnJourney ? 'Stai rientrando a piedi: impossibile usare il viaggio rapido!'
    : state.activeEncounter ? 'Devi prima risolvere l\'incontro in corso!'
    : state.activeNode ? 'Sei nel mezzo di una spedizione narrativa: usa i sentieri della storia!'
    : state.escorting ? 'Hai una prigioniera al guinzaglio: portala a piedi fino in Piazza!'
    : areHandsBound() ? 'Hai le mani bloccate: fatti prima liberare!'
    : isClothesLockedBySera() ? 'Sigillo di Nudità di Sera attivo: devi spostarti a piedi!'
    : null;

  const clearedFlagByHub = {
    magazzino_sale: 'magazzino_ripulito',
    bagni_cenere: 'bagni_ripuliti',
    ponte_chiuse: 'ponte_liberato',
    darsena_mastini: 'capitolo_1_completato'
  };

  const hubs = Object.values(STORY.hubs).filter(h => !(h.id === 'stanza_ottavia' && hasFlag('covo_sbloccato')));
  const header = blockedReason
    ? '<div class="seal-banner"><strong>🔒 Viaggio Rapido Bloccato:</strong> ' + esc(blockedReason) + '</div>'
    : '<div class="m-card"><div class="muted" style="font-size:12px">I teletrasporti funzionano solo per i quartieri base e per le spedizioni già completate/ripulite:</div></div>';

  const html = header + hubs.map(h => {
    const disc = state.discoveredHubs.includes(h.id);
    const cur = state.hub === h.id;
    const reqCleared = clearedFlagByHub[h.id];
    const fastUnlocked = !reqCleared || hasFlag(reqCleared);
    const canGo = disc && !cur && !blockedReason && fastUnlocked;
    return '<div class="m-card"><div class="m-row"><strong>' + esc(disc ? h.nome : '??? (Non scoperta)') + '</strong>' +
      (cur ? '<span class="pill-gold">Sei qui</span>'
        : (canGo ? '<button type="button" class="btn-sm" data-go-hub="' + h.id + '">Viaggio Rapido →</button>'
          : '<span class="muted" style="font-size:12px">' + (!disc ? 'Non scoperta' : !fastUnlocked ? 'Completa prima la spedizione!' : 'Bloccato') + '</span>')) +
    '</div><div class="muted" style="font-size:12px">' + esc(disc ? h.zona + ' — ' + h.sottotitolo : 'Avvia la spedizione dalla Piazza per raggiungerla.') + '</div></div>';
  }).join('');
  openModal('🗺 Mappa & Teletrasporti di Kharven', html);
  $('modal-body').querySelectorAll('[data-go-hub]').forEach(b => b.onclick = () => { closeModal(); travelTo(b.dataset.goHub); });
}

// COLLEZIONABILI MODAL
function openCollectiblesModal(tab) {
  const t = tab || 'galleria';
  const c = loadColl();
  const tabs = '<div class="m-tabs">' +
    [['galleria', 'Galleria (' + c.galleria.length + '/' + STORY.collezionabili.galleria.length + ')'],
     ['bestiario', 'Bestiario (' + Object.keys(c.bestiario).length + '/' + Object.keys(STORY.scontri).length + ')'],
     ['trofei', 'Trofei (' + c.trofei.length + '/' + STORY.collezionabili.trofei.length + ')'],
     ['reliquie', 'Reliquie (' + c.reliquie.length + '/' + STORY.collezionabili.reliquie.length + ')']].map(([k, l]) =>
      '<button type="button" class="m-tab' + (t === k ? ' active' : '') + '" data-ctab="' + k + '">' + l + '</button>'
    ).join('') + '</div>';

  const makeCollImg = (folder, baseName, fallbackHtml, altTxt) => {
    if (window.KharvenMedia) return window.KharvenMedia.collImg(folder, baseName, fallbackHtml, altTxt);
    return fallbackHtml || '';
  };

  let cards = '';
  if (t === 'galleria') {
    cards = STORY.collezionabili.galleria.map(g => {
      const unl = c.galleria.includes(g.id);
      const title = g.titolo || g.nome || g.id;
      const base = (g.file || (g.id + '.jpg')).replace(/\.(webp|jpg|jpeg|png)$/i, '');
      return '<div class="coll-card' + (unl ? ' unl' : '') + '"><div class="coll-img">' +
        (unl ? makeCollImg('gallery', base, 'Sbloccata!<br>assets/gallery/' + base, title) : '🔒 Bloccata') +
        '</div><div class="coll-info"><b>' + esc(unl ? title : '???') + '</b><div class="muted">' + esc(unl ? g.desc : 'Sblocca giocando.') + '</div></div></div>';
    }).join('');
  } else if (t === 'bestiario') {
    cards = Object.values(STORY.scontri).map(s => {
      const k = c.bestiario[s.id] || 0;
      return '<div class="coll-card' + (k ? ' unl' : '') + '"><div class="coll-img">' +
        (k ? makeCollImg('bestiary', s.id, 'Sconfitto ×' + k, s.nome) : '🔒 Non incontrato') +
        '</div><div class="coll-info"><b>' + esc(k ? s.nome : '???') + '</b></div></div>';
    }).join('');
  } else if (t === 'trofei') {
    cards = STORY.collezionabili.trofei.map(tr => {
      const unl = c.trofei.includes(tr.id);
      const title = tr.titolo || tr.nome || tr.id;
      const base = (tr.file || (tr.id + '.jpg')).replace(/\.(webp|jpg|jpeg|png)$/i, '');
      return '<div class="coll-card' + (unl ? ' unl' : '') + '"><div class="coll-img">' +
        (unl ? makeCollImg('trophies', base, '🏆 Sbloccato', title) : '🔒 Bloccato') +
        '</div><div class="coll-info"><b>' + esc(unl ? title : '???') + '</b><div class="muted">' + esc(tr.desc) + '</div></div></div>';
    }).join('');
  } else {
    cards = STORY.collezionabili.reliquie.map(r => {
      const unl = c.reliquie.includes(r.id);
      const title = r.titolo || r.nome || r.id;
      const base = (r.file || (r.id + '.jpg')).replace(/\.(webp|jpg|jpeg|png)$/i, '');
      return '<div class="coll-card' + (unl ? ' unl' : '') + '"><div class="coll-img">' +
        (unl ? makeCollImg('relics', base, '✦ Trovata', title) : '🔒 Nascosta') +
        '</div><div class="coll-info"><b>' + esc(unl ? title : '???') + '</b><div class="muted">' + esc(unl ? r.desc : 'Esplora Kharven.') + '</div></div></div>';
    }).join('');
  }
  openModal('Collezionabili & Galleria', tabs + '<div class="coll-grid">' + cards + '</div>');
  $('modal-body').querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => openCollectiblesModal(b.dataset.ctab));
}


// ---------------- CLASS DETAIL PREVIEW (4 VOLONTA') ----------------
function updatePgPreview() {
  const img = $('pg-preview-img'), fb = $('pg-preview-fallback'), lbl = $('pg-preview-lbl');
  if (!img) return;
  const g = formGenere || 'uomo', c = formCls || '';
  if (lbl) lbl.textContent = g + (c ? ' · ' + c : '');
  if (!window.KharvenMedia) return;
  window.KharvenMedia.resolveAny(['assets/pg/' + g + '_' + c, 'assets/pg/' + g]).then(u => {
    if (u) { img.src = u; img.hidden = false; if (fb) fb.hidden = true; }
    else { img.hidden = true; if (fb) fb.hidden = false; }
  });
}
function renderClassDetails() {
  const box = $('cls-detail-box');
  if (!box) return;
  const c = getClassDisplayInfo(formCls, formGenere, $('in-allow-femboy') ? $('in-allow-femboy').checked : true);
  box.innerHTML =
    '<strong>' + esc(c.nome) + '</strong>' +
    '<div>' + esc(c.desc) + '</div>' +
    '<div class="cls-stat-pills">' +
      '<span>HP ' + c.hp + '</span><span>MP ' + c.mp + '</span><span>ATK ' + c.atk + '</span><span>DEF ' + c.def + '</span>' +
      '<span>MAG ' + c.mag + '</span><span>RES ' + c.res + '</span><span>SPD ' + c.spd + '</span><span style="color:#f472b6">EP ' + c.ep + '</span>' +
    '</div>';
  updatePgPreview();
}

// ---------------- CONTEXTUAL ? GUIDE ----------------
function openGuideModal() {
  const tips = [];
  if (!hasFlag('baule_st3_aperto')) tips.push('1. Apri il **Baule dei Vestiti** nella Stanza 3 e indossa gli abiti da **Modifica PG** (+DEF e +SPD gratis!).');
  if (!state.sera.sveglia) tips.push('2. Tocca il **Marchio Spezzato** nella Stanza 3 per risvegliare **Sera (Demone del Marchio)**: ti dà +EP passivo e 3 abilità attive in lotta!');
  if (!hasFlag('rissa_taverna_vinta')) tips.push('3. Scendi in Taverna da Ottavia, fai un **Turno in Sala** (+20 Oro, +15 XP) e poi affronta i **Due Strozzini** (scontro introduttivo Lv.1).');
  if (state.stats.lv < 2) tips.push('4. Se gli scontri ti sembrano duri, vai in **Piazza dei Canali → Bacheca delle Taglie** e avvia la **Taglia Lv.1 (Covile dei Ratti)** per salire a Lv.2 e comprare una **Corazza Leggera** o **Fiale di Sangue Dolce** alla Bottega.');
  if (!hasFlag('magazzino_ripulito')) tips.push('5. Quando sei al Lv.2 (o con pozioni), ripulisci il **Magazzino del Sale (Rossa)** per saldare il debito con Ottavia e sbloccare il **Covo Sotterraneo**!');
  else if (!hasFlag('capitolo_1_completato')) tips.push('6. Il Covo è tuo! Esplora **Bagni di Cenere** e **Ponte delle Chiuse**, consacra una **Sottomessa** (80% Obbedienza) per avere il suo supporto in lotta, poi sfida **Marrok sulla Darsena dei Mastini**!');
  else tips.push('★ Hai completato il Capitolo 1 e conquistato il **Primo Sigillo d\'Ossidiana**! Ora puoi potenziare i Covi, comprare tutto il catalogo, esplorare il Mercato Notturno degli Schiavi e completare i Collezionabili.');

  openModal('? Guida & Indizi Tattici',
    '<div class="m-card"><strong>Cosa fare adesso (Lv.' + state.stats.lv + ' · ' + formatClock() + ')</strong><div class="scene-desc" style="font-size:15px">' + tips.map(t => '• ' + fmtText(t)).join('<br><br>') + '</div></div>' +
    '<div class="m-card"><strong>Trucchi Rapidi di Sopravvivenza</strong><div class="muted" style="font-size:12px">• In lotta usa **Strappa &amp; Slaccia Abiti** prima delle mosse erotiche (+145% danni Voglia su nemici Esposti).<br>• Clicca su **LIB** in alto per il minigioco di Masturbazione.<br>• Clicca sulla **barra di Sera** per vedere il suo Mood e avviare i suoi minigiochi.</div></div>');
}

// ---------------- CLICKABLE TOPBAR STATS ----------------
function openStatModal(key) {
  const s = state.stats;
  const eqM = calcEquipMods(state.equip);
  const info = {
    hp: { t: 'HP — Salute (' + s.hp + '/' + s.hp_max + ')', d: 'La tua resistenza fisica. Se arriva a 0 perdi lo scontro e i nemici possono lasciarti vincoli addosso. Riposa gratis nella Stanza 3, nel Covo o in Tenda.' },
    mp: { t: 'MP — Mana (' + s.mp + '/' + s.mp_max + ')', d: 'Energia del Marchio Spezzato usata per incantesimi, prese BDSM e mosse speciali. Recuperi +12 MP usando Guardia in combattimento.' },
    lib: { t: 'LIB — Voglia (' + s.libido + '/' + s.libido_max + ')', d: 'Stato attuale: **' + vogliaTier(s.libido, s.libido_max).label + '**.\n• 40–74% Acceso: +25% EP, -15% DEF.\n• 75–99% Sul Filo: +45% EP, -30% DEF, rischio esitazione.\n• 100% Al Culmine: se non sei in Guardia perdi contro le mosse erotiche nemiche!' },
    ep: { t: 'EP — Erotic Power (' + effStat('ep') + ')', d: 'Base ' + s.ep + ' + Equipaggiamento ' + eqM.ep + (state.sera.sveglia ? ' + Sera' : '') + ' + Covo ' + (currentCovoTier().ep_bonus || 0) + '. Potenzia tutte le mosse Erotiche e BDSM.' },
    ds: { t: 'D/S — Bilancia Dom / Sub (' + (s.dom_sub > 0 ? '+' : '') + s.dom_sub + ')', d: 'Valori positivi (+) indicano Dominanza; valori negativi (-) indicano Sottomissione. Influenza i dialoghi, le reazioni di Sera e i minigiochi.' },
    ene: { t: 'ENE — Sonno & Fatica (' + (s.ene || 0) + '%)', d: 'Stato attuale: **' + energyTier(s.ene).label + '**.\n• 60–100% Fresco: piena efficacia in lotta, lavoro e addestramento.\n• 30–59% Stanco: -15% ATK/SPD e test di fuga.\n• 10–29% Esausto: -30% ATK/SPD — **bloccati nuovi addestramenti e turni da Ottavia** finché non dormi.\n• 0% Collasso: rischi di svenire nei vicoli e venire derubato o spogliato!\n\nRecuperi dormendo nel **Covo**, nella **Tenda da Viaggio** o con 1 **Caffè Nero** al giorno da Ottavia.' },
    oro: { t: 'ORO — Monete di Kharven (' + s.oro + ')', d: 'Valuta dei Bassifondi. Guadagnala lavorando in Taverna, con la Bacheca delle Taglie, le Sottomesse nel Covo o il Mercato Notturno degli Schiavi.' }
  }[key];
  if (!info) return;

  let extra = '';
  if (key === 'ds') {
    const curSt = currentStance();
    const areas = (SUB_MOVES && SUB_MOVES.areas) ? SUB_MOVES.areas : {};
    const totUnlocked = (state.subMovesUnlocked || []).length;
    const totMoves = (SUB_MOVES && SUB_MOVES.moves) ? SUB_MOVES.moves.length : 50;
    const barsHtml = Object.entries(areas).map(([ak, av]) => {
      const xp = (state.pgSubTrain && state.pgSubTrain[ak]) || 0;
      const lv = clamp(Math.floor(xp / 100), 0, 10);
      const pct = lv >= 10 ? 100 : (xp % 100);
      return '<div class="sub-train-box">' +
        '<div class="m-row"><strong>' + av.ico + ' ' + esc(av.nome) + '</strong><span class="pill-gold">Lv.' + lv + '/10</span></div>' +
        '<div class="s-bar"><i class="b-lib" style="width:' + pct + '%"></i></div>' +
        '<div class="muted" style="font-size:12px">' + esc(av.desc) + '</div>' +
      '</div>';
    }).join('');
    extra =
      '<div class="m-card">' +
        '<div class="m-row"><strong>Stance Attuale (Dinamica su D/S)</strong><span class="stance-pill is-' + curSt + '">' + stanceLabel(curSt) + '</span></div>' +
        '<div class="muted" style="font-size:12px">' +
          '• <b>D/S ≥ +10 (DOM):</b> curva classica — Lucido difende, 100% Libido = rischio sconfitta.<br>' +
          '• <b>-9..+9 (SWITCH):</b> stile bilanciato libero di oscillare.<br>' +
          '• <b>D/S ≤ -10 (SUB):</b> <b>Curva Inversa!</b> Freddo (0–25%) sei fragile (+30% danni), in <b>Subspace (66–99%)</b> hai +55% EP, -30% danni e rigeneri HP/MP; al <b>100% non perdi mai</b> ma gestisci Edging/Controllo Orgasmo!' +
        '</div>' +
      '</div>' +
      '<div class="m-card">' +
        '<div class="m-row"><strong>👑 6 Barre Maestria DOM del Protagonista</strong><span class="pill-gold">Mosse Dom: ' + (state.domMovesUnlocked || []).length + ' / ' + ((DOM_MOVES && DOM_MOVES.moves) ? DOM_MOVES.moves.length : 48) + '</span></div>' +
        '<div class="sub-train-grid">' + Object.entries((DOM_MOVES && DOM_MOVES.areas) ? DOM_MOVES.areas : {}).map(([ak, av]) => {
          const xp = (state.pgDomTrain && state.pgDomTrain[ak]) || 0;
          const lv = clamp(Math.floor(xp / 100), 0, 10);
          const pct = lv >= 10 ? 100 : (xp % 100);
          return '<div class="sub-train-box">' +
            '<div class="m-row"><strong>' + av.ico + ' ' + esc(av.nome) + '</strong><span class="pill-gold">Lv.' + lv + '/10</span></div>' +
            '<div class="s-bar"><i class="b-hp dom-bar-fill" style="width:' + pct + '%"></i></div>' +
            '<div class="muted" style="font-size:12px">' + esc(av.desc) + '</div>' +
          '</div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="m-card">' +
        '<div class="m-row"><strong>🔥 6 Barre Allenamento SUB del Protagonista</strong><span class="pill-gold">Mosse Sub: ' + totUnlocked + ' / ' + totMoves + '</span></div>' +
        '<div class="sub-train-grid">' + barsHtml + '</div>' +
      '</div>';
  }
  if (key === 'lib') {
    const blockedCast = !!state.equip.castita;
    extra = '<div class="m-card"><strong>Sfoga la Voglia</strong>' +
      (blockedCast
        ? '<div class="debuff-txt">Sei chiuso in **' + esc(CAT_MAP[state.equip.castita].nome) + '**: impossibile masturbarsi finché non recuperi la chiave!</div>'
        : '<button type="button" class="btn-crimson" id="btn-start-masturb">🔥 Masturbati (Minigioco a Fasi per azzerare Libido)</button>') +
    '</div>';
  }
  openModal(info.t, '<div class="m-card"><div class="scene-desc" style="font-size:15px">' + fmtText(info.d) + '</div></div>' + extra);
  if ($('btn-start-masturb')) $('btn-start-masturb').onclick = () => startMasturbationMinigame();
}

// ---------------- MASTURBATION MINIGAME (3-4 PHASES + RANDOM SERA EDGING -> CHASTITY) ----------------
let mgState = null;
function startMasturbationMinigame() {
  if (state.combat) { toast('Non puoi farlo durante uno scontro!'); return; }
  if (areHandsBound()) { toast('Hai le mani legate! Chiedi aiuto da Modifica PG prima.'); return; }
  setMusic('intimate');
  mgState = {
    step: 1,
    maxSteps: 4,
    ecc: Math.max(25, Math.round(state.stats.libido * 0.6)),
    ctrl: 70,
    seraHere: false,
    seraMode: null, // 'help' | 'edge'
    log: ['Trovi un angolo appartato e slacci gli abiti: il respiro è già pesante e il sangue pulsa forte tra le gambe. Gestisci Eccitazione e Controllo per arrivare al culmine!']
  };
  renderMasturbationStep();
}

function renderMasturbationStep() {
  const mg = mgState;
  const isFemale = state.genere === 'donna';
  const bars = '<div class="mg-bars">' +
    '<div class="mg-bar-box"><span>Eccitazione: <b>' + mg.ecc + '%</b></span><div class="s-bar"><i class="b-lib" style="width:' + mg.ecc + '%"></i></div></div>' +
    '<div class="mg-bar-box"><span>Controllo: <b>' + mg.ctrl + '%</b></span><div class="s-bar"><i class="b-mp" style="width:' + mg.ctrl + '%"></i></div></div>' +
  '</div>';
  const logHtml = '<div class="med-dossier">' + mg.log.map(p => '<p>' + fmtText(p) + '</p>').join('') + '</div>';

  let btns = '';
  if (mg.ecc >= 100) {
    btns = '<button type="button" class="btn-crimson w-full" id="mg-cum">💦 Lasciati andare e Vieni! (Azzera Libido)</button>';
  } else if (mg.seraMode === 'edge' && mg.ctrl <= 0) {
    btns = '<button type="button" class="btn-sm danger w-full" id="mg-chastity">🔒 Hai ceduto all\'Edging di Sera…</button>';
  } else if (mg.seraMode === 'edge') {
    btns = '<div class="m-card"><strong>✦ Sera ti sta facendo Edging Forzato! (Fase ' + mg.step + '/' + mg.maxSteps + ')</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-mg="resist">Resisti al suo tocco (+Controllo, +Eccitazione)</button>' +
      '<button type="button" class="btn-sm pink" data-mg="beg">Implorala di farti venire (-Controllo, +30% Eccitazione)</button>' +
      '<button type="button" class="btn-sm" data-mg="grab">Afferra le sue ali e spingi sul ritmo (Test Dom)</button>' +
    '</div></div>';
  } else {
    btns = '<div class="m-card"><strong>Fase ' + mg.step + ' / ' + mg.maxSteps + ' — Scegli il Ritmo</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-mg="fast">' + (isFemale ? 'Dita veloci sul clitoride (+32% Ecc, -15% Ctrl)' : 'Mano veloce sul cazzo (+32% Ecc, -15% Ctrl)') + '</button>' +
      '<button type="button" class="btn-sm pink" data-mg="deep">' + (isFemale ? 'Penetrazione profonda con le dita (+26% Ecc, +5% Ctrl)' : 'Accarezza palle e glande (+24% Ecc, +10% Ctrl)') + '</button>' +
      '<button type="button" class="btn-sm" data-mg="slow">Respira e rallenta (+12% Ecc, +22% Ctrl)</button>' +
    '</div></div>';
  }

  openModal('🔥 Minigioco Voglia — Fase ' + mg.step, bars + logHtml + btns);

  if ($('mg-cum')) $('mg-cum').onclick = () => {
    state.stats.libido = 0;
    state.survival.igiene = Math.max(0, state.survival.igiene - 10);
    advanceMinutes(20);
    sfx('win');
    setMusic('hub');
    closeModal();
    setEvent('Voglia Sfogata', 'Un orgasmo lungo e caldo ti svuota di tutta la tensione accumulata' + (mg.seraHere ? ' sotto lo sguardo divertito di **Sera**, che si lecca le labbra prima di tornare piccola sulla tua spalla.' : '. Ora hai di nuovo la mente lucida.'), ['Libido Azzerata', '+20 min']);
    mgState = null; autoSave();
  };
  if ($('mg-chastity')) $('mg-chastity').onclick = () => {
    const castId = state.genere === 'donna' ? 'cintura_castita' : 'gabbia_castita';
    if (state.equip.castita) addBag(state.equip.castita, 1);
    state.equip.castita = castId;
    state.chastityKeyHolder = 'sera';
    state.stats.libido = 85;
    state.stats.dom_sub = clamp(state.stats.dom_sub - 6, -50, 50);
    state.sera.fiducia = clamp(state.sera.fiducia + 4, 0, 100);
    advanceMinutes(30);
    setMusic('hub');
    closeModal();
    setEvent('🔒 Chiuso in Castità da Sera!', 'Non sei riuscito a resistere all\'edging delSera: **Sera** scoppia a ridere, fa scattare **' + CAT_MAP[castId].nome + '** attorno al tuo inguine e fa tintinnare la chiave tra le dita prima di farla sparire! «Quando vorrai tornare libero, clicca sulla mia barra e dimostrami che te lo meriti.»', ['Equipaggiato: ' + CAT_MAP[castId].nome, 'Chiave in mano a Sera!', '-6 Dom']);
    mgState = null; autoSave();
  };

  $('modal-body').querySelectorAll('[data-mg]').forEach(b => b.onclick = () => {
    const act = b.dataset.mg;
    sfx('click');
    const mStory = (SCENES && SCENES.masturbation_story) ? (SCENES.masturbation_story[state.genere] || SCENES.masturbation_story.uomo) : null;
    const phaseIdx = Math.min(2, Math.max(0, mg.step - 1));
    if (act === 'fast') {
      mg.ecc = clamp(mg.ecc + 32, 0, 100); mg.ctrl = clamp(mg.ctrl - 15, 0, 100);
      const line = (mStory && mStory.fast && mStory.fast[phaseIdx]) ? mStory.fast[phaseIdx] : 'Acceleri il ritmo fino a perdere il fiato.';
      mg.log.push(line);
    } else if (act === 'deep') {
      mg.ecc = clamp(mg.ecc + 26, 0, 100); mg.ctrl = clamp(mg.ctrl + 8, 0, 100);
      const line = (mStory && mStory.deep && mStory.deep[phaseIdx]) ? mStory.deep[phaseIdx] : 'Approfondiva il tocco con pressione costante e profonda.';
      mg.log.push(line);
    } else if (act === 'slow') {
      mg.ecc = clamp(mg.ecc + 12, 0, 100); mg.ctrl = clamp(mg.ctrl + 22, 0, 100);
      const line = (mStory && mStory.slow) ? mStory.slow[phaseIdx % mStory.slow.length] : 'Rallenti il respiro riprendendo pieno controllo.';
      mg.log.push(line);
    } else if (act === 'resist') {
      if (Math.random() < 0.65) {
        mg.ctrl = clamp(mg.ctrl + 18, 0, 100); mg.ecc = clamp(mg.ecc + 22, 0, 100);
        mg.log.push('Stringi i denti resistendo alle unghie fredde e alla lingua sfrontata di **Sera**: il tuo corpo trema ma tieni salda la presa sul piacere!');
      } else {
        mg.ctrl = clamp(mg.ctrl - 35, 0, 100); mg.ecc = clamp(mg.ecc - 10, 0, 95);
        mg.log.push('**Sera** ritira le labbra a un millimetro dal culmine soffiandoti sull\'inguine bollente con una risata crudele: «Non così in fretta!» Il tuo Controllo crolla!');
      }
    } else if (act === 'beg') {
      mg.ctrl = clamp(mg.ctrl - 30, 0, 100); mg.ecc = clamp(mg.ecc + 28, 0, 98);
      mg.log.push('La implori col respiro spezzato: gli occhi d\'ambra di **Sera** brillano di sadismo puro mentre accelera due secondi soltanto per inchiodarti di nuovo sul filo!');
    } else if (act === 'grab') {
      if (Math.random() * 100 < 50 + Math.max(0, state.stats.dom_sub)) {
        mg.ecc = 100;
        mg.log.push('Le afferri la base delle ali scure tirandola giù con forza: **Sera** caccia un gemito sorpreso mentre riprendi il comando e raggiungi finalmente il culmine!');
      } else {
        mg.ctrl = 0;
        mg.log.push('**Sera** ti schiva in un lampo cremisi e ti inchioda i polsi sopra la testa ridendo: «Hai perso la sfida!»');
      }
    }

    mg.step += 1;
    if (state.sera.sveglia && !mg.seraHere && mg.ecc < 100 && mg.step === 2 && Math.random() < 0.48) {
      mg.seraHere = true;
      if (state.sera.mood === 'Sadica' || state.sera.mood === 'Giocosa' || Math.random() < 0.5) {
        mg.seraMode = 'edge';
        mg.maxSteps = 5;
        mg.ctrl = clamp(mg.ctrl - 20, 10, 100);
        mg.log.push('✦ **Comparsa Random di Sera (Edging!):** La Demone del Marchio si materializza in forma umana proprio davanti a te e ti scosta la mano con un ghigno sadico: «Vuoi venire da solo? Troppo facile. Se perdi il Controllo, ti chiudo in Castità e mi tengo la chiave!»');
      } else {
        mg.seraMode = 'help';
        mg.ecc = clamp(mg.ecc + 35, 0, 100);
        mg.log.push('✦ **Comparsa Random di Sera (Aiuto Orale!):** Sera scende in forma umana inginocchiandosi tra le tue cosce con occhi affamati: «Lascia fare a me…» La sua lingua bollente ti avvolge subito spingendoti dritto verso il culmine!');
      }
    }
    renderMasturbationStep();
  });
}

// ---------------- CLICKABLE SERA BAR (PROFILE + CHASTITY KEY + MULTI-PHASE MINIGAME) ----------------
function openSeraProfileModal() {
  ensureV1State();
  if (!state.sera.sveglia) {
    openModal('Sera — Dormiente nel Marchio', '<div class="m-card">Tocca il **Marchio Spezzato** nella **Stanza 3** per risvegliare **Sera**, il tuo demone legato al collare!</div>');
    return;
  }
  const fd = getSeraFormDef();
  const isBig = state.sera.forma === 'umana';
  const allowedF = seraAllowedForms();
  const holdsKey = state.chastityKeyHolder === 'sera';
  const moodDesc = {
    Complice: 'Ti asseconda e ti supporta con entusiasmo nei giochi e in lotta.',
    Giocosa: 'Adora stuzzicarti, farti edging e tirare fuori oggetti a sorpresa.',
    Affamata: 'Vuole carne e piacere subito: facilissima da coinvolgere in minigiochi intensi.',
    Sadica: 'Cerca di ribaltare i ruoli, legarti e chiuderti in castità se abbassi la guardia.'
  }[state.sera.mood || 'Giocosa'];

  const html =
    '<div class="fairy-card">' +
      '<div class="m-row"><strong>' + fd.ico + ' Sera — ' + esc(isBig ? fd.bigLabel : fd.smallLabel) + '</strong><span class="pill-gold">Mood: ' + esc(state.sera.mood || 'Giocosa') + '</span></div>' +
      '<p style="margin:6px 0">Fiducia: <b>' + state.sera.fiducia + '/100</b> · Dominio su Sera: <b>' + (state.sera.dominio || 25) + '/100</b> · Bonus Lotta: <b>+' + ((state.sera.fiducia >= 50 ? 3 : 1) + (getSkillBonuses().seraEp || 0)) + ' EP</b></p>' +
      '<div class="scene-desc" style="font-size:13.5px;margin:4px 0">' + fmtProse(isBig ? fd.bigDesc : fd.smallDesc) + '</div>' +
      '<div class="muted" style="font-size:12px">Forme consentite dai tuoi filtri: <b>' + esc(allowedF.join(' / ').toUpperCase()) + '</b> (Sera muta di testa e voglia sua rispettando sempre i tuoi filtri).</div>' +
      '<p style="margin:6px 0 0;font-size:13px">' + esc(moodDesc) + '</p>' +
    '</div>' +
    (Object.values(state.sera.restraints || {}).filter(Boolean).length ? '<div class="m-card"><strong>⛓ Vincoli attualmente addosso a Sera</strong><div class="chip-row">' + Object.entries(state.sera.restraints || {}).filter(([,v]) => v).map(([sl, id]) => '<button type="button" class="btn-sm ok" data-sera-unrest="' + sl + '">✕ Togli ' + esc(CAT_MAP[id] ? CAT_MAP[id].nome : id) + '</button>').join('') + '</div></div>' : '') +
    (holdsKey ? '<div class="m-card" style="border-left-color:var(--crimson-hi)"><strong>🔒 Sera ha la Chiave della tua Castità!</strong><div class="muted" style="font-size:12px">Vinci il suo minigioco o convincila (Fiducia ≥ 35) per farti aprire!</div><button type="button" class="btn-crimson" id="sera-ask-key">Chiedi / Sfida Sera per la Chiave</button></div>' : '') +
    '<div class="m-card"><strong>Interagisci con Sera</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="sera-call-mg">✦ Richiama Sera (Minigioco Sessuale a 3 Fasi)</button>' +
      '<button type="button" class="btn-sm" id="sera-shift-mood">Stuzzicala (Cambia Mood · +2 Fiducia)</button>' +
    '</div></div>';

  openModal('Scheda Demoniaca · Sera', html);
  if ($('sera-ask-key')) $('sera-ask-key').onclick = () => {
    if (state.sera.fiducia >= 35 || Math.random() < 0.5) {
      state.chastityKeyHolder = null;
      if (state.equip.castita) { addBag(state.equip.castita, 1); state.equip.castita = null; }
      sfx('win');
      toast('Sera ha aperto la tua Castità!');
      closeModal();
      setEvent('Castità Sbloccata!', 'Sera fa girare la chiavetta d\'argento con un sorriso malizioso e apre la chiusura: «Per stavolta ti libero… ma non farmi pentire della mia generosità.»', ['Castità Rimossa']);
      autoSave();
    } else {
      toast('Sera ride: «Ancora troppo presto! Fammi divertire prima (alza la Fiducia o richiamami)!»');
    }
  };
  $('sera-shift-mood').onclick = () => {
    state.sera.mood = SERA_MOODS[(SERA_MOODS.indexOf(state.sera.mood || 'Giocosa') + 1) % SERA_MOODS.length];
    state.sera.fiducia = clamp(state.sera.fiducia + 2, 0, 100);
    sfx('magic'); autoSave(); renderHud(); openSeraProfileModal();
  };
  $('sera-call-mg').onclick = () => startSeraMinigame();
  $('modal-body').querySelectorAll('[data-sera-unrest]').forEach(b => b.onclick = () => {
    const sl = b.dataset.seraUnrest;
    const id = state.sera.restraints[sl];
    if (id) { addBag(id, 1); delete state.sera.restraints[sl]; toast('Tolto da Sera: ' + (CAT_MAP[id] ? CAT_MAP[id].nome : id)); autoSave(); openSeraProfileModal(); }
  });
}

let seraMg = null;
function startSeraMinigame() {
  if (state.combat) { toast('Non puoi farlo durante uno scontro!'); return; }
  setMusic('intimate');
  sfx('magic');
  state.sera.forma = 'umana';
  state.sera.restraints = state.sera.restraints || {};
  const mood = state.sera.mood || 'Giocosa';
  const introPool = (SCENES && SCENES.sera_minigame && SCENES.sera_minigame.intro) ? SCENES.sera_minigame.intro : {};
  let introTxt = resolveGen(introPool[mood] || introPool.Giocosa || 'Richiami **Sera** in forma umana davanti a te.');
  const wornEntries = Object.entries(state.sera.restraints).filter(([, v]) => v && CAT_MAP[v]);
  if (wornEntries.length) {
    introTxt += '\n\nSul suo corpo brillano ancora i vincoli che le hai chiuso addosso: **' + wornEntries.map(([, id]) => CAT_MAP[id].nome).join(', ') + '**.';
    if (state.sera.restraints.bocca) introTxt += ' Con il bavaglio stretto tra i denti può risponderti solo con uno sguardo acceso e un mugolio caldo.';
  }
  seraMg = {
    step: 1,
    piacere: 20,
    dominio: mood === 'Sadica' ? 30 : 60,
    mood: mood,
    usedActs: { dom: 0, oral: 0, sub: 0 },
    log: [introTxt]
  };
  renderSeraMinigame();
}

function seraToyStory(it) {
  const toys = (SCENES && SCENES.sera_minigame && SCENES.sera_minigame.toys) ? SCENES.sera_minigame.toys : {};
  const hay = (it.id + ' ' + it.nome).toLowerCase();
  let key = 'default';
  if (/plug|coda/.test(hay)) key = 'plug';
  else if (/benda|maschera|cappuccio|paraocchi/.test(hay)) key = 'benda';
  else if (/polsier|manett|cord|guanti/.test(hay)) key = 'polsiere';
  else if (/bavagl|apribocca|morso/.test(hay)) key = 'bavaglio';
  else if (/morsett|pesi/.test(hay)) key = 'morsetti';
  else if (/sounding|sonda/.test(hay)) key = 'sounding';
  else if (/speculum/.test(hay)) key = 'speculum';
  return (toys[key] || toys.default || 'Usi **{TOY}** su Sera.').replace(/\{TOY\}/g, it.nome);
}

function renderSeraMinigame() {
  const sm = seraMg;
  state.sera.restraints = state.sera.restraints || {};
  const wornSlots = state.sera.restraints;
  const wornEntries = Object.entries(wornSlots).filter(([, id]) => id && CAT_MAP[id]);
  // STRICT SLOT COHERENCE: Only show Bag toys whose slot on Sera is currently EMPTY!
  const bagToys = state.bag.filter(b => b.qty > 0 && CAT_MAP[b.id] && (CAT_MAP[b.id].tab === 'giochi' || CAT_MAP[b.id].tab === 'accessori') && SLOTS_DEF.some(s => s.key === CAT_MAP[b.id].slot) && !wornSlots[CAT_MAP[b.id].slot]).slice(0, 4);

  const bars = '<div class="mg-bars">' +
    '<div class="mg-bar-box"><span>Piacere di Sera: <b>' + sm.piacere + '%</b></span><div class="s-bar"><i class="b-lib" style="width:' + sm.piacere + '%"></i></div></div>' +
    '<div class="mg-bar-box"><span>Tuo Controllo: <b>' + sm.dominio + '%</b></span><div class="s-bar"><i class="b-ds" style="width:' + sm.dominio + '%"></i></div></div>' +
  '</div>';
  const wornPillsHtml = wornEntries.length
    ? '<div class="aff-row" style="margin-bottom:4px"><span class="muted" style="font-size:12px">Addosso a Sera:</span>' + wornEntries.map(([, id]) => '<span class="owned-pill">⛓ ' + esc(CAT_MAP[id].nome.split('(')[0].trim()) + '</span>').join('') + '</div>'
    : '';
  const logHtml = '<div class="fairy-card" id="sera-mg-log" style="max-height:40dvh;overflow-y:auto">' + sm.log.map(p => '<p style="margin:0 0 9px">' + fmtProse(p) + '</p>').join('') + '</div>';

  let ctrl = '';
  if (sm.step > 3 || sm.piacere >= 100) {
    ctrl = '<button type="button" class="btn-crimson w-full" id="sm-end">Chiudi la Sessione con Sera (+6 Fiducia, Libido 0)</button>';
  } else {
    const phaseLbl = sm.step === 1 ? 'Approccio' : sm.step === 2 ? 'Escalation' : 'Culmine';
    const seraGagged = !!wornSlots.bocca;
    const seraBound = !!wornSlots.polsi;
    ctrl = '<div class="m-card"><strong>Fase ' + sm.step + ' / 3 (' + phaseLbl + ') — Sera (' + sm.mood + ')</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-sm="dom">Prendi il comando &amp; Afferra le Ali (+34% Piacere)</button>' +
      (!seraGagged ? '<button type="button" class="btn-sm pink" data-sm="oral">Bocca &amp; Lingua di Sera (+30% Piacere)</button>' : '<button type="button" class="btn-sm pink" disabled>🔒 Orale (Sera ha il Bavaglio!)</button>') +
      (!seraBound ? '<button type="button" class="btn-sm danger" data-sm="sub">Cedi il comando a Sera (+35% Piacere · +Sub)</button>' : '<button type="button" class="btn-sm danger" disabled>🔒 Cedi Comando (Mani di Sera legate!)</button>') +
      // Interactions on items ALREADY WORN by Sera (never inserts a duplicate!)
      wornEntries.map(([sl, id]) =>
        '<button type="button" class="btn-sm pink" data-sm-worn-use="' + sl + '">🔥 Intensifica: ' + esc(CAT_MAP[id].nome.split('(')[0].trim()) + ' (+38% Piacere)</button>' +
        '<button type="button" class="btn-sm" data-sm-worn-rem="' + sl + '">✕ Sfila ' + esc(CAT_MAP[id].nome.split('(')[0].trim()) + '</button>'
      ).join('') +
      // New Bag items ONLY for EMPTY slots on Sera!
      bagToys.map(b => '<button type="button" class="btn-sm ok" data-sm-toy="' + b.id + '">+ Applica: ' + esc(CAT_MAP[b.id].nome.split('(')[0].trim()) + ' (+42% Piacere)</button>').join('') +
    '</div></div>';
  }
  openModal('✦ Storia Privata con Sera · Fase ' + Math.min(3, sm.step) + '/3', bars + wornPillsHtml + logHtml + ctrl);
  const sml = $('sera-mg-log');
  if (sml) sml.scrollTop = sml.scrollHeight;

  if ($('sm-end')) $('sm-end').onclick = () => {
    state.stats.libido = 0;
    state.sera.fiducia = clamp(state.sera.fiducia + 6, 0, 100);
    state.stats.dom_sub = clamp(state.stats.dom_sub + (sm.dominio >= 50 ? 5 : -6), -50, 50);
    if (state.chastityKeyHolder === 'sera' && sm.piacere >= 90) {
      state.chastityKeyHolder = null;
      if (state.equip.castita) { addBag(state.equip.castita, 1); state.equip.castita = null; }
      toast('Sera, soddisfatta, ti restituisce la Chiave della Castità!');
    }
    advanceMinutes(35);
    sfx('win'); setMusic('hub'); closeModal();
    setEvent('Storia con Sera (' + sm.mood + ')', sm.log[sm.log.length - 1] + '\n\nSera crolla tra le tue braccia con le ali che scintillano di rosa elettrico, sazia e senza fiato, prima di rimpicciolirsi e tornare sulla tua spalla.', ['+6 Fiducia Sera', 'Libido Azzerata', '+35 min']);
    seraMg = null; autoSave();
  };

  $('modal-body').querySelectorAll('[data-sm]').forEach(b => b.onclick = () => {
    const a = b.dataset.sm;
    sfx('click');
    const pool = (SCENES && SCENES.sera_minigame && SCENES.sera_minigame[a]) ? SCENES.sera_minigame[a] : ['Sera risponde con calore al tuo ritmo.'];
    const idx = Math.min(pool.length - 1, sm.usedActs[a] || 0);
    sm.usedActs[a] = (sm.usedActs[a] || 0) + 1;
    let txt = resolveGen(pool[idx]);
    if (wornSlots.polsi && a === 'dom') txt += ' Le sue braccia già legate dietro la schiena la rendono completamente incapace di difendersi dalle tue mani.';
    if (wornSlots.bocca) txt += ' Dietro il bavaglio escono solo mugolii rotti e carichi di calore.';
    sm.log.push(txt);
    if (a === 'dom') { sm.piacere = clamp(sm.piacere + 34, 0, 100); sm.dominio = clamp(sm.dominio + 15, 0, 100); }
    else if (a === 'oral') { sm.piacere = clamp(sm.piacere + 30, 0, 100); sm.dominio = clamp(sm.dominio + 5, 0, 100); }
    else { sm.piacere = clamp(sm.piacere + 35, 0, 100); sm.dominio = clamp(sm.dominio - 20, 0, 100); }
    sm.step += 1; renderSeraMinigame();
  });

  // Apply NEW item to EMPTY slot on Sera (physically equips it onto state.sera.restraints!)
  $('modal-body').querySelectorAll('[data-sm-toy]').forEach(b => b.onclick = () => {
    const it = CAT_MAP[b.dataset.smToy];
    if (!it || wornSlots[it.slot] || !removeBag(it.id, 1)) return;
    sfx('equip');
    wornSlots[it.slot] = it.id;
    sm.piacere = clamp(sm.piacere + 42, 0, 100); sm.dominio = clamp(sm.dominio + 12, 0, 100);
    sm.log.push(seraToyStory(it));
    sm.step += 1; renderSeraMinigame();
  });

  // Interact with item ALREADY WORN by Sera (never duplicates!)
  $('modal-body').querySelectorAll('[data-sm-worn-use]').forEach(b => b.onclick = () => {
    const sl = b.dataset.smWornUse;
    const it = CAT_MAP[wornSlots[sl]];
    if (!it) return;
    sfx('magic');
    const wi = (SCENES && SCENES.sera_worn_interactions) ? (SCENES.sera_worn_interactions[sl] || SCENES.sera_worn_interactions.default) : null;
    const pool = (wi && wi.use) ? wi.use : ['Sfrutti il **{TOY}** che Sera ha già indosso!'];
    const chosen = pool[sm.step % pool.length].replace(/\{TOY\}/g, it.nome);
    sm.piacere = clamp(sm.piacere + 38, 0, 100); sm.dominio = clamp(sm.dominio + 10, 0, 100);
    sm.log.push(chosen);
    sm.step += 1; renderSeraMinigame();
  });

  // Remove item ALREADY WORN by Sera (returns to Bag, freeing the slot!)
  $('modal-body').querySelectorAll('[data-sm-worn-rem]').forEach(b => b.onclick = () => {
    const sl = b.dataset.smWornRem;
    const it = CAT_MAP[wornSlots[sl]];
    if (!it) return;
    sfx('click');
    delete wornSlots[sl];
    addBag(it.id, 1);
    const wi = (SCENES && SCENES.sera_worn_interactions) ? (SCENES.sera_worn_interactions[sl] || SCENES.sera_worn_interactions.default) : null;
    const remTxt = (wi && wi.remove ? wi.remove : 'Rimuovi **{TOY}** da Sera.').replace(/\{TOY\}/g, it.nome);
    sm.log.push(remTxt);
    renderSeraMinigame();
  });
}

// ---------------- 4-STEP INTERACTIVE STORY TO REMOVE RESTRAINTS / CHASTITY ----------------
let rmStory = null;

function openAskHelpModal(slotKey) {
  const isCast = slotKey === 'castita';
  const item = CAT_MAP[state.equip[slotKey]];
  const itemName = item ? item.nome : 'il vincolo';
  const hasSott = state.prigioniere.some(p => p.rango === 'sottomessa');
  const html = '<div class="m-card"><strong>' + (isCast ? '🔒 Castità Chiusa (' + esc(itemName) + ')' : '⛓ Mani Bloccate (' + esc(itemName) + ')') + '</strong>' +
    '<div class="muted" style="font-size:12px">' + (isCast ? 'Non puoi aprirti da solo (chiave in mano a: <b>' + esc(state.chastityKeyHolder) + '</b>).' : 'Con le mani bloccate non puoi slacciarti da solo. Chi chiami? Attento: potrebbero farti pagare cara la libertà — o decidere di lasciartelo addosso!') + '</div></div>' +
    '<div class="chip-row">' +
      (state.sera.sveglia ? '<button type="button" class="btn-crimson" id="ah-sera">Chiama Sera (' + esc(state.sera.mood || 'Giocosa') + ')</button>' : '') +
      (!isCast || state.chastityKeyHolder === 'ottavia' ? '<button type="button" class="btn-sm" id="ah-ott">Chiedi a ' + esc(adaptNpcText('Ottavia')) + ' (Via Obbediente)</button>' : '') +
      (isCast && state.chastityKeyHolder === 'vespera' ? '<button type="button" class="btn-sm pink" id="ah-vesp">Vai da ' + esc(adaptNpcText('Vespera')) + ' (Visita Clinica)</button>' : '') +
      (isCast ? '<button type="button" class="btn-sm" id="ah-fabbro">🔨 Fabbro Clandestino (Taglia senza chiave · Notte)</button>' : '') +
      (hasSott && !isCast ? '<button type="button" class="btn-sm ok" id="ah-sott">Ordina a una tua Sottomessa di scioglierti</button>' : '') +
    '</div>';
  openModal('🔒 Richiesta di Liberazione', html);

  if ($('ah-sera')) $('ah-sera').onclick = () => {
    if (isCast && state.chastityKeyHolder !== 'sera') {
      toast('Sera non ha questa chiave! Devi battere il nemico che te l\'ha chiusa.');
      return;
    }
    startRemovalStory('sera', slotKey, itemName);
  };
  if ($('ah-ott')) $('ah-ott').onclick = () => startRemovalStory('ottavia', slotKey, itemName);
  if ($('ah-vesp')) $('ah-vesp').onclick = () => {
    if (state.stats.oro < 25) { toast('Servono 25 Oro per la visita di sblocco da ' + adaptNpcText('Vespera') + '!'); return; }
    state.stats.oro -= 25;
    const old = state.equip.castita;
    state.equip.castita = null;
    state.chastityKeyHolder = null;
    state.chastityDays = 0;
    if (old) addBag(old, 1);
    sfx('win'); closeModal();
    setEvent('Visita di Sblocco da ' + adaptNpcText('Vespera'), adaptNpcText('Vespera') + ' esamina lo stato della pelle, prende nota dei tuoi **giorni in castità** sul registro e gira finalmente la chiavetta d\'argento lasciando cadere **' + itemName + '** sul vassoio clinico.', ['Castità Aperta!', '-25 Oro']);
    autoSave(); renderHud();
  };
  if ($('ah-fabbro')) $('ah-fabbro').onclick = () => openFabbroModal();
  if ($('ah-sott')) $('ah-sott').onclick = () => startRemovalStory('sottomessa', slotKey, itemName);
}

function startRemovalStory(helper, slotKey, itemName) {
  setMusic('intimate');
  const mood = state.sera.mood || 'Giocosa';
  let intro = '';
  if (helper === 'sera') {
    intro = 'Richiami **Sera** mostrando impotente **' + itemName + '** chiuso addosso. La Demone del Marchio scende in **forma umana**, ali scure spalancate e un sorriso pericoloso anche se è in mood **' + mood + '**: «Guarda un po\' chi viene a pregarmi tutto legato… pensi davvero che te lo tolga gratis senza prima giocare un po\' con te?»';
  } else if (helper === 'ottavia') {
    intro = 'Ti avvicini al bancone con **' + itemName + '** ben visibile. **Ottavia** posa il panno, ti squadria da capo a piedi e scoppia a ridere trascinandoti nel retrobottega: «Ah! Il grande guerriero incastrato nei suoi stessi giochini! Prima che metta mano alle fibbie, vediamo cosa sei disposto a fare.»';
  } else {
    intro = 'Chiami la tua **Sottomessa**, che si inginocchia subito davanti a te fissando **' + itemName + '** con occhi accesi: «Mio {Signore/Signora}… posso liberarti subito, oppure vuoi approfittare di questo momento mentre sei indifeso nelle mie mani?»';
  }
  rmStory = { helper, slotKey, itemName, step: 1, favor: helper === 'sottomessa' ? 60 : (mood === 'Complice' ? 40 : 15), log: [resolveGen(intro)] };
  renderRemovalStory();
}

function renderRemovalStory() {
  const rs = rmStory;
  const who = rs.helper === 'sera' ? 'Sera' : rs.helper === 'ottavia' ? 'Ottavia' : 'la tua Sottomessa';
  const logHtml = '<div class="fairy-card" id="rm-log" style="max-height:42dvh;overflow-y:auto">' + rs.log.map(p => '<p style="margin:0 0 9px">' + fmtProse(p) + '</p>').join('') + '</div>';
  let ctrl = '';

  if (rs.step === 1) {
    ctrl = '<div class="m-card"><strong>Fase 1/3 — Come rispondi a ' + who + '?</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-rm1="kneel">Inginocchiati davanti a ' + who + ' e chiedi per favore (+35 Favore, -4 Dom)</button>' +
      '<button type="button" class="btn-sm pink" data-rm1="tease">«Gioca pure con me, ma poi scioglimi.» (+25 Favore, +20 Voglia)</button>' +
      '<button type="button" class="btn-sm" data-rm1="order">«Toglilo subito, è un ordine!» (Test Dom — rischioso con Sera!)</button>' +
    '</div></div>';
  } else if (rs.step === 2) {
    ctrl = '<div class="m-card"><strong>Fase 2/3 — ' + who + ' approfitta delle tue mani legate!</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" data-rm2="oral">Usa la bocca per soddisfarla mentre ti tiene legato (+40 Favore, +25 Voglia)</button>' +
      '<button type="button" class="btn-sm pink" data-rm2="endure">Lascia che ti palpi, ti stuzzichi e ti faccia edging (+25 Favore, +35 Voglia)</button>' +
      (rs.helper === 'ottavia' ? '<button type="button" class="btn-sm ok" data-rm2="pay">Offri 15 Oro sul tavolo (+50 Favore)</button>' : '<button type="button" class="btn-sm danger" data-rm2="struggle">Strattona le catene provando a resisterle (-15 Favore, +3 Dom)</button>') +
    '</div></div>';
  } else if (rs.step === 3) {
    ctrl = '<div class="m-card"><strong>Fase 3/3 — Il Verdetto di ' + who + '</strong><button type="button" class="btn-crimson w-full" id="rm-verdict">Scopri se ' + who + ' ti libera o decide di lasciartelo addosso! →</button></div>';
  } else {
    ctrl = '<button type="button" class="btn-gold-outline w-full" id="rm-close">Chiudi e Torna all\'Hub →</button>';
  }

  openModal('🔒 Storia di Liberazione · ' + who, logHtml + ctrl);
  const rml = $('rm-log'); if (rml) rml.scrollTop = rml.scrollHeight;

  $('modal-body').querySelectorAll('[data-rm1]').forEach(b => b.onclick = () => {
    const a = b.dataset.rm1;
    if (a === 'kneel') {
      rs.favor += 35; state.stats.dom_sub = clamp(state.stats.dom_sub - 4, -50, 50);
      rs.log.push('Scendi lentamente in ginocchio davanti a **' + who + '**, alzando gli occhi dal basso mentre le mani bloccate ti impediscono di difenderti. ' + who + ' ti afferra il mento con un sorriso compiaciuto: «Così mi piaci… ma visto che sei già giù, guadagnati la chiave.»');
    } else if (a === 'tease') {
      rs.favor += 25; state.stats.libido = clamp(state.stats.libido + 20, 0, state.stats.libido_max);
      rs.log.push(who + ' si avvicina slacciandoti gli abiti con calma crudele mentre non puoi fermare le sue mani: ti accarezza il petto e l\'inguine ridendo del tuo respiro che si fa subito pesante.');
    } else {
      if (state.stats.dom_sub >= 15 && rs.helper !== 'sera') {
        rs.favor += 45;
        rs.log.push('Il tuo tono glaciale da vecchio sovrano fa sussultare **' + who + '**, che abbassa lo sguardo senza osare replicare.');
      } else {
        rs.favor -= 20; state.stats.dom_sub = clamp(state.stats.dom_sub + 2, -50, 50);
        rs.log.push(who + ' scoppia a ridere schiaffeggiandoti piano la guancia: «Ordini? Con quelle mani bloccate? Adesso ti faccio penare il doppio!»');
      }
    }
    rs.step = 2; renderRemovalStory();
  });

  $('modal-body').querySelectorAll('[data-rm2]').forEach(b => b.onclick = () => {
    const a = b.dataset.rm2;
    if (a === 'oral') {
      rs.favor += 40; state.stats.libido = clamp(state.stats.libido + 25, 0, state.stats.libido_max);
      rs.log.push(who + ' ti guida la testa tra le cosce calde tenendoti stretto per i capelli: senza poter usare le mani ti affidi solo a bocca e lingua, leccando a fondo finché i suoi gemiti non riempiono la stanza e le sue ginocchia non tremano di piacere.');
    } else if (a === 'endure') {
      rs.favor += 25; state.stats.libido = clamp(state.stats.libido + 35, 0, state.stats.libido_max);
      rs.log.push('Stringi i denti mentre **' + who + '** ti spoglia mezzo corpo e ti tormenta il sesso portandoti sul bordo del culmine due volte di fila senza lasciarti venire, godendosi ogni tuo gemito strozzato.');
    } else if (a === 'pay') {
      if (state.stats.oro < 15) { toast('Servono 15 Oro!'); return; }
      state.stats.oro -= 15; rs.favor += 55;
      rs.log.push('Indichi col mento la borsa: Ottavia sfila 15 monete ridendo soddisfatta e afferra il mazzo di chiavi.');
    } else {
      rs.favor -= 15; state.stats.dom_sub = clamp(state.stats.dom_sub + 3, -50, 50);
      rs.log.push('Strattoni le mani bloccate fulminando **' + who + '** con lo sguardo: lei sorride ancora più divertita stringendoti i fianchi.');
    }
    rs.step = 3; renderRemovalStory();
  });

  if ($('rm-verdict')) $('rm-verdict').onclick = () => {
    const moodPenalty = (rs.helper === 'sera' && state.sera.mood === 'Sadica') ? 25 : 0;
    const freed = (rs.favor - moodPenalty) >= 50 || (rs.helper === 'sottomessa');
    if (freed) {
      const id = state.equip[rs.slotKey];
      if (id) { addBag(id, 1); state.equip[rs.slotKey] = null; }
      if (rs.slotKey === 'castita') state.chastityKeyHolder = null;
      sfx('win');
      rs.log.push('**Liberato!** Soddisfatta del gioco, **' + who + '** fa scattare la chiusura con un clic metallico: **' + rs.itemName + '** scivola via tornando nella tua Borsa. «Per stavolta sei libero… ma non dimenticare quanto stavi bene legato.»');
      addLog(who + ' ti ha liberato da ' + rs.itemName + ' dopo una sessione privata.');
    } else {
      state.stats.libido = clamp(state.stats.libido + 20, 0, state.stats.libido_max);
      rs.log.push('**Te lo lascia addosso!** Proprio quando credi che stia per aprire la chiusura, **' + who + '** ritira la chiave ridendo cattiva: «Nah… stai troppo bene così. Tienilo ancora un po\' e riprova quando sarai più convincente!»');
      addLog(who + ' ha deciso di lasciarti addosso ' + rs.itemName + '!');
    }
    advanceMinutes(25);
    rs.step = 4; renderRemovalStory();
  };

  if ($('rm-close')) $('rm-close').onclick = () => {
    const last = rs.log[rs.log.length - 1];
    rmStory = null;
    setMusic('hub');
    closeModal();
    pushFeed({ kind: 'sera', title: 'Esito Liberazione · ' + who, text: last });
    autoSave(); renderHub();
  };
}


function openViaggioModal() {
  if (!state) { openMenuModal(); return; }
  const quickGrid =
    '<div class="quick-menu-grid">' +
      '<button type="button" class="qm-btn" id="qm-mappa"><b>🗺</b><span>Mappa &amp; Viaggi</span></button>' +
      '<button type="button" class="qm-btn" id="qm-tenda"><b>⛺</b><span>Tenda &amp; Riposo</span></button>' +
      '<button type="button" class="qm-btn" id="qm-coll"><b>🏆</b><span>Galleria &amp; Trofei</span></button>' +
      '<button type="button" class="qm-btn" id="qm-rep"><b>⚖</b><span>Reputazione</span></button>' +
      '<button type="button" class="qm-btn" id="qm-skills"><b>⚡</b><span>Ramo Abilità</span></button>' +
      '<button type="button" class="qm-btn" id="qm-guide"><b>?</b><span>Guida Tattica</span></button>' +
    '</div>';
  const w = playerWeaponItem();
  const statusBox =
    '<div class="m-card">' +
      '<div class="m-row"><strong>📍 Posizione &amp; Assetto Attuale</strong><span class="pill-gold">' + esc(formatClock()) + ' · ' + esc(currentPhaseName()) + '</span></div>' +
      '<div class="muted" style="font-size:12px">Hub: <b>' + esc(STORY.hubs[state.hub] ? STORY.hubs[state.hub].nome : state.hub) + '</b> · Arma: <b>' + esc(w ? w.nome : 'Mani nude') + '</b> · Stance: <b>' + esc(stanceLabel(currentStance())) + '</b></div>' +
    '</div>';
  openModal('🗺 Viaggio, Tenda, Reputazione & Galleria', quickGrid + statusBox);
  if ($('qm-mappa')) $('qm-mappa').onclick = () => openMapModal();
  if ($('qm-tenda')) $('qm-tenda').onclick = () => openTendaModal();
  if ($('qm-coll')) $('qm-coll').onclick = () => openCollectiblesModal('galleria');
  if ($('qm-rep')) $('qm-rep').onclick = () => openRepModal();
  if ($('qm-skills')) $('qm-skills').onclick = () => openSkillTreeModal();
  if ($('qm-guide')) $('qm-guide').onclick = () => openGuideModal();
}

function openMenuModal() {
  let slots = {};
  try { slots = JSON.parse(localStorage.getItem(SAVE_SLOTS) || '{}'); } catch (_) {}
  const slotHtml = [1, 2, 3].map(n => {
    const s = slots[n];
    let hubId = s ? String(s.hub || '').replace(/[^a-z0-9_]/g, '') : '';
    if (s && hubId === 'covo_sotterraneo' && s.covo && s.covo.tier) hubId = String(s.covo.tier).replace(/[^a-z0-9_]/g, '');
    const thumbUrl = s && hubId ? window.KharvenMedia.locationUrl(hubId, false, null) : null;
    const thumb = thumbUrl ? '<img class="slot-thumb" src="' + esc(thumbUrl) + '" alt="" loading="lazy" onerror="this.remove()">' : '<div class="slot-thumb slot-thumb-empty">•</div>';
    const place = s ? esc((STORY.hubs[hubId] && STORY.hubs[hubId].nome) || hubId) : '';
    return '<div class="slot-card">' + thumb + '<div class="slot-info"><strong>Slot ' + n + '</strong><span>' + (s ? esc(s.nome) + ' · Lv.' + s.stats.lv + (place ? ' · ' + place : '') : 'Vuoto') + '</span></div><div class="chip-row">' +
      (state ? '<button type="button" class="btn-sm" data-sv="' + n + '">Salva</button>' : '') +
      (s ? '<button type="button" class="btn-sm ok" data-ld="' + n + '">Carica</button>' : '') +
    '</div></div>';
  }).join('');

  const sbSess = sbGetSession();
  const cloudHtml = sbSess && sbSess.user
    ? '<div class="cloud-card">' +
        '<div class="m-row"><strong>☁ Cloud Sync (Supabase)</strong><span class="pill-gold">' + esc(sbSess.user.email || 'Connesso') + '</span></div>' +
        '<div class="cloud-status" id="cl-status">Stato: ' + esc(cloudStatusText) + '</div>' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-sm ok" id="cl-push">⬆ Salva su Cloud</button>' +
          '<button type="button" class="btn-sm" id="cl-pull">⬇ Scarica da Cloud</button>' +
          '<button type="button" class="btn-sm" id="cl-open-acc">Profilo</button>' +
          '<button type="button" class="btn-sm danger" id="cl-logout">Esci</button>' +
        '</div>' +
      '</div>'
    : '<div class="cloud-card">' +
        '<div class="m-row"><strong>☁ Cloud Sync (Supabase)</strong><span class="pill-muted">Offline</span></div>' +
        '<div class="muted" style="font-size:12px">Sincronizza Auto-Save, Slot, Galleria/Trofei e Impostazioni tra PC e telefono.</div>' +
        '<input type="email" id="cl-email" class="cloud-input" placeholder="Email account">' +
        '<input type="password" id="cl-pass" class="cloud-input" placeholder="Password (min. 6 caratteri)">' +
        '<div class="chip-row">' +
          '<button type="button" class="btn-crimson" id="cl-login">Accedi</button>' +
          '<button type="button" class="btn-sm ok" id="cl-signup">Registrati</button>' +
          '<button type="button" class="btn-sm" id="cl-open-acc-full">Recupera Password</button>' +
        '</div>' +
        '<div class="cloud-status" id="cl-status"></div>' +
      '</div>';

  const sysHtml = state ? '<div class="m-card"><strong>⚙ Sistema &amp; File di Salvataggio</strong><div class="chip-row">' +
    '<button type="button" class="btn-sm ok" id="btn-ingame-settings">⚙ Impostazioni (Video/Audio)</button>' +
    '<button type="button" class="btn-sm" id="btn-export-save">⬇ Esporta .JSON</button>' +
    '<button type="button" class="btn-sm" id="btn-import-save">⬆ Importa .JSON</button>' +
    '<input type="file" id="in-import-file" accept=".json" class="hidden">' +
    '<button type="button" class="btn-sm danger" id="btn-back-title">Schermata Principale</button>' +
  '</div></div>' : '';

  const cheatHtml = state && isKharvenDebug() ? '<div class="m-card"><strong>⚡ Pannello Cheat &amp; Test Rapido</strong><div class="cheat-grid">' +
    '<button type="button" class="btn-sm" data-mod="oro">💰 +500 Oro</button>' +
    '<button type="button" class="btn-sm" data-mod="oro2500">💎 +2.500 Oro</button>' +
    '<button type="button" class="btn-sm ok" data-mod="hp">❤ Full HP/MP/ENE 100%</button>' +
    '<button type="button" class="btn-sm" data-mod="clean">🔓 Azzera Voglia &amp; Vincoli</button>' +
    '<button type="button" class="btn-sm" data-mod="lv">⭐ +1 Livello</button>' +
    '<button type="button" class="btn-sm" data-mod="dom_xp">👑 +100 XP tutte Maestrie Dom</button>' +
    '<button type="button" class="btn-sm" data-mod="sub_xp">🔥 +100 XP tutte Maestrie Sub</button>' +
    '<button type="button" class="btn-sm" data-mod="phase">🌓 Giorno ↔ Notte</button>' +
    '<button type="button" class="btn-sm" data-mod="nextday">📅 +1 Giorno (Rotazioni &amp; Rendite)</button>' +
    '<button type="button" class="btn-sm" data-mod="hubs">🗺 Sblocca Tutti gli Hub</button>' +
    '<button type="button" class="btn-sm" data-mod="kit">🎒 Kit Tenda &amp; Attrezzi</button>' +
    '<button type="button" class="btn-sm" data-mod="weapons">⚔ Kit 5 Armi (1/cat.)</button>' +
    '<button type="button" class="btn-sm" data-mod="testsets">👗 Kit Set (Latex + Strap-on)</button>' +
    '<button type="button" class="btn-sm ok" data-mod="pa10">⚡ +10 Punti Abilità (PA)</button>' +
    '<button type="button" class="btn-sm" data-mod="lv5">⭐ +5 Livelli (Curva Lv.50)</button>' +
    '<button type="button" class="btn-sm pink" data-mod="sera_shift">🦇 Ruota Forma Sera</button>' +
    '<button type="button" class="btn-sm" data-mod="fem25">🎀 +25% Femminilizzazione</button>' +
    '<button type="button" class="btn-sm ok" data-mod="pierce_all">💎 Tutti i Piercing Guariti</button>' +
    '<button type="button" class="btn-sm pink" data-mod="kit_cast">🔒 Kit Castità &amp; Femboy</button>' +
    '<button type="button" class="btn-sm" data-mod="kit_mach">⚙ Kit Fuck Machine, Sucker &amp; Lub.</button>' +
    '<button type="button" class="btn-sm" data-mod="kit_dom_m">👑 Kit Dom Uomo (Leather+Inq.)</button>' +
    '<button type="button" class="btn-sm pink" data-mod="kit_fb">🎀 Kit Femboy Principessa</button>' +
    '<button type="button" class="btn-sm" data-mod="kit_hucow">🐄 Kit Hucow / Toro &amp; Gimp</button>' +
    '<button type="button" class="btn-sm danger" data-mod="sim_rip">🧵 Test Abito Strappato</button>' +
    '<button type="button" class="btn-sm ok" data-mod="rel_max">💋 Max Intesa Ottavia &amp; Vespera</button>' +
    '<button type="button" class="btn-sm ok" data-mod="tenuta5">🏛 Sblocca Tenuta #5 + Tutte Stanze</button>' +
    '<button type="button" class="btn-sm" data-mod="fluids3">🧪 +3 Ogni Fluido</button>' +
    '<button type="button" class="btn-sm pink" data-mod="open_asta">🔨 Apri Asta Clandestina Ora</button>' +
    '<button type="button" class="btn-sm" data-mod="meteo_rot">🌦 Cambia Meteo</button>' +
    '<button type="button" class="btn-sm ok" data-mod="add_subs6">⛓ +6 Sub Varie (D/U/FB/Futa)</button>' +
    '<button type="button" class="btn-sm pink" data-mod="open_sandbox">🔥 Apri Sessione Privata Sandbox</button>' +
    '<button type="button" class="btn-sm ok" data-mod="mega_v2">🚀 MEGA TEST v2.0 (Tutto Sbloccato!)</button>' +
    '<button type="button" class="btn-sm pink" data-mod="sera_max">✦ Max Fiducia &amp; Dom Sera</button>' +
  '</div></div>' : '';

  openModal(isKharvenDebug() ? '☰ Sistema, Cloud, Salvataggi & Cheat' : '☰ Sistema, Cloud & Salvataggi', cloudHtml + '<div class="m-card"><strong>💾 Slot Manuali</strong>' + slotHtml + '</div>' + sysHtml + cheatHtml);

  if ($('cl-login')) $('cl-login').onclick = async () => {
    const em = ($('cl-email').value || '').trim(), pw = $('cl-pass').value || '';
    if (!em || pw.length < 6) { toast('Inserisci email valida e password di almeno 6 caratteri.'); return; }
    try {
      await sbAuthRequest('/auth/v1/token?grant_type=password', em, pw);
      toast('☁ Accesso effettuato!');
      openMenuModal();
      const remote = await cloudPull(true);
      if (remote && remote.updated_at && (!state || !state.updatedAt || new Date(remote.updated_at) > new Date(state.updatedAt))) {
        if (confirm('Trovato un salvataggio Cloud più recente (' + new Date(remote.updated_at).toLocaleString('it-IT') + '). Vuoi scaricarlo ora?')) {
          applyCloudBundle(remote.save_data);
          toast('☁ Partita allineata al Cloud!');
        }
      }
    } catch (e) { toast('Errore login: ' + e.message); if ($('cl-status')) $('cl-status').textContent = e.message; }
  };
  if ($('cl-signup')) $('cl-signup').onclick = async () => {
    const em = ($('cl-email').value || '').trim(), pw = $('cl-pass').value || '';
    if (!em || pw.length < 6) { toast('Inserisci email valida e password di almeno 6 caratteri.'); return; }
    try {
      await sbAuthRequest('/auth/v1/signup', em, pw);
      toast('☁ Account creato e connesso!');
      if (state) await cloudPush(true);
      openMenuModal();
    } catch (e) { toast('Errore registrazione: ' + e.message); if ($('cl-status')) $('cl-status').textContent = e.message; }
  };
  if ($('cl-push')) $('cl-push').onclick = async () => { await cloudPush(false); if ($('cl-status')) $('cl-status').textContent = 'Stato: ' + cloudStatusText; };
  if ($('cl-pull')) $('cl-pull').onclick = async () => { await cloudPull(false); };
  if ($('cl-open-acc')) $('cl-open-acc').onclick = () => { closeModal(); openAccountScreen('profile'); };
  if ($('cl-open-acc-full')) $('cl-open-acc-full').onclick = () => { closeModal(); openAccountScreen('recover'); };
  if ($('cl-logout')) $('cl-logout').onclick = () => { sbSetSession(null); cloudStatusText = 'Disconnesso'; toast('Disconnesso dal Cloud.'); openMenuModal(); };

  $('modal-body').querySelectorAll('[data-sv]').forEach(b => b.onclick = () => {
    slots[b.dataset.sv] = clone(state);
    localStorage.setItem(SAVE_SLOTS, JSON.stringify(slots));
    toast('Salvato in Slot ' + b.dataset.sv);
    openMenuModal();
  });
  $('modal-body').querySelectorAll('[data-ld]').forEach(b => b.onclick = () => {
    state = clone(slots[b.dataset.ld]);
    ensureV1State();
    autoSave(); closeModal(); enterGame();
    toast('Caricato Slot ' + b.dataset.ld);
  });
  $('modal-body').querySelectorAll('[data-mod]').forEach(b => b.onclick = () => {
    if (!isKharvenDebug()) return;
    const m = b.dataset.mod;
    if (m === 'oro') { state.stats.oro += 500; toast('+500 Oro!'); }
    else if (m === 'oro2500') { state.stats.oro += 2500; toast('+2.500 Oro!'); }
    else if (m === 'hp') {
      state.stats.hp = state.stats.hp_max;
      state.stats.mp = state.stats.mp_max;
      state.stats.ene = state.stats.ene_max || 100;
      if (state.survival) { state.survival.stanchezza = 0; state.survival.sazieta = 100; state.survival.igiene = 100; }
      toast('Full HP, MP, ENE 100%!');
    } else if (m === 'clean') {
      state.stats.libido = 0;
      state.chastityKeyHolder = null;
      if (state.sera) state.sera.clothesLock = null;
      ['bocca', 'polsi', 'caviglie', 'castita'].forEach(sl => {
        if (state.equip[sl]) { addBag(state.equip[sl], 1); state.equip[sl] = null; }
      });
      toast('Voglia azzerata e vincoli rimossi!');
    } else if (m === 'lv') { awardXp(state.stats.xpNext); }
    else if (m === 'dom_xp') {
      ['frusta', 'strappo', 'vincoli', 'comando', 'negazione', 'possesso'].forEach(a => awardPgDomTrain(a, 100));
      toast('👑 +100 XP a tutte le 6 Maestrie Dom!');
    } else if (m === 'sub_xp') {
      ['gola', 'anale', 'dolore', 'bondage', 'edging', 'servizio'].forEach(a => awardPgSubTrain(a, 100));
      toast('🔥 +100 XP a tutte le 6 Maestrie Sub!');
    } else if (m === 'phase') {
      state.clockMin = isNightTime() ? (11 * 60) : (22 * 60);
      state.phaseIdx = isNightTime() ? 3 : 1;
      toast(isNightTime() ? '🌙 Impostato su Notte (22:00)' : '☀ Impostato su Giorno (11:00)');
    } else if (m === 'nextday') {
      advanceMinutes(1440, true);
      toast('📅 Avanzato al Giorno ' + currentDayNumber() + '! Mercato Schiavi, Incarichi e Rendite Covo aggiornati!');
    } else if (m === 'hubs') {
      Object.keys(STORY.hubs || {}).forEach(hid => { if (!state.discoveredHubs.includes(hid)) state.discoveredHubs.push(hid); });
      state.hasSteppedOutside = true;
      toast('🗺 Tutti gli Hub sbloccati sulla Mappa!');
    } else if (m === 'kit') {
      ['zaino_rinforzato', 'corda_guinzaglio', 'corda_guinzaglio', 'tenda_viaggio', 'busto_rigido', 'finimenti_pony', 'bisacce_pony_doppie', 'maschera_pet', 'guanti_zampa', 'speculum_vaginale', 'speculum_anale', 'kit_enema', 'sonda_sounding', 'apribocca_metallo'].forEach(id => addBag(id, 1));
      toast('🎒 Kit Tenda & Attrezzi aggiunto!');
    } else if (m === 'weapons') {
      ['arma_daga_velluto', 'arma_sciabola_corsara', 'arma_scettro_ottone', 'arma_flogger_code', 'arma_artigli_ombra'].forEach(id => addBag(id, 1));
      toast('⚔ Kit 5 Armi (1 per categoria) aggiunto in Borsa!');
    } else if (m === 'testsets') {
      ['catsuit_latex', 'latex_intimo', 'latex_calze', 'latex_stivali', 'cappuccio_latex', 'strapon_doppio_xl', 'vibratore_farfalla', 'toy_polsiere_dom', 'toy_collare_padrone'].forEach(id => addBag(id, 1));
      toast('👗 Set Latex + 🔥 Set Strap-on aggiunti! Indossali da PG!');
    } else if (m === 'pa10') {
      state.skills.pa = (state.skills.pa || 0) + 10;
      toast('⚡ +10 Punti Abilità aggiunti!');
    } else if (m === 'lv5') {
      for (let i = 0; i < 5; i++) awardXp(state.stats.xpNext);
    } else if (m === 'sera_shift') {
      state.sera.sveglia = true;
      const allowed = seraAllowedForms();
      const nxt = allowed[(allowed.indexOf(ensureSeraDemonForm()) + 1) % allowed.length];
      state.sera.demonForm = nxt;
      state.sera.forma = state.sera.forma === 'umana' ? 'piccola' : 'umana';
      toast('🦇 Sera: ' + getSeraFormDef(nxt).bigLabel + ' (' + state.sera.forma + ')!');
    } else if (m === 'fem25') {
      state.fem = clamp((state.fem || 0) + 25, 0, 100);
      syncSkillTreeMutations(false);
      toast('🎀 Femminilizzazione: ' + state.fem + '%!');
    } else if (m === 'pierce_all') {
      ensurePiercingState(state);
      (PIERCINGS.items || []).filter(pd => isPiercingCompatible(pd, state)).forEach(pd => {
        state.piercings[pd.id] = { freshUntil: 0, estremo: !!pd.estremo };
      });
      toast('💎 Tutti i piercing compatibili applicati e GUARITI!');
    } else if (m === 'kit_cast') {
      ['gabbia_castita', 'gabbia_pa', 'gabbia_flat', 'gabbia_spiked', 'gabbia_fb_micro_rosa', 'gabbia_fb_cristallo', 'gabbia_fb_plug', 'cintura_retro_aperto', 'cintura_plug_fisso', 'scudo_castita'].forEach(id => addBag(id, 1));
      toast('🔒 Kit Castità, Gabbiette Femboy & Scudo aggiunti!');
    } else if (m === 'kit_mach') {
      ['fm_compatta', 'fm_doppia', 'sucker_portatile', 'pompa_seno', 'pompa_cazzo', 'lub_olio_base', 'lubrificante_alchemico', 'lub_gel_afrodisiaco'].forEach(id => addBag(id, 1));
      toast('⚙ Fuck Machine, Sucker, Pompe & 3 Lubrificanti aggiunti!');
    } else if (m === 'kit_dom_m') {
      ['lm_giacca', 'lm_jock', 'lm_chaps', 'lm_stivali', 'lm_guanti', 'inq_soprabito', 'inq_pantaloni', 'inq_stivali', 'inq_gorgiera', 'ext_cappotto_ossidiana'].forEach(id => addBag(id, 1));
      toast('👑 Kit Dom Uomo (Signore del Cuoio + Inquisitore) aggiunto!');
    } else if (m === 'kit_fb') {
      ['fbp_abito', 'fbp_intimo', 'fbp_calze', 'fbp_scarpe', 'fbp_diadema', 'fbg_top', 'fbg_calze', 'gabbia_fb_micro_rosa', 'gabbia_fb_cristallo'].forEach(id => addBag(id, 1));
      toast('🎀 Kit Femboy Sissy Principessa + Gabbiette aggiunto!');
    } else if (m === 'kit_hucow') {
      ['hcw_imbrac', 'hcw_intimo', 'hcw_corna', 'hcw_campanaccio', 'hcw_coda', 'hcb_harness', 'hcb_jock', 'gmp_tuta', 'gmp_cappuccio'].forEach(id => addBag(id, 1));
      toast('🐄 Kit Hucow / Toro & Gimp aggiunto!');
    } else if (m === 'sim_rip') {
      ensureDamageState();
      if (state.equip.torace) { state.damagedEquip.torace = true; toast('🧵 Torace marcato Strappato! Apri Sarto o Covo!'); }
      else toast('Indossa prima un abito sul Torace per testare lo strappo!');
    } else if (m === 'rel_max') {
      if (!state.ottavia) state.ottavia = { affetto: 100, dom_rel: 0, stage: 0 };
      state.ottavia.affetto = 100;
      state.vesperaAff = 100;
      toast('💋 Intesa al 100% con ' + adaptNpcText('Ottavia') + ' e ' + adaptNpcText('Vespera') + '!');
    } else if (m === 'tenuta5') {
      ensureStep5State();
      addFlag('covo_sbloccato');
      state.covo.tier = 'tenuta_ossidiana';
      state.covo.totalPaid = 2200;
      state.covo.stanze = ['celle', 'alcova', 'stanza_bdsm', 'stalla_hucow', 'sala_specchi', 'sala_clinica', 'sala_shibari', 'bagno_turco', 'laboratorio_alchemico', 'camera_sospensioni', 'celle_isolamento', 'salone_vip', 'cortile_esposizione'];
      state.courtyard.built = (PROPERTIES.courtyard_structures || []).map(x => x.id);
      toast('🏛 Tenuta d\'Ossidiana (#5), tutte le 13 stanze e le 6 strutture Cortile sbloccate!');
    } else if (m === 'fluids3') {
      ensureStep5State();
      Object.keys(state.fluids).forEach(k => { state.fluids[k] = (state.fluids[k] || 0) + 3; });
      toast('🧪 +3 di ogni fluido aggiunti in Laboratorio!');
    } else if (m === 'open_asta') {
      ensureStep5State();
      state.auctionForceOpen = true;
      toast('🔨 Asta Clandestina forzata APERTA oggi!');
    } else if (m === 'meteo_rot') {
      ensureStep5State();
      const order = ['limpido', 'pioggia', 'nebbia', 'caldo'];
      state.weather = order[(order.indexOf(state.weather || 'limpido') + 1) % order.length];
      toast('🌦 Meteo: ' + currentWeatherObj().nome + '!');
    } else if (m === 'add_subs6') {
      const picks = ['sch_dalia', 'sch_marco', 'sch_angel', 'sch_lilith', 'sch_chloe', 'sch_greta'];
      let added = 0;
      for (const sid of picks) {
        if ((state.prigioniere || []).some(p => p.id === sid)) continue;
        const src = (SLAVES_POOL || []).find(s => s.id === sid);
        if (src) {
          state.prigioniere.push(Object.assign(clone(src), { equip: Object.assign(emptyEquip(), src.equip_init || {}), mansione: 'taverna' }));
          added++;
        }
      }
      toast('⛓ Aggiunte +' + added + ' Sub varie (Hucow, Toro, Femboy, Futa, Greta Sarta)!');
    } else if (m === 'open_sandbox') {
      openPrivateSessionSetup('dom'); return;
    } else if (m === 'mega_v2') {
      ensureStep5State();
      state.stats.oro += 6000;
      for (let i = 0; i < 12; i++) awardXp(state.stats.xpNext);
      state.skills.pa = (state.skills.pa || 0) + 15;
      state.sera.sveglia = true; state.sera.fiducia = 100; state.sera.dominio = 100;
      addFlag('covo_sbloccato');
      state.covo.tier = 'tenuta_ossidiana'; state.covo.totalPaid = 2200;
      state.covo.stanze = ['celle', 'alcova', 'stanza_bdsm', 'stalla_hucow', 'sala_specchi', 'sala_clinica', 'sala_shibari', 'bagno_turco', 'laboratorio_alchemico', 'camera_sospensioni', 'celle_isolamento', 'salone_vip', 'cortile_esposizione'];
      state.courtyard.built = (PROPERTIES.courtyard_structures || []).map(x => x.id);
      Object.keys(state.fluids).forEach(k => { state.fluids[k] = (state.fluids[k] || 0) + 5; });
      ['fm_doppia', 'sucker_portatile', 'pompa_seno', 'pompa_cazzo', 'lubrificante_alchemico', 'lub_gel_afrodisiaco', 'gabbia_fb_cristallo', 'gabbia_pa', 'scudo_castita', 'lm_giacca', 'fbp_abito', 'hcw_imbrac', 'zaino_rinforzato'].forEach(id => addToBaule(id, 1));
      ['sch_dalia', 'sch_marco', 'sch_angel', 'sch_lilith', 'sch_chloe', 'sch_greta'].forEach(sid => {
        if (!state.prigioniere.some(p => p.id === sid)) {
          const src = (SLAVES_POOL || []).find(s => s.id === sid);
          if (src) state.prigioniere.push(Object.assign(clone(src), { equip: Object.assign(emptyEquip(), src.equip_init || {}), mansione: 'taverna' }));
        }
      });
      state.auctionForceOpen = true;
      toast('🚀 MEGA TEST v2.0 pronto: Lv+, +15 PA, +6000g, Tenuta #5, 6 Sub, Macchinari, Fluidi & Asta!');
    } else if (m === 'sera_max') {
      state.sera.sveglia = true;
      state.sera.fiducia = 100;
      state.sera.dominio = 100;
      toast('✦ Sera al 100% Fiducia e Dominio!');
    }
    autoSave(); renderHud(); if (!state.combat) renderHub();
  });
  if ($('btn-ingame-settings')) $('btn-ingame-settings').onclick = () => { openSettingsModal(); };
  if ($('btn-export-save')) $('btn-export-save').onclick = () => {
    if (!state) { toast('Nessuna partita attiva da esportare!'); return; }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kharven_save_' + (state.nome || 'pg').toLowerCase() + '.json';
    a.click();
    toast('Salvataggio esportato in .JSON!');
  };
  if ($('btn-import-save')) $('btn-import-save').onclick = () => $('in-import-file').click();
  if ($('in-import-file')) $('in-import-file').onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(r.result);
        if (!parsed || !parsed.hub || !parsed.stats) throw new Error('File non valido');
        state = parsed; ensureV1State(); autoSave(); closeModal(); enterGame();
        toast('Salvataggio importato con successo!');
      } catch (err) { toast('Errore importazione: ' + err.message); }
    };
    r.readAsText(f);
  };
  if ($('btn-back-title')) $('btn-back-title').onclick = () => { closeModal(); showTitleScreen(); };
}

function setMobCombatTab(tab) {
  mobCombatTab = tab === 'log' ? 'log' : 'arena';
  const shell = $('screen-game');
  if (shell) shell.setAttribute('data-mob-ctab', mobCombatTab);
  document.querySelectorAll('[data-mct]').forEach(b => b.classList.toggle('active', b.dataset.mct === mobCombatTab));
  if (mobCombatTab === 'log') {
    const stg = $('hub-stage');
    if (stg) requestAnimationFrame(() => { stg.scrollTop = stg.scrollHeight; });
  } else {
    const stg = $('hub-stage');
    if (stg) stg.scrollTop = 0;
  }
}

function showTitleScreen() {
  $('screen-game').classList.add('hidden');
  $('screen-start').classList.add('hidden');
  $('screen-title').classList.remove('hidden');
  setMusic('title');
  refreshContinue();
}

function showCreateScreen() {
  $('screen-title').classList.add('hidden');
  $('screen-game').classList.add('hidden');
  $('screen-start').classList.remove('hidden');
  sfx('click');
}

function enterGame() {
  $('screen-title').classList.add('hidden');
  $('screen-start').classList.add('hidden');
  $('screen-game').classList.remove('hidden');
  if (state) { ensureV1State(); ensureStep5State(); }
  activeEvent = null;
  if (window.innerWidth <= 860 && $('hud-collapsible')) {
    $('hud-collapsible').classList.add('is-folded');
    const tb = document.querySelector('.hub-topbar');
    if (tb) tb.classList.remove('is-drawer-open');
    if ($('mhm-chev')) $('mhm-chev').textContent = '▾';
  }
  setMusic(state && state.combat ? 'combat' : 'hub');
  renderHub();
  requestAnimationFrame(() => {
    if (state && state.combat) scrollCombatToLatest();
    else if (window.innerWidth <= 860 && $('hub-stage')) {
      const stg = $('hub-stage'), h = $('loc-hero');
      stg.scrollTop = h && h.parentNode === $('story-feed')
        ? Math.max(0, h.getBoundingClientRect().top - stg.getBoundingClientRect().top + stg.scrollTop - 8)
        : 0;
    }
  });
}

function refreshContinue() {
  try {
    const raw = localStorage.getItem(SAVE_AUTO);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.v === 9 && s.hub) {
        const meta = s.nome + ' · Lv.' + s.stats.lv + ' · ' + (STORY.hubs[s.hub] ? STORY.hubs[s.hub].nome : '');
        if ($('continue-wrap')) $('continue-wrap').classList.remove('hidden');
        if ($('continue-meta')) $('continue-meta').textContent = meta;
        if ($('btn-title-continue')) $('btn-title-continue').classList.remove('hidden');
        if ($('title-continue-meta')) $('title-continue-meta').textContent = meta;
        return;
      }
    }
  } catch (_) {}
  if ($('continue-wrap')) $('continue-wrap').classList.add('hidden');
  if ($('btn-title-continue')) $('btn-title-continue').classList.add('hidden');
}

async function init() {
  loadSettings();
  if (window.KharvenMedia) await window.KharvenMedia.ready;
  // Unlock Web Audio smoothly on very first user gesture anywhere
  const unlockOnce = () => {
    if (window.KharvenAudio) {
      window.KharvenAudio.unlock();
      applySettings();
    }
    document.removeEventListener('pointerdown', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
  };
  document.addEventListener('pointerdown', unlockOnce);
  document.addEventListener('keydown', unlockOnce);

  try {
    const [catR, stR, scR, ndR, emR, encR, trR, smR, dmR, prR, clLayR, slvR, dcR, comR, skR, sdR, nsR, cncR, prcR, csvR, csrR, propR, dgR, psR, bnR, clR, nlR] = await Promise.all([
      fetch('data/catalog.json?v=2.2.0'),
      fetch('data/story_ch1.json?v=2.2.0'),
      fetch('data/scenes.json?v=2.2.0'),
      fetch('data/story_nodes.json?v=2.2.0'),
      fetch('data/enemy_moves.json?v=2.2.0'),
      fetch('data/encounters.json?v=2.2.0'),
      fetch('data/training.json?v=2.2.0'),
      fetch('data/sub_moves.json?v=2.2.0'),
      fetch('data/dom_moves.json?v=2.2.0'),
      fetch('data/preludes.json?v=2.2.0'),
      fetch('data/combat_layers.json?v=2.2.0'),
      fetch('data/slaves_pool.json?v=2.2.0'),
      fetch('data/daily_contracts.json?v=2.2.0'),
      fetch('data/commissions.json?v=2.2.0'),
      fetch('data/skills_tree.json?v=2.2.0'),
      fetch('data/sera_demon.json?v=2.2.0'),
      fetch('data/nonsex_enemy_moves.json?v=2.2.0'),
      fetch('data/cnc_defeats.json?v=2.2.0'),
      fetch('data/piercings.json?v=2.2.0'),
      fetch('data/clinic_sub_visits.json?v=2.2.0'),
      fetch('data/clinic_services.json?v=2.2.0'),
      fetch('data/properties.json?v=2.2.0'),
      fetch('data/dungeons.json?v=2.2.0'),
      fetch('data/private_sessions.json?v=2.2.0'),
      fetch('data/bounties.json?v=2.2.0'),
      fetch('data/clinic_procedures.json?v=2.2.0'),
      fetch('data/nightlife.json?v=2.2.0')
    ]);
    CATALOG = await catR.json();
    CATALOG.forEach(it => { CAT_MAP[it.id] = it; });
    STORY = await stR.json();
    SCENES = await scR.json();
    NODES = await ndR.json();
    ENEMY_MOVES = await emR.json();
    ENCOUNTERS = await encR.json();
    TRAINING = await trR.json();
    SUB_MOVES = await smR.json();
    SUB_MOVES_MAP = {};
    (SUB_MOVES.moves || []).forEach(m => { SUB_MOVES_MAP[m.id] = m; });
    DOM_MOVES = await dmR.json();
    DOM_MOVES_MAP = {};
    (DOM_MOVES.moves || []).forEach(m => { DOM_MOVES_MAP[m.id] = m; });
    PRELUDES = await prR.json();
    COMBAT_LAYERS = await clLayR.json();
    SLAVES_POOL = await slvR.json();
    DAILY_CONTRACTS = await dcR.json();
    COMMISSIONS = await comR.json();
    SKILLS_TREE = await skR.json();
    SERA_DEMON = await sdR.json();
    NONSEX_ENEMY_MOVES = await nsR.json();
    CNC_DEFEATS = await cncR.json();
    PIERCINGS = await prcR.json();
    CLINIC_SUB_VISITS = await csvR.json();
    CLINIC_SERVICES = await csrR.json();
    PROPERTIES = await propR.json();
    DUNGEONS_WORLD = await dgR.json();
    PRIVATE_SESSIONS = await psR.json();
    BOUNTIES = await bnR.json();
    if (BOUNTIES && BOUNTIES.nodes) Object.assign(NODES, BOUNTIES.nodes);
    if (BOUNTIES && BOUNTIES.scontri) Object.assign(STORY.scontri, BOUNTIES.scontri);
    CLINIC = await clR.json();
    NIGHTLIFE = await nlR.json();
    if (NIGHTLIFE && NIGHTLIFE.scontri) Object.assign(STORY.scontri, NIGHTLIFE.scontri);
  } catch (err) {
    document.body.innerHTML = '<div style="padding:24px;color:#fecdd3;font-family:sans-serif"><h3>Errore di caricamento</h3><p>Avvia il gioco tramite server locale (GitHub Pages, Vercel o Live Server), non da file://. Dettaglio: ' + esc(err.message) + '</p></div>';
    return;
  }

  // Title Screen buttons
  $('btn-title-new').onclick = () => showCreateScreen();
  $('btn-title-continue').onclick = () => {
    sfx('click');
    try { state = JSON.parse(localStorage.getItem(SAVE_AUTO)); enterGame(); } catch (_) {}
  };
  $('btn-title-load').onclick = () => { sfx('click'); openMenuModal(); };
  $('btn-title-coll').onclick = () => { sfx('click'); openCollectiblesModal('galleria'); };
  $('btn-title-settings').onclick = () => { sfx('click'); openSettingsModal(); };
  $('btn-title-audio').onclick = () => {
    if (window.KharvenAudio) window.KharvenAudio.unlock();
    settings.muted = !settings.muted;
    saveSettings();
    if (!settings.muted) sfx('click');
  };

  // Character Creation buttons
  $('btn-back-to-title').onclick = () => { sfx('click'); showTitleScreen(); };
  $('btn-start-settings').onclick = () => { sfx('click'); openSettingsModal(); };

  const syncCortLabel = () => {
    const fcb = $('in-allow-femboy') ? $('in-allow-femboy').checked : true;
    const lbl = getCortigianoLabel(formGenere, fcb);
    if ($('cls-cort-lbl')) $('cls-cort-lbl').textContent = lbl.nome;
    if ($('cls-cort-sub')) $('cls-cort-sub').textContent = lbl.sub;
    renderClassDetails();
  };
  document.querySelectorAll('.seg-opt').forEach(b => b.onclick = () => {
    sfx('click');
    const grp = b.parentNode.dataset.seg;
    b.parentNode.querySelectorAll('.seg-opt').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    if (grp === 'genere') formGenere = b.dataset.val;
    if (grp === 'orientamento') formOrient = b.dataset.val;
    if (grp === 'attrazione') formAttr = b.dataset.val;
    if (formGenere === 'futa' && $('in-allow-futa')) $('in-allow-futa').checked = true;
    syncCortLabel();
  });
  if ($('in-allow-femboy')) $('in-allow-femboy').onchange = syncCortLabel;
  document.querySelectorAll('.cls-card').forEach(b => b.onclick = () => {
    sfx('click');
    document.querySelectorAll('.cls-card').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    formCls = b.dataset.cls;
    renderClassDetails();
  });
  renderClassDetails();

  // Clickable Topbar Stats, ? Guide, and Sera Bar
  document.querySelectorAll('[data-stat]').forEach(el => {
    el.onclick = () => { if (state) { sfx('click'); openStatModal(el.dataset.stat); } };
  });
  if ($('btn-guide-hint')) $('btn-guide-hint').onclick = () => { if (state) { sfx('click'); openGuideModal(); } };
  if ($('btn-skills-pill')) $('btn-skills-pill').onclick = () => { if (state) { sfx('click'); openSkillTreeModal(); } };
  if ($('btn-rep-pill')) $('btn-rep-pill').onclick = () => { if (state) { sfx('click'); openRepModal(); } };
  if ($('sera-bar')) $('sera-bar').onclick = () => { if (state) { sfx('click'); openSeraProfileModal(); } };
  const toggleMobileHudDrawer = () => {
    const hc = $('hud-collapsible');
    if (!hc) return;
    const folded = hc.classList.toggle('is-folded');
    const tb = document.querySelector('.hub-topbar');
    if (tb) tb.classList.toggle('is-drawer-open', !folded);
    if ($('btn-toggle-stats')) $('btn-toggle-stats').textContent = folded ? '▸' : '▾';
    if ($('mhm-chev')) $('mhm-chev').textContent = folded ? '▾' : '▴';
  };
  if ($('btn-toggle-stats')) $('btn-toggle-stats').onclick = toggleMobileHudDrawer;
  if ($('mob-hud-mini')) $('mob-hud-mini').onclick = () => { sfx('click'); toggleMobileHudDrawer(); };
  if ($('btn-mob-deck-toggle')) $('btn-mob-deck-toggle').onclick = () => {
    const pc = $('panel-combat');
    if (!pc) return;
    const folded = pc.classList.toggle('is-deck-folded');
    $('btn-mob-deck-toggle').textContent = folded ? '▴ Mostra Mosse' : '▾ Riduci Comandi';
    sfx('click');
  };
  document.querySelectorAll('[data-mct]').forEach(b => {
    b.onclick = () => { sfx('click'); setMobCombatTab(b.dataset.mct); };
  });


  $('form-new-game').onsubmit = (e) => {
    e.preventDefault();
    const hasSave = !!localStorage.getItem(SAVE_AUTO);
    if (hasSave) {
      if (!confirm('Esiste già una partita salvata in Auto-Save. Vuoi davvero iniziare una Nuova Partita e sovrascriverla?')) return;
      if (!confirm('Conferma finale: il salvataggio automatico attuale verrà sostituito. Procedere?')) return;
    }
    sfx('win');
    state = freshState({
      nome: $('in-name').value,
      genere: formGenere,
      orient: formOrient,
      attrazione: formAttr,
      cnc: $('in-cnc') ? $('in-cnc').checked : false,
      allowFemboy: $('in-allow-femboy') ? $('in-allow-femboy').checked : true,
      allowFuta: $('in-allow-futa') ? $('in-allow-futa').checked : false,
      classe: formCls
    });
    autoSave();
    enterGame();
  };
  $('btn-continue').onclick = () => {
    sfx('click');
    try { state = JSON.parse(localStorage.getItem(SAVE_AUTO)); enterGame(); } catch (_) {}
  };
  $('btn-modal-close').onclick = () => { sfx('click'); closeModal(); };
  $('modal-backdrop').onclick = (e) => { if (e.target === $('modal-backdrop')) closeModal(); };

  document.querySelectorAll('[data-modal]').forEach(b => b.onclick = () => {
    sfx('click');
    const m = b.dataset.modal;
    if (m === 'equip_pg') openEquipModal('pg', null);
    else if (m === 'prigioniere') openPrisonersModal();
    else if (m === 'tenda') openTendaModal();
    else if (m === 'borsa') openBagModal();
    else if (m === 'mappa') openMapModal();
    else if (m === 'collezionabili') openCollectiblesModal('galleria');
    else if (m === 'viaggio') openViaggioModal();
    else if (m === 'menu') openMenuModal();
  });

  if ($('btn-title-account')) $('btn-title-account').onclick = () => { sfx('click'); openAccountScreen(); };
  if ($('btn-account-back')) $('btn-account-back').onclick = () => { sfx('click'); closeAccountScreen(); };
  if ($('acc-go-recover')) $('acc-go-recover').onclick = () => { sfx('click'); setAccountView('recover'); };
  if ($('acc-back-login')) $('acc-back-login').onclick = () => { sfx('click'); setAccountView('login'); };
  document.querySelectorAll('[data-acc-tab]').forEach(b => b.onclick = () => {
    sfx('click'); setAccountView(b.dataset.accTab);
  });
  if ($('acc-view-login')) $('acc-view-login').onsubmit = async (e) => {
    e.preventDefault();
    const em = ($('acc-login-email').value || '').trim();
    const pw = $('acc-login-pass').value || '';
    setAccMsg('Accesso in corso...', '');
    try {
      await sbAuthRequest('/auth/v1/token?grant_type=password', em, pw);
      setAccMsg('Accesso effettuato! Verifica salvataggi Cloud...', 'ok');
      const remote = await cloudPull(true);
      if (remote && remote.updated_at && (!state || !state.updatedAt || new Date(remote.updated_at) > new Date(state.updatedAt))) {
        if (confirm('Trovato un salvataggio Cloud più recente (' + new Date(remote.updated_at).toLocaleString('it-IT') + '). Vuoi scaricarlo ora?')) {
          applyCloudBundle(remote.save_data);
          toast('☁ Partita allineata al Cloud!');
        }
      }
      setAccountView('profile');
      updateTitleAccountLabel();
    } catch (err) {
      setAccMsg(err.message || 'Credenziali non valide.', 'err');
    }
  };
  if ($('acc-view-signup')) $('acc-view-signup').onsubmit = async (e) => {
    e.preventDefault();
    const em = ($('acc-signup-email').value || '').trim();
    const pw = $('acc-signup-pass').value || '';
    const pw2 = $('acc-signup-pass2').value || '';
    if (pw !== pw2) { setAccMsg('Le due password non coincidono.', 'err'); return; }
    setAccMsg('Creazione profilo...', '');
    try {
      await sbAuthRequest('/auth/v1/signup', em, pw);
      if (state) await cloudPush(true);
      setAccMsg('Profilo creato e connesso al Cloud!', 'ok');
      setAccountView('profile');
      updateTitleAccountLabel();
    } catch (err) {
      setAccMsg(err.message || 'Impossibile creare il profilo.', 'err');
    }
  };
  if ($('acc-view-recover')) $('acc-view-recover').onsubmit = async (e) => {
    e.preventDefault();
    const em = ($('acc-recover-email').value || '').trim();
    setAccMsg('Invio email di recupero...', '');
    try {
      await sbRecoverPassword(em);
      setAccMsg('Email inviata! Controlla la posta (anche Spam) e apri il link per impostare la nuova password.', 'ok');
    } catch (err) {
      setAccMsg(err.message || 'Errore durante l\'invio.', 'err');
    }
  };
  if ($('acc-view-reset')) $('acc-view-reset').onsubmit = async (e) => {
    e.preventDefault();
    const pw = $('acc-reset-pass').value || '';
    const pw2 = $('acc-reset-pass2').value || '';
    if (pw !== pw2) { setAccMsg('Le due password non coincidono.', 'err'); return; }
    setAccMsg('Aggiornamento password...', '');
    try {
      await sbUpdatePassword(pw, recoveryAccessToken);
      recoveryAccessToken = null;
      setAccMsg('Password aggiornata con successo! Ora puoi accedere.', 'ok');
      setTimeout(() => setAccountView('login'), 900);
    } catch (err) {
      setAccMsg(err.message || 'Impossibile aggiornare la password.', 'err');
    }
  };
  if ($('acc-btn-push')) $('acc-btn-push').onclick = async () => {
    await cloudPush(false);
    if ($('acc-profile-status')) $('acc-profile-status').textContent = 'Stato: ' + cloudStatusText;
  };
  if ($('acc-btn-pull')) $('acc-btn-pull').onclick = async () => {
    await cloudPull(false);
    if ($('acc-profile-status')) $('acc-profile-status').textContent = 'Stato: ' + cloudStatusText;
  };
  if ($('acc-btn-logout')) $('acc-btn-logout').onclick = () => {
    sbSetSession(null);
    cloudStatusText = 'Disconnesso';
    updateTitleAccountLabel();
    setAccountView('login');
    setAccMsg('Disconnesso dal Cloud.', '');
  };
  updateTitleAccountLabel();
  checkRecoveryHashOnLoad();

  showTitleScreen();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init();

// ---------------- DEVELOPER ACCESS & KEYBOARD CONTROLS ----------------
let kharvenDevToggle = false;
function isKharvenDebug() {
  return kharvenDevToggle || new URLSearchParams(window.location.search).get('debug') === '1';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'Esc') {
    let closed = false;
    const lb = $('km-lightbox');
    if (lb && !lb.classList.contains('hidden')) { lb.classList.add('hidden'); closed = true; }
    const modal = $('modal-backdrop');
    if (modal && !modal.classList.contains('hidden')) { closeModal(); closed = true; }
    document.querySelectorAll('dialog[open]').forEach(d => { d.close(); closed = true; });
    const acc = $('screen-account');
    if (!closed && acc && !acc.classList.contains('hidden') && $('btn-account-back')) {
      $('btn-account-back').click(); closed = true;
    }
    const tb = document.querySelector('.hub-topbar.is-drawer-open');
    if (!closed && tb && window.innerWidth <= 860) {
      tb.classList.remove('is-drawer-open');
      if ($('hud-collapsible')) $('hud-collapsible').classList.add('is-folded');
      if ($('mhm-chev')) $('mhm-chev').textContent = '▾';
      closed = true;
    }
    if (closed) { e.preventDefault(); e.stopPropagation(); }
    return;
  }
  if (e.ctrlKey && e.altKey && e.shiftKey && e.code === 'KeyK' && !e.repeat) {
    e.preventDefault();
    kharvenDevToggle = !kharvenDevToggle;
    const modal = $('modal-backdrop');
    if (modal && !modal.classList.contains('hidden') && /^☰ Sistema/.test($('modal-title').textContent)) openMenuModal();
  }
}, true);
