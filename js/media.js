/* ==========================================================================
   KHARVEN v2.2 — Drop-in Media Loader & Lightbox (100% Offline & Zero-Crash)
   Usa solo i file elencati in assets/manifest.json (.webp, .jpg, .png)
   ========================================================================== */
window.KharvenMedia = (() => {
  'use strict';

  const EXTS = ['webp', 'jpg', 'png', 'jpeg'];
  const EXT_RE = /\.(webp|jpg|jpeg|png)$/i;
  let files = new Set();

  function setManifest(data) {
    const list = Array.isArray(data) ? data : (data && Array.isArray(data.files) ? data.files : []);
    files = new Set(list);
    window.__KHARVEN_ASSETS__ = list;
  }

  const ready = window.__KHARVEN_ASSETS__
    ? Promise.resolve(setManifest(window.__KHARVEN_ASSETS__))
    : fetch('assets/manifest.json', { cache: 'no-cache' })
        .then(r => { if (!r.ok) throw new Error('Manifest immagini non disponibile'); return r.json(); })
        .then(setManifest)
        .catch(() => setManifest([]));

  function normalize(path) {
    return String(path || '').replace(/^\.\//, '');
  }

  const ALIASES = {
    'assets/pg/uomo': ['assets/pg/pg_uomo'],
    'assets/pg/uomo_scomposto': ['assets/pg/pg_uomo_scomposto'],
    'assets/pg/uomo_nudo': ['assets/pg/pg_uomo_nudo'],
    'assets/sera/succubus_umana': ['assets/sera/sera_umana'],
    'assets/sera/succubus_piccola': ['assets/sera/sera_piccola', 'assets/sera/sera_umana'],
    'assets/sera/succubus_nuda': ['assets/sera/sera_nuda'],
    'assets/sera/succubus': ['assets/sera/sera_umana'],
    'assets/slaves/prig_rossa': ['assets/enemies/rossa'],
    'assets/slaves/sch_rossa': ['assets/enemies/rossa'],
    'assets/slaves/rossa': ['assets/enemies/rossa'],
    'assets/gallery/cg_rossa': ['assets/gallery/gallery_01'],
    'assets/gallery/gal_rossa': ['assets/gallery/gallery_01', 'assets/gallery/cg_rossa'],
    'assets/gallery/gallery_01': ['assets/gallery/cg_rossa'],
    'assets/bestiary/rissa_taverna': ['assets/enemies/strozzino'],
    'assets/bestiary/magazzino_rossa': ['assets/enemies/rossa']
  };

  function direct(path) {
    const p = normalize(path);
    if (!p) return null;
    if (files.has(p)) return p;
    const base = p.replace(EXT_RE, '');
    for (const ext of EXTS) {
      const candidate = base + '.' + ext;
      if (files.has(candidate)) return candidate;
    }
    return null;
  }

  function find(path) {
    const hit = direct(path);
    if (hit) return hit;
    const base = normalize(path).replace(EXT_RE, '');
    for (const alias of ALIASES[base] || []) {
      const fallback = direct(alias);
      if (fallback) return fallback;
    }
    return null;
  }

  function findAny(candidates) {
    for (const c of candidates || []) {
      const hit = find(c);
      if (hit) return hit;
    }
    return null;
  }

  async function resolveAny(candidates) {
    await ready;
    return findAny(candidates);
  }

  function locationUrl(locId, isNight, fallbackUrl) {
    const suffix = isNight ? '_notte' : '_giorno';
    const cands = [];
    if (locId) {
      cands.push('assets/locations/' + locId + suffix, 'assets/locations/' + locId);
      cands.push('assets/locations/' + locId + (isNight ? '_giorno' : '_notte'));
      if (locId === 'covo_sotterraneo') cands.push('assets/locations/sotterraneo');
    }
    if (fallbackUrl) cands.push(fallbackUrl);
    return findAny(cands);
  }

  function setBg(el, url) {
    if (!el) return;
    el.style.backgroundImage = url ? 'url("' + encodeURI(url).replace(/"/g, '%22') + '")' : '';
  }

  const bgTokens = new WeakMap();
  function applyLocationBg(el, locId, isNight, fallbackUrl) {
    if (!el || !locId) return;
    const token = {};
    bgTokens.set(el, token);
    const apply = () => {
      if (bgTokens.get(el) === token) setBg(el, locationUrl(locId, isNight, fallbackUrl));
    };
    if (files.size) apply();
    else ready.then(apply);
  }

  function applyBg(el, path) {
    if (!el) return;
    const token = {};
    bgTokens.set(el, token);
    const apply = () => {
      if (bgTokens.get(el) === token) setBg(el, find(path));
    };
    if (files.size) apply();
    else ready.then(apply);
  }

  function escAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function imageError(imgEl) {
    const parent = imgEl.parentNode;
    const fb = imgEl.dataset.kmFallback || '';
    if (parent && fb) {
      const holder = document.createElement('span');
      holder.innerHTML = fb;
      parent.replaceChild(holder, imgEl);
    } else {
      imgEl.style.display = 'none';
    }
  }

  function collImg(folder, baseName, fallbackHtml, altTxt) {
    const cleanBase = 'assets/' + folder + '/' + String(baseName || '').replace(EXT_RE, '');
    const url = baseName ? find(cleanBase) : null;
    if (!url) return fallbackHtml || '';
    return '<img class="km-zoomable" loading="lazy" src="' + escAttr(url) + '"' +
      ' alt="' + escAttr(altTxt || baseName) + '"' +
      ' data-km-fallback="' + escAttr(fallbackHtml || '') + '"' +
      ' onclick="window.KharvenMedia && window.KharvenMedia.openLightbox(this.src, this.alt)"' +
      ' onerror="window.KharvenMedia && window.KharvenMedia.imageError(this)">';
  }

  const FALLBACKS = {
    npcs: '✦',
    slaves: '⛓',
    sets: '👗',
    piercings: '💎',
    items: '◆'
  };

  function thumb(folder, ids, altTxt, size) {
    const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean)
      .map(id => 'assets/' + folder + '/' + String(id).replace(EXT_RE, ''));
    const url = findAny(list);
    const cls = 'km-thumb km-' + escAttr(folder) + (size ? ' km-' + escAttr(size) : '');
    const fallback = '<span class="' + cls + ' km-fallback" aria-hidden="true">' + (FALLBACKS[folder] || '✦') + '</span>';
    if (!url) return fallback;
    return '<img class="' + cls + ' km-zoomable" loading="lazy" src="' + escAttr(url) + '"' +
      ' alt="' + escAttr(altTxt || '') + '"' +
      ' data-km-fallback="' + escAttr(fallback) + '"' +
      ' onclick="event.stopPropagation(); window.KharvenMedia && window.KharvenMedia.openLightbox(this.src, this.alt)"' +
      ' onerror="window.KharvenMedia && window.KharvenMedia.imageError(this)">';
  }

  function npcId(id) {
    const male = typeof state !== 'undefined' && state && typeof preferMaleNpcs === 'function' && preferMaleNpcs(state);
    if (male && id === 'ottavia') return 'ottavio';
    if (male && id === 'vespera') return 'vespero';
    return id;
  }

  const NPC_NAMES = {
    ottavia: 'Ottavia', ottavio: 'Ottavio', vespera: 'Vespera', vespero: 'Vespero',
    fabbro: 'Fabbro', sarto: 'Sarto', bottegaio: 'Bottegaio', emissario_corte: 'Emissario della Corte'
  };

  function npc(id) {
    const key = npcId(id);
    return thumb('npcs', key, NPC_NAMES[key] || key);
  }

  function npcCard(id) {
    const key = npcId(id);
    return '<div class="km-npc-card">' + thumb('npcs', key, NPC_NAMES[key] || key, 'portrait') +
      '<strong>' + escAttr(NPC_NAMES[key] || key) + '</strong></div>';
  }

  function slave(p, size) {
    if (!p) return thumb('slaves', '', '', size);
    const ids = [p.id, p.templateId, p.template_id, p.baseId, p.origine_id].filter(Boolean);
    const first = String(p.nome || '').split(',')[0].trim().toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_');
    if (first) ids.push('prig_' + first, 'sch_' + first, first);
    return thumb('slaves', ids, p.nome || '', size || 'portrait');
  }

  function openLightbox(src, caption) {
    if (!src) return;
    let lb = document.getElementById('km-lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'km-lightbox';
      lb.className = 'km-lightbox hidden';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.innerHTML = '<div class="km-lb-inner"><button type="button" class="km-lb-close" aria-label="Chiudi">✕</button><img id="km-lb-img" alt=""><div id="km-lb-cap" class="km-lb-cap"></div></div>';
      lb.onclick = (e) => { if (e.target === lb || e.target.classList.contains('km-lb-close')) lb.classList.add('hidden'); };
      document.body.appendChild(lb);
    }
    const img = document.getElementById('km-lb-img');
    const cap = document.getElementById('km-lb-cap');
    if (img) { img.src = src; img.alt = caption || ''; }
    if (cap) { cap.textContent = caption || ''; cap.style.display = caption ? '' : 'none'; }
    lb.classList.remove('hidden');
  }

  return {
    ready,
    find,
    findAny,
    resolveAny,
    locationUrl,
    applyLocationBg,
    applyBg,
    collImg,
    thumb,
    npc,
    npcCard,
    slave,
    imageError,
    nextExt: imageError,
    openLightbox
  };
})();
