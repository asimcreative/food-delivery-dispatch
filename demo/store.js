// State, saving and live sync. Every screen reads from here and changes data only through the actions below.
// Data is saved in localStorage. Other screens open in the same browser hear about each change
// through BroadcastChannel and the storage event, then read the saved data again.
import { sampleState, dayStart, orderTotal, MIN } from './data.js';

const KEY = 'food-delivery-dispatch:v1';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('food-delivery-dispatch') : null;
const listeners = new Set();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === 1) return s;
  } catch { /* use fresh sample data */ }
  const fresh = sampleState();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export const get = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = (why) => listeners.forEach((fn) => fn(why));

function commit(why) {
  localStorage.setItem(KEY, JSON.stringify(state));
  channel?.postMessage({ why, at: Date.now() });
  notify(why);
}
function reloadFromStorage(why) {
  state = load();
  notify(why || 'sync');
}
channel?.addEventListener('message', (e) => reloadFromStorage(e.data?.why));
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) reloadFromStorage('sync'); });

export function resetDemo() {
  state = sampleState();
  commit('reset');
}

// Read the latest saved data before each change, so two screens never overwrite each other.
const pull = () => { state = load(); };
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- lookups ----------
export const ACTIVE = ['new', 'cooking', 'ready', 'picked'];
export const order = (id) => state.orders.find((o) => o.id === id);
export const orderByNo = (no) => state.orders.find((o) => o.no === Number(no));
export const rider = (id) => state.riders.find((r) => r.id === id);
export const area = (id) => state.areas.find((a) => a.id === id);
export const menuItem = (id) => state.menu.find((m) => m.id === id);
export const todayStart = (now = Date.now()) => dayStart(now, state.settings.dayStartHour);
export const openOrders = () => state.orders.filter((o) => ACTIVE.includes(o.status));
export const riderOrders = (riderId) => openOrders().filter((o) => o.riderId === riderId);
export const dueAt = (o) => o.createdAt + o.promiseMin * MIN;
// A delivered order is late when its whole minutes from order to door are over the promise.
export const isLate = (o, now = Date.now()) => (o.status === 'delivered' ? Math.round((o.deliveredAt - o.createdAt) / MIN) > o.promiseMin : ACTIVE.includes(o.status) && now > dueAt(o));

// Cash a rider has collected and not handed in yet.
export const cashWith = (riderId) => state.orders.filter((o) => o.riderId === riderId && o.status === 'delivered' && o.pay === 'cash' && !o.settled);
export const cashAmount = (riderId) => cashWith(riderId).reduce((n, o) => n + orderTotal(o), 0);

// What a rider is doing now: off, out (has picked orders), assigned (waiting at the counter) or free.
export function riderStatus(r) {
  const mine = riderOrders(r.id);
  if (mine.some((o) => o.status === 'picked')) return 'out';
  if (mine.length) return 'assigned';
  return r.offDuty ? 'off' : 'free';
}
export function lastBack(riderId) {
  const done = state.orders.filter((o) => o.riderId === riderId && o.deliveredAt).map((o) => o.deliveredAt);
  return done.length ? Math.max(...done) : null;
}

// ---------- order actions ----------
export function placeOrder({ customer, items, note, pay, source }) {
  pull();
  const lines = items.map(({ id, qty }) => {
    const m = menuItem(id);
    return m && m.available && qty > 0 ? { id, name: m.name, price: m.price, qty } : null;
  }).filter(Boolean);
  const a = area(customer.area);
  if (!lines.length || !a) return null;
  const o = {
    id: uid('o'), no: state.nextNo++, source, customer, items: lines, note: (note || '').trim(), pay, paid: false,
    fee: a.fee, promiseMin: state.settings.promiseMin, status: 'new', riderId: null, createdAt: Date.now(), settled: false,
  };
  state.orders.push(o);
  commit('order');
  return o;
}

const NEXT = { new: 'cooking', cooking: 'ready', ready: 'picked', picked: 'delivered' };
const STAMP = { cooking: 'cookingAt', ready: 'readyAt', picked: 'pickedAt', delivered: 'deliveredAt' };
export const nextStatus = (s) => NEXT[s];

// Move an order one step. Returns a copy of the order before the change, for undo.
export function advance(id) {
  pull();
  const o = order(id);
  if (!o || !NEXT[o.status]) return null;
  if (o.status === 'ready' && !o.riderId) return null;
  const before = JSON.parse(JSON.stringify(o));
  o.status = NEXT[o.status];
  o[STAMP[o.status]] = Date.now();
  commit('status');
  return before;
}

export function restore(copy) {
  pull();
  const i = state.orders.findIndex((o) => o.id === copy.id);
  if (i < 0) return;
  state.orders[i] = copy;
  commit('status');
}

export function assign(id, riderId) {
  pull();
  const o = order(id);
  if (!o || !['new', 'cooking', 'ready'].includes(o.status)) return false;
  o.riderId = riderId || null;
  if (riderId) o.assignedAt = Date.now(); else delete o.assignedAt;
  commit('assign');
  return true;
}

export function cancelOrder(id) {
  pull();
  const o = order(id);
  if (!o || !['new', 'cooking', 'ready'].includes(o.status)) return;
  o.status = 'cancelled';
  o.cancelledAt = Date.now();
  o.riderId = null;
  commit('status');
}

export function markTransferReceived(id) {
  pull();
  const o = order(id);
  if (o) { o.paid = true; commit('paid'); }
}

// ---------- rider actions ----------
export function settleCash(riderId) {
  pull();
  const list = cashWith(riderId);
  if (!list.length) return 0;
  const amount = list.reduce((n, o) => n + orderTotal(o), 0);
  list.forEach((o) => { o.settled = true; });
  state.settlements.push({ id: uid('s'), riderId, at: Date.now(), amount, orders: list.map((o) => o.id) });
  commit('settle');
  return amount;
}

export function setOffDuty(riderId, off) {
  pull();
  const r = rider(riderId);
  if (r) { r.offDuty = off; commit('rider'); }
}

export function saveRider(data) {
  pull();
  const r = data.id && rider(data.id);
  if (r) Object.assign(r, data);
  else state.riders.push({ ...data, id: uid('r'), offDuty: false });
  commit('rider');
}

export function removeRider(id) {
  pull();
  if (riderOrders(id).length) return false;
  state.riders = state.riders.filter((r) => r.id !== id);
  commit('rider');
  return true;
}

// ---------- settings actions ----------
export function saveSettings(data) {
  pull();
  Object.assign(state.settings, data);
  commit('settings');
}
export function saveMenuItem(data) {
  pull();
  const m = data.id && menuItem(data.id);
  if (m) Object.assign(m, data);
  else state.menu.push({ ...data, id: uid('m'), available: true });
  commit('menu');
}
export function setAvailable(id, on) {
  pull();
  const m = menuItem(id);
  if (m) { m.available = on; commit('menu'); }
}
export function deleteMenuItem(id) {
  pull();
  state.menu = state.menu.filter((m) => m.id !== id);
  commit('menu');
}
export function saveArea(data) {
  pull();
  const a = data.id && area(data.id);
  if (a) Object.assign(a, data);
  else state.areas.push({ ...data, id: uid('a') });
  commit('areas');
}
export function deleteArea(id) {
  pull();
  if (openOrders().some((o) => o.customer.area === id)) return false;
  state.areas = state.areas.filter((a) => a.id !== id);
  commit('areas');
  return true;
}
