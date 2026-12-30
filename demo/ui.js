// Shared helpers: escaping, money and time formats, chips, toasts, sound and printing.
import { get, area, rider, dueAt } from './store.js';
import { icon } from './icons.js';
import { MIN } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const money = (n) => `${esc(get().settings.currency)} ${num(n)}`;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const minsBetween = (a, b) => Math.max(0, Math.round((b - a) / MIN));
export const minsSince = (ts, now = Date.now()) => Math.max(0, Math.floor((now - ts) / MIN));
export const dur = (m) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`);
export const clock = (ts) => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
export const dayLabel = (ts) => new Date(ts).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
export const initials = (name) => String(name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const telHref = (phone) => `tel:${String(phone).replace(/[^0-9+]/g, '')}`;
export const areaName = (id) => area(id)?.name || 'Removed area';
export const riderName = (id) => rider(id)?.name || 'No rider';
export const itemsText = (items) => items.map((l) => `${l.qty} × ${esc(l.name)}`).join(', ');
export const itemCount = (items) => items.reduce((n, l) => n + l.qty, 0);

export const STATUS = {
  new: { label: 'New', cls: 'st-new', icon: 'bag' },
  cooking: { label: 'Cooking', cls: 'st-cook', icon: 'flame' },
  ready: { label: 'Ready for pickup', cls: 'st-ready', icon: 'box' },
  picked: { label: 'On the way', cls: 'st-out', icon: 'bike' },
  delivered: { label: 'Delivered', cls: 'st-done', icon: 'checkCircle' },
  cancelled: { label: 'Cancelled', cls: 'st-cancel', icon: 'x' },
};
export const statusChip = (s) => `<span class="chip ${STATUS[s].cls}">${STATUS[s].label}</span>`;

// Due time chip: late in red, due soon in amber, otherwise the promised time.
export function dueChip(o, now = Date.now()) {
  const due = dueAt(o);
  const left = Math.ceil((due - now) / MIN);
  if (left < 0) return `<span class="chip chip-late">${icon('alert')}Late ${-left} min</span>`;
  if (left <= get().settings.warnMin) return `<span class="chip chip-soon">${icon('clock')}Due in ${left} min</span>`;
  return `<span class="chip chip-plain">${icon('clock')}Due ${clock(due)}</span>`;
}

export const payText = (o) => (o.pay === 'cash' ? `Cash on delivery` : o.paid ? 'Bank transfer, received' : 'Bank transfer, not checked yet');
export const payChip = (o) => (o.pay === 'cash'
  ? `<span class="pay pay-cash">${icon('cash')}Cash</span>`
  : `<span class="pay ${o.paid ? 'pay-ok' : 'pay-wait'}">${icon('bank')}${o.paid ? 'Paid' : 'Transfer?'}</span>`);

export const avatar = (name, cls = '') => `<span class="avatar ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;

// ---------- toasts ----------
export function toast(msg, action) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${icon('check')} ${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.label;
    b.addEventListener('click', () => { action.fn(); t.remove(); });
    t.appendChild(b);
  }
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), action ? 5200 : 3000);
  setTimeout(() => t.remove(), action ? 5600 : 3400);
}

// ---------- sound ----------
// Sound starts only after someone turns it on, because browsers block audio before a tap.
let audio = null;
let soundOn = false;
export const isSoundOn = () => soundOn;
function toggleSound() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  soundOn = !soundOn;
  if (soundOn) chime('on');
  return soundOn;
}
export function chime(kind = 'order') {
  if (!soundOn || !audio) return;
  const notes = { order: [660, 880, 1175], assign: [523, 784], on: [600, 900] }[kind] || [880];
  const t0 = audio.currentTime + 0.02;
  notes.forEach((f, i) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    const s = t0 + i * 0.15;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.22, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.45);
    o.connect(g).connect(audio.destination);
    o.start(s);
    o.stop(s + 0.5);
  });
}
const soundInner = (on) => `${icon(on ? 'soundOn' : 'soundOff')}<span>${on ? 'Sound on' : 'Sound off'}</span>`;
export const soundButton = () => `<button type="button" class="btn btn-soft" data-sound aria-pressed="${soundOn}">${soundInner(soundOn)}</button>`;
export function wireSound(root, what) {
  $$('[data-sound]', root).forEach((b) => b.addEventListener('click', () => {
    const on = toggleSound();
    b.setAttribute('aria-pressed', on);
    b.innerHTML = soundInner(on);
    toast(on ? `Sound is on for ${what}` : 'Sound is off');
  }));
}

// ---------- printing ----------
export function printHtml(html, title) {
  const area = $('#print-area');
  area.innerHTML = html;
  document.body.classList.add('printing');
  const old = document.title;
  if (title) document.title = title;
  const done = () => { document.body.classList.remove('printing'); area.innerHTML = ''; document.title = old; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1000);
}

// ---------- dialogs ----------
export function openDialog(d) { if (!d.open) d.showModal(); }
export function backdropClose(d) { d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); }

// Keep only the shape of a form's fields, trimmed.
export function formData(form) {
  const out = {};
  new FormData(form).forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
  return out;
}
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
