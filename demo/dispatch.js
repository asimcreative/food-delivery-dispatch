// Dispatch board: every open delivery order from New to On the way, riders at a glance,
// assigning a rider, moving orders on, order details and a printable delivery slip.
import { get, openOrders, order as findOrder, rider, area, riderOrders, riderStatus, lastBack, todayStart, isLate, dueAt, advance, restore, assign, cancelOrder, markTransferReceived, nextStatus } from './store.js';
import { subtotal, orderTotal } from './data.js';
import { icon } from './icons.js';
import { $, $$, esc, money, clock, dur, minsBetween, minsSince, STATUS, statusChip, dueChip, payChip, payText, avatar, telHref, areaName, itemsText, toast, chime, soundButton, wireSound, printHtml, openDialog, backdropClose } from './ui.js';

let root = null;
let known = new Set();
const fresh = new Map();
let filter = { q: '', area: '' };
let assignFor = null;
let detailFor = null;

const COLS = [
  { key: 'new', title: 'New', empty: 'New orders from the app and the phone land here.' },
  { key: 'cooking', title: 'Cooking', empty: 'Nothing on the stove.' },
  { key: 'ready', title: 'Ready for pickup', empty: 'No food waiting at the counter.' },
  { key: 'picked', title: 'On the way', empty: 'No rider is out right now.' },
];
const ACTION = { new: 'Start cooking', cooking: 'Mark ready', ready: 'Hand to rider', picked: 'Mark delivered' };

function mount(el) {
  root = el;
  known = new Set(openOrders().map((o) => o.id));
  root.innerHTML = `<div class="page-head">
    <div><h1>Dispatch</h1><p class="muted" id="d-sub"></p></div>
    <div class="head-actions">
      <label class="search search-sm"><span class="sr-only">Search orders</span>${icon('search')}<input id="d-search" type="search" placeholder="Order no, name, phone" value="${esc(filter.q)}" autocomplete="off"></label>
      <label class="select-wrap"><span class="sr-only">Filter by area</span><select id="d-area"></select></label>
      ${soundButton()}
      <a class="btn btn-primary" href="#/order?source=phone" id="phone-order">${icon('call')}Phone order</a>
    </div>
  </div>
  <section class="rider-rail" id="rail" aria-label="Riders right now"></section>
  <div class="board" id="board"></div>
  <dialog class="modal" id="assign-dlg" aria-labelledby="as-title"></dialog>
  <dialog class="modal modal-wide" id="detail-dlg" aria-labelledby="dt-title"></dialog>`;
  wireSound(root, 'new orders');
  $('#d-search', root).addEventListener('input', (e) => { filter.q = e.target.value; drawBoard(); });
  $('#d-area', root).addEventListener('change', (e) => { filter.area = e.target.value; drawBoard(); });
  root.addEventListener('click', onClick);
  backdropClose($('#assign-dlg', root));
  backdropClose($('#detail-dlg', root));
  $('#assign-dlg', root).addEventListener('close', () => { assignFor = null; });
  $('#detail-dlg', root).addEventListener('close', () => { detailFor = null; });
  drawAll();
}

function update(why) {
  if (!root) return;
  const ids = openOrders().map((o) => o.id);
  const added = ids.filter((id) => !known.has(id) && findOrder(id)?.status === 'new');
  known = new Set(ids);
  if (added.length && why !== 'reset') {
    added.forEach((id) => fresh.set(id, Date.now()));
    chime('order');
    const o = findOrder(added[added.length - 1]);
    toast(`New order #${o.no} from ${o.customer.name}`);
  }
  drawAll();
}

function drawAll() {
  const s = get();
  const areaSel = $('#d-area', root);
  areaSel.innerHTML = `<option value="">All areas</option>${s.areas.map((a) => `<option value="${a.id}"${filter.area === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}`;
  drawHead();
  drawRail();
  drawBoard();
  if (assignFor) drawAssign();
  if (detailFor) drawDetail();
}

function drawHead() {
  const open = openOrders();
  const late = open.filter((o) => isLate(o)).length;
  const free = get().riders.filter((r) => riderStatus(r) === 'free').length;
  $('#d-sub', root).innerHTML = `${open.length} open orders · <span class="${late ? 'txt-late' : ''}">${late} late</span> · ${free} ${free === 1 ? 'rider' : 'riders'} free · promise ${get().settings.promiseMin} min`;
}

function riderLine(r) {
  const st = riderStatus(r);
  const mine = riderOrders(r.id);
  if (st === 'out') {
    const areas = [...new Set(mine.filter((o) => o.status === 'picked').map((o) => areaName(o.customer.area)))];
    return `On the way · ${esc(areas.join(', '))}`;
  }
  if (st === 'assigned') return `Waiting for ${mine.length} ${mine.length === 1 ? 'order' : 'orders'}`;
  if (st === 'off') return 'Off duty';
  const back = lastBack(r.id);
  return back && back > todayStart() ? `Free · back ${minsSince(back)} min` : 'Free';
}

function drawRail() {
  const order = { free: 0, assigned: 1, out: 2, off: 3 };
  const riders = [...get().riders].sort((a, b) => order[riderStatus(a)] - order[riderStatus(b)]);
  $('#rail', root).innerHTML = `<span class="rail-label">Riders</span>${riders.map((r) => {
    const st = riderStatus(r);
    return `<a class="rider-pill rp-${st}" href="#/rider?id=${r.id}" title="Open ${esc(r.name)}'s rider app">${avatar(r.name)}<span><b>${esc(r.name)}</b><small>${riderLine(r)}</small></span></a>`;
  }).join('')}`;
}

function matches(o) {
  if (filter.area && o.customer.area !== filter.area) return false;
  const q = filter.q.trim().toLowerCase();
  if (!q) return true;
  return `#${o.no} ${o.no} ${o.customer.name} ${o.customer.phone} ${o.customer.phone.replace(/\D/g, '')} ${areaName(o.customer.area)}`.toLowerCase().includes(q);
}

function drawBoard() {
  const now = Date.now();
  for (const [id, t] of fresh) if (now - t > 6000) fresh.delete(id);
  const open = openOrders().filter(matches).sort((a, b) => a.createdAt - b.createdAt);
  const done = get().orders.filter((o) => o.status === 'delivered' && o.deliveredAt >= todayStart()).filter(matches).sort((a, b) => b.deliveredAt - a.deliveredAt);
  const avg = done.length ? done.reduce((n, o) => n + (o.deliveredAt - o.createdAt), 0) / done.length / 60000 : 0;
  const onTime = done.filter((o) => !isLate(o)).length;
  $('#board', root).innerHTML = COLS.map((c) => {
    // Newest first in New so fresh orders show at the top; oldest first everywhere else.
    const list = open.filter((o) => o.status === c.key);
    if (c.key === 'new') list.reverse();
    return `<section class="col col-${c.key}" aria-label="${c.title}"><header class="col-head">${statusChip(c.key)}<span class="col-count">${list.length}</span></header>
      <div class="col-body">${list.length ? list.map((o) => ticket(o, now)).join('') : `<p class="col-empty">${c.empty}</p>`}</div></section>`;
  }).join('') + `<section class="col col-done" aria-label="Delivered today"><header class="col-head">${statusChip('delivered')}<span class="col-count">${done.length}</span></header>
    <div class="done-sum">${done.length ? `<div><b>${Math.round(avg)} min</b><span>average order to door</span></div><div><b>${onTime} of ${done.length}</b><span>on time today</span></div>` : '<span class="muted small">Nothing delivered yet today.</span>'}</div>
    <ul class="done-list">${done.slice(0, 9).map((o) => {
      const m = minsBetween(o.createdAt, o.deliveredAt);
      const late = isLate(o);
      return `<li><button type="button" class="done-row" data-open="${o.id}"><span class="done-name">${esc(o.customer.name)}<small>#${o.no} · ${esc(rider(o.riderId)?.name.split(' ')[0] || '')}</small></span><span class="done-min ${late ? 'is-late' : 'is-ok'}">${late ? icon('alert') : icon('check')}${m} min</span></button></li>`;
    }).join('')}</ul>
    ${done.length ? '<a class="col-link" href="#/report">Full delivery time report</a>' : ''}</section>`;
}

function ticket(o, now) {
  const r = o.riderId ? rider(o.riderId) : null;
  const a = area(o.customer.area);
  const late = isLate(o, now);
  const age = minsSince(o.createdAt, now);
  let riderHtml;
  if (o.status === 'picked') riderHtml = `<div class="t-rider">${avatar(r?.name)}<span><b>${esc(r?.name || 'Rider')}</b><small>Left ${minsSince(o.pickedAt, now)} min ago</small></span><a class="icon-btn" href="${telHref(r?.phone || '')}" aria-label="Call ${esc(r?.name || 'rider')}">${icon('call')}</a></div>`;
  else if (r) riderHtml = `<div class="t-rider">${avatar(r.name)}<span><b>${esc(r.name)}</b><small>${o.status === 'ready' ? `Food waiting ${minsSince(o.readyAt, now)} min` : 'Assigned'}</small></span><button type="button" class="btn-text" data-act="assign">Change</button></div>`;
  else riderHtml = `<button type="button" class="btn btn-assign btn-block" data-act="assign">${icon('bike')}Assign rider</button>`;
  const primary = o.status === 'ready' && !r ? '' : `<button type="button" class="btn ${o.status === 'picked' ? 'btn-soft' : 'btn-primary'} btn-block" data-act="advance">${ACTION[o.status]}</button>`;
  return `<article class="ticket tk-${o.status}${late ? ' tk-late' : ''}${fresh.has(o.id) ? ' tk-fresh' : ''}" data-id="${o.id}" data-no="${o.no}">
    <div class="t-top"><button type="button" class="t-no" data-act="open" aria-label="Open order ${o.no}">#${o.no}</button><span class="src src-${o.source}">${o.source === 'phone' ? `${icon('call')}Phone` : `${icon('phone')}App`}</span><span class="t-age">${icon('clock')}${age} min</span></div>
    <div class="t-cust"><b>${esc(o.customer.name)}</b><span>${icon('pin')}${esc(a?.name || 'Removed area')}${a ? ` · ${a.km} km` : ''}</span></div>
    <p class="t-items">${itemsText(o.items)}</p>
    ${o.note ? `<p class="t-note">${icon('note')}${esc(o.note)}</p>` : ''}
    <div class="t-meta">${dueChip(o, now)}<span class="t-total">${money(orderTotal(o))}</span>${payChip(o)}</div>
    ${riderHtml}
    ${primary}
  </article>`;
}

function onClick(e) {
  const pick = e.target.closest('[data-pick]');
  if (pick) return doAssign(pick.dataset.pick);
  const open = e.target.closest('[data-open]');
  if (open) { detailFor = open.dataset.open; drawDetail(); return openDialog($('#detail-dlg', root)); }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const card = b.closest('[data-id]');
  const id = card?.dataset.id || detailFor;
  const act = b.dataset.act;
  if (act === 'open') { detailFor = id; drawDetail(); openDialog($('#detail-dlg', root)); }
  if (act === 'assign') { assignFor = id; drawAssign(); openDialog($('#assign-dlg', root)); }
  if (act === 'advance') move(id);
  if (act === 'unassign') doAssign('');
  if (act === 'print') printSlip(findOrder(id));
  if (act === 'transfer') { markTransferReceived(id); toast('Transfer marked as received'); }
  if (act === 'cancel') {
    const o = findOrder(id);
    if (o && confirm(`Cancel order #${o.no} for ${o.customer.name}?`)) { cancelOrder(id); $('#detail-dlg', root).close(); toast(`Order #${o.no} cancelled`); }
  }
}

function move(id) {
  const o = findOrder(id);
  if (!o) return;
  const to = nextStatus(o.status);
  const before = advance(id);
  if (!before) return;
  toast(`#${o.no} ${to === 'delivered' ? 'delivered' : `moved to ${STATUS[to].label}`}`, { label: 'Undo', fn: () => restore(before) });
}

// ---------- assign dialog ----------
function drawAssign() {
  const o = findOrder(assignFor);
  const d = $('#assign-dlg', root);
  if (!o || !['new', 'cooking', 'ready'].includes(o.status)) { if (d.open) d.close(); return; }
  const rank = { free: 0, assigned: 1, out: 2, off: 3 };
  const riders = [...get().riders].sort((a, b) => rank[riderStatus(a)] - rank[riderStatus(b)] || (lastBack(a.id) || 0) - (lastBack(b.id) || 0));
  d.innerHTML = `<div class="modal-head"><div><h2 id="as-title">Assign a rider to #${o.no}</h2><p class="muted small">${esc(o.customer.name)} · ${esc(areaName(o.customer.area))} · ${money(orderTotal(o))} ${o.pay === 'cash' ? 'cash to collect' : 'by transfer'}</p></div><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
  <ul class="pick-list">${riders.map((r) => {
    const st = riderStatus(r);
    const same = riderOrders(r.id).some((x) => x.id !== o.id && x.customer.area === o.customer.area);
    const current = o.riderId === r.id;
    return `<li><button type="button" class="pick rp-${st}${current ? ' is-current' : ''}" data-pick="${r.id}"${st === 'off' ? ' disabled' : ''}>${avatar(r.name)}<span class="grow"><b>${esc(r.name)}</b><small>${riderLine(r)}${r.vehicle === 'Bicycle' ? ' · bicycle' : ''}</small></span>${current ? '<span class="tag">Current</span>' : same ? `<span class="tag tag-hint">Same area</span>` : st === 'free' ? '<span class="tag tag-free">Free</span>' : ''}</button></li>`;
  }).join('')}</ul>
  ${o.riderId ? '<div class="modal-foot"><button type="button" class="btn btn-soft" data-act="unassign">Remove rider</button></div>' : ''}`;
  $('[data-x]', d).addEventListener('click', () => d.close());
}

function doAssign(riderId) {
  const o = findOrder(assignFor);
  if (!o) return;
  assign(o.id, riderId);
  $('#assign-dlg', root).close();
  toast(riderId ? `${rider(riderId).name} will deliver #${o.no}` : `Rider removed from #${o.no}`);
}

// ---------- detail dialog ----------
function timeline(o) {
  const rows = [
    ['Order received', o.createdAt, ''],
    ['Cooking started', o.cookingAt, ''],
    ['Ready at the counter', o.readyAt, o.readyAt ? `kitchen ${minsBetween(o.createdAt, o.readyAt)} min` : ''],
    ['Rider picked up', o.pickedAt, o.pickedAt ? `waited ${minsBetween(o.readyAt, o.pickedAt)} min` : ''],
    ['Delivered', o.deliveredAt, o.deliveredAt ? `on the road ${minsBetween(o.pickedAt, o.deliveredAt)} min` : ''],
  ];
  if (o.status === 'cancelled') rows.push(['Cancelled', o.cancelledAt, '']);
  return `<ol class="timeline">${rows.map(([label, t, note]) => `<li class="${t ? 'done' : ''}"><span class="tl-dot"></span><span class="tl-label">${label}</span><span class="tl-note">${note}</span><span class="tl-time">${t ? clock(t) : '-'}</span></li>`).join('')}</ol>`;
}

function drawDetail() {
  const o = findOrder(detailFor);
  const d = $('#detail-dlg', root);
  if (!o) { if (d.open) d.close(); return; }
  const r = o.riderId ? rider(o.riderId) : null;
  const total = o.deliveredAt ? minsBetween(o.createdAt, o.deliveredAt) : null;
  d.innerHTML = `<div class="modal-head"><div><h2 id="dt-title">Order #${o.no} ${statusChip(o.status)}</h2><p class="muted small">${o.source === 'phone' ? 'Phone order' : 'App order'} · placed ${clock(o.createdAt)} · promised by ${clock(dueAt(o))}</p></div><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
  <div class="detail-grid">
    <div>
      <h3>Customer</h3>
      <p><b>${esc(o.customer.name)}</b></p>
      <p><a href="${telHref(o.customer.phone)}">${icon('call')}${esc(o.customer.phone)}</a></p>
      <p>${icon('pin')}${esc(o.customer.address)}, ${esc(areaName(o.customer.area))}</p>
      ${o.note ? `<p class="t-note">${icon('note')}${esc(o.note)}</p>` : ''}
      <h3>Rider</h3>
      ${r ? `<p class="t-rider plain">${avatar(r.name)}<span><b>${esc(r.name)}</b><small>${esc(r.phone)} · ${esc(r.vehicle)}</small></span></p>` : '<p class="muted">No rider yet.</p>'}
      <h3>Times</h3>
      ${timeline(o)}
      ${total !== null ? `<p class="total-time ${isLate(o) ? 'is-late' : 'is-ok'}">${isLate(o) ? icon('alert') : icon('checkCircle')}${dur(total)} from order to door, ${isLate(o) ? `${total - o.promiseMin} min late` : 'on time'}</p>` : ''}
    </div>
    <div>
      <h3>Items</h3>
      <ul class="co-lines">${o.items.map((l) => `<li><span>${l.qty} × ${esc(l.name)}</span><span>${money(l.price * l.qty)}</span></li>`).join('')}</ul>
      <div class="co-sum"><div><span>Food</span><span>${money(subtotal(o))}</span></div><div><span>Delivery fee</span><span>${money(o.fee)}</span></div><div class="co-total"><span>Total</span><span>${money(orderTotal(o))}</span></div></div>
      <p class="pay-box">${payChip(o)} ${payText(o)}</p>
      ${o.pay === 'transfer' && !o.paid && o.status !== 'cancelled' ? `<button type="button" class="btn btn-soft btn-block" data-act="transfer">${icon('check')}Transfer received</button>` : ''}
    </div>
  </div>
  <div class="modal-foot">
    ${['new', 'cooking', 'ready'].includes(o.status) ? '<button type="button" class="btn btn-danger" data-act="cancel">Cancel order</button>' : ''}
    <span class="grow"></span>
    <button type="button" class="btn btn-soft" data-act="print">${icon('print')}Print slip</button>
    ${['new', 'cooking', 'ready'].includes(o.status) ? `<button type="button" class="btn btn-soft" data-act="assign">${icon('bike')}${r ? 'Change rider' : 'Assign rider'}</button>` : ''}
    ${nextStatus(o.status) && !(o.status === 'ready' && !r) ? `<button type="button" class="btn btn-primary" data-act="advance">${ACTION[o.status]}</button>` : ''}
  </div>`;
  $('[data-x]', d).addEventListener('click', () => d.close());
}

function printSlip(o) {
  if (!o) return;
  const s = get();
  const r = o.riderId ? rider(o.riderId) : null;
  printHtml(`<div class="slip">
    <h1>${esc(s.settings.restaurant)}</h1><p>Delivery slip · ${esc(s.settings.phone)}</p>
    <h2>Order #${o.no}</h2><p>Placed ${clock(o.createdAt)}, promised by ${clock(dueAt(o))}</p>
    <h3>Deliver to</h3><p><b>${esc(o.customer.name)}</b><br>${esc(o.customer.phone)}<br>${esc(o.customer.address)}, ${esc(areaName(o.customer.area))}</p>
    ${o.note ? `<p><b>Note:</b> ${esc(o.note)}</p>` : ''}
    <table>${o.items.map((l) => `<tr><td>${l.qty} × ${esc(l.name)}</td><td>${money(l.price * l.qty)}</td></tr>`).join('')}
    <tr><td>Delivery fee</td><td>${money(o.fee)}</td></tr><tr class="tot"><td>Total</td><td>${money(orderTotal(o))}</td></tr></table>
    <p><b>${o.pay === 'cash' ? `Collect ${money(orderTotal(o))} cash` : o.paid ? 'Paid by bank transfer. Collect nothing.' : 'Bank transfer not checked yet. Call the restaurant.'}</b></p>
    <p>Rider: ${r ? esc(r.name) : '________________'}</p>
  </div>`, `Order ${o.no} delivery slip`);
}

export default { mount, update, unmount: () => { root = null; assignFor = null; detailFor = null; } };
