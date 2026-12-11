(() => {
  const $ = (s) => document.querySelector(s);
  const view = $('#view'), q = $('#q'), clearBtn = $('#clear-search');

  const state = {
    tab: 'maps',
    mapId: null,
    mode: 'hardpoint', // 'hardpoint' | 'callouts' | 'snd'
    activeHp: 'p1',   // 'p1' | 'p2' | ...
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

  // Setup Capacitor Android Back Button
  function setupAndroidBackButton() {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener('backButton', () => {
        if (state.mapId) {
          state.mapId = null;
          render();
        } else {
          window.Capacitor.Plugins.App.exitApp();
        }
      });
    }
  }

  async function init() {
    try {
      const [site, maps, guns] = await Promise.all([load('site.json'), load('maps.json'), load('guns.json')]);
      if (site.clanName) $('#clan').textContent = site.clanName;
      if (site.subtitle) $('#site-sub').textContent = site.subtitle;
      Object.assign(state, {
        maps: maps.maps || [],
        mapsNote: maps.note || '',
        guns: guns.guns || [],
        gunsNote: guns.note || ''
      });
      render();
      setupAndroidBackButton();
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="empty"><p>Could not load data files: ${esc(e.message)}</p></div>`;
    }
  }

  // Generate tactical SVG layout for map diagram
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

      <!-- Architectural Zone Outlines -->
      <path d="M 150 120 L 450 100 L 520 280 L 180 300 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 550 110 L 850 130 L 820 320 L 520 280 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 180 320 L 480 340 L 450 520 L 150 480 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>
      <path d="M 520 330 L 850 350 L 820 540 L 500 520 Z" fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.1)" stroke-width="2" stroke-dasharray="6,4"/>

      <!-- Main Tactical Lanes -->
      <path d="M 100 312 L 900 312" fill="none" stroke="rgba(32, 227, 148, 0.15)" stroke-width="3"/>
      <path d="M 500 80 L 500 545" fill="none" stroke="rgba(32, 227, 148, 0.15)" stroke-width="3"/>

      <!-- Map Radar Ring -->
      <circle cx="500" cy="312" r="220" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1.5" stroke-dasharray="10,6"/>
      <circle cx="500" cy="312" r="80" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1.5"/>
    </svg>`;
  }

  function mapDetailView(m) {
    const hasHp = m.hardpoints && m.hardpoints.length > 0;
    const currentHpIndex = m.hardpoints ? m.hardpoints.findIndex((h) => h.id === state.activeHp) : -1;
    const hp = currentHpIndex >= 0 ? m.hardpoints[currentHpIndex] : (m.hardpoints ? m.hardpoints[0] : null);

    // Filter callouts or pins based on search query or mode
    const term = q.value.trim().toLowerCase();

    return `
      <button class="back-btn" data-back>‹ Back to All Maps</button>

      <div class="map-title-row">
        <div>
          <h2 class="map-title">${esc(m.name)}</h2>
          <div class="chips">
            ${m.modes.map((x) => `<span class="chip ${x === 'Hardpoint' ? 'hp-chip' : (x === 'Search & Destroy' ? 'snd-chip' : '')}">${esc(x)}</span>`).join('')}
          </div>
        </div>
      </div>

      <!-- Mode Selector -->
      <div class="mode-selector">
        ${hasHp ? `<button class="mode-btn ${state.mode === 'hardpoint' ? 'active' : ''}" data-mode="hardpoint">🎯 Hardpoints (P1-P${m.hardpoints.length})</button>` : ''}
        <button class="mode-btn ${state.mode === 'callouts' ? 'active' : ''}" data-mode="callouts">📍 All Callouts (${m.callouts ? m.callouts.length : 0})</button>
        <button class="mode-btn ${state.mode === 'snd' ? 'active' : ''}" data-mode="snd">💣 Search & Destroy</button>
      </div>

      <!-- Tactical Map View Container -->
      <div class="tactical-map-container">
        ${renderTacticalSvg(m)}
        <div class="map-grid-overlay"></div>

        <!-- Render Map Pins based on active mode -->
        ${state.mode === 'hardpoint' && m.hardpoints ? m.hardpoints.map((h) => `
          <div class="map-pin hp-pin ${h.id === state.activeHp ? 'active' : ''}"
               style="left: ${h.x}%; top: ${h.y}%;"
               data-hp="${esc(h.id)}"
               title="${esc(h.name)}">
            P${h.number}
          </div>
        `).join('') : ''}

        ${state.mode === 'callouts' && m.callouts ? m.callouts.filter((c) => !term || c.name.toLowerCase().includes(term) || c.where.toLowerCase().includes(term)).map((c, i) => `
          <div class="map-pin callout-pin ${state.activeCallout === i ? 'active' : ''}"
               style="left: ${c.x || 50}%; top: ${c.y || 50}%;"
               data-callout-pin="${i}">
            ${esc(c.name)}
          </div>
        `).join('') : ''}

        ${state.mode === 'snd' && m.keyLocations ? m.keyLocations.filter((k) => k.type.includes('S&D')).map((k) => `
          <div class="map-pin snd-pin"
               style="left: ${k.x}%; top: ${k.y}%;"
               title="${esc(k.name)}">
            ${k.name.includes('A') ? 'A' : 'B'}
          </div>
        `).join('') : ''}
      </div>

      <!-- Hardpoint Rotation Controller & Info Panel -->
      ${state.mode === 'hardpoint' && hasHp && hp ? `
        <div class="hp-rotation-bar">
          ${m.hardpoints.map((h) => `
            <button class="hp-step-btn ${h.id === state.activeHp ? 'active' : ''}" data-hp="${esc(h.id)}">
              P${h.number}
            </button>
          `).join('')}
        </div>

        <div class="info-panel hp-panel">
          <div class="panel-title">
            <span>🎯</span> ${esc(hp.name)}
          </div>
          <div class="panel-location">📍 ${esc(hp.where)}</div>

          <div class="panel-section">
            <div class="panel-section-title">Hold Strategy & Setup</div>
            <p class="panel-text">${esc(hp.note)}</p>
          </div>

          ${hp.rotationTip ? `
            <div class="panel-section">
              <div class="panel-section-title">⏱️ Rotation Timing & Spawns</div>
              <p class="panel-text">${esc(hp.rotationTip)}</p>
            </div>
          ` : ''}

          <div class="rotation-nav">
            <button class="rot-btn" data-prev-hp ${currentHpIndex <= 0 ? 'disabled' : ''}>
              ‹ Prev (P${currentHpIndex > 0 ? m.hardpoints[currentHpIndex - 1].number : 1})
            </button>
            <button class="rot-btn" data-next-hp ${currentHpIndex >= m.hardpoints.length - 1 ? 'disabled' : ''}>
              Next (P${currentHpIndex < m.hardpoints.length - 1 ? m.hardpoints[currentHpIndex + 1].number : m.hardpoints.length}) ›
            </button>
          </div>
        </div>
      ` : ''}

      <!-- S&D Info Panel -->
      ${state.mode === 'snd' ? `
        <div class="info-panel snd-panel">
          <div class="panel-title">💣 Search & Destroy Sites</div>
          ${m.keyLocations && m.keyLocations.filter((k) => k.type.includes('S&D')).map((k) => `
            <div class="panel-section">
              <div class="panel-section-title">${esc(k.name)}</div>
              <p class="panel-text">📍 ${esc(k.note)}</p>
            </div>
          `).join('') || '<p class="panel-text">Standard A and B bomb site placements.</p>'}
        </div>
      ` : ''}

      <!-- Callouts List -->
      <h3 class="sec">Callouts & Key Locations</h3>
      ${m.callouts && m.callouts.length ? `
        <ul class="list">
          ${m.callouts.filter((c) => !term || c.name.toLowerCase().includes(term) || c.where.toLowerCase().includes(term)).map((c, i) => `
            <li style="${state.activeCallout === i ? 'border-color: var(--callout-color); background: var(--panel-hover);' : ''}" data-callout-pin="${i}">
              <b>📍 ${esc(c.name)} ${c.category ? `<span class="chip">${esc(c.category)}</span>` : ''}</b>
              <span class="dim">${esc(c.where)}${c.note ? ' · ' + esc(c.note) : ''}</span>
            </li>
          `).join('')}
        </ul>
      ` : '<p class="empty">No callouts added yet.</p>'}

      ${m.tips && m.tips.length ? `
        <h3 class="sec">Clan Pro Tips</h3>
        <ul class="list">
          ${m.tips.map((t) => `<li>💡 ${esc(t)}</li>`).join('')}
        </ul>
      ` : ''}
    `;
  }

  function mapsListView(term) {
    if (state.mapId) {
      const map = state.maps.find((m) => m.id === state.mapId);
      if (map) return mapDetailView(map);
    }

    const filteredMaps = state.maps.filter((m) => {
      if (!term) return true;
      const matchName = m.name.toLowerCase().includes(term);
      const matchCallouts = m.callouts && m.callouts.some((c) => c.name.toLowerCase().includes(term) || c.where.toLowerCase().includes(term));
      const matchHp = m.hardpoints && m.hardpoints.some((h) => h.name.toLowerCase().includes(term) || h.where.toLowerCase().includes(term));
      return matchName || matchCallouts || matchHp;
    });

    return `
      ${state.mapsNote ? `<p class="note">ℹ️ ${esc(state.mapsNote)}</p>` : ''}
      ${filteredMaps.length ? filteredMaps.map((m) => `
        <button class="card" data-map="${esc(m.id)}">
          <div class="card-header">
            <h2>${esc(m.name)}</h2>
          </div>
          <div class="badge-row">
            <span class="stat-badge">🎯 ${m.hardpoints ? m.hardpoints.length : 0} Hardpoints</span>
            <span class="stat-badge">📍 ${m.callouts ? m.callouts.length : 0} Callouts</span>
          </div>
          <div class="chips">
            ${m.modes.map((x) => `<span class="chip ${x === 'Hardpoint' ? 'hp-chip' : (x === 'Search & Destroy' ? 'snd-chip' : '')}">${esc(x)}</span>`).join('')}
          </div>
        </button>
      `).join('') : '<p class="empty">No maps matching search criteria.</p>'}
    `;
  }

  function gunsView(term) {
    const classes = ['All', ...new Set(state.guns.map((g) => g.class))];
    const order = { S: 0, A: 1, B: 2 };
    const rows = state.guns
      .filter((g) => (state.cls === 'All' || g.class === state.cls) && g.name.toLowerCase().includes(term))
      .sort((a, b) => (order[a.tier] ?? 9) - (order[b.tier] ?? 9) || a.name.localeCompare(b.name));

    return `
      ${state.gunsNote ? `<p class="note">ℹ️ ${esc(state.gunsNote)}</p>` : ''}
      <div class="filters">
        ${classes.map((c) => `<button data-cls="${esc(c)}" class="${c === state.cls ? 'on' : ''}">${esc(c)}</button>`).join('')}
      </div>
      ${rows.map((g) => `
        <div class="card">
          <h3><span class="tier ${esc(g.tier)}">${esc(g.tier)}</span>${esc(g.name)}</h3>
          <span class="dim">${esc(g.class)}${g.notes ? ' · ' + esc(g.notes) : ''}</span>
          ${g.attachments.length ? `
            <div class="chips">
              ${g.attachments.map((a) => `<span class="chip">${esc(a.slot)}: ${esc(a.name)}</span>`).join('')}
            </div>
          ` : '<div class="chips"><span class="chip">No build specified</span></div>'}
        </div>
      `).join('')}
    `;
  }

  function render() {
    const term = q.value.trim().toLowerCase();
    clearBtn.style.display = term ? 'block' : 'none';

    view.innerHTML = state.tab === 'maps' ? mapsListView(term) : gunsView(term);

    // Update active tab buttons
    document.querySelectorAll('.tabs button').forEach((b) => {
      const isCurrent = b.dataset.tab === state.tab;
      if (isCurrent) {
        b.setAttribute('aria-current', 'page');
      } else {
        b.removeAttribute('aria-current');
      }
    });
  }

  // Event Listeners
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    const mapCard = e.target.closest('[data-map]');
    const backBtn = e.target.closest('[data-back]');
    const modeBtn = e.target.closest('[data-mode]');
    const hpBtn = e.target.closest('[data-hp]');
    const prevHpBtn = e.target.closest('[data-prev-hp]');
    const nextHpBtn = e.target.closest('[data-next-hp]');
    const calloutPin = e.target.closest('[data-callout-pin]');
    const clsBtn = e.target.closest('[data-cls]');

    if (tabBtn) {
      state.tab = tabBtn.dataset.tab;
      state.mapId = null;
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (mapCard) {
      state.mapId = mapCard.dataset.map;
      state.mode = 'hardpoint';
      state.activeHp = 'p1';
      state.activeCallout = null;
      render();
      window.scrollTo(0, 0);
      return;
    }

    if (backBtn) {
      state.mapId = null;
      render();
      window.scrollTo(0, 0);
      return;
    }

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
      const map = state.maps.find((m) => m.id === state.mapId);
      if (map && map.hardpoints) {
        const idx = map.hardpoints.findIndex((h) => h.id === state.activeHp);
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

  init();
})();
