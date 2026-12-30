// Sample data for the demo: settings, menu, delivery areas, riders and orders.
// Everything here is made up. Change it to fit your own restaurant.
// Orders are created relative to the time the demo first opens, so the board always looks live.

export const SETTINGS = {
  restaurant: 'Tandoor Corner',
  phone: '0300-0000900', // shown to customers and riders
  currency: 'Rs',
  promiseMin: 45, // minutes you promise for delivery, used for on-time and late
  warnMin: 10, // show "due soon" when this many minutes are left
  dayStartHour: 6, // the business day starts at this hour, so late-night orders count with the evening
};

export const CATEGORIES = [
  { id: 'rice', name: 'Biryani and rice' },
  { id: 'karahi', name: 'Karahi and curry' },
  { id: 'bbq', name: 'BBQ' },
  { id: 'fast', name: 'Burgers and wraps' },
  { id: 'side', name: 'Bread and sides' },
  { id: 'drink', name: 'Drinks and dessert' },
];

export const MENU = [
  { id: 'cbiryani', cat: 'rice', name: 'Chicken Biryani', desc: 'Full plate with raita and salad', price: 550, available: true },
  { id: 'bpulao', cat: 'rice', name: 'Beef Pulao', desc: 'Yakhni rice with tender beef', price: 650, available: true },
  { id: 'cbiryanifam', cat: 'rice', name: 'Family Biryani', desc: 'Serves 3 to 4, with two raitas', price: 1700, available: true },
  { id: 'ckarahi', cat: 'karahi', name: 'Chicken Karahi (half)', desc: 'Tomato, ginger and green chilli', price: 1450, available: true },
  { id: 'mkarahi', cat: 'karahi', name: 'Mutton Karahi (half)', desc: 'Slow cooked, serves two', price: 2600, available: true },
  { id: 'daal', cat: 'karahi', name: 'Daal Mash', desc: 'Butter tarka, serves two', price: 520, available: true },
  { id: 'tikka', cat: 'bbq', name: 'Chicken Tikka', desc: 'Leg piece with chutney', price: 450, available: true },
  { id: 'seekh', cat: 'bbq', name: 'Beef Seekh Kebab (4)', desc: 'Charcoal grilled', price: 780, available: true },
  { id: 'malai', cat: 'bbq', name: 'Malai Boti', desc: 'Creamy boneless pieces', price: 900, available: true },
  { id: 'zinger', cat: 'fast', name: 'Zinger Burger', desc: 'Crispy chicken, fries on the side', price: 590, available: true },
  { id: 'shawarma', cat: 'fast', name: 'Chicken Shawarma', desc: 'Garlic sauce and pickles', price: 380, available: true },
  { id: 'paratha', cat: 'fast', name: 'Chicken Paratha Roll', desc: 'Mint chutney and onion', price: 420, available: true },
  { id: 'naan', cat: 'side', name: 'Garlic Naan', desc: 'From the tandoor', price: 120, available: true },
  { id: 'roti', cat: 'side', name: 'Tandoori Roti', desc: 'Whole wheat', price: 40, available: true },
  { id: 'raita', cat: 'side', name: 'Raita', desc: 'Mint and cucumber', price: 90, available: true },
  { id: 'drink', cat: 'drink', name: 'Soft Drink (1.5 L)', desc: 'Chilled', price: 260, available: true },
  { id: 'lassi', cat: 'drink', name: 'Sweet Lassi', desc: 'Large glass', price: 280, available: true },
  { id: 'kheer', cat: 'drink', name: 'Kheer', desc: 'Clay pot, with nuts', price: 250, available: false },
];

export const AREAS = [
  { id: 'a1', name: 'Canal View', km: 2, fee: 100 },
  { id: 'a2', name: 'Garden Block', km: 3, fee: 120 },
  { id: 'a3', name: 'Model Colony', km: 4, fee: 150 },
  { id: 'a4', name: 'Iqbal Avenue', km: 5, fee: 150 },
  { id: 'a5', name: 'Faisal Town', km: 6, fee: 180 },
  { id: 'a6', name: 'Railway Colony', km: 8, fee: 220 },
];

export const RIDERS = [
  { id: 'r1', name: 'Imran Ali', phone: '0311-0000101', vehicle: 'Motorbike', offDuty: false },
  { id: 'r2', name: 'Usman Tariq', phone: '0311-0000102', vehicle: 'Motorbike', offDuty: false },
  { id: 'r3', name: 'Shahid Mehmood', phone: '0311-0000103', vehicle: 'Motorbike', offDuty: false },
  { id: 'r4', name: 'Faisal Raza', phone: '0311-0000104', vehicle: 'Motorbike', offDuty: false },
  { id: 'r5', name: 'Waqas Ahmed', phone: '0311-0000105', vehicle: 'Bicycle', offDuty: false },
  { id: 'r6', name: 'Adeel Hussain', phone: '0311-0000106', vehicle: 'Motorbike', offDuty: false },
  { id: 'r7', name: 'Kamran Javed', phone: '0311-0000107', vehicle: 'Motorbike', offDuty: true },
];

const CUSTOMERS = [
  'Ayesha Khan', 'Bilal Ahmed', 'Sana Iqbal', 'Hamza Sheikh', 'Fatima Noor', 'Ali Raza', 'Mehwish Akhtar', 'Omar Farooq',
  'Hira Aslam', 'Zain Malik', 'Nadia Hussain', 'Asad Qureshi', 'Rabia Siddiqui', 'Saad Butt', 'Amna Javed', 'Taha Mirza',
  'Maryam Saeed', 'Danish Abbasi', 'Kiran Shah', 'Fahad Rehman', 'Zoya Haider', 'Hassan Chaudhry', 'Iqra Nawaz', 'Junaid Anwar',
];
export const fakePhone = (i) => `0300-${String(i + 1).padStart(7, '0')}`;

// The first order number on a fresh reset. Kept fixed so the demo video can point at the new order.
export const FIRST_LIVE_NO = 2148;

// Small seeded random generator so every reset gives the same sample history.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MIN = 60000;

// Start of the business day that contains ts.
export function dayStart(ts, hour) {
  const d = new Date(ts);
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() > ts) d.setDate(d.getDate() - 1);
  return d.getTime();
}

export const subtotal = (o) => o.items.reduce((n, l) => n + l.price * l.qty, 0);
export const orderTotal = (o) => subtotal(o) + (o.fee || 0);

export function sampleState() {
  const now = Date.now();
  const r = rng(20261230);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const between = (a, b) => a + r() * (b - a);
  const menuById = Object.fromEntries(MENU.map((m) => [m.id, m]));
  const orders = [];
  let seq = 1;

  function basket() {
    const lines = {};
    const mains = ['cbiryani', 'bpulao', 'ckarahi', 'mkarahi', 'tikka', 'seekh', 'malai', 'zinger', 'shawarma', 'paratha', 'daal', 'cbiryanifam'];
    const n = 1 + Math.floor(r() * 2.4);
    for (let i = 0; i < n; i++) { const id = pick(mains); lines[id] = (lines[id] || 0) + (r() < 0.25 ? 2 : 1); }
    if (lines.ckarahi || lines.mkarahi || lines.daal || lines.seekh) lines[r() < 0.5 ? 'naan' : 'roti'] = r() < 0.5 ? 4 : 2;
    if (r() < 0.45) lines.drink = 1;
    if (r() < 0.2) lines.raita = 1;
    return Object.entries(lines).map(([id, qty]) => ({ id, name: menuById[id].name, price: menuById[id].price, qty }));
  }

  function customer() {
    const i = Math.floor(r() * CUSTOMERS.length);
    const area = pick(AREAS);
    return { name: CUSTOMERS[i], phone: fakePhone(i), area: area.id, address: `House ${2 + Math.floor(r() * 180)}, Street ${1 + Math.floor(r() * 24)}` };
  }

  // A finished order. Stage times in minutes.
  function delivered(createdAt, riderId, mins) {
    const c = customer();
    const area = AREAS.find((a) => a.id === c.area);
    const kitchen = mins?.kitchen ?? between(10, 21);
    const wait = mins?.wait ?? Math.pow(r(), 2) * 13;
    const road = mins?.road ?? 4 + area.km * 2.1 + r() * 9;
    const readyAt = createdAt + kitchen * MIN;
    const pickedAt = readyAt + wait * MIN;
    return {
      id: 'o' + seq++, no: 0, source: r() < 0.62 ? 'app' : 'phone', customer: c, items: basket(), note: '',
      pay: r() < 0.82 ? 'cash' : 'transfer', paid: true, fee: area.fee, promiseMin: SETTINGS.promiseMin, status: 'delivered',
      riderId, createdAt, cookingAt: createdAt + between(0.5, 3) * MIN, readyAt,
      assignedAt: Math.max(createdAt + MIN, readyAt - between(0, 6) * MIN), pickedAt,
      deliveredAt: pickedAt + road * MIN, settled: true,
    };
  }

  // History: the 29 business days before today.
  const today = dayStart(now, SETTINGS.dayStartHour);
  const active = RIDERS.filter((x) => !x.offDuty).map((x) => x.id);
  for (let d = 29; d >= 1; d--) {
    const start = new Date(today); start.setDate(start.getDate() - d);
    const s = start.getTime();
    const dow = start.getDay();
    const busy = dow === 5 || dow === 6 || dow === 0;
    const count = Math.round(between(20, 30) + (busy ? 10 : 0));
    // Some days the kitchen is slower than others.
    const rush = between(0.8, 1.3);
    const crew = d % 4 === 0 ? [...active.slice(0, 5), 'r7'] : active;
    for (let k = 0; k < count; k++) {
      // Lunch from 12 to 3, dinner from 7 to 11, a few in between.
      const slot = r();
      const hour = slot < 0.32 ? between(12, 15) : slot < 0.88 ? between(19, 23.5) : between(15, 19);
      const createdAt = s + (hour - SETTINGS.dayStartHour) * 60 * MIN;
      const peak = (hour >= 20 && hour < 22) || (busy && hour >= 13 && hour < 14);
      const o = delivered(createdAt, pick(crew), { kitchen: (peak ? between(15, 27) : between(10, 20)) * rush, wait: Math.pow(r(), peak ? 1.5 : 2) * (peak ? 16 : 12) * rush });
      if (r() < 0.025) { o.status = 'cancelled'; o.cancelledAt = o.cookingAt; delete o.readyAt; delete o.pickedAt; delete o.deliveredAt; delete o.assignedAt; o.riderId = null; o.paid = false; }
      orders.push(o);
    }
  }

  // Today so far: finished orders, some cash still with riders.
  const from = Math.max(today + 30 * MIN, now - 6 * 60 * MIN);
  const to = now - 75 * MIN;
  const todayCount = to > from ? Math.max(5, Math.min(16, Math.round((to - from) / (20 * MIN)))) : 5;
  for (let k = 0; k < todayCount; k++) {
    const createdAt = to > from ? from + ((to - from) * (k + r() * 0.6)) / todayCount : now - (80 + k * 6) * MIN;
    const o = delivered(createdAt, active[k % active.length]);
    if (o.deliveredAt > now - 2 * MIN) o.deliveredAt = now - 2 * MIN;
    o.settled = k < todayCount - 9;
    orders.push(o);
  }
  // Cash handed in earlier today, one record per rider.
  const settlements = [];
  const handed = {};
  orders.filter((o) => o.createdAt >= today && o.settled && o.pay === 'cash').forEach((o) => { (handed[o.riderId] ||= []).push(o); });
  Object.entries(handed).forEach(([riderId, list]) => {
    const at = Math.min(now - 5 * MIN, Math.max(...list.map((o) => o.deliveredAt)) + 12 * MIN);
    settlements.push({ id: 's' + riderId, riderId, at, amount: list.reduce((n, o) => n + orderTotal(o), 0), orders: list.map((o) => o.id) });
  });

  // Live orders on the board right now.
  const live = (spec) => {
    const area = AREAS.find((a) => a.id === spec.area);
    const ci = CUSTOMERS.indexOf(spec.name);
    const o = {
      id: 'o' + seq++, no: 0, source: spec.source || 'app',
      customer: { name: spec.name, phone: fakePhone(ci), area: area.id, address: spec.address },
      items: spec.items.map(([id, qty]) => ({ id, name: menuById[id].name, price: menuById[id].price, qty })),
      note: spec.note || '', pay: spec.pay || 'cash', paid: spec.pay === 'transfer' ? !!spec.paid : false,
      fee: area.fee, promiseMin: SETTINGS.promiseMin, status: spec.status, riderId: spec.rider || null,
      createdAt: now - spec.ago * MIN, settled: false,
    };
    if (spec.status !== 'new') o.cookingAt = o.createdAt + 1.5 * MIN;
    if (['ready', 'picked'].includes(spec.status)) o.readyAt = now - spec.readyAgo * MIN;
    if (spec.rider) o.assignedAt = now - (spec.assignedAgo ?? 2) * MIN;
    if (spec.status === 'picked') o.pickedAt = now - spec.pickedAgo * MIN;
    orders.push(o);
  };
  live({ name: 'Hamza Sheikh', area: 'a6', address: 'House 61, Street 9', status: 'picked', ago: 52, readyAgo: 24, pickedAgo: 21, rider: 'r1', assignedAgo: 27, items: [['mkarahi', 1], ['naan', 4], ['drink', 1]] });
  live({ name: 'Sana Iqbal', area: 'a3', address: 'House 18, Street 3', status: 'picked', ago: 36, readyAgo: 13, pickedAgo: 10, rider: 'r3', assignedAgo: 15, items: [['cbiryani', 2], ['raita', 1]], pay: 'transfer', paid: true });
  live({ name: 'Zain Malik', area: 'a3', address: 'House 140, Street 12', status: 'picked', ago: 31, readyAgo: 12, pickedAgo: 10, rider: 'r3', assignedAgo: 14, items: [['zinger', 2], ['drink', 1]], note: 'Ring the bell twice' });
  live({ name: 'Nadia Hussain', area: 'a2', address: 'House 7, Street 15', status: 'ready', ago: 27, readyAgo: 4, items: [['ckarahi', 1], ['roti', 4]], source: 'phone' });
  live({ name: 'Omar Farooq', area: 'a1', address: 'House 93, Street 2', status: 'ready', ago: 22, readyAgo: 2, rider: 'r4', assignedAgo: 6, items: [['tikka', 2], ['naan', 2]] });
  live({ name: 'Mehwish Akhtar', area: 'a4', address: 'House 25, Street 8', status: 'cooking', ago: 16, rider: 'r5', assignedAgo: 3, items: [['cbiryanifam', 1], ['raita', 2], ['drink', 1]], pay: 'transfer', paid: false });
  live({ name: 'Ali Raza', area: 'a5', address: 'House 112, Street 20', status: 'cooking', ago: 11, items: [['seekh', 1], ['malai', 1], ['naan', 3]], note: 'Extra chutney please', source: 'phone' });
  live({ name: 'Hira Aslam', area: 'a2', address: 'House 54, Street 6', status: 'cooking', ago: 7, items: [['shawarma', 3], ['drink', 1]] });
  live({ name: 'Bilal Ahmed', area: 'a1', address: 'House 9, Street 11', status: 'new', ago: 3, items: [['bpulao', 2], ['lassi', 2]], source: 'phone' });
  live({ name: 'Fatima Noor', area: 'a4', address: 'House 77, Street 5', status: 'new', ago: 1, items: [['paratha', 2], ['daal', 1], ['roti', 2]] });

  orders.sort((a, b) => a.createdAt - b.createdAt);
  // Number the orders in time order, so the newest live order ends just before FIRST_LIVE_NO.
  orders.forEach((o, i) => { o.no = FIRST_LIVE_NO - orders.length + i; });

  return {
    version: 1,
    settings: { ...SETTINGS },
    categories: CATEGORIES.map((c) => ({ ...c })),
    menu: MENU.map((m) => ({ ...m })),
    areas: AREAS.map((a) => ({ ...a })),
    riders: RIDERS.map((x) => ({ ...x })),
    orders,
    settlements: settlements.sort((a, b) => a.at - b.at),
    nextNo: FIRST_LIVE_NO,
  };
}
