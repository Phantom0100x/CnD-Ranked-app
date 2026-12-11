(() => {
  const $ = (s) => document.querySelector(s);
  const view = $('#view'), q = $('#q'), clearBtn = $('#clear-search');

  let shouldAnimate = true;

  const state = {
    tab: 'maps',
    mapId: null,
    mode: 'hardpoint',
    activeHp: 'p1',
    activeCallout: null,
    cls: 'All',
    maps: [],
    guns: [],
    mapsNote: '',
    gunsNote: ''
  };

  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const load = (f) => fetch('data/' + f).then((r) => {
    if (!r.ok) throw new Error(`HTTP error ${r.status}`);
    return r.json();
  });

  function mapMatchesSearch(m, term) {
    if (!term) return true;
    if (!m) return false;

    const matchName = (m.name || '').toLowerCase().includes(term);
    const matchModes = (m.modes || []).some((mode) => mode.toLowerCase().includes(term));
    const matchCallouts = (m.callouts || []).some((c) =>
      c && ((c.name || '').toLowerCase().includes(term) ||
            (c.where || '').toLowerCase().includes(term) ||
            (c.note || '').toLowerCase().includes(term) ||
            (c.category || '').toLowerCase().includes(term))
    );
    const matchHardpoints = (m.hardpoints || []).some((h) =>
      h && ((h.name || '').toLowerCase().includes(term) ||
            (h.where || '').toLowerCase().includes(term) ||
            (h.note || '').toLowerCase().includes(term) ||
            (h.rotationTip || '').toLowerCase().includes(term))
    );
    const matchKeyLocations = (m.keyLocations || []).some((k) =>
      k && ((k.name || '').toLowerCase().includes(term) ||
            (k.note || '').toLowerCase().includes(term) ||
            (k.type || '').toLowerCase().includes(term))
    );
    const matchTips = (m.tips || []).some((t) => (t || '').toLowerCase().includes(term));

    return matchName || matchModes || matchCallouts || matchHardpoints || matchKeyLocations || matchTips;
  }

  function gunMatchesSearch(g, term) {
    if (!term) return true;
    if (!g) return false;

    const matchName = (g.name || '').toLowerCase().includes(term);
    const matchClass = (g.class || '').toLowerCase().includes(term);
    const matchNotes = (g.notes || '').toLowerCase().includes(term);
    const matchTier = (g.tier || '').toLowerCase().includes(term);
    const matchAttachments = (g.attachments || []).some((a) =>
      a && ((a.name || '').toLowerCase().includes(term) || (a.slot || '').toLowerCase().includes(term))
    );

    return matchName || matchClass || matchNotes || matchTier || matchAttachments;
  }

  function updateFromHash() {
    const hash = location.hash || '#/maps';
    const prevTab = state.tab;
    const prevMapId = state.mapId;

    if (hash.startsWith('#/maps/')) {
      const id = hash.replace('#/maps/', '').split('?')[0];
      state.tab = 'maps';
      if (state.mapId !== id) {
        state.mapId = id;
        state.mode = 'hardpoint';
        state.activeHp = 'p1';
        state.activeCallout = null;
      }
    } else if (hash.startsWith('#/guns')) {
      state.tab = 'guns';
      state.mapId = null;
    } else {
      state.tab = 'maps';
      state.mapId = null;
    }

    if (prevTab !== state.tab || prevMapId !== state.mapId) {
      shouldAnimate = true;
    }

    render();
    window.scrollTo(0, 0);
  }

  async function init() {
    let loadedSuccessfully = false;
    try {
      const [site, maps, guns] = await Promise.all([load('site.json'), load('maps.json'), load('guns.json')]);
      if (site && site.clanName) $('#clan').textContent = site.clanName;
      if (site && site.subtitle) $('#site-sub').textContent = site.subtitle;
      Object.assign(state, {
        maps: (maps && maps.maps) || [],
        mapsNote: (maps && maps.note) || '',
        guns: (guns && guns.guns) || [],
        gunsNote: (guns && guns.note) || ''
      });
      loadedSuccessfully = true;
    } catch (e) {
      console.error("Data load error:", e);
      view.innerHTML = `<div class="empty"><p>Could not load data files: ${esc(e.message)}</p></div>`;
      return;
    }

    if (loadedSuccessfully) {
      shouldAnimate = true;
      updateFromHash();
    }
  }

  function renderTacticalSvg(map) {
    return `<svg class="tactical-map-bg" viewBox="0 0 1000 625" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mapBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f1720"/>
          <stop offset="100%" stop-color="#080b0f"/>
        </linearGradient>
        <pattern id="gridPattern" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="1000" height="625" fill="url(#mapBg)"/>
      <rect width="1000" height="625" fill="url(#gridPattern)"/>

      <path d="M 150 120 L 450 100 L 520 280 L 180 300 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 550 110 L 850 130 L 820 320 L 520 280 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 180 320 L 480 340 L 450 520 L 150 480 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 520 330 L 850 350 L 820 540 L 500 520 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>

      <path d="M 100 312 L 900 312" fill="none" stroke="rgba(32, 227, 148, 0.15)" stroke-width="3"/>
      <path d="M 500 80 L 500 545" fill="none" stroke="rgba(32, 227, 148, 0.15)" stroke-width="3"/>

      <circle cx="500" cy="312" r="220" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1.5" stroke-dasharray="10,6"/>
      <circle cx="500" cy="312" r="80" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1.5"/>
    </svg>`;
  }

  function mapDetailView(m) {
    if (!m) {
      return `
        <a href="#/maps" class="back-btn">‹ Back to All Maps</a>
        <div class="empty"><p>Map not found.</p></div>
      `;
    }

    const hardpoints = m.hardpoints || [];
    const callouts = m.callouts || [];
    const keyLocations = m.keyLocations || [];
    const tips = m.tips || [];
    const modes = m.modes || [];

    const hasHp = hardpoints.length > 0;
    const currentHpIndex = hasHp ? hardpoints.findIndex((h) => h && h.id === state.activeHp) : -1;
    const hp = currentHpIndex >= 0 ? hardpoints[currentHpIndex] : (hasHp ? hardpoints[0] : null);
    const term = q.value.trim().toLowerCase();

    return `
      <a href="#/maps" class="back-btn">‹ Back to All Maps</a>

      <div class="map-title-row">
        <div>
          <h2 class="map-title">${esc(m.name || 'Unnamed Map')}</h2>
          <div class="chips">
            ${modes.map((x) => `<span class="chip ${x === 'Hardpoint' ? 'hp-chip' : (x === 'Search & Destroy' ? 'snd-chip' : '')}">${esc(x)}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="mode-selector">
        ${hasHp ? `<button class="mode-btn ${state.mode === 'hardpoint' ? 'active' : ''}" data-mode="hardpoint">🎯 Hardpoints (P1-P${hardpoints.length})</button>` : ''}
        <button class="mode-btn ${state.mode === 'callouts' ? 'active' : ''}" data-mode="callouts">📍 All Callouts (${callouts.length})</button>
        <button class="mode-btn ${state.mode === 'snd' ? 'active' : ''}" data-mode="snd">💣 Search & Destroy</button>
      </div>

      <div class="tactical-map-container">
        ${renderTacticalSvg(m)}
        <div class="map-grid-overlay"></div>

        ${state.mode === 'hardpoint' && hasHp ? hardpoints.map((h) => h ? `
          <div class="map-pin hp-pin ${h.id === state.activeHp ? 'active' : ''}"
               style="left: ${h.x || 50}%; top: ${h.y || 50}%;"
               data-hp="${esc(h.id)}"
               title="${esc(h.name || '')}">
            P${h.number || ''}
          </div>
        ` : '').join('') : ''}

        ${state.mode === 'callouts' && callouts.length ? callouts.filter((c) => c && (!term || (c.name || '').toLowerCase().includes(term) || (c.where || '').toLowerCase().includes(term) || (c.note || '').toLowerCase().includes(term))).map((c, i) => `
          <div class="map-pin callout-pin ${state.activeCallout === i ? 'active' : ''}"
               style="left: ${c.x || 50}%; top: ${c.y || 50}%;"
               data-callout-pin="${i}">
            ${esc(c.name || '')}
          </div>
        `).join('') : ''}

        ${state.mode === 'snd' && keyLocations.length ? keyLocations.filter((k) => k && (k.type || '').includes('S&D')).map((k) => `
          <div class="map-pin snd-pin"
               style="left: ${k.x || 50}%; top: ${k.y || 50}%;"
               title="${esc(k.name || '')}">
            ${(k.name || '').includes('A') ? 'A' : 'B'}
          </div>
        `).join('') : ''}
      </div>

      ${state.mode === 'hardpoint' && hasHp && hp ? `
        <div class="hp-rotation-bar">
          ${hardpoints.map((h) => h ? `
            <button class="hp-step-btn ${h.id === state.activeHp ? 'active' : ''}" data-hp="${esc(h.id)}">
              P${h.number || ''}
            </button>
          ` : '').join('')}
        </div>

        <div class="info-panel hp-panel">
          <div class="panel-title">
            <span>🎯</span> ${esc(hp.name || '')}
          </div>
          <div class="panel-location">📍 ${esc(hp.where || '')}</div>

          <div class="panel-section">
            <div class="panel-section-title">Hold Strategy & Setup</div>
            <p class="panel-text">${esc(hp.note || '')}</p>
          </div>

          ${hp.rotationTip ? `
            <div class="panel-section">
              <div class="panel-section-title">⏱️ Rotation Timing & Spawns</div>
              <p class="panel-text">${esc(hp.rotationTip)}</p>
            </div>
          ` : ''}

          <div class="rotation-nav">
            <button class="rot-btn" data-prev-hp ${currentHpIndex <= 0 ? 'disabled' : ''}>
              ‹ Prev (P${currentHpIndex > 0 && hardpoints[currentHpIndex - 1] ? hardpoints[currentHpIndex - 1].number : 1})
            </button>
            <button class="rot-btn" data-next-hp ${currentHpIndex >= hardpoints.length - 1 ? 'disabled' : ''}>
              Next (P${currentHpIndex < hardpoints.length - 1 && hardpoints[currentHpIndex + 1] ? hardpoints[currentHpIndex + 1].number : hardpoints.length}) ›
            </button>
          </div>
        </div>
      ` : ''}

      ${state.mode === 'snd' ? `
        <div class="info-panel snd-panel">
          <div class="panel-title">💣 Search & Destroy Sites</div>
          ${keyLocations.length && keyLocations.filter((k) => k && (k.type || '').includes('S&D')).length ? keyLocations.filter((k) => k && (k.type || '').includes('S&D')).map((k) => `
            <div class="panel-section">
              <div class="panel-section-title">${esc(k.name || '')}</div>
              <p class="panel-text">📍 ${esc(k.note || '')}</p>
            </div>
          `).join('') : '<p class="panel-text">Standard A and B bomb site placements.</p>'}
        </div>
      ` : ''}

      <h3 class="sec">Callouts & Key Locations</h3>
      ${callouts.length ? `
        <ul class="list">
          ${callouts.filter((c) => c && (!term || (c.name || '').toLowerCase().includes(term) || (c.where || '').toLowerCase().includes(term) || (c.note || '').toLowerCase().includes(term))).map((c, i) => `
            <li style="${state.activeCallout === i ? 'border-color: var(--callout-color); background: var(--panel-hover);' : ''}" data-callout-pin="${i}">
              <b>📍 ${esc(c.name || '')} ${c.category ? `<span class="chip">${esc(c.category)}</span>` : ''}</b>
              <span class="dim">${esc(c.where || '')}${c.note ? ' · ' + esc(c.note) : ''}</span>
            </li>
          `).join('')}
        </ul>
      ` : '<p class="empty">No callouts added yet.</p>'}

      ${tips.length ? `
        <h3 class="sec">Clan Pro Tips</h3>
        <ul class="list">
          ${tips.map((t) => `<li>💡 ${esc(t)}</li>`).join('')}
        </ul>
      ` : ''}
    `;
  }

  function mapsListView(term) {
    if (state.mapId) {
      const map = (state.maps || []).find((m) => m && m.id === state.mapId);
      if (map) {
        return mapDetailView(map);
      } else {
        return `
          <a href="#/maps" class="back-btn">‹ Back to All Maps</a>
          <div class="empty">
            <p>Map "${esc(state.mapId)}" was not found or may have been removed.</p>
          </div>
        `;
      }
    }

    const filteredMaps = (state.maps || []).filter((m) => mapMatchesSearch(m, term));

    return `
      ${state.mapsNote ? `<p class="note">ℹ️ ${esc(state.mapsNote)}</p>` : ''}
      ${filteredMaps.length ? filteredMaps.map((m) => `
        <a href="#/maps/${esc(m.id || '')}" class="card">
          <div class="card-header">
            <h2>${esc(m.name || 'Unnamed Map')}</h2>
          </div>
          <div class="badge-row">
            <span class="stat-badge">🎯 ${(m.hardpoints || []).length} Hardpoints</span>
            <span class="stat-badge">📍 ${(m.callouts || []).length} Callouts</span>
          </div>
          <div class="chips">
            ${(m.modes || []).map((x) => `<span class="chip ${x === 'Hardpoint' ? 'hp-chip' : (x === 'Search & Destroy' ? 'snd-chip' : '')}">${esc(x)}</span>`).join('')}
          </div>
        </a>
      `).join('') : `<div class="empty"><p>No maps, callouts, or hardpoints matching "<b>${esc(term)}</b>".</p></div>`}
    `;
  }

  function gunsView(term) {
    const guns = state.guns || [];
    const classes = ['All', ...new Set(guns.map((g) => g && g.class).filter(Boolean))];
    const order = { S: 0, A: 1, B: 2 };
    const rows = guns
      .filter((g) => g && (state.cls === 'All' || g.class === state.cls) && gunMatchesSearch(g, term))
      .sort((a, b) => (order[a.tier] ?? 9) - (order[b.tier] ?? 9) || (a.name || '').localeCompare(b.name || ''));

    return `
      ${state.gunsNote ? `<p class="note">ℹ️ ${esc(state.gunsNote)}</p>` : ''}
      <div class="filters">
        ${classes.map((c) => `<button data-cls="${esc(c)}" class="${c === state.cls ? 'on' : ''}">${esc(c)}</button>`).join('')}
      </div>
      ${rows.length ? rows.map((g) => {
        const attachments = g.attachments || [];
        return `
          <div class="card">
            <h3><span class="tier ${esc(g.tier || 'B')}">${esc(g.tier || 'B')}</span>${esc(g.name || 'Unnamed Gun')}</h3>
            <span class="dim">${esc(g.class || '')}${g.notes ? ' · ' + esc(g.notes) : ''}</span>
            ${attachments.length ? `
              <div class="chips">
                ${attachments.map((a) => a ? `<span class="chip">${esc(a.slot || '')}: ${esc(a.name || '')}</span>` : '').join('')}
              </div>
            ` : '<div class="chips"><span class="chip">No build specified</span></div>'}
          </div>
        `;
      }).join('') : `<div class="empty"><p>No meta guns or attachments matching "<b>${esc(term)}</b>".</p></div>`}
    `;
  }

  function render() {
    try {
      const term = q.value.trim().toLowerCase();
      clearBtn.style.display = term ? 'block' : 'none';

      view.innerHTML = state.tab === 'maps' ? mapsListView(term) : gunsView(term);

      if (shouldAnimate) {
        view.classList.remove('animate-in');
        void view.offsetWidth; // Trigger reflow to restart animation
        view.classList.add('animate-in');
        shouldAnimate = false;
      }

      document.querySelectorAll('.tabs a').forEach((b) => {
        b.toggleAttribute('aria-current', b.dataset.tab === state.tab);
      });
    } catch (err) {
      console.error("Rendering error:", err);
      view.innerHTML = `<div class="empty"><p>Rendering error: ${esc(err.message)}</p></div>`;
    }
  }

  document.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('[data-mode]');
    const hpBtn = e.target.closest('[data-hp]');
    const prevHpBtn = e.target.closest('[data-prev-hp]');
    const nextHpBtn = e.target.closest('[data-next-hp]');
    const calloutPin = e.target.closest('[data-callout-pin]');
    const clsBtn = e.target.closest('[data-cls]');

    if (modeBtn) {
      state.mode = modeBtn.dataset.mode;
      render();
      return;
    }

    if (hpBtn) {
      state.activeHp = hpBtn.dataset.hp;
      render();
      return;
    }

    if (prevHpBtn || nextHpBtn) {
      const map = (state.maps || []).find((m) => m && m.id === state.mapId);
      if (map && map.hardpoints) {
        const idx = map.hardpoints.findIndex((h) => h && h.id === state.activeHp);
        if (prevHpBtn && idx > 0) state.activeHp = map.hardpoints[idx - 1].id;
        if (nextHpBtn && idx < map.hardpoints.length - 1) state.activeHp = map.hardpoints[idx + 1].id;
        render();
      }
      return;
    }

    if (calloutPin) {
      state.activeCallout = parseInt(calloutPin.dataset.calloutPin, 10);
      render();
      return;
    }

    if (clsBtn) {
      state.cls = clsBtn.dataset.cls;
      render();
      return;
    }
  });

  q.addEventListener('input', () => {
    render();
  });

  clearBtn.addEventListener('click', () => {
    q.value = '';
    render();
  });

  window.addEventListener('hashchange', updateFromHash);

  init();
})();
