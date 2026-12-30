// Delivery time report: how long orders take from order to door, where the time goes
// (kitchen, waiting for a rider, on the road), on-time rate, and times by rider and by area.
import { get, todayStart, isLate, rider as findRider, area as findArea } from './store.js';
import { dayStart, orderTotal, MIN } from './data.js';
import { icon } from './icons.js';
import { $, $$, esc, money, clock, dayLabel, num, avatar } from './ui.js';

let root = null;
let range = 'today';
let byRider = '';
let byArea = '';

const STAGES = [
  { key: 'kitchen', label: 'Kitchen', note: 'order to ready', color: 'var(--s1)' },
  { key: 'wait', label: 'Waiting for rider', note: 'ready to picked up', color: 'var(--s2)' },
  { key: 'road', label: 'On the road', note: 'picked up to door', color: 'var(--s3)' },
];
const RANGES = { today: 'Today', week: 'Last 7 days', month: 'Last 30 days' };

function mount(el) {
  root = el;
  root.innerHTML = `<div class="page-head"><div><h1>Delivery times</h1><p class="muted" id="rp-sub"></p></div>
    <div class="head-actions">
      <div class="seg" role="group" aria-label="Date range">${Object.entries(RANGES).map(([k, v]) => `<button type="button" data-range="${k}" aria-pressed="${k === range}">${v}</button>`).join('')}</div>
      <label class="select-wrap"><span class="sr-only">Rider</span><select id="rp-rider"></select></label>
      <label class="select-wrap"><span class="sr-only">Area</span><select id="rp-area"></select></label>
      <button type="button" class="btn btn-soft" id="rp-print">${icon('print')}Print</button>
    </div></div>
    <div id="rp-body"></div>
    <div class="tip" id="tip" role="status" hidden></div>`;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-range]');
    if (b) { range = b.dataset.range; $$('[data-range]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }
  });
  $('#rp-rider', root).addEventListener('change', (e) => { byRider = e.target.value; draw(); });
  $('#rp-area', root).addEventListener('change', (e) => { byArea = e.target.value; draw(); });
  $('#rp-print', root).addEventListener('click', () => window.print());
  draw();
}

const avg = (list, f) => (list.length ? list.reduce((n, o) => n + f(o), 0) / list.length : 0);
const m = (a, b) => (b - a) / MIN;
const stageMins = (o) => ({ kitchen: m(o.createdAt, o.readyAt), wait: m(o.readyAt, o.pickedAt), road: m(o.pickedAt, o.deliveredAt) });
const totalMins = (o) => m(o.createdAt, o.deliveredAt);

function window_() {
  const t = todayStart();
  const days = { today: 0, week: 6, month: 29 }[range];
  const d = new Date(t); d.setDate(d.getDate() - days);
  return { from: d.getTime(), to: Date.now() };
}

function selectOptions() {
  const s = get();
  $('#rp-rider', root).innerHTML = `<option value="">All riders</option>${s.riders.map((r) => `<option value="${r.id}"${byRider === r.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}`;
  $('#rp-area', root).innerHTML = `<option value="">All areas</option>${s.areas.map((a) => `<option value="${a.id}"${byArea === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}`;
}

function draw() {
  if (!root) return;
  selectOptions();
  const s = get();
  const { from, to } = window_();
  const inRange = s.orders.filter((o) => o.createdAt >= from && o.createdAt <= to && (!byArea || o.customer.area === byArea));
  const done = inRange.filter((o) => o.status === 'delivered' && (!byRider || o.riderId === byRider));
  const cancelled = byRider ? [] : inRange.filter((o) => o.status === 'cancelled');
  const late = done.filter((o) => isLate(o));
  const onTime = done.length - late.length;
  const avgTotal = avg(done, totalMins);
  const st = { kitchen: avg(done, (o) => stageMins(o).kitchen), wait: avg(done, (o) => stageMins(o).wait), road: avg(done, (o) => stageMins(o).road) };
  const filters = [byRider && findRider(byRider)?.name, byArea && findArea(byArea)?.name].filter(Boolean);
  $('#rp-sub', root).textContent = `${RANGES[range]}${range === 'today' ? `, since ${clock(from)}` : `, ${dayLabel(from)} to today`}${filters.length ? ` · ${filters.join(' · ')}` : ''}. Worked out from delivered orders saved in this browser.`;

  if (!done.length) {
    $('#rp-body', root).innerHTML = `<div class="card empty">${icon('chart')}<p><b>No delivered orders here yet</b></p><p class="muted">Try a longer date range, or another rider or area.</p></div>`;
    return;
  }
  const promise = s.settings.promiseMin;
  const sales = done.reduce((n, o) => n + orderTotal(o), 0);
  const fees = done.reduce((n, o) => n + o.fee, 0);

  $('#rp-body', root).innerHTML = `
  <div class="kpis">
    <div class="kpi kpi-accent"><span>Average order to door</span><b>${Math.round(avgTotal)} min</b><small>you promise ${promise} min</small></div>
    <div class="kpi"><span>On time</span><b>${Math.round((onTime / done.length) * 100)}%</b><small>${onTime} of ${done.length} delivered in time</small></div>
    <div class="kpi"><span>Late</span><b>${late.length}</b><small>${late.length ? `${Math.round(avg(late, (o) => Math.round(totalMins(o)) - o.promiseMin))} min late on average` : 'none late'}</small></div>
    <div class="kpi"><span>Delivered</span><b>${num(done.length)}</b><small>${cancelled.length} cancelled</small></div>
    <div class="kpi"><span>Sales delivered</span><b>${money(sales)}</b><small>${money(fees)} of it delivery fees</small></div>
  </div>
  <section class="card">
    <div class="row row-wrap"><h2>Where the time goes</h2><span class="muted small">Average minutes per order, adds up to ${Math.round(avgTotal)} min</span></div>
    <div class="split-bar" role="img" aria-label="${STAGES.map((x) => `${x.label} ${Math.round(st[x.key])} minutes`).join(', ')}">${STAGES.map((x) => `<span style="flex:${st[x.key].toFixed(2)};background:${x.color}"></span>`).join('')}</div>
    <ul class="split-legend">${STAGES.map((x) => `<li><span class="sw" style="background:${x.color}"></span><span><b>${Math.round(st[x.key])} min</b> ${x.label}<small>${x.note}</small></span></li>`).join('')}</ul>
  </section>
  <section class="card">
    <div class="row row-wrap"><h2>${range === 'today' ? 'Average time by hour' : 'Average time by day'}</h2><span class="legend">${STAGES.map((x) => `<span><i style="background:${x.color}"></i>${x.label}</span>`).join('')}<span><i class="dash"></i>Promise</span></span></div>
    ${chart(done, from, promise)}
  </section>
  <div class="grid-2">
    <section class="card"><h2>By rider</h2>${riderTable(done)}</section>
    <section class="card"><h2>By area</h2>${areaTable(done)}</section>
  </div>
  <section class="card"><div class="row"><h2>Late deliveries</h2><span class="muted small">${late.length ? 'Most late first. Slowest step is the one most over its average.' : ''}</span></div>${lateTable(late, st)}</section>`;
  wireTips();
}

// ---------- chart ----------
function buckets(done, from) {
  const out = [];
  if (range === 'today') {
    const hourName = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric' }).toLowerCase().replace(' ', '');
    for (let t = from; t <= Date.now(); t += 60 * MIN) {
      const list = done.filter((o) => o.createdAt >= t && o.createdAt < t + 60 * MIN);
      if (!out.length && !list.length) continue;
      out.push({ label: hourName(t), full: `${clock(t)} to ${clock(t + 60 * MIN)}`, list });
    }
  } else {
    const days = range === 'week' ? 7 : 30;
    const hour = get().settings.dayStartHour;
    for (let i = 0; i < days; i++) {
      const d = new Date(from); d.setDate(d.getDate() + i);
      const s = d.getTime();
      out.push({ label: days === 7 ? d.toLocaleDateString('en-US', { weekday: 'short' }) : String(d.getDate()), full: dayLabel(s), list: done.filter((o) => dayStart(o.createdAt, hour) === s) });
    }
  }
  return out;
}

function chart(done, from, promise) {
  const bs = buckets(done, from);
  const W = Math.max(320, Math.round(($('#rp-body', root)?.clientWidth || 800) - 44)), H = 260, L = 40, R = 12, T = 14, B = 30;
  const pw = W - L - R, ph = H - T - B;
  const vals = bs.map((b) => ({ ...b, st: b.list.length ? { kitchen: avg(b.list, (o) => stageMins(o).kitchen), wait: avg(b.list, (o) => stageMins(o).wait), road: avg(b.list, (o) => stageMins(o).road) } : null }));
  const maxV = Math.max(promise, ...vals.map((v) => (v.st ? v.st.kitchen + v.st.wait + v.st.road : 0)));
  const top = Math.ceil((maxV + 5) / 15) * 15;
  const y = (v) => T + ph - (v / top) * ph;
  const slot = pw / vals.length;
  const bw = Math.min(34, slot * 0.62);
  const ticks = [];
  for (let v = 0; v <= top; v += 15) ticks.push(v);
  const every = vals.length > 16 ? 3 : 1;
  let bars = '';
  vals.forEach((v, i) => {
    const x = L + slot * i + (slot - bw) / 2;
    if (v.st) {
      let acc = 0;
      const segs = STAGES.map((sg) => ({ ...sg, v: v.st[sg.key] })).filter((sg) => sg.v > 0.05);
      segs.forEach((sg, k) => {
        const y0 = y(acc), y1 = y(acc + sg.v);
        const h = Math.max(0, y0 - y1 - (k < segs.length - 1 ? 2 : 0));
        const yTop = y0 - h;
        if (k === segs.length - 1) {
          const r = Math.min(4, h, bw / 2);
          bars += `<path d="M${x},${y0} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + bw - r} Q${x + bw},${yTop} ${x + bw},${yTop + r} V${y0} Z" fill="${sg.color}"/>`;
        } else bars += `<rect x="${x}" y="${yTop}" width="${bw}" height="${h}" fill="${sg.color}"/>`;
        acc += sg.v;
      });
    }
    const tipText = v.st ? `${v.full}|${v.list.length} delivered|${STAGES.map((sg) => `${sg.label}: ${Math.round(v.st[sg.key])} min`).join('|')}|Order to door: ${Math.round(v.st.kitchen + v.st.wait + v.st.road)} min` : `${v.full}|No deliveries`;
    bars += `<rect class="hit" x="${L + slot * i}" y="${T}" width="${slot}" height="${ph}" fill="transparent" data-tip="${esc(tipText)}"/>`;
    if (i % every === 0) bars += `<text x="${x + bw / 2}" y="${H - 9}" text-anchor="middle" class="ax">${esc(v.label)}</text>`;
  });
  const grid = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" class="ax">${t}</text>`).join('');
  const pLine = `<line x1="${L}" x2="${W - R}" y1="${y(promise)}" y2="${y(promise)}" class="promise"/><text x="${W - R}" y="${y(promise) - 6}" text-anchor="end" class="ax ax-strong">promise ${promise} min</text>`;
  const table = `<details class="as-table"><summary>Show as a table</summary><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${range === 'today' ? 'Hour' : 'Day'}</th><th scope="col" class="num">Delivered</th>${STAGES.map((sg) => `<th scope="col" class="num">${sg.label}</th>`).join('')}<th scope="col" class="num">Order to door</th></tr></thead><tbody>${vals.map((v) => `<tr><td>${esc(v.full)}</td><td class="num">${v.list.length}</td>${STAGES.map((sg) => `<td class="num">${v.st ? `${Math.round(v.st[sg.key])} min` : '-'}</td>`).join('')}<td class="num">${v.st ? `${Math.round(v.st.kitchen + v.st.wait + v.st.road)} min` : '-'}</td></tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average delivery minutes ${range === 'today' ? 'by hour' : 'by day'}, split into kitchen, waiting and road time"><g>${grid}</g>${pLine}<g>${bars}</g></svg></div>${table}`;
}

function wireTips() {
  const tip = $('#tip', root);
  $$('.hit', root).forEach((h) => {
    h.addEventListener('mouseenter', () => {
      const [head, ...rest] = h.dataset.tip.split('|');
      tip.innerHTML = `<b>${esc(head)}</b>${rest.map((x) => `<span>${esc(x)}</span>`).join('')}`;
      tip.hidden = false;
      const r = h.getBoundingClientRect();
      const left = Math.min(window.innerWidth - 220, Math.max(8, r.left + r.width / 2 - 100));
      tip.style.left = `${left + window.scrollX}px`;
      tip.style.top = `${r.top + window.scrollY + 20}px`;
      h.classList.add('on');
    });
    h.addEventListener('mouseleave', () => { tip.hidden = true; h.classList.remove('on'); });
  });
}

// ---------- tables ----------
function riderTable(done) {
  const rows = Object.entries(groupBy(done, (o) => o.riderId)).map(([id, list]) => ({
    id, name: findRider(id)?.name || 'Removed rider', n: list.length,
    wait: avg(list, (o) => stageMins(o).wait), road: avg(list, (o) => stageMins(o).road), on: list.filter((o) => !isLate(o)).length,
  })).sort((a, b) => b.n - a.n);
  return `<div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">Rider</th><th scope="col" class="num">Delivered</th><th scope="col" class="num">Avg wait</th><th scope="col" class="num">Avg ride</th><th scope="col" class="num">On time</th></tr></thead>
  <tbody>${rows.map((r) => `<tr><td><span class="who">${avatar(r.name)}${esc(r.name)}</span></td><td class="num">${r.n}</td><td class="num">${Math.round(r.wait)} min</td><td class="num">${Math.round(r.road)} min</td><td class="num">${pctCell(r.on, r.n)}</td></tr>`).join('')}</tbody></table></div>`;
}

function areaTable(done) {
  const rows = Object.entries(groupBy(done, (o) => o.customer.area)).map(([id, list]) => ({
    name: findArea(id)?.name || 'Removed area', km: findArea(id)?.km, n: list.length, total: avg(list, totalMins), road: avg(list, (o) => stageMins(o).road), on: list.filter((o) => !isLate(o)).length,
  })).sort((a, b) => (a.km ?? 99) - (b.km ?? 99));
  return `<div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">Area</th><th scope="col" class="num">Orders</th><th scope="col" class="num">Avg ride</th><th scope="col" class="num">Order to door</th><th scope="col" class="num">On time</th></tr></thead>
  <tbody>${rows.map((r) => `<tr><td>${esc(r.name)}${r.km ? ` <small class="muted">${r.km} km</small>` : ''}</td><td class="num">${r.n}</td><td class="num">${Math.round(r.road)} min</td><td class="num">${Math.round(r.total)} min</td><td class="num">${pctCell(r.on, r.n)}</td></tr>`).join('')}</tbody></table></div>`;
}

function lateTable(late, norm) {
  if (!late.length) return `<p class="muted">${icon('checkCircle')}Every order in this range arrived within the promised time.</p>`;
  const rows = [...late].sort((a, b) => (totalMins(b) - b.promiseMin) - (totalMins(a) - a.promiseMin)).slice(0, 8);
  return `<div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Area</th><th scope="col">Rider</th><th scope="col" class="num">Order to door</th><th scope="col" class="num">Late by</th><th scope="col">Slowest step</th></tr></thead>
  <tbody>${rows.map((o) => {
    const sm = stageMins(o);
    const slow = STAGES.reduce((a, b) => (sm[b.key] - norm[b.key] > sm[a.key] - norm[a.key] ? b : a));
    return `<tr><td><b>#${o.no}</b> ${esc(o.customer.name)}</td><td>${range === 'today' ? '' : `${dayLabel(o.createdAt)}, `}${clock(o.createdAt)}</td><td>${esc(findArea(o.customer.area)?.name || 'Removed area')}</td><td>${esc(findRider(o.riderId)?.name || '-')}</td><td class="num">${Math.round(totalMins(o))} min</td><td class="num txt-late">${Math.round(totalMins(o)) - o.promiseMin} min</td><td><span class="sw" style="background:${slow.color}"></span>${slow.label}, ${Math.round(sm[slow.key])} min</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

const groupBy = (list, f) => list.reduce((acc, o) => { (acc[f(o)] ||= []).push(o); return acc; }, {});
const pctCell = (on, n) => `<span class="pct ${on / n >= 0.85 ? 'is-ok' : on / n >= 0.6 ? 'is-mid' : 'is-late'}">${Math.round((on / n) * 100)}%</span>`;

export default { mount, update: (why) => { if (why !== 'tick') draw(); }, unmount: () => { root = null; } };
