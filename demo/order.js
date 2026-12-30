// Customer screen: order food for delivery on a phone, then follow the order until it arrives.
// With ?source=phone the same form is used by staff to enter an order taken on the phone.
import { get, placeOrder, order as findOrder, rider, area, dueAt, menuItem } from './store.js';
import { subtotal, orderTotal } from './data.js';
import { icon } from './icons.js';
import { $, $$, esc, money, clock, toast, STATUS, avatar, telHref, areaName, itemCount, openDialog, backdropClose } from './ui.js';

const ME = 'food-delivery-dispatch:me';
const MINE = 'food-delivery-dispatch:mine';
const cart = {};
let root = null;
let params = null;
let query = '';

const staff = () => params.get('source') === 'phone';
const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const cartLines = () => Object.entries(cart).filter(([id, q]) => q > 0 && menuItem(id)?.available).map(([id, qty]) => ({ ...menuItem(id), qty }));

function mount(el, p) {
  root = el;
  params = p;
  draw();
}

function update(why) {
  if (!root) return;
  if (params.get('track')) return drawTrack();
  if (['menu', 'reset', 'settings', 'areas'].includes(why)) drawMenu();
  else drawBanner();
}

function draw() {
  if (params.get('track')) drawTrack(); else drawMenu();
}

// ---------- menu ----------
function myActive() {
  return readJson(MINE, []).map((id) => findOrder(id)).filter((o) => o && !['delivered', 'cancelled'].includes(o.status)).pop();
}

function drawBanner() {
  const box = $('#track-banner', root);
  if (!box) return;
  const o = staff() ? null : myActive();
  box.innerHTML = o ? `<a class="track-banner" href="#/order?track=${o.id}">${icon(STATUS[o.status].icon)}<span><b>Order #${o.no}: ${STATUS[o.status].label}</b><small>Tap to follow your order</small></span>${icon('arrow')}</a>` : '';
}

function drawMenu() {
  const s = get();
  const scrollY = window.scrollY;
  root.innerHTML = `<div class="shop">
  <section class="shop-main">
    ${staff() ? `<div class="staff-head"><span class="chip st-new">${icon('call')}Phone order</span><h1>New phone order</h1><p class="muted">Pick the dishes the customer asks for, then add their details.</p></div>` : `<header class="shop-hero">
      <div class="shop-logo">${icon('pot')}</div>
      <div><h1>${esc(s.settings.restaurant)}</h1><p class="muted">Home delivery in about ${s.settings.promiseMin} min · Cash on delivery or bank transfer</p></div>
    </header>`}
    <div id="track-banner"></div>
    <div class="shop-tools">
      <label class="search"><span class="sr-only">Search the menu</span>${icon('search')}<input id="menu-search" type="search" placeholder="Search biryani, karahi, rolls..." value="${esc(query)}" autocomplete="off"></label>
      <nav class="cat-chips" aria-label="Menu sections">${s.categories.map((c) => `<button type="button" class="cat-chip" data-cat="${c.id}">${icon(c.id)}${esc(c.name)}</button>`).join('')}</nav>
    </div>
    <div id="menu-list"></div>
  </section>
  <aside class="shop-cart" id="side-cart" aria-label="Your order"></aside>
  </div>
  <div class="cart-bar" id="cart-bar"></div>
  <dialog class="sheet" id="checkout" aria-labelledby="co-title"></dialog>`;
  drawBanner();
  drawList();
  drawCart();
  $('#menu-search', root).addEventListener('input', (e) => { query = e.target.value; drawList(); });
  $$('[data-cat]', root).forEach((b) => b.addEventListener('click', () => {
    query = '';
    $('#menu-search', root).value = '';
    drawList();
    const sec = $(`#sec-${b.dataset.cat}`, root);
    if (sec) window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - 12, behavior: 'smooth' });
  }));
  $('#menu-list', root).addEventListener('click', onQty);
  $('#side-cart', root).addEventListener('click', onQty);
  backdropClose($('#checkout', root));
  window.scrollTo(0, scrollY);
}

function drawList() {
  const s = get();
  const q = query.trim().toLowerCase();
  const items = s.menu.filter((m) => !q || `${m.name} ${m.desc}`.toLowerCase().includes(q));
  const html = s.categories.map((c) => {
    const list = items.filter((m) => m.cat === c.id);
    if (!list.length) return '';
    return `<section class="menu-sec" id="sec-${c.id}"><h2>${esc(c.name)}</h2><ul class="menu-items">${list.map(itemRow).join('')}</ul></section>`;
  }).join('');
  $('#menu-list', root).innerHTML = html || `<div class="empty">${icon('search')}<p><b>No dishes match "${esc(query)}"</b></p><p class="muted">Try another word, like biryani or tikka.</p></div>`;
}

function itemRow(m) {
  const q = cart[m.id] || 0;
  const ctl = !m.available
    ? '<span class="sold-out">Not available today</span>'
    : q ? stepper(m.id, q, m.name) : `<button type="button" class="btn btn-add" data-add="${m.id}" aria-label="Add ${esc(m.name)}">${icon('plus')}Add</button>`;
  return `<li class="menu-item${m.available ? '' : ' off'}"><div class="mi-text"><h3>${esc(m.name)}</h3><p class="muted small">${esc(m.desc)}</p><p class="price">${money(m.price)}</p></div><div class="mi-ctl">${ctl}</div></li>`;
}
const stepper = (id, q, name) => `<div class="stepper"><button type="button" data-dec="${id}" aria-label="One less ${esc(name)}">${icon('minus')}</button><span aria-live="polite">${q}</span><button type="button" data-inc="${id}" aria-label="One more ${esc(name)}">${icon('plus')}</button></div>`;

function onQty(e) {
  const b = e.target.closest('[data-add],[data-inc],[data-dec]');
  if (!b) return;
  const id = b.dataset.add || b.dataset.inc || b.dataset.dec;
  cart[id] = Math.max(0, (cart[id] || 0) + (b.dataset.dec ? -1 : 1));
  drawList();
  drawCart();
}

function cartSummary(lines, feeAreaId) {
  const sub = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const fee = feeAreaId ? area(feeAreaId)?.fee || 0 : null;
  return { sub, fee, total: sub + (fee || 0) };
}

function drawCart() {
  const lines = cartLines();
  const n = lines.reduce((x, l) => x + l.qty, 0);
  const { sub } = cartSummary(lines);
  $('#cart-bar', root).innerHTML = n ? `<button type="button" class="btn btn-primary btn-big btn-block" id="open-cart"><span class="cart-count">${n}</span><span>View order and check out</span><span>${money(sub)}</span></button>` : '';
  $('#side-cart', root).innerHTML = `<h2>Your order</h2>${n ? `<ul class="cart-lines">${lines.map((l) => `<li><div><b>${esc(l.name)}</b><span class="muted small">${money(l.price)} each</span></div>${stepper(l.id, l.qty, l.name)}<span class="line-total">${money(l.price * l.qty)}</span></li>`).join('')}</ul>
    <div class="sum-row"><span>Food</span><b>${money(sub)}</b></div><p class="muted small">Delivery fee is added when you choose your area.</p>
    <button type="button" class="btn btn-primary btn-big btn-block" id="open-cart-side">Check out</button>`
    : `<div class="empty small-empty">${icon('bag')}<p class="muted">Add dishes from the menu. Your order shows here.</p></div>`}`;
  $('#open-cart', root)?.addEventListener('click', openCheckout);
  $('#open-cart-side', root)?.addEventListener('click', openCheckout);
}

function openCheckout() {
  const s = get();
  const me = staff() ? {} : readJson(ME, {});
  const d = $('#checkout', root);
  d.innerHTML = `<form id="co-form" class="sheet-body" novalidate>
  <div class="sheet-head"><button type="button" class="icon-btn" data-close aria-label="Back to the menu">${icon('back')}</button><h2 id="co-title">${staff() ? 'Customer details' : 'Check out'}</h2></div>
  <div id="co-lines"></div>
  <fieldset class="fields"><legend>Delivery details</legend>
    <label class="field"><span>Name</span><input name="name" id="co-name" required autocomplete="name" value="${esc(me.name || '')}"></label>
    <label class="field"><span>Mobile number</span><input name="phone" id="co-phone" required inputmode="tel" placeholder="0300-0000000" value="${esc(me.phone || '')}"></label>
    <label class="field"><span>Area</span><select name="area" id="co-area" required><option value="">Choose your area</option>${s.areas.map((a) => `<option value="${a.id}"${me.area === a.id ? ' selected' : ''}>${esc(a.name)} (${money(a.fee)} delivery)</option>`).join('')}</select></label>
    <label class="field"><span>House and street</span><input name="address" id="co-address" required autocomplete="street-address" placeholder="House 12, Street 4" value="${esc(me.address || '')}"></label>
    <label class="field"><span>Note for the kitchen or rider <i class="muted">(optional)</i></span><input name="note" id="co-note" placeholder="Less spicy, ring the bell"></label>
  </fieldset>
  <fieldset class="fields"><legend>Payment</legend>
    <label class="radio-card"><input type="radio" name="pay" value="cash" checked>${icon('cash')}<span><b>Cash on delivery</b><small>Pay the rider when the food arrives</small></span></label>
    <label class="radio-card"><input type="radio" name="pay" value="transfer">${icon('bank')}<span><b>Bank transfer</b><small>The restaurant checks the transfer before the rider leaves</small></span></label>
  </fieldset>
  <p class="form-error" id="co-error" role="alert"></p>
  <div class="sheet-foot"><button type="submit" class="btn btn-primary btn-big btn-block" id="place-order">Place order</button></div>
  </form>`;
  const form = $('#co-form', d);
  const paint = () => {
    const lines = cartLines();
    const { sub, fee, total } = cartSummary(lines, form.area.value);
    $('#co-lines', d).innerHTML = `<ul class="co-lines">${lines.map((l) => `<li><span>${l.qty} × ${esc(l.name)}</span><span>${money(l.price * l.qty)}</span></li>`).join('')}</ul>
      <div class="co-sum"><div><span>Food</span><span>${money(sub)}</span></div><div><span>Delivery</span><span>${fee === null ? 'Choose area' : money(fee)}</span></div><div class="co-total"><span>Total</span><span>${money(total)}</span></div></div>`;
  };
  paint();
  form.area.addEventListener('change', paint);
  $('[data-close]', d).addEventListener('click', () => d.close());
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(form, d); });
  openDialog(d);
}

function submit(form, d) {
  const v = Object.fromEntries(new FormData(form));
  const err = $('#co-error', d);
  const missing = [['name', 'your name'], ['phone', 'a mobile number'], ['area', 'your area'], ['address', 'your house and street']].find(([k]) => !String(v[k] || '').trim());
  if (missing) { err.textContent = `Please add ${missing[1]}.`; form[missing[0]].focus(); return; }
  if (String(v.phone).replace(/\D/g, '').length < 10) { err.textContent = 'Please check the mobile number. It should have at least 10 digits.'; form.phone.focus(); return; }
  const customer = { name: v.name.trim(), phone: v.phone.trim(), area: v.area, address: v.address.trim() };
  const o = placeOrder({ customer, items: cartLines().map((l) => ({ id: l.id, qty: l.qty })), note: v.note, pay: v.pay, source: staff() ? 'phone' : 'app' });
  if (!o) { err.textContent = 'Your order is empty or a dish is no longer available.'; return; }
  Object.keys(cart).forEach((k) => delete cart[k]);
  d.close();
  if (staff()) {
    toast(`Order #${o.no} sent to dispatch`);
    location.hash = '#/dispatch';
    return;
  }
  localStorage.setItem(ME, JSON.stringify(customer));
  localStorage.setItem(MINE, JSON.stringify([...readJson(MINE, []).slice(-9), o.id]));
  location.hash = `#/order?track=${o.id}`;
}

// ---------- tracking ----------
const STEPS = [
  ['new', 'Order received', 'createdAt'],
  ['cooking', 'Cooking', 'cookingAt'],
  ['ready', 'Packed and ready', 'readyAt'],
  ['picked', 'On the way', 'pickedAt'],
  ['delivered', 'Delivered', 'deliveredAt'],
];

function headline(o, r) {
  const first = r ? esc(r.name.split(' ')[0]) : '';
  return {
    new: ['The restaurant has your order', 'The kitchen starts cooking in a moment.'],
    cooking: ['Your food is cooking', r ? `${first} will bring it to you.` : 'A rider will be picked when it is nearly ready.'],
    ready: ['Packed and ready', r ? `${first} is picking it up now.` : 'Waiting for a rider to pick it up.'],
    picked: [`${first || 'The rider'} is on the way`, `Keep your phone close. ${o.pay === 'cash' && !o.paid ? `Please have ${money(orderTotal(o))} ready.` : 'Already paid.'}`],
    delivered: [`Delivered at ${clock(o.deliveredAt)}`, 'Thank you for ordering. Enjoy your meal.'],
    cancelled: ['This order was cancelled', `Please call the restaurant on ${esc(get().settings.phone)} if this is a surprise.`],
  }[o.status];
}

function drawTrack() {
  const o = findOrder(params.get('track'));
  if (!o) {
    root.innerHTML = `<div class="track"><div class="empty">${icon('bag')}<p><b>We could not find this order</b></p><p class="muted">It may be from before the demo was reset.</p><a class="btn btn-primary" href="#/order">Back to the menu</a></div></div>`;
    return;
  }
  const r = o.riderId ? rider(o.riderId) : null;
  const [h, sub] = headline(o, r);
  const at = STEPS.findIndex(([s]) => s === o.status);
  root.innerHTML = `<div class="track">
  <a class="back-link" href="#/order">${icon('back')}Menu</a>
  <section class="track-hero ${STATUS[o.status].cls}-hero">
    <div class="track-icon">${icon(STATUS[o.status].icon)}</div>
    <p class="muted small">Order #${o.no} · ${esc(get().settings.restaurant)}</p>
    <h1 id="track-title">${h}</h1>
    <p>${sub}</p>
    ${['delivered', 'cancelled'].includes(o.status) ? '' : `<p class="eta">${icon('clock')}Expected by <b>${clock(dueAt(o))}</b></p>`}
  </section>
  ${o.status === 'cancelled' ? '' : `<ol class="steps">${STEPS.map(([s, label, key], i) => `<li class="${i < at || o.status === 'delivered' ? 'done' : i === at ? 'now' : ''}"><span class="dot">${i < at || o.status === 'delivered' ? icon('check') : ''}</span><span class="st-label">${label}</span><span class="st-time">${o[key] ? clock(o[key]) : ''}</span></li>`).join('')}</ol>`}
  ${r && o.status !== 'cancelled' ? `<section class="card rider-card">${avatar(r.name, 'avatar-lg')}<div class="grow"><b>${esc(r.name)}</b><span class="muted small">Your rider · ${esc(r.vehicle)}</span></div><a class="btn btn-soft" href="${telHref(r.phone)}">${icon('call')}Call</a></section>` : ''}
  <section class="card">
    <h2>Your order</h2>
    <ul class="co-lines">${o.items.map((l) => `<li><span>${l.qty} × ${esc(l.name)}</span><span>${money(l.price * l.qty)}</span></li>`).join('')}</ul>
    <div class="co-sum"><div><span>Food (${itemCount(o.items)} items)</span><span>${money(subtotal(o))}</span></div><div><span>Delivery to ${esc(areaName(o.customer.area))}</span><span>${money(o.fee)}</span></div><div class="co-total"><span>Total</span><span>${money(orderTotal(o))}</span></div></div>
    <p class="muted small pay-line">${o.pay === 'cash' ? `${icon('cash')}Cash on delivery` : `${icon('bank')}Bank transfer${o.paid ? ', received by the restaurant' : ', the restaurant will check it'}`}</p>
    <p class="muted small">${icon('pin')}${esc(o.customer.address)}, ${esc(areaName(o.customer.area))}</p>
  </section>
  <a class="btn btn-soft btn-block" href="#/order">${icon('plus')}Order something else</a>
  </div>`;
}

export default { mount, update, unmount: () => { root = null; } };
