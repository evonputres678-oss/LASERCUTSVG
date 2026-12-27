// Native anchor navigation remains usable even with JavaScript disabled.
// This small progress indicator follows scroll position without touching the design engine.
const bar = document.querySelector('.dashboard-nav');
if (bar) {
  const routes = Array.from(bar.querySelectorAll('[data-dash-link]'), link => ({
    link,
    section: document.getElementById(link.getAttribute('href').slice(1))
  })).filter(route => route.section);
  const root = document.documentElement;
  const modeGroup = bar.querySelector('.dash-mode');
  const modeButtons = Array.from(bar.querySelectorAll('[data-dashboard-mode]'));
  const workspace = document.getElementById('workspace');
  const start = document.getElementById('startBar');
  const footer = document.querySelector('.workspace-footer');
  const nav = bar.querySelector('.dashboard-nav-inner');
  const modeKey = 'laser-dashboard-mode';
  let mode = 'gallery', measures = [], barHeight = 56, frame = 0, active;
  const setMode = (next, navigate = false) => {
    if (!['gallery', 'workshop'].includes(next) || !workspace || !start || !footer || !nav) return;
    mode = next;
    // Move the live editor rather than clone it: inputs, upload selections, canvas,
    // event listeners and in-progress builds remain the same objects.
    if (mode === 'workshop') {
      start.before(workspace);
      for (const name of ['editor', 'preview', 'create', 'designs']) {
        const link = routes.find(route => route.link.dataset.dashLink === name)?.link;
        if (link) nav.insertBefore(link, modeGroup);
      }
    } else {
      footer.before(workspace);
      for (const name of ['create', 'designs', 'editor', 'preview']) {
        const link = routes.find(route => route.link.dataset.dashLink === name)?.link;
        if (link) nav.insertBefore(link, modeGroup);
      }
    }
    root.dataset.dashboardMode = mode;
    modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.dashboardMode === mode)));
    try { localStorage.setItem(modeKey, mode); } catch {}
    measure();
    if (navigate) (mode === 'workshop' ? workspace : start).scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const current = route => {
    if (!route || route === active) return;
    active?.link.removeAttribute('aria-current');
    routes.forEach(item => {
      if (item !== route) item.link.removeAttribute('aria-current');
    });
    route.link.setAttribute('aria-current', 'location');
    document.documentElement.dataset.dashboardSection = route.link.dataset.dashLink;
    active = route;
  };
  const update = () => {
    frame = 0;
    const line = window.scrollY + barHeight + 28;
    let route = measures[0]?.route;
    for (const item of measures) {
      if (item.top <= line) route = item.route;
    }
    current(route);
  };
  const measure = () => {
    barHeight = bar.offsetHeight || 56;
    const height = barHeight + 'px';
    if (root.style.getPropertyValue('--dashboard-bar') !== height) root.style.setProperty('--dashboard-bar', height);
    measures = routes.filter(route => route.link.getClientRects().length).map(route => ({
      route, top: route.section.getBoundingClientRect().top + window.scrollY
    })).sort((a, b) => a.top - b.top);
    update();
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  // Telegram embeds signed launch data in the hash. Keep that data intact.
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.dashlink, .dashboard-skip');
    if (!link || !new URLSearchParams(window.location.hash.slice(1)).has('tgWebAppData')) return;
    const section = document.getElementById(link.getAttribute('href').slice(1));
    if (!section) return;
    event.preventDefault();
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('load', measure, { once: true });
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    routes.forEach(route => observer.observe(route.section));
  }
  if (modeGroup && workspace && start && footer) {
    modeGroup.hidden = false;
    modeButtons.forEach(button => button.addEventListener('click', () => {
      if (button.dataset.dashboardMode !== mode) setMode(button.dataset.dashboardMode, true);
    }));
    let saved;
    try { saved = localStorage.getItem(modeKey); } catch {}
    setMode(saved === 'workshop' ? 'workshop' : 'gallery');
  } else measure();
}
