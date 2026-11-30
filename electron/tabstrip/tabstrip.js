(function () {
  if (/Windows/i.test(navigator.userAgent || '')) document.body.classList.add('platform-win');
  const tabsEl = document.querySelector('#tabs');
  const addBtn = document.querySelector('#addBtn');
  const backBtn = document.querySelector('#backBtn');

  function render(state) {
    const tabs = state && Array.isArray(state.tabs) ? state.tabs : [];
    const active = state && state.active;
    tabsEl.innerHTML = tabs.map((tab) => {
      const title = String(tab.title || 'memoQ');
      return `<div class="tab${tab.id === active ? ' active' : ''}" data-id="${String(tab.id)}" title="${title.replace(/"/g, '&quot;')}">
        <span class="tab-title">${title.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>
        ${tabs.length > 1 ? '<button class="tab-close" data-close="' + String(tab.id) + '" title="关闭">×</button>' : ''}
      </div>`;
    }).join('');
  }

  async function refresh() {
    try { render(await window.tabbar.list()); } catch (_) {}
  }

  tabsEl.addEventListener('click', (event) => {
    const close = event.target.closest('[data-close]');
    if (close) {
      event.stopPropagation();
      window.tabbar.close(close.dataset.close).then(refresh).catch(() => {});
      return;
    }
    const tab = event.target.closest('.tab');
    if (tab) window.tabbar.activate(tab.dataset.id).then(refresh).catch(() => {});
  });
  addBtn.addEventListener('click', () => { window.tabbar.create().then(refresh).catch(() => {}); });
  backBtn.addEventListener('click', () => { window.tabbar.back().catch(() => {}); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.preventDefault(); window.tabbar.back().catch(() => {}); }
  });
  window.tabbar.onUpdate(render);
  refresh();
})();
