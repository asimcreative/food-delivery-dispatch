// Rider app: what a rider sees on their phone. Their deliveries, where to go, cash to collect,
// Picked up and Delivered buttons, and the cash they hold for the restaurant.
import { get, rider as findRider, riderOrders, riderStatus, cashAmount, todayStart, dueAt, advance, setOffDuty, isLate } from './store.js';
import { orderTotal } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, clock, minsSince, minsBetween, STATUS, statusChip, avatar, telHref, areaName, itemsText, itemCount, toast, chime, soundButton, wireSound } from './ui.js';

let root = null;
let riderId = null;
let knownIds = new Set();

function mount(el, params) {
  root = el;
  riderId = params.get('id') || get().riders[0]?.id;
  knownIds = new Set(riderOrders(riderId).map((o) => o.id));
  root.addEventListener('click', onClick);
  root.addEventListener('change', (e) => {
    if (e.target.id === 'r-who') location.hash = `#/rider?id=${e.target.value}`;
  });
  draw();
}

function update() {
  if (!root) return;
  const ids = riderOrders(riderId).map((o) => o.id);
  const added = ids.filter((id) => !knownIds.has(id));
  knownIds = new Set(ids);
  if (added.length) { chime('assign'); toast(added.length === 1 ? 'A new delivery is assigned to you' : `${added.length} new deliveries for you`); }
  draw(added);
}

const RANK = { picked: 0, ready: 1, cooking: 2, new: 3 };

function draw(added = []) {
  const s = get();
  const r = findRider(riderId);
  if (!r) {
    root.innerHTML = `<div class="rider-app"><div class="empty">${icon('user')}<p><b>This rider is not on the list</b></p><p class="muted">Pick a rider from the list.</p><a class="btn btn-primary" href="#/riders">Open riders</a></div></div>`;
    return;
  }
  const mine = riderOrders(r.id).sort((a, b) => RANK[a.status] - RANK[b.status] || a.createdAt - b.createdAt);
  const doneToday = s.orders.filter((o) => o.riderId === r.id && o.status === 'delivered' && o.deliveredAt >= todayStart()).sort((a, b) => b.deliveredAt - a.deliveredAt);
  const st = riderStatus(r);
  const cash = cashAmount(r.id);
  root.innerHTML = `<div class="rider-app">
    <header class="ra-head">
      <div class="grow">
        <label class="ra-who"><span class="sr-only">Rider</span><select id="r-who">${s.riders.map((x) => `<option value="${x.id}"${x.id === r.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <p class="small ra-state ra-${st}">${{ free: 'Free for a delivery', assigned: 'Pick up at the counter', out: 'On a delivery', off: 'Off duty' }[st]}</p>
      </div>
      <button type="button" class="btn ${r.offDuty ? 'btn-primary' : 'btn-soft'} btn-sm" data-duty aria-pressed="${!r.offDuty}">${icon('power')}${r.offDuty ? 'Start shift' : 'End shift'}</button>
    </header>
    <div class="ra-stats">
      <div><b>${mine.length}</b><span>with you now</span></div>
      <div><b>${doneToday.length}</b><span>delivered today</span></div>
      <div><b>${money(cash)}</b><span>cash to hand in</span></div>
    </div>
    <div class="row ra-title"><h1>Your deliveries</h1>${soundButton()}</div>
    ${mine.length ? mine.map((o) => card(o, added.includes(o.id))).join('') : `<div class="empty card">${icon('bike')}<p><b>${r.offDuty ? 'You are off duty' : 'No deliveries right now'}</b></p><p class="muted">${r.offDuty ? 'Tap Start shift when you are ready to ride.' : 'Dispatch will send the next one here. Keep this screen open.'}</p></div>`}
    <h2 class="ra-sub">Done today</h2>
    ${doneToday.length ? `<ul class="ra-done">${doneToday.map((o) => `<li><span><b>#${o.no}</b> ${esc(o.customer.name)}<small>${esc(areaName(o.customer.area))} · ${clock(o.deliveredAt)}</small></span><span class="done-min ${isLate(o) ? 'is-late' : 'is-ok'}">${minsBetween(o.pickedAt, o.deliveredAt)} min ride</span></li>`).join('')}</ul>` : '<p class="muted small">No deliveries finished yet today.</p>'}
    <p class="muted small ra-help">${icon('call')}Problem with an order? Call the restaurant on ${esc(s.settings.phone)}.</p>
  </div>`;
  wireSound(root, 'new deliveries');
}

function card(o, isNew) {
  const total = orderTotal(o);
  const collect = o.pay === 'cash'
    ? `<div class="collect">${icon('cash')}<span>Collect <b>${money(total)}</b> cash</span></div>`
    : o.paid ? `<div class="collect collect-ok">${icon('bank')}<span>Paid by transfer. Collect nothing.</span></div>`
      : `<div class="collect collect-warn">${icon('alert')}<span>Transfer not checked yet. Ask the counter before you leave.</span></div>`;
  let action;
  if (o.status === 'picked') action = `<button type="button" class="btn btn-primary btn-big btn-block" data-deliver="${o.id}">${icon('checkCircle')}${o.pay === 'cash' ? 'Delivered, cash collected' : 'Delivered'}</button>`;
  else if (o.status === 'ready') action = `<button type="button" class="btn btn-primary btn-big btn-block" data-pickup="${o.id}">${icon('bag')}Picked up, start ride</button>`;
  else action = `<p class="wait-note">${icon('flame')}The kitchen is still cooking. Wait at the counter.</p>`;
  return `<article class="ra-card ${isNew ? 'tk-fresh' : ''}" data-no="${o.no}">
    <div class="row"><span class="ra-no">#${o.no}</span>${statusChip(o.status)}</div>
    <p class="ra-due ${isLate(o) ? 'txt-late' : ''}">${icon('clock')}${isLate(o) ? `Late, was due ${clock(dueAt(o))}` : `Due at the door by ${clock(dueAt(o))}`}${o.status === 'picked' ? ` · riding ${minsSince(o.pickedAt)} min` : ''}</p>
    <div class="ra-cust"><div class="grow"><b>${esc(o.customer.name)}</b><span>${icon('pin')}${esc(o.customer.address)}, ${esc(areaName(o.customer.area))}</span></div><a class="btn btn-soft call-btn" href="${telHref(o.customer.phone)}" aria-label="Call ${esc(o.customer.name)}">${icon('call')}Call</a></div>
    <p class="small muted">${itemCount(o.items)} items: ${itemsText(o.items)}</p>
    ${o.note ? `<p class="t-note">${icon('note')}${esc(o.note)}</p>` : ''}
    ${collect}
    ${action}
  </article>`;
}

function onClick(e) {
  const p = e.target.closest('[data-pickup]');
  const d = e.target.closest('[data-deliver]');
  const duty = e.target.closest('[data-duty]');
  if (p) { advance(p.dataset.pickup); toast('Ride started. Drive safe.'); }
  if (d) { advance(d.dataset.deliver); toast('Delivery done'); }
  if (duty) {
    const r = findRider(riderId);
    setOffDuty(riderId, !r.offDuty);
    toast(r.offDuty ? 'Shift started' : 'Shift ended');
  }
}

export default { mount, update, unmount: () => { root = null; } };
