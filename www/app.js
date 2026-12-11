(() => {
  const $ = (s) => document.querySelector(s);
  const view = $('#view'), q = $('#q');
  const state = { tab: 'maps', mapId: null, cls: 'All', maps: [], guns: [], mapsNote: '', gunsNote: '' };
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = (f) => fetch('data/' + f).then((r) => r.json());

  async function init() {
    try {
      const [site, maps, guns] = await Promise.all([load('site.json'), load('maps.json'), load('guns.json')]);
      $('#clan').textContent = site.clanName + ' · MW4';
      Object.assign(state, { maps: maps.maps, mapsNote: maps.note, guns: guns.guns, gunsNote: guns.note });
      render();
    } catch (e) {
      view.innerHTML = '<p class="empty">Could not load data files. Run the app through a web server (npm run dev), not by opening index.html directly.</p>';
    }
  }

  const list = (items, fn) => items.length ? `<ul class="list">${items.map(fn).join('')}</ul>` : '<p class="empty">Nothing added yet. Add it in www/data/maps.json.</p>';

  function mapDetail(m) {
    return `<button class="back" data-back>&lsaquo; All maps</button>
      <h2>${esc(m.name)}</h2>
      <div class="chips">${m.modes.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      ${m.image ? `<img class="map-img" src="${esc(m.image)}" alt="${esc(m.name)} overview">` : ''}
      <h3 class="sec">Callouts</h3>
      ${list(m.callouts, (c) => `<li><b>${esc(c.name)}</b><span class="dim">${esc(c.where)}${c.note ? ' · ' + esc(c.note) : ''}</span></li>`)}
      <h3 class="sec">Key locations</h3>
      ${list(m.keyLocations, (k) => `<li><b>${esc(k.name)}</b><span class="dim">${esc(k.type || '')}${k.note ? ' · ' + esc(k.note) : ''}</span></li>`)}
      ${m.tips.length ? `<h3 class="sec">Clan tips</h3>${list(m.tips, (t) => `<li>${esc(t)}</li>`)}` : ''}`;
  }

  function mapsView(term) {
    if (state.mapId) return mapDetail(state.maps.find((m) => m.id === state.mapId));
    const rows = state.maps.filter((m) => m.name.toLowerCase().includes(term));
    return `<p class="note">${esc(state.mapsNote)}</p>` + rows.map((m) =>
      `<button class="card" data-map="${esc(m.id)}"><h2>${esc(m.name)}</h2>
        <span class="dim">${m.callouts.length} callouts · ${m.keyLocations.length} key locations</span>
        <div class="chips">${m.modes.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></button>`).join('');
  }

  function gunsView(term) {
    const classes = ['All', ...new Set(state.guns.map((g) => g.class))];
    const order = { S: 0, A: 1, B: 2 };
    const rows = state.guns
      .filter((g) => (state.cls === 'All' || g.class === state.cls) && g.name.toLowerCase().includes(term))
      .sort((a, b) => (order[a.tier] ?? 9) - (order[b.tier] ?? 9) || a.name.localeCompare(b.name));
    return `<p class="note">${esc(state.gunsNote)}</p>
      <div class="filters">${classes.map((c) => `<button data-cls="${esc(c)}" class="${c === state.cls ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>` +
      rows.map((g) => `<div class="card"><h3><span class="tier ${esc(g.tier)}">${esc(g.tier)}</span>${esc(g.name)}</h3>
        <span class="dim">${esc(g.class)}${g.notes ? ' · ' + esc(g.notes) : ''}</span>
        ${g.attachments.length ? `<div class="chips">${g.attachments.map((a) => `<span class="chip">${esc(a.slot)}: ${esc(a.name)}</span>`).join('')}</div>` : '<div class="chips"><span class="chip">No build added yet</span></div>'}</div>`).join('');
  }

  function render() {
    const term = q.value.trim().toLowerCase();
    view.innerHTML = state.tab === 'maps' ? mapsView(term) : gunsView(term);
    document.querySelectorAll('.tabs button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.tab === state.tab));
    document.querySelectorAll('.tabs button').forEach((b) => { if (b.dataset.tab === state.tab) b.setAttribute('aria-current', 'page'); });
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab],[data-map],[data-back],[data-cls]');
    if (!t) return;
    if (t.dataset.tab) { state.tab = t.dataset.tab; state.mapId = null; }
    if (t.dataset.map) state.mapId = t.dataset.map;
    if (t.hasAttribute('data-back')) state.mapId = null;
    if (t.dataset.cls) state.cls = t.dataset.cls;
    render(); window.scrollTo(0, 0);
  });
  q.addEventListener('input', () => { state.mapId = null; render(); });
  init();
})();
