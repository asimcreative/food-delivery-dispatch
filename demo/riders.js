// Riders: everyone on the team, what they are doing now, today's deliveries and times,
// cash each rider holds, handing in cash, and adding or editing riders.
import { get, rider as findRider, riderOrders, riderStatus, cashWith, cashAmount, todayStart, isLate, settleCash, setOffDuty, saveRider, removeRider } from './store.js';
import { orderTotal } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, clock, plural, avatar, areaName, toast, openDialog, backdropClose, telHref } from './ui.js';

let root = null;
let settleFor = null;

const STATE = { free: ['Free', 'st-done'], assigned: ['At the counter', 'st-ready'], out: ['On the way', 'st-out'], off: ['Off duty', 'st-cancel'] };

function mount(el) {
  root = el;
  root.innerHTML = `<div class="page-head"><div><h1>Riders</h1><p class="muted" id="rd-sub"></p></div>
    <div class="head-actions"><button type="button" class="btn btn-primary" id="add-rider">${icon('plus')}Add rider</button></div></div>
    <div class="kpis kpis-4" id="rd-kpis"></div>
    <section class="card table-card"><div class="table-scroll"><table class="data-table riders-table"><caption class="sr-only">Riders and today's work</caption>
      <thead><tr><th scope="col">Rider</th><th scope="col">Now</th><th scope="col" class="num">Delivered today</th><th scope="col" class="num">Avg ride</th><th scope="col" class="num">On time</th><th scope="col" class="num">Cash to hand in</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody id="rd-body"></tbody></table></div></section>
    <section class="card"><div class="row"><h2>Cash handed in today</h2><span class="muted small" id="st-total"></span></div><ul class="settle-list" id="st-list"></ul></section>
    <dialog class="modal" id="settle-dlg" aria-labelledby="se-title"></dialog>
    <dialog class="modal" id="rider-dlg" aria-labelledby="rf-title"></dialog>`;
  root.addEventListener('click', onClick);
  backdropClose($('#settle-dlg', root));
  backdropClose($('#rider-dlg', root));
  $('#settle-dlg', root).addEventListener('close', () => { settleFor = null; });
  draw();
}

function todayStats(riderId) {
  const done = get().orders.filter((o) => o.riderId === riderId && o.status === 'delivered' && o.deliveredAt >= todayStart());
  const ride = done.length ? done.reduce((n, o) => n + (o.deliveredAt - o.pickedAt), 0) / done.length / 60000 : null;
  const onTime = done.filter((o) => !isLate(o)).length;
  return { count: done.length, ride, onTime };
}

function draw() {
  const s = get();
  const riders = s.riders;
  const onDuty = riders.filter((r) => riderStatus(r) !== 'off').length;
  const totalCash = riders.reduce((n, r) => n + cashAmount(r.id), 0);
  const all = riders.map((r) => todayStats(r.id));
  const delivered = all.reduce((n, x) => n + x.count, 0);
  const free = riders.filter((r) => riderStatus(r) === 'free').length;
  $('#rd-sub', root).textContent = `${riders.length} riders, ${onDuty} on duty now. Today counts from ${clock(todayStart())}.`;
  $('#rd-kpis', root).innerHTML = `
    <div class="kpi"><span>Free now</span><b>${free}</b><small>of ${onDuty} on duty</small></div>
    <div class="kpi"><span>Out on delivery</span><b>${riders.filter((r) => riderStatus(r) === 'out').length}</b><small>${riders.filter((r) => riderStatus(r) === 'assigned').length} waiting at the counter</small></div>
    <div class="kpi"><span>Delivered today</span><b>${delivered}</b><small>by all riders</small></div>
    <div class="kpi kpi-accent"><span>Cash with riders</span><b>${money(totalCash)}</b><small>not handed in yet</small></div>`;
  $('#rd-body', root).innerHTML = riders.map((r) => {
    const st = riderStatus(r);
    const t = todayStats(r.id);
    const cash = cashAmount(r.id);
    const now = riderOrders(r.id);
    return `<tr data-rider="${r.id}">
      <td><div class="who">${avatar(r.name)}<span><b>${esc(r.name)}</b><small><a href="${telHref(r.phone)}">${esc(r.phone)}</a> · ${esc(r.vehicle)}</small></span></div></td>
      <td><span class="chip ${STATE[st][1]}">${STATE[st][0]}</span>${now.length ? `<small class="block muted">${now.map((o) => `#${o.no}`).join(', ')}</small>` : ''}</td>
      <td class="num">${t.count}</td>
      <td class="num">${t.ride === null ? '<span class="muted">-</span>' : `${Math.round(t.ride)} min`}</td>
      <td class="num">${t.count ? `${t.onTime} of ${t.count}` : '<span class="muted">-</span>'}</td>
      <td class="num"><b>${cash ? money(cash) : '<span class="muted">Nothing</span>'}</b>${cash ? `<small class="block muted">${plural(cashWith(r.id).length, 'order')}</small>` : ''}</td>
      <td class="actions"><button type="button" class="btn btn-sm ${cash ? 'btn-primary' : 'btn-soft'}" data-settle="${r.id}"${cash ? '' : ' disabled'}>${icon('hand')}Take cash</button>
        <button type="button" class="btn btn-sm btn-soft" data-duty="${r.id}">${r.offDuty ? 'Start shift' : 'End shift'}</button>
        <button type="button" class="icon-btn" data-edit="${r.id}" aria-label="Edit ${esc(r.name)}">${icon('edit')}</button>
        <a class="icon-btn" href="#/rider?id=${r.id}" aria-label="Open ${esc(r.name)}'s rider app">${icon('phone')}</a></td>
    </tr>`;
  }).join('');
  const list = s.settlements.filter((x) => x.at >= todayStart()).sort((a, b) => b.at - a.at);
  $('#st-total', root).textContent = list.length ? `${money(list.reduce((n, x) => n + x.amount, 0))} in ${list.length} hand-ins` : '';
  $('#st-list', root).innerHTML = list.length ? list.map((x) => `<li>${avatar(findRider(x.riderId)?.name || '?')}<span class="grow"><b>${esc(findRider(x.riderId)?.name || 'Removed rider')}</b><small>${plural(x.orders.length, 'order')} · ${clock(x.at)}</small></span><b>${money(x.amount)}</b></li>`).join('') : '<li class="muted">No cash handed in yet today.</li>';
  if (settleFor) drawSettle();
}

function drawSettle() {
  const r = findRider(settleFor);
  const d = $('#settle-dlg', root);
  const list = r ? cashWith(r.id).sort((a, b) => a.deliveredAt - b.deliveredAt) : [];
  if (!list.length) { if (d.open) d.close(); return; }
  const total = list.reduce((n, o) => n + orderTotal(o), 0);
  d.innerHTML = `<div class="modal-head"><div><h2 id="se-title">Take cash from ${esc(r.name)}</h2><p class="muted small">Count the cash, then confirm. These orders were paid in cash at the door.</p></div><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <ul class="co-lines">${list.map((o) => `<li><span>#${o.no} ${esc(o.customer.name)} <small class="muted">${esc(areaName(o.customer.area))} · ${clock(o.deliveredAt)}</small></span><span>${money(orderTotal(o))}</span></li>`).join('')}</ul>
    <div class="co-sum"><div class="co-total"><span>${plural(list.length, 'order')}</span><span>${money(total)}</span></div></div>
    <div class="modal-foot"><span class="grow"></span><button type="button" class="btn btn-soft" data-x>Not now</button><button type="button" class="btn btn-primary" id="confirm-settle">${icon('check')}Cash received, ${money(total)}</button></div>`;
  d.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => d.close()));
  $('#confirm-settle', d).addEventListener('click', () => {
    const amount = settleCash(r.id);
    d.close();
    toast(`${money(amount).replace(/&amp;/g, '&')} received from ${r.name}`);
  });
}

function drawRiderForm(r) {
  const d = $('#rider-dlg', root);
  d.innerHTML = `<form class="modal-form" id="rider-form" novalidate>
    <div class="modal-head"><h2 id="rf-title">${r ? `Edit ${esc(r.name)}` : 'Add a rider'}</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <label class="field"><span>Full name</span><input name="name" required value="${esc(r?.name || '')}"></label>
    <label class="field"><span>Mobile number</span><input name="phone" required inputmode="tel" placeholder="0311-0000000" value="${esc(r?.phone || '')}"></label>
    <label class="field"><span>Rides a</span><select name="vehicle">${['Motorbike', 'Bicycle', 'Car'].map((v) => `<option${r?.vehicle === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    <p class="form-error" role="alert" id="rf-error"></p>
    <div class="modal-foot">${r ? '<button type="button" class="btn btn-danger" id="rf-remove">Remove rider</button>' : ''}<span class="grow"></span><button type="button" class="btn btn-soft" data-x>Cancel</button><button type="submit" class="btn btn-primary">Save rider</button></div>
  </form>`;
  const f = $('#rider-form', d);
  d.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => d.close()));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = f.name.value.trim();
    const phone = f.phone.value.trim();
    if (!name || !phone) { $('#rf-error', d).textContent = 'Please add a name and a mobile number.'; return; }
    saveRider({ ...(r ? { id: r.id } : {}), name, phone, vehicle: f.vehicle.value });
    d.close();
    toast(r ? 'Rider saved' : `${name} added`);
  });
  $('#rf-remove', d)?.addEventListener('click', () => {
    if (cashAmount(r.id)) { $('#rf-error', d).textContent = `Take the cash from ${r.name} before removing them.`; return; }
    if (!confirm(`Remove ${r.name} from the riders list?`)) return;
    if (!removeRider(r.id)) { $('#rf-error', d).textContent = `${r.name} still has open orders. Move them to another rider first.`; return; }
    d.close();
    toast(`${r.name} removed`);
  });
  openDialog(d);
}

function onClick(e) {
  const s = e.target.closest('[data-settle]');
  const duty = e.target.closest('[data-duty]');
  const edit = e.target.closest('[data-edit]');
  if (s) { settleFor = s.dataset.settle; drawSettle(); openDialog($('#settle-dlg', root)); }
  if (duty) { const r = findRider(duty.dataset.duty); setOffDuty(r.id, !r.offDuty); toast(`${r.name} ${r.offDuty ? 'started a shift' : 'ended the shift'}`); }
  if (edit) drawRiderForm(findRider(edit.dataset.edit));
  if (e.target.closest('#add-rider')) drawRiderForm(null);
}

export default { mount, update: () => root && draw(), unmount: () => { root = null; settleFor = null; } };
