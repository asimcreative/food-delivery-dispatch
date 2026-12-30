// Menu and settings: restaurant details, promised delivery time, currency, delivery areas
// with their fees, and the menu with prices and what is available today.
import { get, saveSettings, saveArea, deleteArea, saveMenuItem, setAvailable, deleteMenuItem, menuItem } from './store.js';
import { icon } from './icons.js';
import { $, esc, money, toast, openDialog, backdropClose } from './ui.js';

let root = null;
let menuQuery = '';

function mount(el) {
  root = el;
  root.innerHTML = `<div class="page-head"><div><h1>Menu and settings</h1><p class="muted">Changes show on every screen at once. All values here are sample values; set your own.</p></div></div>
  <div class="settings-grid">
    <div class="stack">
      <section class="card"><h2>Restaurant</h2><form id="set-form" class="form-grid" novalidate></form></section>
      <section class="card"><div class="row"><h2>Delivery areas</h2><button type="button" class="btn btn-soft btn-sm" id="add-area">${icon('plus')}Add area</button></div>
        <p class="muted small">The fee is added to the customer's bill. Distance is a rough guide for riders and the report.</p>
        <div class="table-scroll"><table class="data-table area-table"><thead><tr><th scope="col">Area</th><th scope="col" class="num">Km</th><th scope="col" class="num">Fee</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody id="area-body"></tbody></table></div>
      </section>
    </div>
    <section class="card"><div class="row row-wrap"><h2>Menu</h2><div class="head-actions"><label class="search search-sm"><span class="sr-only">Search dishes</span>${icon('search')}<input id="menu-q" type="search" placeholder="Search dishes" autocomplete="off"></label><button type="button" class="btn btn-primary btn-sm" id="add-item">${icon('plus')}Add dish</button></div></div>
      <ul class="menu-admin" id="menu-admin"></ul>
    </section>
  </div>
  <dialog class="modal" id="item-dlg" aria-labelledby="it-title"></dialog>`;
  backdropClose($('#item-dlg', root));
  $('#menu-q', root).addEventListener('input', (e) => { menuQuery = e.target.value; drawMenu(); });
  $('#add-item', root).addEventListener('click', () => itemForm(null));
  $('#add-area', root).addEventListener('click', () => { saveArea({ name: 'New area', km: 3, fee: 150 }); toast('Area added. Change its name and fee.'); });
  root.addEventListener('click', onClick);
  root.addEventListener('change', onChange);
  draw();
}

function draw() {
  drawSettings();
  drawAreas();
  drawMenu();
}

function drawSettings() {
  const s = get().settings;
  const f = $('#set-form', root);
  if (f.contains(document.activeElement)) return;
  f.innerHTML = `
    <label class="field"><span>Restaurant name</span><input name="restaurant" value="${esc(s.restaurant)}" required></label>
    <label class="field"><span>Phone for customers and riders</span><input name="phone" value="${esc(s.phone)}" inputmode="tel"></label>
    <label class="field"><span>Currency</span><input name="currency" value="${esc(s.currency)}" maxlength="6" required></label>
    <label class="field"><span>Promised delivery time (minutes)</span><input name="promiseMin" type="number" min="10" max="180" value="${s.promiseMin}" required></label>
    <label class="field"><span>Warn when this many minutes are left</span><input name="warnMin" type="number" min="1" max="60" value="${s.warnMin}"></label>
    <label class="field"><span>Business day starts at</span><select name="dayStartHour">${Array.from({ length: 24 }, (_, h) => `<option value="${h}"${h === s.dayStartHour ? ' selected' : ''}>${new Date(2026, 0, 1, h).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}</option>`).join('')}</select></label>
    <p class="muted small span-2">New orders use the promised time set here. Orders already placed keep the time they were promised.</p>
    <div class="span-2"><button type="submit" class="btn btn-primary">Save settings</button></div>`;
  f.onsubmit = (e) => {
    e.preventDefault();
    const promiseMin = Number(f.promiseMin.value);
    if (!f.restaurant.value.trim() || !f.currency.value.trim() || !(promiseMin >= 10 && promiseMin <= 180)) { toast('Check the name, currency and promised time (10 to 180 minutes)'); return; }
    document.activeElement?.blur();
    saveSettings({ restaurant: f.restaurant.value.trim(), phone: f.phone.value.trim(), currency: f.currency.value.trim(), promiseMin, warnMin: Math.max(1, Number(f.warnMin.value) || 10), dayStartHour: Number(f.dayStartHour.value) });
    toast('Settings saved');
  };
}

function drawAreas() {
  const body = $('#area-body', root);
  if (body.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  body.innerHTML = get().areas.map((a) => `<tr data-area="${a.id}">
    <td><label class="sr-only" for="an-${a.id}">Area name</label><input class="cell-input" id="an-${a.id}" data-field="name" value="${esc(a.name)}"></td>
    <td class="num"><label class="sr-only" for="ak-${a.id}">Distance in km for ${esc(a.name)}</label><input class="cell-input num" id="ak-${a.id}" data-field="km" type="number" min="0" step="0.5" value="${a.km}"></td>
    <td class="num"><label class="sr-only" for="af-${a.id}">Delivery fee for ${esc(a.name)}</label><input class="cell-input num" id="af-${a.id}" data-field="fee" type="number" min="0" step="10" value="${a.fee}"></td>
    <td class="actions"><button type="button" class="icon-btn" data-del-area="${a.id}" aria-label="Remove ${esc(a.name)}">${icon('trash')}</button></td></tr>`).join('');
}

function drawMenu() {
  const s = get();
  const q = menuQuery.trim().toLowerCase();
  const list = s.menu.filter((m) => !q || m.name.toLowerCase().includes(q));
  $('#menu-admin', root).innerHTML = s.categories.map((c) => {
    const items = list.filter((m) => m.cat === c.id);
    if (!items.length) return '';
    return `<li class="ma-cat"><h3>${icon(c.id)}${esc(c.name)}</h3><ul>${items.map((m) => `<li class="ma-item${m.available ? '' : ' off'}">
      <span class="grow"><b>${esc(m.name)}</b><small class="muted">${esc(m.desc)}</small></span>
      <span class="ma-price">${money(m.price)}</span>
      <label class="switch"><input type="checkbox" data-avail="${m.id}"${m.available ? ' checked' : ''}><span class="track" aria-hidden="true"></span><span class="sw-text">${m.available ? 'Available' : 'Not today'}</span><span class="sr-only"> ${esc(m.name)}</span></label>
      <button type="button" class="icon-btn" data-edit-item="${m.id}" aria-label="Edit ${esc(m.name)}">${icon('edit')}</button></li>`).join('')}</ul></li>`;
  }).join('') || `<li class="empty">${icon('search')}<p class="muted">No dishes match.</p></li>`;
}

function itemForm(m) {
  const d = $('#item-dlg', root);
  d.innerHTML = `<form class="modal-form" id="item-form" novalidate>
    <div class="modal-head"><h2 id="it-title">${m ? `Edit ${esc(m.name)}` : 'Add a dish'}</h2><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div>
    <label class="field"><span>Name</span><input name="name" required value="${esc(m?.name || '')}"></label>
    <label class="field"><span>Short description</span><input name="desc" value="${esc(m?.desc || '')}"></label>
    <div class="form-grid"><label class="field"><span>Price (${esc(get().settings.currency)})</span><input name="price" type="number" min="0" step="10" required value="${m?.price ?? ''}"></label>
    <label class="field"><span>Menu section</span><select name="cat">${get().categories.map((c) => `<option value="${c.id}"${m?.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
    <p class="form-error" role="alert" id="it-error"></p>
    <div class="modal-foot">${m ? '<button type="button" class="btn btn-danger" id="it-del">Remove dish</button>' : ''}<span class="grow"></span><button type="button" class="btn btn-soft" data-x>Cancel</button><button type="submit" class="btn btn-primary">Save dish</button></div></form>`;
  const f = $('#item-form', d);
  d.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => d.close()));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const price = Number(f.price.value);
    if (!f.name.value.trim() || f.price.value === '' || price < 0) { $('#it-error', d).textContent = 'Please add a name and a price.'; return; }
    saveMenuItem({ ...(m ? { id: m.id } : {}), name: f.name.value.trim(), desc: f.desc.value.trim(), price, cat: f.cat.value });
    d.close();
    toast(m ? 'Dish saved' : 'Dish added to the menu');
  });
  $('#it-del', d)?.addEventListener('click', () => {
    if (!confirm(`Remove ${m.name} from the menu? Past orders keep their items.`)) return;
    deleteMenuItem(m.id);
    d.close();
    toast('Dish removed');
  });
  openDialog(d);
}

function onClick(e) {
  const edit = e.target.closest('[data-edit-item]');
  const del = e.target.closest('[data-del-area]');
  if (edit) itemForm(menuItem(edit.dataset.editItem));
  if (del) {
    const a = get().areas.find((x) => x.id === del.dataset.delArea);
    if (!confirm(`Remove ${a.name}? Customers will not be able to pick it.`)) return;
    if (!deleteArea(a.id)) toast(`${a.name} has open orders. Remove it after they are delivered.`);
    else toast(`${a.name} removed`);
  }
}

function onChange(e) {
  const av = e.target.closest('[data-avail]');
  if (av) { setAvailable(av.dataset.avail, av.checked); toast(av.checked ? 'Dish is available again' : 'Dish marked not available today'); return; }
  const cell = e.target.closest('[data-field]');
  if (cell) {
    const id = cell.closest('[data-area]').dataset.area;
    const field = cell.dataset.field;
    const value = field === 'name' ? cell.value.trim() : Math.max(0, Number(cell.value) || 0);
    if (field === 'name' && !value) { toast('An area needs a name'); drawAreas(); return; }
    cell.blur();
    saveArea({ id, [field]: value });
    toast('Area saved');
  }
}

export default { mount, update: (why) => { if (root && why !== 'tick') draw(); }, unmount: () => { root = null; } };
