// Router and top bar. Each screen is a view with mount(el, params) and update(why).
import { subscribe, resetDemo, get } from './store.js';
import { icon } from './icons.js';
import { $, esc, toast } from './ui.js';
import order from './order.js';
import dispatch from './dispatch.js';
import riderApp from './rider.js';
import riders from './riders.js';
import report from './report.js';
import settings from './settings.js';

const ROUTES = {
  order: { view: order, label: 'Customer', icon: 'phone', href: '#/order', title: 'Customer order' },
  dispatch: { view: dispatch, label: 'Dispatch', icon: 'board', href: '#/dispatch', title: 'Dispatch board' },
  rider: { view: riderApp, label: 'Rider app', icon: 'bike', href: '#/rider?id=r3', title: 'Rider app' },
  riders: { view: riders, label: 'Riders', icon: 'people', href: '#/riders', title: 'Riders' },
  report: { view: report, label: 'Times report', icon: 'chart', href: '#/report', title: 'Delivery time report' },
  settings: { view: settings, label: 'Settings', icon: 'gear', href: '#/settings', title: 'Menu and settings' },
};

let current = null;
let currentName = '';

function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const name = ROUTES[path] ? path : 'dispatch';
  return { name, params: new URLSearchParams(query || '') };
}

function topbar(active) {
  return `<header class="topbar">
  <a class="brand" href="#/dispatch"><span class="brand-mark">${icon('logo')}</span><span class="brand-name">Delivery Dispatch<span class="brand-sub wide-only">${esc(get().settings.restaurant)}</span></span></a>
  <nav class="nav" aria-label="Screens">${Object.entries(ROUTES).map(([k, r]) => `<a href="${r.href}"${k === active ? ' aria-current="page"' : ''}>${icon(r.icon)}<span>${r.label}</span></a>`).join('')}</nav>
  <div class="top-actions"><span class="sample-chip" title="All names, phone numbers, addresses and orders are made up">Sample data</span><button type="button" class="btn-text" id="reset-demo">${icon('reset')}<span>Reset demo</span></button></div>
</header>`;
}

function drawTopbar(name) {
  $('#topbar').innerHTML = topbar(name);
  $('#reset-demo').addEventListener('click', () => {
    if (!confirm('Reset the demo? This puts back the sample orders, riders, menu and settings.')) return;
    resetDemo();
    toast('Sample data restored');
  });
}

function render() {
  const { name, params } = parse();
  const r = ROUTES[name];
  document.title = `${r.title} | Food Delivery Dispatch demo`;
  document.body.dataset.screen = name;
  drawTopbar(name);
  current?.unmount?.();
  // A fresh element for each screen, so listeners from the last screen do not stay behind.
  const old = $('#view');
  const el = old.cloneNode(false);
  old.replaceWith(el);
  el.className = `view view-${name}`;
  current = r.view;
  currentName = name;
  current.mount(el, params);
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
subscribe((why) => {
  if (why === 'settings' || why === 'reset') drawTopbar(currentName);
  current?.update?.(why);
});
// Refresh timers and late warnings.
setInterval(() => current?.update?.('tick'), 15000);
render();
