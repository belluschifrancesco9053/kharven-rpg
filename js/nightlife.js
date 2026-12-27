/* ==========================================================================
   KHARVEN v2.2 — Modulo 7/8: Fossa, Bisca, Club, Caccia, Fiera, Pony, Taglie, Mercato Schiavi & Contratti
   ========================================================================== */
'use strict';

// ==========================================================================
// V1.7 LIVING CITY ACTIVITIES (NIGHT: FOSSA, BISCA, CLUB, HUNT · DAY: FIERA, PONY RACE)
// ==========================================================================

// 1. LA FOSSA DELLE LOTTE CLANDESTINE (5 UNIQUE CHAMPIONS + 4 FIGHT MODES + SUB RING FIGHT!)
function openFossaLotteModal() {
  ensureV1State();
  if (!isNightTime()) { openActivityBlockedModal('La Fossa è Chiusa di Giorno', 'La **Fossa delle Lotte Clandestine** apre solo la notte (**18:00–05:59**).', { needNight: true, retryFn: openFossaLotteModal }); return; }
  if (!NIGHTLIFE) return;
  const champs = NIGHTLIFE.pit_champions || [];
  const clearedN = champs.filter(ch => hasFlag(ch.flag)).length;
  const nextChamp = champs.find(ch => !hasFlag(ch.flag)) || null;
  const fightSubs = state.prigioniere.filter(p => !isSubSfinita(p));

  const headHtml =
    '<div class="m-card">' +
      '<div class="m-row"><strong>⚔ La Fossa delle Lotte Clandestine</strong><span class="night-badge">Campioni Battuti: ' + clearedN + '/5 · Vittorie: ' + (state.pitWins || 0) + '</span></div>' +
      '<div class="muted" style="font-size:12px">Sotto i magazzini del porto, sabbia rossa, bracieri e scommettitori assetati di sangue e carne. <b>Attenzione:</b> se perdi nella Fossa, il vincitore e la folla si prendono il <b>pegno sul tuo corpo</b> in mezzo all\'arena!</div>' +
    '</div>';

  const lvS = state.stats.lv || 1;
  const pFree = 75 + lvS * 18, xFree = 55 + lvS * 14;
  const pNaked = 105 + lvS * 22, xNaked = 70 + lvS * 16;
  const pDuo = 145 + lvS * 28, xDuo = 105 + lvS * 22;
  const pHand = 165 + lvS * 32, xHand = 115 + lvS * 24;
  const quickHtml =
    '<div class="m-card"><strong>⚔ Tabellone Ripetibile della Fossa (Scalato al tuo Lv.' + lvS + ' · Farm Oro &amp; EXP)</strong>' +
      '<div class="pit-grid">' +
        '<div class="pit-card"><div class="m-row"><strong>Incontro Libero (1 vs 1)</strong><span class="pill-gold">Posta 20 → +' + pFree + ' Oro · +' + xFree + ' XP</span></div><div class="muted" style="font-size:12px">Duello diretto nella sabbia scalato sul tuo livello attuale.</div><button type="button" class="btn-crimson" data-pit-q="free"' + (state.stats.oro < 20 ? ' disabled' : '') + '>Combatti (20 Oro)</button></div>' +
        '<div class="pit-card"><div class="m-row"><strong>🔥 Lotta Svestita nell\'Olio (1 vs 1)</strong><span class="pill-gold">Posta 25 → +' + pNaked + ' Oro · +' + xNaked + ' XP</span></div><div class="muted" style="font-size:12px">Nudi e unti d\'olio nella sabbia! Ottimo per farmare Maestrie Dom &amp; Sub.</div><button type="button" class="btn-crimson" data-pit-q="naked"' + (state.stats.oro < 25 ? ' disabled' : '') + '>Entra Nudo (25 Oro)</button></div>' +
        '<div class="pit-card"><div class="m-row"><strong>⚔ Coppia della Fossa (1 vs 2)</strong><span class="pill-gold">Posta 30 → +' + pDuo + ' Oro · +' + xDuo + ' XP</span></div><div class="muted" style="font-size:12px">Affronta due gladiatori insieme nella sabbia: paga pesante e tanta EXP!</div><button type="button" class="btn-crimson" data-pit-q="duo"' + (state.stats.oro < 30 ? ' disabled' : '') + '>Sfida Coppia (30 Oro)</button></div>' +
        '<div class="pit-card"><div class="m-row"><strong>⛓ Handicap in Vincoli (×3!)</strong><span class="pill-gold">Posta 35 → +' + pHand + ' Oro · +' + xHand + ' XP</span></div><div class="muted" style="font-size:12px">Inizi Bloccato nella sabbia! Se ribalti lo scontro incassi il triplo (+6 Timore).</div><button type="button" class="btn-sm pink" data-pit-q="handicap"' + (state.stats.oro < 35 ? ' disabled' : '') + '>Sfida in Vincoli (35 Oro)</button></div>' +
        '<div class="pit-card"><div class="m-row"><strong>⛓ Manda una Tua Sub sul Ring!</strong><span class="pill-gold">Scommessa 30 → +95 Oro</span></div><div class="muted" style="font-size:12px">Fai lottare una tua Prigioniera/Sottomessa (Forza, Magia e potenziamenti Clinici).</div>' +
          (fightSubs.length
            ? '<div class="chip-row">' + fightSubs.slice(0, 4).map(p => '<button type="button" class="btn-sm ok" data-pit-sub="' + p.id + '"' + (state.stats.oro < 30 ? ' disabled' : '') + '>' + esc(p.nome.split(',')[0]) + ' (30 Oro)</button>').join('') + '</div>'
            : '<span class="muted" style="font-size:12px">Serve almeno una Sub non Sfinita.</span>') +
        '</div>' +
      '</div>' +
    '</div>';

  const champsHtml =
    '<div class="m-card"><strong>🏆 Classifica dei 5 Campioni Unici della Fossa</strong>' +
      '<div class="pit-grid">' + champs.map(ch => {
        const done = hasFlag(ch.flag);
        const isNext = nextChamp && nextChamp.id === ch.id;
        const locked = !done && !isNext;
        return '<div class="pit-card' + (done ? ' is-cleared' : locked ? ' is-locked' : '') + '">' +
          '<div class="m-row"><strong>Rank ' + ch.rank + ' · ' + esc(ch.nome) + '</strong><span class="pill-gold">' + (done ? '✓ Battuto' : 'Lv.' + ch.lv) + '</span></div>' +
          '<div class="buff-txt">Posta ' + ch.entry_oro + ' Oro → Premio ' + ch.prize_oro + ' Oro · +' + ch.xp + ' XP' + (ch.capturable ? ' · ⛓ Catturabile!' : '') + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(ch.desc) + '</div>' +
          (done ? '<span class="owned-pill">✓ Sconfitto nella Sabbia</span>'
            : locked ? '<span class="muted" style="font-size:12px">🔒 Batti prima il Rank ' + (ch.rank - 1) + '</span>'
              : '<button type="button" class="btn-crimson" data-pit-champ="' + ch.id + '"' + (state.stats.oro < ch.entry_oro ? ' disabled' : '') + '>Sfida Rank ' + ch.rank + ' (' + ch.entry_oro + ' Oro) ⚔</button>') +
        '</div>';
      }).join('') + '</div>' +
    '</div>';

  openModal('⚔ La Fossa delle Lotte Clandestine', headHtml + champsHtml + quickHtml);

  $('modal-body').querySelectorAll('[data-pit-q]').forEach(b => b.onclick = () => {
    if ((state.stats.ene || 0) < 10) { openActivityBlockedModal('Energia Bassa per la Fossa', 'Servono almeno **10% ENE** per scendere nella sabbia della Fossa.', { needEne: true, retryFn: openFossaLotteModal }); return; }
    const mode = b.dataset.pitQ;
    let cfg;
    if (mode === 'naked') {
      cfg = { scontro: 'fossa_quick_naked', entry: 25, prize: pNaked, xp: xNaked, mode: 'naked', title: 'Lotta Svestita della Fossa', scaleLv: lvS };
    } else if (mode === 'handicap') {
      cfg = { scontro: 'fossa_quick_1', entry: 35, prize: pHand, xp: xHand, mode: 'handicap', title: 'Sfida in Vincoli (×3)', scaleLv: lvS };
    } else if (mode === 'duo') {
      const duoId = 'fossa_quick_duo_dyn';
      STORY.scontri[duoId] = {
        id: duoId, nome: 'Coppia della Fossa (1 vs 2)',
        descrizione: 'Due gladiatori assetati di sangue scendono insieme nella sabbia rossa per accerchiarti davanti agli scommettitori urlanti!',
        nemici: [
          { nome: 'Drago, Gladiatore della Fossa', livello: lvS, genere: 'uomo', ruolo: 'Bloccante', arma: 'arma_cestus_arena', abiti: 'Scomposto', hp_max: 40 + lvS * 12, libido_max: 48 + lvS * 8, atk: 10 + lvS * 2, def: 6 + lvS, erotic_pwr: 10 + lvS * 2, debolezze: ['Piacere', 'Vincolo'], resistenze: [] },
          { nome: 'Vix, Frustatrice dell\'Arena', livello: lvS, genere: 'donna', ruolo: 'Provocatore', arma: 'arma_frusta_serpente', abiti: 'Scomposto', hp_max: 34 + lvS * 10, libido_max: 44 + lvS * 8, atk: 9 + lvS * 2, def: 5 + lvS, erotic_pwr: 12 + lvS * 2, debolezze: ['Fisico', 'Vincolo'], resistenze: [] }
        ]
      };
      cfg = { scontro: duoId, entry: 30, prize: pDuo, xp: xDuo, mode: 'duo', title: 'Coppia della Fossa (1 vs 2)', scaleLv: lvS };
    } else {
      cfg = { scontro: 'fossa_quick_1', entry: 20, prize: pFree, xp: xFree, mode: 'free', title: 'Incontro Libero della Fossa', scaleLv: lvS };
    }
    if (state.stats.oro < cfg.entry) return;
    state.stats.oro -= cfg.entry;
    closeModal();
    openCombatPrelude(cfg.scontro, { pitMeta: cfg });
  });

  $('modal-body').querySelectorAll('[data-pit-champ]').forEach(b => b.onclick = () => {
    if ((state.stats.ene || 0) < 20) { toast('💤 Sei troppo Esausto (ENE < 20%) per sfidare un Campione!'); return; }
    const ch = champs.find(x => x.id === b.dataset.pitChamp);
    if (!ch || state.stats.oro < ch.entry_oro) return;
    state.stats.oro -= ch.entry_oro;
    closeModal();
    openCombatPrelude(ch.scontro_id, {
      pitMeta: { entry: ch.entry_oro, mode: ch.rank === 2 ? 'naked' : 'champ', champId: ch.id, flag: ch.flag, prize: ch.prize_oro, xp: ch.xp, title: ch.nome, capturable: ch.capturable, trofeo: ch.trofeo || null }
    });
  });

  $('modal-body').querySelectorAll('[data-pit-sub]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.pitSub);
    if (!p || state.stats.oro < 30) return;
    state.stats.oro -= 30;
    runSubPitMatch(p);
  });
}

function runSubPitMatch(p) {
  ensureSubStats(p);
  const P = p.nome.split(',')[0];
  const pwr = (p.forza || 10) * 2 + (p.magia || 8) + Math.round(((p.clinicMods && p.clinicMods.bonusHp) || 0) * 0.4) + Math.floor(Math.random() * 18);
  const oppPwr = 30 + Math.floor(Math.random() * 20);
  const won = pwr >= oppPwr;
  p.energy = clamp(p.energy - 28, 0, 100);
  advanceMinutes(45);
  spendEnergy(8, false);
  closeModal();
  if (won) {
    state.stats.oro += 75;
    state.pitWins = (state.pitWins || 0) + 1;
    addRep(5, 0);
    p.obbedienza = clamp((p.obbedienza || 0) + 6, 0, 100);
    sfx('win');
    setEvent('🏆 ' + P + ' Vince nella Fossa! (+75 Oro)', 'Mandi **' + P + '** nella sabbia rossa al centro delle urla della folla! Sotto il tuo sguardo padrone dalla balaustra, **' + P + '** schiva una presa sporca, ribalta l\'avversaria nella polvere e la inchioda a terra con una forbice spietata finché il banditore non fischia la vittoria!\n\nIncassi **75 Oro** netti tra gli applausi mentre **' + P + '** risale fiera ai tuoi piedi (+6% Obbedienza, +5 Timore)!', ['+75 Oro', '+5 Timore', '+6% Obb. ' + P]);
  } else {
    addRep(0, 4);
    p.stress = clamp((p.stress || 0) + 18, 0, 100);
    p.voglia = clamp((p.voglia || 20) + 30, 0, 100);
    setEvent('Sconfitta di ' + P + ' nella Fossa', '**' + P + '** lotta con ferocia nella sabbia, ma l\'avversaria la coglie scoperta strappandole gli abiti e inchiodandola a terra davanti agli scommettitori urlanti! Perdi la puntata di 30 Oro e riprendi **' + P + '** rossa di vergogna e ansimante prima di lasciare l\'arena.', ['-30 Oro', '+18 Stress ' + P, '+4 Preda']);
  }
  autoSave();
}

function resolvePitFightResult(won, meta) {
  ensureV1State();
  const badges = [];
  if (won) {
    state.pitWins = (state.pitWins || 0) + 1;
    if (meta.prize) { state.stats.oro += meta.prize; badges.push('+' + meta.prize + ' Oro'); }
    if (meta.xp) awardXp(meta.xp, badges);
    if (meta.flag) addFlag(meta.flag);
    if (meta.trofeo) { unlockColl('trofei', meta.trofeo); badges.push('🏆 Trofeo Fossa!'); }
    const timAdd = meta.mode === 'handicap' ? 7 : (meta.champId === 'pit_champ_5' ? 15 : 5);
    addRep(timAdd, 0); badges.push('+' + timAdd + ' Timore');

    // Offer physical capture if Champion is capturable (Zara or Astrid!) and not yet owned!
    if (meta.capturable && !state.prigioniere.some(x => x.id === meta.capturable.id)) {
      const tool = getAvailableCaptureTool();
      const capObj = meta.capturable;
      const C = capObj.nome.split(',')[0];
      openModal('🏆 Vittoria nella Fossa · ' + meta.title,
        '<div class="m-card"><div class="scene-desc" style="font-size:15.5px">' + fmtProse(
          'La Fossa esplode in un boato assordante mentre **' + C + '** crolla nella sabbia rossa ai tuoi stivali, ansante e sconfitta! Il banditore alza il tuo braccio versandoti **' + meta.prize + ' Oro** mentre **' + C + '** ti fissa dal basso con un misto di furia e resa bollente: «Hai vinto secondo le leggi della Fossa… adesso decidi tu cosa fare di me.»'
        ) + '</div></div>' +
        '<div class="chip-row">' +
          (tool
            ? '<button type="button" class="btn-crimson" id="pf-cap">⛓ Usa ' + esc(tool.nome) + ': Piega ' + esc(C) + ' nella sabbia e portala al Covo! (Cattura)</button>'
            : '<button type="button" class="btn-sm" disabled>🔒 Cattura ' + esc(C) + ' (Serve Corda/Collare in Borsa!)</button>') +
          '<button type="button" class="btn-sm ok" id="pf-gold">Prendi solo il Premio (+35 Oro bonus di acclamazione) e sali in trionfo</button>' +
        '</div>');
      if ($('pf-cap')) $('pf-cap').onclick = () => {
        const p = clone(capObj);
        p.equip = emptyEquip(); p.mansione = 'covo';
        const usedT = consumeCaptureToolForPrisoner(p);
        state.prigioniere.push(p);
        badges.push('Catturata: ' + C, 'Usato: ' + usedT.nome);
        closeModal();
        setEvent('🏆 Trionfo & Cattura nella Fossa — ' + C, 'Schiacci **' + C + '** nella sabbia calda davanti agli scommettitori in delirio, le fai scattare **' + usedT.nome + '** al collo e la trascini fuori dall\'arena direttamente verso il tuo Covo!', badges);
        autoSave();
      };
      $('pf-gold').onclick = () => {
        state.stats.oro += 35; badges.push('+35 Oro Acclamazione');
        closeModal();
        setEvent('🏆 Trionfo nella Fossa — ' + meta.title, 'Alzi le braccia sotto i bracieri cremisi incassando il premio e le monete lanciate dagli spalti (+35 Oro extra)!', badges);
        autoSave();
      };
      return;
    }

    const winProse = meta.champId === 'pit_champ_5'
      ? 'Con un ultimo colpo devastante **Re Vargo** si abbatte nella sabbia rossa facendo tremare il pavimento sotterraneo! Un silenzio incredulo cala per un istante sulla Fossa, poi l\'arena esplode gridando il tuo nome: il banditore ti consegna la **Corona di Ferro della Fossa Clandestina** e **' + meta.prize + ' Oro**! Da stanotte sei il **Campione Indiscusso** dell\'arena sotterranea!'
      : 'Abbatti **' + meta.title + '** nella sabbia rossa sotto il boato degli scommettitori! Il banditore ti conta subito **' + meta.prize + ' Oro** sonanti sul palmo mentre la folla scandisce il tuo nome.';
    setEvent('🏆 Vittoria nella Fossa Clandestina!', winProse, badges);
    autoSave();
    return;
  }

  // DEFEAT IN THE PIT: REAL PUBLIC BODY PLEDGE!
  addRep(0, 9);
  state.stats.hp = Math.max(25, Math.round(state.stats.hp_max * 0.40));
  state.stats.libido = 0;
  state.stats.dom_sub = clamp(state.stats.dom_sub - 7, -50, 50);
  const pledgeBadges = ['Sconfitta nella Fossa', '+9 Fama da Preda', '-7 Dom'];
  let extraPledge = '';
  if (!state.equip.bocca && Math.random() < 0.50) {
    state.equip.bocca = 'bavaglio_sfera';
    extraPledge = ' Prima di buttarti fuori nei vicoli ti stringono un **Bavaglio a Sfera** tra i denti tra le risa della folla!';
    pledgeBadges.push('Chiuso: Bavaglio a Sfera');
  } else if (!state.equip.posteriore && Math.random() < 0.50) {
    state.equip.posteriore = 'plug_piccolo';
    extraPledge = ' Come ricordo della sconfitta ti infilano un **Plug Anale d\'Acciaio** prima di cacciarti fuori dall\'arena!';
    pledgeBadges.push('Chiuso: Plug Anale');
  }
  setEvent('🔥 Pegno della Fossa — Umiliazione nell\'Arena', 'Crolli nella sabbia rossa senza più forze e il gong segna la tua sconfitta! Nella Fossa Clandestina chi perde paga davanti a tutti: **' + meta.title + '** ti strappa via gli ultimi panni tra i fischi degli spalti, ti inchioda al palo centrale e si prende il tuo corpo tra schiaffi, palpate e spinte spietate sotto gli occhi di cinquanta scommettitori urlanti fino a farti venire tremante di vergogna!' + extraPledge, pledgeBadges);
  autoSave();
}

// 2. LA BISCA DEL PEGNO CORPORALE (ONLY NIGHT!)
function openBiscaModal() {
  ensureV1State();
  if (!isNightTime()) { openActivityBlockedModal('Bisca Clandestina Chiusa', 'La **Bisca del Pegno Corporale** apre solo la sera e la notte (**18:00–05:59**).', { needNight: true, retryFn: openBiscaModal }); return; }
  if ((state.stats.ene || 0) < 10) { openActivityBlockedModal('Troppo Esausto per la Bisca', 'Ti servono almeno **10% ENE** per sederti al tavolo dei dadi truccati. Recupera energia subito qui sotto:', { needEne: true, retryFn: openBiscaModal }); return; }
  const spareClothes = (state.wardrobe || []).filter(w => w.qty > 0 && CAT_MAP[w.id]);
  const partySubs = getActivePartyMembers();

  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>🎲 La Bisca del Pegno Corporale</strong><span class="night-badge">Oro: ' + state.stats.oro + ' · Dadi Truccati</span></div>' +
      '<div class="scene-desc" style="font-size:15px">' + fmtProse(
        'Dietro la tenda pesante di un magazzino sul canale, fumo di tabacco speziato e risate basse avvolgono un lungo tavolo verde circondato da mercanti viziosi e due nobili mascherati della **Corte di Velluto**. Il croupier fa tintinnare tre dadi d\'osso nero: «Qui si vince oro pesante — ma se non vuoi rischiare monete, accettiamo pegni molto più interessanti…»'
      ) + '</div>' +
    '</div>' +
    '<div class="m-card"><strong>Scegli la tua Puntata al Tavolo</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="bs-gold"' + (state.stats.oro < 25 ? ' disabled' : '') + '>🎲 Punta 25 Oro (Vinci +55 Oro se batti il banco!)</button>' +
      (spareClothes.length
        ? '<button type="button" class="btn-sm ok" id="bs-cloth">👗 Punta 1 Vestito di Scorta (' + esc(CAT_MAP[spareClothes[0].id].nome.split(' ')[0]) + ' → Vinci +50 Oro!)</button>'
        : '<button type="button" class="btn-sm" disabled>👗 Punta Vestito di Scorta (Nessuno in scorta)</button>') +
      (partySubs.length
        ? '<button type="button" class="btn-sm pink" id="bs-sub">⛓ Punta 1 Ora di ' + esc(partySubs[0].nome.split(',')[0]) + ' al Tavolo (Vinci +110 Oro!)</button>'
        : '<button type="button" class="btn-sm" disabled>⛓ Punta una Sub al Guinzaglio (Porta una Sub in scorta)</button>') +
      '<button type="button" class="btn-sm danger" id="bs-self">🔥 Metti in Pegno TE STESSO sul Tavolo (Gratis → Vinci +85 Oro o paghi lì davanti a tutti!)</button>' +
    '</div></div>';

  openModal('🎲 La Bisca del Pegno Corporale', html);

  const rollGame = (stakeKind) => {
    advanceMinutes(35);
    spendEnergy(10, false);
    const pRoll = 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6) + (effStat('spd') >= 14 ? 1 : 0);
    const bRoll = 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
    const win = pRoll >= bRoll;
    closeModal();

    if (stakeKind === 'gold') {
      if (win) {
        state.stats.oro += 30; sfx('win');
        setEvent('🎲 Banco Battuto! (' + pRoll + ' vs ' + bRoll + ')', 'I tuoi dadi d\'osso rotolano sul panno verde battendo la mano del mercante mascherato! Raccogli **+30 Oro netti** (+55 incassati) tra gli sbuffi del tavolo.', ['+30 Oro netti', 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      } else {
        state.stats.oro = Math.max(0, state.stats.oro - 25);
        setEvent('🎲 Mano Persa alla Bisca (' + pRoll + ' vs ' + bRoll + ')', 'Il nobile mascherato ride mostrando un punteggio più alto e rastrella le tue **25 monete** sul panno verde.', ['-25 Oro', 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      }
    } else if (stakeKind === 'cloth') {
      const it = CAT_MAP[spareClothes[0].id];
      if (win) {
        state.stats.oro += 50; sfx('win');
        setEvent('🎲 Vestito Salvo & Banco Svuotato! (' + pRoll + ' vs ' + bRoll + ')', 'Tieni stretto **' + it.nome + '** e ti porti via **+50 Oro** dal tavolo lasciando i mercanti a bocca asciutta!', ['+50 Oro', 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      } else {
        removeBag(it.id, 1);
        setEvent('🎲 Pegno Ritirato (' + pRoll + ' vs ' + bRoll + ')', 'Perdi il lancio secco: il croupier confisca **' + it.nome + '** dal tuo scomparto Vestiti di scorta tra le risate del tavolo.', ['Perso: ' + it.nome, 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      }
    } else if (stakeKind === 'sub') {
      const sub = partySubs[0], S = sub.nome.split(',')[0];
      if (win) {
        state.stats.oro += 110; addRep(5, 0); sfx('win');
        setEvent('🎲 Colpo Grosso con ' + S + '! (' + pRoll + ' vs ' + bRoll + ')', 'Schiacci il lancio del nobile della Corte! **' + S + '** resta intatta al tuo fianco mentre incassi un mucchio sonante di **+110 Oro** sotto gli sguardi invidiosi dell\'intera Bisca!', ['+110 Oro', '+5 Timore', 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      } else {
        sub.obbedienza = clamp((sub.obbedienza || 40) + 8, 0, 100);
        sub.stress = clamp((sub.stress || 0) + 18, 0, 100);
        sub.voglia = clamp((sub.voglia || 20) + 35, 0, 100);
        addRep(2, 3);
        setEvent('🎲 Pegno Pagato con ' + S + ' (' + pRoll + ' vs ' + bRoll + ')', 'I dadi tradiscono la tua mano! Secondo le regole ferree della Bisca tieni il guinzaglio mentre i nobili mascherati si prendono la loro ora bollente con **' + S + '** proprio sul tavolo da gioco tra risa, baci forzati e mani ovunque finché non saldate il debito.', ['Debito Saldato', '+8% Obb. ' + S, '+18 Stress ' + S]);
      }
    } else {
      // Self body pledge!
      if (win) {
        state.stats.oro += 85; addRep(4, 0); sfx('win');
        setEvent('🎲 Nervi d\'Acciaio — +85 Oro! (' + pRoll + ' vs ' + bRoll + ')', 'Senza nemmeno mettere una moneta sul tavolo sconfiggi il banco col sorriso freddo! Il nobile mascherato sbianca contandoti **+85 Oro** sull\'unghia mentre l\'intera sala applaude il tuo fegato!', ['+85 Oro', '+4 Timore', 'Dadi: ' + pRoll + ' vs ' + bRoll]);
      } else {
        state.stats.libido = clamp(state.stats.libido + 45, 0, state.stats.libido_max);
        state.stats.dom_sub = clamp(state.stats.dom_sub - 7, -50, 50);
        addRep(0, 10);
        awardPgSubTrain('servizio', 35);
        awardPgSubTrain('gola', 30);
        setEvent('🔥 Debito Corporale sul Tavolo! (' + pRoll + ' vs ' + bRoll + ')', 'Il dado nero si ferma contro di te e un boato osceno esplode attorno al tavolo verde! I giocatori ti tirano sopra il panno spogliandoti a metà e riscuotendo il pegno uno dopo l\'altro — tra bocca, mani e spinte spietate sotto le lanterne basse finché non ti lasciano crollare ansimante ma col debito chiuso!', ['+45 Voglia', '+10 Fama da Preda', '-7 Dom', '+XP Sub Servizio/Gola']);
      }
    }
    autoSave();
  };

  $('bs-gold').onclick = () => rollGame('gold');
  if ($('bs-cloth')) $('bs-cloth').onclick = () => rollGame('cloth');
  if ($('bs-sub')) $('bs-sub').onclick = () => rollGame('sub');
  $('bs-self').onclick = () => rollGame('self');
}

// 3. IL PALCO DEL VIZIO — CLUB SOTTERRANEO (ONLY NIGHT!)
function openClubVizioModal() {
  ensureV1State();
  if (!isNightTime()) { openActivityBlockedModal('Palco del Vizio Chiuso', 'Il **Palco del Vizio** apre solo dalle **18:00 alle 05:59**.', { needNight: true, retryFn: openClubVizioModal }); return; }
  const elapsed = (state.totalMin || 0) - (state.lastClubMin || -9999);
  if (elapsed < 60) {
    openActivityBlockedModal('Cambio Turno sul Palco', 'Sei appena sceso dal **Palco del Vizio**: il prossimo spettacolo inizia fra **' + (60 - elapsed) + ' minuti** (fai un giro o un incarico nel frattempo!).', {});
    return;
  }
  if ((state.stats.ene || 0) < 10) { openActivityBlockedModal('Troppo Esausto per il Club', 'Ti servono almeno **10% ENE** per salire sul Palco del Vizio. Recupera energia subito:', { needEne: true, retryFn: openClubVizioModal }); return; }

  const aSet = activeSetOn(state);
  const partySubs = getActivePartyMembers();
  const aToyClub = activeToySetOn(state);
  const setBonusOro = (aSet ? (aSet.def.kind === 'sub' ? 95 : 85) : (isPlayerNakedOrHalf() ? 68 : 48)) + (aToyClub ? 25 : 0);

  const html =
    '<div class="m-card">' +
      '<div class="m-row"><strong>🔥 Il Palco del Vizio — Club Sotterraneo</strong><span class="night-badge">' + (aSet ? '★ ' + esc(aSet.def.nome) : (isPlayerNakedOrHalf() ? 'Nudo!' : 'Ingresso Notturno')) + '</span></div>' +
      '<div class="scene-desc" style="font-size:15px">' + fmtProse(
        'Scendi i gradini di velluto consunto fino al cuore proibito dei Bassifondi: incenso caldo, musica lenta di archi e un grande palco circolare illuminato da bracieri rossi dove performer incatenati, conigliette in vernice e padroni mascherati si esibiscono davanti ai ricchi clienti di passaggio dalla Corte di Velluto.'
      ) + '</div>' +
    '</div>' +
    '<div class="m-card"><strong>Cosa vuoi fare stanotte nel Club?</strong><div class="chip-row">' +
      '<button type="button" class="btn-crimson" id="cv-dom"' + (state.stats.oro < 25 ? ' disabled' : '') + '>👑 Paga 25 Oro — Sali come Padrone e usa il Performer legato sul Palco (+6 Dom, +5 Timore, Libido 0)</button>' +
      '<button type="button" class="btn-sm pink" id="cv-stage">🔥 Sali sul Palco a Esibirti ' + (aSet ? 'col tuo ' + esc(aSet.def.nome) : (isPlayerNakedOrHalf() ? 'Completamente Nudo' : 'Sotto i Bracieri')) + ' (+' + setBonusOro + ' Oro!)</button>' +
      (partySubs.length
        ? '<button type="button" class="btn-sm ok" id="cv-duo">⛓ Spettacolo di Coppia sul Palco con ' + esc(partySubs[0].nome.split(',')[0]) + ' (+95 Oro, +8 Timore, +10% Obb.!)</button>'
        : '') +
      '<button type="button" class="btn-sm" id="cv-drink"' + (state.stats.oro < 15 ? ' disabled' : '') + '>🍷 Bevi in Privé ascoltando pettegolezzi sulla Corte di Velluto (-15 Oro, +25 XP, +20 MP)</button>' +
    '</div></div>';

  const villaHtml = currentPropertyRank() < 3
    ? '<div class="m-card"><div class="m-row"><strong>🏠 Tenutaria del Club — Acquista Proprietà #4 (Villa delle Lanterne Cremisi)</strong><span class="pill-gold">12 Sub · Permuta 100%!</span></div><div class="muted" style="font-size:12px">Include Camera delle Sospensioni, Celle d\'Isolamento e Salone VIP Mobili Umani.</div><button type="button" class="btn-crimson" id="cv-buy-villa">Tratta con la Tenutaria →</button></div>'
    : '';
  openModal('🔥 Il Palco del Vizio · Club Sotterraneo', html + villaHtml);
  if ($('cv-buy-villa')) $('cv-buy-villa').onclick = () => openBuyPropertyNpcModal('villa_lanterne');

  const endClub = (title, prose, badges) => {
    state.lastClubMin = state.totalMin || 0;
    advanceMinutes(60);
    spendEnergy(15, false);
    closeModal();
    setEvent(title, prose, badges);
    autoSave();
  };

  $('cv-dom').onclick = () => {
    state.stats.oro -= 25; state.stats.libido = 0; state.stats.dom_sub = clamp(state.stats.dom_sub + 6, -50, 50); addRep(5, 0);
    sfx('win');
    endClub('Padrone sul Palco del Vizio', 'Sali i gradini del palco circolare versando 25 monete al gestore: al centro un performer bendato e legato alla croce di legno trema appena sente le tue mani calde. Davanti agli applausi della sala lo domini senza riserve alternando frustino, dita e ritmo feroce finché non crolla in estasi sotto gli occhi ammirati della platea!', ['-25 Oro', '+6 Dom', '+5 Timore', 'Libido 0']);
  };

  $('cv-stage').onclick = () => {
    state.stats.oro += setBonusOro;
    const isDomSet = aSet && (aSet.def.id === 'mistress' || aSet.def.id === 'rigger');
    if (isDomSet) {
      addRep(6, 0); state.stats.dom_sub = clamp(state.stats.dom_sub + 5, -50, 50);
    } else {
      addRep(0, 8); state.stats.dom_sub = clamp(state.stats.dom_sub - 5, -50, 50); state.stats.libido = clamp(state.stats.libido + 32, 0, 100);
      awardPgSubTrain('servizio', 30);
    }
    const perfProse = isDomSet
      ? 'Appena sali sotto i bracieri nel tuo **' + aSet.def.nome + '**, due clienti volontari si buttano letteralmente ai tuoi stivali! Conducesi uno spettacolo magistrale di corde, frustino e comandi secchi facendo piovere **+' + setBonusOro + ' Oro** sul palco tra il rispetto assoluto della sala!'
      : (aSet
        ? 'Il tuo **' + aSet.def.nome + '** accende all\'istante la platea del Club! Ti muovi sinuos{o/a} sotto la luce cremisi stuzzicando le prime file, lasciando che mani calde ti infilino monete d\'oro ovunque finché non raccogli un bottino bollente di **+' + setBonusOro + ' Oro**!'
        : 'Sali sul palco spogliandoti sotto gli applausi e i fischi dei ricchi clienti notturni: reggi il calore degli sguardi e delle mani lunghe in prima fila fino a scendere col sangue in fiamme e **+' + setBonusOro + ' Oro** in mance!');
    sfx('win');
    endClub('Spettacolo sul Palco del Vizio (+' + setBonusOro + ' Oro)', perfProse, ['+' + setBonusOro + ' Oro', isDomSet ? '+6 Timore' : '+8 Preda', '-15% ENE']);
  };

  if ($('cv-duo')) $('cv-duo').onclick = () => {
    const sub = partySubs[0], S = sub.nome.split(',')[0];
    state.stats.oro += 95; addRep(8, 0); state.stats.libido = 0; state.stats.dom_sub = clamp(state.stats.dom_sub + 6, -50, 50);
    sub.obbedienza = clamp((sub.obbedienza || 40) + 10, 0, 100);
    sub.voglia = clamp((sub.voglia || 20) + 35, 0, 100);
    sfx('win');
    endClub('Spettacolo di Coppia con ' + S + ' (+95 Oro)', 'Conduci **' + S + '** al guinzaglio dritto al centro del Palco del Vizio sotto le luci scarlatte! La platea impazzisce mentre la pieghi davanti a tutti, esibendo il tuo controllo assoluto tra comandi secchi, baci profondi e orgasmo in pubblico: piovono **+95 Oro** di mance e il tuo nome risuona in tutto il Club!', ['+95 Oro', '+8 Timore', '+10% Obb. ' + S]);
  };

  $('cv-drink').onclick = () => {
    state.stats.oro -= 15; state.stats.mp = clamp(state.stats.mp + 20, 0, state.stats.mp_max);
    const b = ['-15 Oro', '+20 MP']; awardXp(25, b);
    endClub('Sussurri nel Privé del Club', 'Sorseggi assenzio scuro nell\'ombra ascoltando due cortigiani brilli della **Corte di Velluto** spifferare nomi dei saloni d\'asta e delle logge che ti aspettano nel Capitolo 2 (+25 XP, +20 MP).', b);
  };
}

// 4. RONDA & CACCIA NOTTURNA NEI VICOLI (ONLY NIGHT!)
function openCacciaNotteModal() {
  ensureV1State();
  if (!isNightTime()) { openActivityBlockedModal('Vicoli Tranquilli di Giorno', 'La **Ronda & Caccia Notturna** è attiva solo dopo le **18:00**.', { needNight: true, retryFn: openCacciaNotteModal }); return; }
  const elapsed = (state.totalMin || 0) - (state.lastNightHuntMin || -9999);
  if (elapsed < 60) {
    openActivityBlockedModal('Vicoli Appena Battuti', 'Hai appena completato una ronda notturna: lascia calmare le acque ancora **' + (60 - elapsed) + ' minuti**.', {});
    return;
  }
  if ((state.stats.ene || 0) < 10) { openActivityBlockedModal('Troppo Esausto per la Ronda', 'Ti servono almeno **10% ENE** per battere i vicoli di notte. Recupera energia:', { needEne: true, retryFn: openCacciaNotteModal }); return; }
  if (!NIGHTLIFE || !NIGHTLIFE.night_hunts || !NIGHTLIFE.night_hunts.length) return;
  state.lastNightHuntMin = state.totalMin || 0;
  advanceMinutes(30);
  spendEnergy(6, false);
  const pool = NIGHTLIFE.night_hunts.filter(e => !(e.id === 'nh_tetto_sera' && !state.sera.sveglia));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  startRandomEncounter(pick);
}

// 5. FIERA DEI MERCANTI & SARTO DEI CANALI (ONLY DAY!)
function openFieraGiornoModal() {
  ensureV1State();
  if (isNightTime()) { toast('La Fiera dei Mercanti chiude al tramonto (06:00–17:59)!'); return; }
  const daySeed = Math.floor((state.totalMin || 0) / 1440);
  const normPool = CATALOG.filter(it => it.shop === 'bottega' && it.tab === 'vestiario' && it.prezzo <= 75);
  const deal1 = normPool.length ? normPool[(daySeed * 7 + 3) % normPool.length] : null;
  const deal2 = normPool.length ? normPool[(daySeed * 13 + 11) % normPool.length] : null;
  const deals = [deal1, deal2, CAT_MAP['lubrificante_alchemico'], CAT_MAP['pozione_cura']].filter(Boolean);
  const workCool = ((state.totalMin || 0) - (state.lastDayFairWorkMin || -9999)) < 360;

  const dealsHtml = deals.map(it => {
    const p = Math.max(8, Math.round(effectivePrice(it.prezzo) * 0.70));
    return '<div class="set-row"><div><b>' + esc(it.nome) + '</b><div class="muted" style="font-size:12px">Offerta del Giorno (-30%!) · ' + esc(it.buff_txt) + '</div></div>' +
      '<button type="button" class="btn-sm ok" data-fg-buy="' + it.id + '" data-fg-p="' + p + '"' + (state.stats.oro < p ? ' disabled' : '') + '>Compra (' + p + ' Oro)</button></div>';
  }).join('');

  const html =
    '<div class="m-card"><div class="m-row"><strong>☀ Fiera dei Mercanti &amp; Sarto dei Canali</strong><span class="day-badge">Solo Giorno · Oro: ' + state.stats.oro + '</span></div>' +
    '<div class="muted" style="font-size:12px">Di giorno i sarti onesti stendono banchi di stoffe fresche e provviste scontate del 30% rispetto al prezzo base.</div></div>' +
    '<div class="m-card"><div class="m-row"><strong>🧵 Sarto dei Canali — Riparazione Abiti</strong><span class="pill-gold">' + getDamagedList().length + ' strappati</span></div>' +
      '<div class="muted" style="font-size:12px">Ricuce qualsiasi vestito danneggiato in battaglia al 20% del prezzo di listino.</div>' +
      '<button type="button" class="btn-sm ok" id="fg-tailor">Apri Sarto dei Canali</button></div>' +
    '<div class="m-card"><strong>Offerte Scontate di Oggi (-30%)</strong>' + dealsHtml + '</div>' +
    '<div class="m-card"><strong>Commissione Diurna Pulita (Senza Risse)</strong>' +
      '<div class="muted" style="font-size:12px">Scorta un carro di stoffe da un ponte all\'altro alla luce del sole (+28 Oro, +18 XP, -15% ENE, cooldown 6h).</div>' +
      '<button type="button" class="btn-crimson" id="fg-work"' + (workCool || (state.stats.ene || 0) < 20 ? ' disabled' : '') + '>' + (workCool ? '⏳ Già fatta (attendi cambio turno)' : 'Accetta Scorta Diurna (+28 Oro)') + '</button>' +
    '</div>';

  openModal('☀ Fiera dei Mercanti (Solo Giorno)', html);
  if ($('fg-tailor')) $('fg-tailor').onclick = () => openTailorModal(false);
  $('modal-body').querySelectorAll('[data-fg-buy]').forEach(b => b.onclick = () => {
    const id = b.dataset.fgBuy, pr = Number(b.dataset.fgP);
    if (state.stats.oro < pr) return;
    if (isWardrobeItem(id) && wardrobeUsedCount() >= wardrobeCapacityInfo().total) { toast('Scomparto Vestiti pieno!'); return; }
    if (!isWardrobeItem(id) && itemWeight(id) > 0 && bagUsedSlots() + itemWeight(id) > bagCapacityInfo().total) { toast('Borsa attrezzi piena!'); return; }
    state.stats.oro -= pr; addBag(id, 1); sfx('equip');
    toast('Acquistato in offerta: ' + CAT_MAP[id].nome + ' (-' + pr + ' Oro)');
    autoSave(); renderHud(); openFieraGiornoModal();
  });
  if ($('fg-work')) $('fg-work').onclick = () => {
    state.lastDayFairWorkMin = state.totalMin || 0;
    state.stats.oro += 28; addRep(2, 0);
    const b = ['+28 Oro', '+2 Timore', '-15% ENE']; awardXp(18, b);
    advanceMinutes(90); spendEnergy(15, false);
    closeModal();
    setEvent('Scorta Diurna per i Sarti', 'Accompagni un carretto di sete e panni lungo i ponti assolati della Piazza: la tua sola presenza tiene alla larga borseggiatori e bulli fino a consegna completata (+28 Oro).', b);
    autoSave();
  };
}

// 6. GARA DIURNA DEI PONY SUL CANALE (ONLY DAY!)
function openCorsaPonyModal() {
  ensureV1State();
  if (isNightTime()) { toast('La Gara dei Pony si corre solo di giorno (06:00–17:59)!'); return; }
  const elapsed = (state.totalMin || 0) - (state.lastPonyRaceMin || -9999);
  if (elapsed < 240) {
    toast('La prossima batteria dei Pony parte fra ' + Math.ceil((240 - elapsed) / 60) + 'h!');
    return;
  }
  const ponySubs = state.prigioniere.filter(p => !isSubSfinita(p) && prisonerSetInfo(p).pony >= 2);
  const html =
    '<div class="m-card"><div class="m-row"><strong>🐎 Gara Diurna dei Pony sul Canale</strong><span class="day-badge">Solo Giorno · Oro: ' + state.stats.oro + '</span></div>' +
    '<div class="scene-desc" style="font-size:15px">' + fmtProse(
      'Sul lastricato lungo il bacino principale decine di mercanti applaudono mentre ponygirl e ponyboy in finimenti completi, paraocchi, code equine e stivali a zoccolo si allineano alla corda di partenza pronti a scattare!'
    ) + '</div></div>' +
    '<div class="m-card"><strong>Partecipa o Scommetti</strong><div class="chip-row">' +
      '<button type="button" class="btn-sm ok" id="pr-bet"' + (state.stats.oro < 20 ? ' disabled' : '') + '>🎲 Scommetti 20 Oro sulla Pony Cremisi (Vinci +55 Oro!)</button>' +
      (ponySubs.length
        ? ponySubs.map(p => '<button type="button" class="btn-crimson" data-pr-sub="' + p.id + '"' + (state.stats.oro < 20 ? ' disabled' : '') + '>🐎 Iscrivi ' + esc(p.nome.split(',')[0]) + ' in Finimenti Pony (20 Oro → Premio 95 Oro + Pet Lv!)</button>').join('')
        : '<div class="muted" style="font-size:12px">Equipaggia almeno 2 pezzi Ponyplay (es. Finimenti + Stivali a Zoccolo / Plug Coda Equina) su una tua Sub per farla gareggiare e vincere **95 Oro**!</div>') +
    '</div></div>';

  openModal('🐎 Gara Diurna dei Pony · Bassifondi', html);
  $('pr-bet').onclick = () => {
    state.lastPonyRaceMin = state.totalMin || 0;
    state.stats.oro -= 20; advanceMinutes(40);
    closeModal();
    if (Math.random() < 0.54) {
      state.stats.oro += 55; sfx('win');
      setEvent('🐎 Scommessa Vinta alla Corsa Pony! (+35 Oro netti)', 'La pony cremisi scatta sul ponte superando tutte al fotofinish tra gli applausi della folla! Incassi **55 Oro** (+35 netti)!', ['+35 Oro netti']);
    } else {
      setEvent('🐎 Scommessa Persa', 'La pony cremisi perde terreno sulla curva bagnata del canale: perdi i tuoi 20 Oro.', ['-20 Oro']);
    }
    autoSave();
  };
  $('modal-body').querySelectorAll('[data-pr-sub]').forEach(b => b.onclick = () => {
    const p = state.prigioniere.find(x => x.id === b.dataset.prSub);
    if (!p || state.stats.oro < 20) return;
    ensureSubStats(p);
    state.lastPonyRaceMin = state.totalMin || 0;
    state.stats.oro -= 20;
    p.energy = clamp(p.energy - 24, 0, 100);
    advanceMinutes(45); spendEnergy(8, false);
    const P = p.nome.split(',')[0];
    const score = (p.forza || 10) + (p.areaLv.pet || 0) * 3 + prisonerSetInfo(p).pony * 4 + Math.floor(Math.random() * 14);
    closeModal();
    if (score >= 28) {
      state.stats.oro += 95; addRep(6, 0);
      p.areaLv.pet = clamp((p.areaLv.pet || 0) + 1, 0, 10);
      p.obbedienza = clamp((p.obbedienza || 0) + 6, 0, 100);
      const bd = ['+75 Oro netti', '+6 Timore', P + ' Pet/Pony Lv.' + p.areaLv.pet];
      checkSubMoveUnlocks(p, bd);
      sfx('win');
      setEvent('🏆 ' + P + ' Trionfa nella Corsa dei Pony! (+95 Oro)', 'Al fischio di partenza **' + P + '** abbassa le spalle e parte come un fulmine lungo il canale! Gli stivali a zoccolo picchiano cadenzati sul selciato mentre i tuoi ordini secchi la guidano prima di tutte sul traguardo tra il boato dei mercanti! Incassi **95 Oro** (+75 netti), +6 Timore e +1 Livello Pet/Pony!', bd);
    } else {
      state.stats.oro += 15;
      p.obbedienza = clamp((p.obbedienza || 0) + 3, 0, 100);
      setEvent('🐎 ' + P + ' Arriva Seconda (+15 Oro rimborso)', '**' + P + '** corre col fiato caldo e la schiena lucida di sudore chiudendo al secondo posto a mezzo passo dalla vittoria: recuperi 15 Oro di piazzamento e **' + P + '** si fa comunque notare dalla folla (+3% Obbedienza).', ['Piazzamento: +15 Oro', '+3% Obb. ' + P]);
    }
    autoSave();
  });
}


// ---------------- BACHECA DELLE TAGLIE (5 SPEDIZIONI UNICHE LV.1 -> LV.5) ----------------
function openBachecaModal() {
  ensureV1State();
  const list = (BOUNTIES && BOUNTIES.list) ? BOUNTIES.list : [];
  const doneCount = list.filter(b => hasFlag(b.flag_done)).length;
  const remaining = list.filter(b => !hasFlag(b.flag_done));

  const headHtml =
    '<div class="m-card">' +
      '<div class="m-row"><strong>📜 Bacheca delle Taglie Uniche dei Bassifondi</strong><span class="pill-gold">Completate: ' + doneCount + ' / ' + list.length + '</span></div>' +
      '<div class="muted" style="font-size:12px">Ogni taglia è una spedizione narrativa unica con incontri lungo la strada, mini-dungeon finale e viaggio di ritorno a piedi. Una volta completata sparisce per sempre dalla Bacheca!</div>' +
    '</div>';

  const bodyHtml = remaining.length
    ? remaining.map(b =>
        '<div class="m-card">' +
          '<div class="m-row"><strong>' + esc(b.titolo) + '</strong><span class="pill-gold">Consigliato Lv.' + b.lv + '</span></div>' +
          '<div class="buff-txt">' + esc(b.ricompensa_txt) + ' · ' + esc(b.luogo) + '</div>' +
          '<div class="muted" style="font-size:12px">' + esc(b.desc) + '</div>' +
          '<div><button type="button" class="btn-crimson" data-start-bounty="' + b.start_node + '">Avvia Spedizione Taglia Lv.' + b.lv + ' →</button></div>' +
        '</div>'
      ).join('')
    : '<div class="m-card" style="border-left-color:var(--emerald)"><strong>★ Tutte e 5 le Taglie dei Bassifondi Completate!</strong><div class="muted" style="font-size:12.5px">Hai ripulito i Bassifondi fino alla Torre di Guardia Nord e strappato la **Lettera di Convoglio della Corte di Velluto**. Il quartiere ti teme e ti rispetta — sei pronto per il Capitolo 2!</div></div>';

  openModal('📜 Bacheca delle Taglie (' + remaining.length + ' attive)', headHtml + bodyHtml);
  $('modal-body').querySelectorAll('[data-start-bounty]').forEach(btn => {
    btn.onclick = () => {
      if ((state.stats.ene || 0) < 20) {
        toast('💤 Sei troppo Esausto (ENE < 20%) per partire in spedizione! Dormi prima.');
        return;
      }
      closeModal();
      enterStoryNode(btn.dataset.startBounty);
    };
  });
}

// ---------------- MERCATO NOTTURNO DEGLI SCHIAVI (18:00-05:59) ----------------
function getDailySlaveOfferings() {
  ensureV1State();
  const pool = (SLAVES_POOL && SLAVES_POOL.length) ? SLAVES_POOL : (STORY.mercato_schiavi || []);
  const bought = new Set(state.boughtSlaves || []);
  const owned = new Set((state.prigioniere || []).map(p => p.id));
  const available = pool.filter(s => {
    if (bought.has(s.id) || owned.has(s.id)) return false;
    const isFemboy = /femboy/i.test(s.archetipo || '');
    if (isFemboy && !state.allowFemboy) return false;
    if (s.genere === 'futa' && !state.allowFuta) return false;
    if (s.genere === 'uomo' && !wantsMen(state) && !(isFemboy && state.allowFemboy)) return false;
    if (s.genere === 'donna' && !wantsWomen(state)) return false;
    return true;
  });
  if (!available.length) return { shown: [], remaining: 0, total: pool.length };
  // Deterministic daily shuffle using day number
  const day = currentDayNumber();
  const scored = available.map(s => {
    let h = day * 2654435761;
    for (let i = 0; i < s.id.length; i++) h = Math.imul(h ^ s.id.charCodeAt(i), 1597334677);
    return { s, score: (h >>> 0) };
  });
  scored.sort((a, b) => a.score - b.score);
  return { shown: scored.slice(0, 5).map(x => x.s), remaining: available.length, total: pool.length };
}

function openSlaveMarketModal() {
  ensureV1State();
  if (!isNightTime()) {
    openActivityBlockedModal('Mercato Notturno Chiuso', 'Il **Mercato Notturno degli Schiavi** apre solo dalle **18:00 alle 05:59**. Ogni notte arrivano 5 nuovi prigionieri diversi dal circuito dei Bassifondi!', { needNight: true, retryFn: openSlaveMarketModal });
    return;
  }
  const tier = currentCovoTier();
  const offer = getDailySlaveOfferings();
  const dayN = currentDayNumber();

  const buyListHtml = offer.shown.length
    ? offer.shown.map(s => {
        const full = state.prigioniere.length >= tier.cap;
        return '<div class="set-row"><div>' + window.KharvenMedia.slave(s) + '<b>' + esc(s.nome) + '</b> <span class="pill-muted">' + esc(s.archetipo) + ' · ' + (s.genere === 'futa' ? '⚧ Futa' : (s.genere === 'donna' ? '♀' : '♂')) + '</span> <span class="char-pill">' + esc(s.carattere || 'Ribelle') + '</span>' +
          '<div class="muted" style="font-size:12px">' + esc(s.note) + '</div>' +
          '<div class="muted" style="font-size:12px">FOR ' + s.forza + ' · MAG ' + s.magia + ' · Obb. ' + s.obbedienza + '% · ' + esc(s.ruolo) + '</div></div>' +
          '<button type="button" class="btn-crimson" data-buy-sch="' + s.id + '"' + (full || state.stats.oro < s.prezzo ? ' disabled' : '') + '>' + (full ? 'Covo pieno' : 'Compra (' + s.prezzo + ' Oro)') + '</button>' +
        '</div>';
      }).join('')
    : '<div class="muted" style="font-size:12px">Hai già acquistato tutti i 48 schiavi unici (compatibili coi tuoi filtri) del circuito notturno di Kharven!</div>';

  const buyHtml = '<div class="m-card">' +
    '<div class="m-row"><strong>⛓ Bancarella Notturna — Giorno ' + dayN + ' (Oro: ' + state.stats.oro + ' · Posti Covo: ' + state.prigioniere.length + '/' + tier.cap + ')</strong><span class="pill-gold">Unici rimasti: ' + offer.remaining + '/' + offer.total + '</span></div>' +
    '<div class="muted" style="font-size:12px">Ogni giorno la selezione ruota automaticamente con nuovi volti. Chi hai già acquistato non comparirà mai più in vendita!</div>' +
    buyListHtml + '</div>';

  const ransomHtml = (state.capturedCompanions && state.capturedCompanions.length)
    ? '<div class="m-card" style="border-left-color:var(--crimson-hi)"><strong>⛓ Tue Compagne Catturate in Vendita! (Riscatto)</strong>' +
      state.capturedCompanions.map(c => '<div class="set-row"><div>' + window.KharvenMedia.slave(c) + '<b>' + esc(c.nome) + '</b><div class="muted" style="font-size:12px">Catturata dopo una sconfitta! Riscattala per riportarla nel Covo.</div></div><button type="button" class="btn-crimson" data-ransom="' + c.id + '"' + (state.stats.oro < 80 ? ' disabled' : '') + '>Riscatta (80 Oro)</button></div>').join('') +
    '</div>'
    : '';

  const sellHtml = ransomHtml + '<div class="m-card"><strong>💰 Vendi i tuoi Prigionieri (Addestrali nel Covo per aumentare fino a 2.5× il valore!)</strong>' +
    (state.prigioniere.length
      ? state.prigioniere.map(p => {
          const val = calcSlaveResaleValue(p);
          return '<div class="set-row"><div>' + window.KharvenMedia.slave(p) + '<b>' + esc(p.nome) + '</b> <span class="pill-muted">Obb. ' + p.obbedienza + '% · ' + (p.rango === 'sottomessa' ? '★ Sottomessa' : 'Prigioniera') + '</span></div><button type="button" class="btn-sm danger" data-sell-sch="' + p.id + '" data-sell-val="' + val + '">Vendi (+' + val + ' Oro)</button></div>';
        }).join('')
      : '<div class="muted" style="font-size:12px">Non hai prigionieri da vendere.</div>') + '</div>';

  openModal('⛓ Mercato Notturno degli Schiavi (' + formatClock() + ')', buyHtml + sellHtml);

  $('modal-body').querySelectorAll('[data-buy-sch]').forEach(b => b.onclick = () => {
    const pool = (SLAVES_POOL && SLAVES_POOL.length) ? SLAVES_POOL : (STORY.mercato_schiavi || []);
    const s = pool.find(x => x.id === b.dataset.buySch);
    if (!s || state.stats.oro < s.prezzo || state.prigioniere.length >= tier.cap) return;
    state.stats.oro -= s.prezzo;
    if (!state.boughtSlaves.includes(s.id)) state.boughtSlaves.push(s.id);
    const eq = emptyEquip();
    Object.assign(eq, s.equip_init || {});
    state.prigioniere.push({
      id: s.id, nome: s.nome, archetipo: s.archetipo, genere: s.genere,
      forza: s.forza, magia: s.magia, obbedienza: s.obbedienza, stress: s.stress,
      rango: s.rango, mansione: 'taverna', ruolo: s.ruolo, note: s.note, equip: eq, trainBonusVal: 0
    });
    sfx('win'); toast('Acquistato: ' + s.nome + ' (assegnato subito a Rendita Taverna!)');
    autoSave(); renderHud(); openSlaveMarketModal();
  });
  $('modal-body').querySelectorAll('[data-ransom]').forEach(b => b.onclick = () => {
    const idx = state.capturedCompanions.findIndex(x => x.id === b.dataset.ransom);
    if (idx < 0 || state.stats.oro < 80) return;
    state.stats.oro -= 80;
    const p = state.capturedCompanions.splice(idx, 1)[0];
    p.stress = clamp((p.stress || 0) + 15, 0, 100);
    state.prigioniere.push(p);
    sfx('win'); toast('Riscattata: ' + p.nome + '!');
    autoSave(); renderHud(); openSlaveMarketModal();
  });
  $('modal-body').querySelectorAll('[data-sell-sch]').forEach(b => b.onclick = () => {
    const idx = state.prigioniere.findIndex(x => x.id === b.dataset.sellSch);
    if (idx < 0) return;
    const val = parseInt(b.dataset.sellVal, 10) || 120;
    const p = state.prigioniere.splice(idx, 1)[0];
    state.party = (state.party || []).filter(id => id !== p.id);
    if (p.equip) Object.values(p.equip).filter(Boolean).forEach(iid => addBag(iid, 1));
    state.stats.oro += val;
    sfx('win'); toast('Venduto ' + p.nome.split(',')[0] + ' per +' + val + ' Oro! (Oggetti tornati in Borsa)');
    autoSave(); renderHud(); openSlaveMarketModal();
  });
}

// ---- FARMING 1: INCARICHI GIORNALIERI (3 CONTRATTI/GIORNO SCALATI AL LIVELLO) ----
function getTodayDailyContracts() {
  ensureV1State();
  const today = currentDayNumber();
  if (!state.dailyContractsState || state.dailyContractsState.day !== today) {
    state.dailyContractsState = { day: today, done: [], bonusClaimed: false };
  }
  const list = DAILY_CONTRACTS || [];
  if (!list.length) return [];
  const scored = list.map(dc => {
    let h = today * 1103515245 + 12345;
    for (let i = 0; i < dc.id.length; i++) h = Math.imul(h ^ dc.id.charCodeAt(i), 2246822519);
    return { dc, score: (h >>> 0) };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, 3).map(x => x.dc);
}

function openDailyContractsModal() {
  ensureV1State();
  const today = currentDayNumber();
  const todays = getTodayDailyContracts();
  const doneIds = state.dailyContractsState.done || [];
  const lv = state.stats.lv || 1;
  const doneCount = todays.filter(c => doneIds.includes(c.id)).length;

  const head =
    '<div class="m-card">' +
      '<div class="m-row"><strong>📜 Incarichi Giornalieri — Giorno ' + today + '</strong><span class="pill-gold">Completati: ' + doneCount + '/3</span></div>' +
      '<div class="muted" style="font-size:12px">3 contratti nuovi ogni giorno scalati automaticamente al tuo <b>Lv.' + lv + '</b>. Completa tutti e 3 per incassare il <b>Bonus Giornaliero (+150 Oro &amp; +120 XP)</b>!</div>' +
      (doneCount >= 3 && !state.dailyContractsState.bonusClaimed
        ? '<button type="button" class="btn-crimson" id="dc-claim-bonus">🏆 Riscuoti Bonus 3/3 (+150 Oro &amp; +120 XP)</button>'
        : (state.dailyContractsState.bonusClaimed ? '<span class="owned-pill">✓ Bonus Giornaliero 3/3 già riscosso oggi!</span>' : '')) +
    '</div>';

  const cards = todays.map(dc => {
    const done = doneIds.includes(dc.id);
    const oro = Math.round(dc.oro_base + lv * 22);
    const xp = Math.round(dc.xp_base + lv * 18);
    return '<div class="contract-card' + (done ? ' is-done' : '') + '">' +
      '<div class="m-row"><strong>' + esc(dc.titolo) + '</strong><span class="pill-gold">+' + oro + ' Oro · +' + xp + ' XP</span></div>' +
      '<div class="muted" style="font-size:12px">Zona: <b>' + esc(dc.zona) + '</b> · Nemici: ' + dc.nemici.length + ' (Lv.' + lv + ')</div>' +
      '<div style="font-size:12.5px">' + esc(dc.desc) + '</div>' +
      (done
        ? '<span class="owned-pill">✓ Completato oggi</span>'
        : '<button type="button" class="btn-crimson" data-dc-go="' + dc.id + '">⚔ Accetta Incarico (8 ENE)</button>') +
    '</div>';
  }).join('');

  openModal('📜 Incarichi Giornalieri (Farm Oro & EXP)', head + cards);

  if ($('dc-claim-bonus')) $('dc-claim-bonus').onclick = () => {
    state.dailyContractsState.bonusClaimed = true;
    state.stats.oro += 150;
    awardXp(120);
    sfx('win'); toast('🏆 Bonus 3/3 riscosso: +150 Oro & +120 XP!');
    autoSave(); renderHud(); openDailyContractsModal();
  };
  $('modal-body').querySelectorAll('[data-dc-go]').forEach(b => b.onclick = () => {
    if ((state.stats.ene || 0) < 10) {
      openActivityBlockedModal('Energia Bassa per l\'Incarico', 'Ti servono almeno **10% ENE** per partire per un incarico giornaliero.', { needEne: true, retryFn: openDailyContractsModal });
      return;
    }
    const dc = todays.find(x => x.id === b.dataset.dcGo);
    if (!dc) return;
    const oro = Math.round(dc.oro_base + lv * 22);
    const xp = Math.round(dc.xp_base + lv * 18);
    const dynId = 'daily_' + dc.id;
    STORY.scontri[dynId] = {
      id: dynId,
      nome: dc.titolo,
      descrizione: dc.intro,
      nemici: dc.nemici.map(e => ({
        nome: e.nome, livello: lv, genere: e.genere || 'donna', ruolo: e.ruolo || 'Combattente',
        arma: e.arma || 'arma_coltello_vicolo', abiti: e.abiti || 'Coperto',
        hp_max: Math.round((dc.nemici.length > 1 ? 30 : 42) + lv * 11),
        libido_max: Math.round((dc.nemici.length > 1 ? 42 : 52) + lv * 8),
        atk: 8 + lv * 2, def: 4 + lv, erotic_pwr: 10 + lv * 2,
        debolezze: e.debolezze || ['Piacere'], resistenze: e.resistenze || []
      }))
    };
    PRELUDES[dynId] = {
      titolo: dc.titolo,
      tag: 'Incarico Giornaliero · ' + dc.zona,
      intro: dc.intro,
      dom_prose: 'Entri in scena senza esitare, imponendo la tua autorità fin dal primo passo: il bersaglio vacilla già sbilanciato!',
      sub_prose: 'Ti avvicini con uno sguardo lucido e provocante che accende immediatamente la tensione carnale dell\'incarico!',
      strike_prose: 'Senza perdere tempo in discorsi, scatti avanti brandendo **{W}** aprendo abiti e difese al primo colpo!'
    };
    closeModal();
    openCombatPrelude(dynId, { dailyContractMeta: { id: dc.id, titolo: dc.titolo, oro, xp } });
  });
}

// ---- FARMING 2: SESSIONI & SPETTACOLI SU COMMISSIONE DOM / SUB ----
function openCommissionsModal(modeTab) {
  ensureV1State();
  const today = currentDayNumber();
  if (!state.commissionsState || state.commissionsState.day !== today) {
    state.commissionsState = { day: today, done: [] };
  }
  const tab = modeTab || (currentStance() === 'sub' ? 'sub' : 'dom');
  const aSet = activeSetOn(state);
  const doneIds = state.commissionsState.done || [];
  const list = (COMMISSIONS || []).filter(c => c.mode === tab);

  const tabsHtml = '<div class="m-tabs">' +
    '<button type="button" class="m-tab' + (tab === 'dom' ? ' active' : '') + '" data-ctab="dom">👑 Commissioni DOM (' + (COMMISSIONS || []).filter(c => c.mode === 'dom').length + ')</button>' +
    '<button type="button" class="m-tab' + (tab === 'sub' ? ' active' : '') + '" data-ctab="sub">🔥 Servizi SUB (' + (COMMISSIONS || []).filter(c => c.mode === 'sub').length + ')</button>' +
  '</div>';

  const headHtml = '<div class="m-card">' +
    '<div class="m-row"><strong>Sessioni Private &amp; Spettacoli su Commissione</strong><span class="pill-gold">' + (aSet ? '★ Set Bonus: ' + esc(aSet.def.nome) : 'Indossa un Set per +30% Oro!') + '</span></div>' +
    '<div class="muted" style="font-size:12px">Clienti privati pagano <b>Oro alto + EXP + Maestrie Dom/Sub (+48–55 XP)</b>. Ogni giorno le richieste si rinnovano!</div>' +
  '</div>';

  const cardsHtml = list.map(cm => {
    const done = doneIds.includes(cm.id);
    const hasSetMatch = aSet && (cm.set_bonus || []).includes(aSet.def.id);
    const lvMaster = tab === 'dom' ? pgDomLevel(cm.area) : pgSubLevel(cm.area);
    const estOro = Math.round(cm.oro * (1 + lvMaster * 0.08) * (hasSetMatch ? 1.3 : 1.0));
    return '<div class="contract-card' + (done ? ' is-done' : '') + '">' +
      '<div class="m-row"><strong>' + esc(cm.titolo) + '</strong><span class="pill-gold">~' + estOro + ' Oro · +' + cm.xp + ' XP · +' + cm.mastery_xp + ' ' + esc(cm.area.toUpperCase()) + '</span></div>' +
      '<div class="muted" style="font-size:12px">Cliente: <b>' + esc(preferMaleNpcs() ? cm.cliente.replace(/Contessa Beatrice/g, 'Conte Benedetto').replace(/Camilla, Ballerina/g, 'Camillo, Danzatore').replace(/Valeria, Capitana/g, 'Valerio, Capitano').replace(/Mistress Morgana/g, 'Master Malakor').replace(/Signora Evelina/g, 'Signor Eugenio') : cm.cliente) + '</b>' + (hasSetMatch ? ' · <b style="color:#fde68a">★ +30% Bonus Set Attivo!</b>' : '') + '</div>' +
      (done
        ? '<span class="owned-pill">✓ Sessione svolta oggi</span>'
        : '<button type="button" class="btn-crimson" data-com-open="' + cm.id + '">Apri Sessione (10 ENE)</button>') +
    '</div>';
  }).join('');

  openModal('👑🔥 Sessioni su Commissione (Oro & Maestrie)', tabsHtml + headHtml + cardsHtml);
  $('modal-body').querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => openCommissionsModal(b.dataset.ctab));
  $('modal-body').querySelectorAll('[data-com-open]').forEach(b => b.onclick = () => {
    if ((state.stats.ene || 0) < 10) {
      openActivityBlockedModal('Troppo Esausto per la Sessione', 'Servono almeno **10% ENE** per una sessione su commissione.', { needEne: true, retryFn: () => openCommissionsModal(tab) });
      return;
    }
    const cm = (COMMISSIONS || []).find(x => x.id === b.dataset.comOpen);
    if (!cm) return;
    const hasSetMatch = aSet && (cm.set_bonus || []).includes(aSet.def.id);
    const lvMaster = cm.mode === 'dom' ? pgDomLevel(cm.area) : pgSubLevel(cm.area);
    const hasPortCom = ['fm_doppia', 'fm_pesante', 'fm_compatta', 'sucker_portatile'].some(id => bagQty(id) > 0);
    const baseOro = Math.round(cm.oro * (1 + lvMaster * 0.08) * (hasSetMatch ? 1.3 : 1.0) * (hasPortCom ? 1.35 : 1.0));

    openModal('✦ ' + cm.titolo,
      '<div class="m-card">' +
        '<div class="m-row"><strong>' + esc(cm.cliente) + '</strong><span class="pill-gold">' + (cm.mode === 'dom' ? '👑 DOM' : '🔥 SUB') + ' · Maestria ' + esc(cm.area.toUpperCase()) + '</span></div>' +
        (hasPortCom ? '<div class="owned-pill" style="align-self:flex-start">⚙ Macchinari Portatili in Borsa: +35% Paga Oro &amp; +1 Fluido raccolto nel Privé!</div>' : '') +
        '<div class="scene-desc" style="font-size:15px">' + fmtProse(cm.intro) + '</div>' +
      '</div>' +
      '<div class="m-card"><strong>Scegli come condurre la sessione</strong><div class="chip-row">' +
        cm.scelte.map((sc, idx) => '<button type="button" class="btn-crimson" data-com-pick="' + idx + '">' + esc(sc.label) + '</button>').join('') +
      '</div></div>'
    );
    $('modal-body').querySelectorAll('[data-com-pick]').forEach(pb => pb.onclick = () => {
      const sc = cm.scelte[parseInt(pb.dataset.comPick, 10)];
      if (!sc) return;
      const pay = Math.round(baseOro * (sc.oro_m || 1.0));
      state.commissionsState.done.push(cm.id);
      state.stats.oro += pay;
      state.stats.dom_sub = clamp(state.stats.dom_sub + (sc.ds || 0), -50, 50);
      advanceMinutes(45);
      spendEnergy(8, false);
      const badges = ['+' + pay + ' Oro'];
      awardXp(cm.xp, badges);
      if (cm.mode === 'dom') awardPgDomTrain(cm.area, cm.mastery_xp, badges);
      else awardPgSubTrain(cm.area, cm.mastery_xp, badges);
      if (hasSetMatch) badges.push('★ Bonus Set +30%');
      closeModal();
      sfx('win');
      setEvent(cm.titolo + ' — Completata', sc.prose, badges);
      autoSave(); renderHud();
    });
  });
}

