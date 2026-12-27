// Native anchor navigation remains usable even with JavaScript disabled.
// This small progress indicator follows scroll position without touching the design engine.
const bar = document.querySelector('.dashboard-nav');
if (bar) {
  const routes = Array.from(bar.querySelectorAll('[data-dash-link]'), link => ({
    link,
    section: document.getElementById(link.getAttribute('href').slice(1))
  })).filter(route => route.section);
  let measures = [], barHeight = 56, frame = 0, active;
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
  measure();
}
