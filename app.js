import * as config from "./config.js";
import { createBackend } from "./data.js";

// ─── Constants ──────────────────────────────────────────────────────────────

const KINDS = {
  fix: {
    title: "House Fix",
    icon: "fix",
    prompt: "Add something to fix…",
    emptyTitle: "Nothing to fix",
    emptyText: "Dump anything that needs fixing: a dripping tap, a squeaky door, a dead bulb. Set it to repeat for regular chores.",
  },
  social: {
    title: "Planning and Social",
    icon: "people",
    prompt: "Add a plan, event or get-together…",
    emptyTitle: "Nothing planned",
    emptyText: "Add plans, birthdays, dinners and get-togethers. Give them a date to get a reminder.",
  },
  girls: {
    title: "Girls",
    icon: "heart",
    prompt: "Add something for the girls…",
    emptyTitle: "Nothing for the girls yet",
    emptyText: "School things, activities, clothes that are getting too small: anything to keep track of for the girls.",
  },
  shopping: {
    title: "Shopping",
    icon: "shopping",
    prompt: "Add to the shopping list…",
    emptyTitle: "Shopping list is empty",
    emptyText: "Add what you need. Anything on the other lists with a “Buy at” store shows up here too.",
  },
};
const LISTS = Object.keys(KINDS);
/** Items saved before the four lists existed (old "Routines") belong to House Fix. */
const kindOf = (item) => (KINDS[item.kind] ? item.kind : "fix");
const normalize = (item) => (KINDS[item.kind] ? item : { ...item, kind: "fix" });

const REPEATS = {
  none: ["Never", ""],
  daily: ["Every day", "Daily"],
  weekly: ["Every week", "Weekly"],
  biweekly: ["Every 2 weeks", "2 wks"],
  monthly: ["Every month", "Monthly"],
  quarterly: ["Every 3 months", "3 mo"],
  semiannual: ["Every 6 months", "6 mo"],
  yearly: ["Every year", "Yearly"],
};

const QUICK_PINGS = [
  "Heading to the shop – anything to add to the list?",
  "Can you check the list when you get a sec?",
  "On my way home 🏠",
  "Dinner's ready! 🍽️",
  "Can you give me a call?",
];

const ICON_PATHS = {
  fix: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  routine: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M19 3v4h-4M5 21v-4h4"/>',
  shopping: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.2a1 1 0 0 0 1 .8h9.7a1 1 0 0 0 1-.8L21 7H6"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  note: '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
  heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.5 5c2 0 3.5 1.2 4.5 2.6C12 6.2 13.5 5 15.5 5 19 5 20.6 8.6 19.2 11.4 17 15.6 12 20 12 20z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5 11v10h14V11M10 21v-5h4v5"/>',
};

const DEFAULT_CATEGORIES = ["Kitchen", "Bathroom", "Bedroom", "Living room", "Garden", "Garage", "Car"];

const icon = (name, cls = "icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

// ─── State ──────────────────────────────────────────────────────────────────

const viewFromHash = () => {
  const v = location.hash.slice(1);
  return LISTS.includes(v) || v === "settings" ? v : "home";
};

const state = {
  backend: null,
  user: null,
  household: null,
  members: [],
  items: [],
  view: viewFromHash(),   // "home" (the four lists), one of the lists, or "settings"
  addPrivate: false,     // quick-add makes private entries
  mineOnly: false,
  showDone: {},
  category: {},      // chosen tag filter per list
  storeFilter: null, // chosen store on the Shopping tab
  live: "connecting",
  push: "unknown",
};

const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* private mode etc. */ }
  },
};

const settings = {
  get notifyOnAdd() { return store.get("hearth-notify-on-add", true); },
  set notifyOnAdd(v) { store.set("hearth-notify-on-add", v); },
};

const me = () => state.user?.id;
const app = document.getElementById("app");
const sheet = document.getElementById("sheet");

// ─── Tiny DOM helper (text is always set via textContent, never parsed as HTML) ──

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  const later = {};
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v; // only ever used with the constant icons above
    else if (["value", "checked", "disabled", "selected"].includes(k)) later[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  Object.assign(el, later);
  return el;
}

/** A short message at the bottom. Pass an action ({ label, run }) to add a button, like Undo. */
function toast(message, ms = 3000, action = null) {
  const el = document.getElementById("toast");
  const hide = () => el.classList.remove("show", "has-action");
  el.replaceChildren(h("span", {}, message));
  if (action) el.append(h("button", { class: "toast-action", onclick: () => { hide(); action.run(); } }, action.label));
  el.classList.add("show");
  el.classList.toggle("has-action", !!action);
  clearTimeout(toast.timer);
  toast.timer = setTimeout(hide, ms);
}

// ─── Dates ──────────────────────────────────────────────────────────────────

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayDiff = (d) => Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const shortDateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const longFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function friendlyDue(iso) {
  const d = new Date(iso);
  const diff = dayDiff(d);
  if (diff === 0) return `Today ${timeFmt.format(d)}`;
  if (diff === 1) return `Tomorrow ${timeFmt.format(d)}`;
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return `${weekdayFmt.format(d)} ${timeFmt.format(d)}`;
  return shortDateFmt.format(d);
}

function tomorrowAt(hour) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function addRepeat(date, repeat) {
  const d = new Date(date);
  switch (repeat) {
    case "daily": d.setDate(d.getDate() + 1); break;
    case "weekly": d.setDate(d.getDate() + 7); break;
    case "biweekly": d.setDate(d.getDate() + 14); break;
    case "monthly": d.setMonth(d.getMonth() + 1); break;
    case "quarterly": d.setMonth(d.getMonth() + 3); break;
    case "semiannual": d.setMonth(d.getMonth() + 6); break;
    case "yearly": d.setFullYear(d.getFullYear() + 1); break;
    default: return null;
  }
  return d;
}

/** Next due date counted from today, keeping the original time of day. */
function nextDue(item) {
  const base = item.due_at ? new Date(item.due_at) : tomorrowAt(9);
  const today = new Date();
  today.setHours(base.getHours(), base.getMinutes(), 0, 0);
  return addRepeat(today, item.repeat);
}

/** A day as "YYYY-MM-DD" in local time (what the Today list stores). */
const dayKey = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const todayKey = () => dayKey();
const tomorrowKey = () => dayKey(new Date(Date.now() + 86400000));
const fromDayKey = (key) => new Date(`${key}T12:00:00`);

const toLocalInput = (iso) => {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ─── Item helpers ───────────────────────────────────────────────────────────

const isOverdue = (item) => !item.done && item.due_at && new Date(item.due_at) < new Date();
/** Priority 1–5 (1 is highest), or null. Items marked "urgent" before priorities existed count as 1. */
const priorityOf = (item) => item.priority ?? (item.urgent ? 1 : null);
const isUrgent = (item) => priorityOf(item) === 1;
/** On today's to-do: planned for today, or planned for an earlier day and not done yet. */
const isPlannedToday = (item) => !!item.planned_for && item.planned_for <= todayKey();
const isPlannedTomorrow = (item) => item.planned_for === tomorrowKey();
const memberName = (id) => {
  if (!id) return null;
  if (id === me()) return "Me";
  return state.members.find((m) => m.user_id === id)?.name ?? "Someone";
};
const partner = () => state.members.find((m) => m.user_id !== me());
const partnerName = () => partner()?.name ?? "your partner";

const norm = (s) => (s ?? "").trim().toLocaleLowerCase();
const clean = (s) => (s ?? "").trim().replace(/\s+/g, " ");

/** Distinct values of a text field (e.g. category, store), keeping the first spelling seen. */
function distinct(field, items = state.items) {
  const seen = new Map();
  for (const i of items) {
    const v = clean(i[field]);
    if (v && !seen.has(norm(v))) seen.set(norm(v), v);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

const WEEK = 7 * 86400000;
const dueWithin = (i, ms) => !!i.due_at && new Date(i.due_at) <= Date.now() + ms;

/** Everything that needs buying: shopping items, plus entries on other lists with a "Buy at" store
 *  (repeating ones only once they're due within the next 3 days). */
function onShoppingList(i) {
  if (i.kind === "shopping") return true;
  if (!clean(i.store) || i.done) return false;
  if (i.repeat !== "none") return dueWithin(i, 3 * 86400000);
  return true;
}

/** Open entries that need attention now: everything except things scheduled more than a week out. */
function openItems(list) {
  if (list === "shopping") return state.items.filter((i) => !i.done && onShoppingList(i));
  return state.items.filter((i) => i.kind === list && !i.done && (!i.due_at || dueWithin(i, WEEK) || isUrgent(i)));
}
const openCount = (list) => openItems(list).length;

function visibleItems(tab) {
  const mine = (i) => !state.mineOnly || !i.assignee || i.assignee === me();
  return state.items.filter((i) => (tab === "shopping" ? onShoppingList(i) : i.kind === tab) && mine(i));
}

/** The active filter for this tab, if it still matches something. */
function activeFilter(tab, items) {
  if (tab === "shopping") {
    const options = distinct("store", items);
    if (state.storeFilter && !options.some((o) => norm(o) === norm(state.storeFilter))) state.storeFilter = null;
    return { field: "store", options, value: state.storeFilter };
  }
  const options = distinct("category", items);
  if (state.category[tab] && !options.some((o) => norm(o) === norm(state.category[tab]))) state.category[tab] = null;
  return { field: "category", options, value: state.category[tab] ?? null };
}

function setFilter(tab, value) {
  if (tab === "shopping") state.storeFilter = value;
  else state.category[tab] = value;
  render();
}

function byDueThenNewest(a, b) {
  if (a.due_at && b.due_at) return new Date(a.due_at) - new Date(b.due_at);
  if (a.due_at) return -1;
  if (b.due_at) return 1;
  return new Date(b.created_at) - new Date(a.created_at);
}

/** Highest priority first (no priority last), then by due date, then newest. */
function byPriority(a, b) {
  return (priorityOf(a) ?? 6) - (priorityOf(b) ?? 6) || byDueThenNewest(a, b);
}

function groupItems(kind, open) {
  const groups = [];
  const add = (title, items) => items.length && groups.push({ title, items: items.sort(byPriority) });
  if (kind !== "shopping") {
    const rest = open.filter((i) => !isUrgent(i));
    add("Urgent", open.filter(isUrgent));
    add("Overdue", rest.filter(isOverdue));
    add("This week", rest.filter((i) => i.due_at && !isOverdue(i) && dueWithin(i, WEEK)));
    add("To do", rest.filter((i) => !i.due_at));
    add("Later", rest.filter((i) => i.due_at && !dueWithin(i, WEEK)));
  } else if (state.storeFilter) {
    add("To buy", open);
  } else {
    add("Anywhere", open.filter((i) => !clean(i.store)));
    for (const storeName of distinct("store", open)) {
      groups.push({ title: storeName, store: true, items: open.filter((i) => norm(i.store) === norm(storeName)).sort(byPriority) });
    }
  }
  return groups;
}

// ─── Changing things ────────────────────────────────────────────────────────

function upsertLocal(row) {
  row = normalize(row);
  if (row.private && row.created_by && row.created_by !== me()) {
    state.items = state.items.filter((x) => x.id !== row.id); // someone else's private entry: never show it
    return;
  }
  const i = state.items.findIndex((x) => x.id === row.id);
  if (i >= 0) state.items[i] = { ...state.items[i], ...row };
  else state.items.push(row);
}

async function saveItem(item) {
  upsertLocal(item);
  render();
  try {
    await state.backend.saveItem(item);
  } catch (e) {
    toast(`Couldn't save: ${e.message}`);
    refreshAll();
  }
}

async function deleteItems(ids) {
  state.items = state.items.filter((i) => !ids.includes(i.id));
  render();
  try {
    await state.backend.deleteItems(ids);
  } catch (e) {
    toast(`Couldn't delete: ${e.message}`);
    refreshAll();
  }
}

function addItem(title, kind) {
  const item = {
    id: crypto.randomUUID(),
    household_id: state.household.id,
    kind,
    title,
    notes: "",
    done: false,
    urgent: false,
    priority: null,
    due_at: null,
    repeat: "none",
    assignee: null,
    created_by: me(),
    created_at: new Date().toISOString(),
    completed_at: null,
    last_done_by: null,
    category: kind === "shopping" ? null : state.category[kind] ?? null,
    store: kind === "shopping" ? state.storeFilter : null,
    private: state.addPrivate,
  };
  saveItem(item);
  if (!item.private) queueAddedPing(title);
}

function toggle(item, cheer = "") {
  const now = new Date().toISOString();
  // Tapped done by mistake? Undo puts the entry back exactly as it was, due date and Today included.
  const before = { ...item };
  const undo = { label: "Undo", run: () => { saveItem(before); toast("Back on the list"); } };
  if (item.repeat !== "none" && !item.done) {
    saveItem({ ...item, completed_at: now, last_done_by: me(), due_at: nextDue(item).toISOString(), planned_for: null });
    toast(`${cheer || "Done!"} Next: ${friendlyDue(nextDue(item).toISOString())}`, 5000, undo);
  } else {
    const done = !item.done;
    saveItem({ ...item, done, completed_at: done ? now : null, last_done_by: done ? me() : null });
    if (!done) return;
    if (state.view === "shopping" && item.kind !== "shopping") toast(`Bought, and marked done on ${KINDS[kindOf(item)].title}`, 5000, undo);
    else toast(cheer || "Marked done", 5000, undo);
  }
}

// ─── Done celebration ───────────────────────────────────────────────────────

const CHEERS = ["Nice! ✨", "Done! ✅", "Well done! 🙌", "Boom! 💥", "Crushed it! 💪", "One less thing! 🎈", "Look at you go! 🚀", "Ticked off! 🎯", "Yes! ⭐"];
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cssVar = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
const celebrating = new Set();

/** A small tap you can feel. iPhones don't support vibrate(), but tapping a switch-style checkbox gives a haptic tick. */
function feelTick() {
  if (navigator.vibrate) { navigator.vibrate(15); return; }
  if (!feelTick.label) {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    feelTick.label = document.createElement("label");
    feelTick.label.className = "haptic";
    feelTick.label.setAttribute("aria-hidden", "true");
    feelTick.label.append(input);
    document.body.append(feelTick.label);
  }
  feelTick.label.click();
}

/** Little sparks flying out from a point on screen. */
function burst(x, y, colors, count = 16, reach = 64) {
  const layer = h("div", { class: "burst", style: `left:${x}px;top:${y}px` });
  document.body.append(layer);
  const flights = [];
  for (let i = 0; i < count; i++) {
    const spark = h("span", { class: i % 4 === 0 ? "spark long" : "spark", style: `background:${colors[i % colors.length]}` });
    layer.append(spark);
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const dist = reach * (0.55 + Math.random() * 0.6);
    const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist;
    const turn = Math.round(Math.random() * 360);
    flights.push(spark.animate([
      { transform: `translate(0,0) rotate(${turn}deg) scale(0.3)`, opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${turn + 90}deg) scale(1)`, opacity: 1, offset: 0.65 },
      { transform: `translate(${dx * 1.12}px,${dy * 1.12 + 18}px) rotate(${turn + 140}deg) scale(0.5)`, opacity: 0 },
    ], { duration: 650 + Math.random() * 250, easing: "cubic-bezier(.15,.75,.3,1)", fill: "forwards" }).finished);
  }
  Promise.allSettled(flights).then(() => layer.remove());
}

/** Confetti falling over the whole screen, for the big moments. */
function confetti(colors, pieces = 90) {
  const layer = h("div", { class: "confetti", "aria-hidden": "true" });
  document.body.append(layer);
  const H = window.innerHeight + 40;
  const falls = [];
  for (let i = 0; i < pieces; i++) {
    const w = 6 + Math.random() * 5;
    const piece = h("span", {
      style: `left:${Math.random() * 100}%;width:${w}px;height:${w * (1.4 + Math.random())}px;background:${colors[i % colors.length]};border-radius:${i % 3 === 0 ? "50%" : "2px"}`,
    });
    layer.append(piece);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 720);
    falls.push(piece.animate([
      { transform: "translate(0,-30px) rotate(0deg)", opacity: 1 },
      { transform: `translate(${drift}px,${H}px) rotate(${spin}deg)`, opacity: 0.9 },
    ], { duration: 1800 + Math.random() * 1400, delay: Math.random() * 500, easing: "cubic-bezier(.25,.4,.55,1)", fill: "forwards" }).finished);
  }
  Promise.allSettled(falls).then(() => layer.remove());
}

/** A card in the middle of the screen: "All done for today!" */
function cheerCard(emoji, text, sub = "") {
  document.querySelector(".cheer")?.remove();
  const el = h("div", { class: "cheer", role: "status" },
    h("div", { class: "cheer-card" },
      h("span", { class: "cheer-emoji", "aria-hidden": "true" }, emoji),
      h("strong", {}, text),
      sub ? h("span", { class: "cheer-sub" }, sub) : null));
  document.body.append(el);
  setTimeout(() => el.classList.add("out"), 2000);
  setTimeout(() => el.remove(), 2400);
}

/** Tick an entry off with a bit of ceremony, then save it. Un-ticking stays quiet. */
function complete(item, btn) {
  if (item.done) return toggle(item);
  if (celebrating.has(item.id)) return;
  celebrating.add(item.id);

  const kind = kindOf(item);
  const shown = (i) => !state.mineOnly || !i.assignee || i.assignee === me();
  const todayCleared = isPlannedToday(item) &&
    !state.items.some((i) => i.id !== item.id && !i.done && isPlannedToday(i) && shown(i));
  const listCleared = state.view === kind && item.repeat === "none" &&
    !openItems(kind).some((i) => i.id !== item.id && shown(i));

  const li = btn.closest(".row");
  const root = document.documentElement;
  const color = cssVar(li, "--c") || cssVar(root, "--success");
  const palette = LISTS.map((k) => cssVar(root, `--c-${k}`)).concat("#ffc93c", "#ffd84d");
  const calm = reduceMotion();

  feelTick();
  btn.innerHTML = icon("check");
  btn.classList.add("popping");
  li.classList.add("completing");
  if (!calm) {
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, [color, color, "#ffc93c", "#ff7eb6", "#62c8ff"]);
  }

  const finish = () => {
    celebrating.delete(item.id);
    const big = todayCleared || listCleared;
    toggle(item, big ? "" : pickOne(CHEERS));
    if (todayCleared) {
      cheerCard("🎉", "All done for today!", "Every single thing. Go put your feet up.");
    } else if (listCleared) {
      cheerCard("✨", `${KINDS[kind].title} is all clear!`, "Nothing left on this list.");
    }
    if (big && !calm) confetti(palette);
  };
  if (calm) { setTimeout(finish, 250); return; }

  // Let the tick land, then fold the row away before it moves to Done.
  setTimeout(() => {
    if (!li.isConnected) return finish();
    li.style.overflow = "hidden";
    li.animate([
      { height: `${li.offsetHeight}px`, opacity: 1, transform: "translateX(0)" },
      { height: "0px", opacity: 0, transform: "translateX(24px)", paddingTop: "0px", paddingBottom: "0px" },
    ], { duration: 260, easing: "ease-in", fill: "forwards" }).finished.then(finish, finish);
  }, 520);
}

function planFor(item, key) {
  saveItem({ ...item, planned_for: key });
  if (key === todayKey()) toast("Added to Today's To Do");
  else if (key) toast("Planned for tomorrow");
  else toast("Removed from Today");
}

/** The prompt you get after swiping an entry to the right. */
function openPlanSheet(item) {
  const today = isPlannedToday(item);
  const tomorrow = isPlannedTomorrow(item);
  const choose = (key) => { closeSheet(); planFor(item, key); };
  const option = (label, iconName, key, cls = "") =>
    h("li", { class: "row static" }, h("button", { class: `text-btn left plan-option ${cls}`, onclick: () => choose(key) },
      h("span", { html: icon(iconName, "icon small") }), label));
  openSheet(today ? "On today's list" : "Plan it", h("div", { class: "form" },
    h("p", { class: `plan-title k-${kindOf(item)}` }, item.title),
    h("ul", { class: "card" },
      today ? null : option("Add to Today's To Do", "sun", todayKey(), "bold"),
      tomorrow ? null : option(today ? "Move to tomorrow" : "Tomorrow", "calendar", tomorrowKey()),
      today || tomorrow ? option(today ? "Remove from Today" : "Don't plan it", "back", null, "danger") : null)));
}

/** Swipe a row to the right to plan it for today. Vertical scrolling still works as normal. */
function enableSwipe(li, item) {
  const ARM = 80;
  let startX = 0, startY = 0, dx = 0, mode = null, swiped = false;
  const reset = () => {
    li.classList.remove("swiping", "swipe-armed");
    li.classList.add("snap-back");
    li.style.transform = "";
    setTimeout(() => li.classList.remove("snap-back"), 220);
  };
  li.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || item.done) return;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    mode = "maybe";
  });
  li.addEventListener("pointermove", (e) => {
    if (!mode || mode === "scroll") return;
    const mx = e.clientX - startX;
    const my = e.clientY - startY;
    if (mode === "maybe") {
      if (mx > 12 && mx > Math.abs(my) * 1.5) {
        mode = "swipe";
        li.setPointerCapture?.(e.pointerId);
        li.classList.add("swiping");
      } else if (Math.abs(my) > 10 || mx < -12) {
        mode = "scroll";
        return;
      } else {
        return;
      }
    }
    dx = Math.max(0, mx);
    li.style.transform = `translateX(${Math.min(dx, 140) + Math.max(0, dx - 140) * 0.25}px)`;
    li.classList.toggle("swipe-armed", dx > ARM);
    e.preventDefault();
  });
  const finish = (e) => {
    const wasSwipe = mode === "swipe";
    mode = null;
    if (!wasSwipe) return;
    swiped = true; // swallow the click that follows the drag
    setTimeout(() => { swiped = false; }, 400);
    const armed = dx > ARM && e.type === "pointerup";
    reset();
    if (armed) openPlanSheet(item);
  };
  li.addEventListener("pointerup", finish);
  li.addEventListener("pointercancel", finish);
  li.addEventListener("click", (e) => {
    if (swiped) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
}

// ─── Pings ──────────────────────────────────────────────────────────────────

async function sendPing(message, itemId = null) {
  const text = message.trim();
  if (!text) return;
  const result = await state.backend.sendPing(state.household.id, text, itemId);
  if (result?.demo) toast("Demo mode: pings go out once Supabase is connected");
  else if (!partner()) toast("Sent, but nobody else has joined yet");
  else if (result?.phones === 0) toast(`Sent, but ${partnerName()} hasn't turned on notifications yet`);
  else toast("Ping sent");
}

/** Batches quick-fire additions into one ping, sent once you stop adding for a bit. */
const addedBuffer = [];
let addedTimer;
function queueAddedPing(title) {
  if (!settings.notifyOnAdd || !partner()) return;
  addedBuffer.push(title);
  clearTimeout(addedTimer);
  addedTimer = setTimeout(() => {
    const titles = addedBuffer.splice(0);
    if (!titles.length) return;
    const message = titles.length === 1
      ? `Added “${titles[0]}”`
      : `Added ${titles.length} things: ${titles.slice(0, 4).join(", ")}${titles.length > 4 ? "…" : ""}`;
    state.backend.sendPing(state.household.id, message).catch(() => {});
  }, 20000);
}

// ─── Push notifications ─────────────────────────────────────────────────────

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

function pushSupport() {
  if (isIOS() && !isStandalone()) return "needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  return "ok";
}

function base64UrlToBytes(b64) {
  const padded = (b64 + "===".slice((b64.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function refreshPushState() {
  const support = pushSupport();
  if (support !== "ok") return setPush(support);
  if (Notification.permission === "denied") return setPush("denied");
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub && Notification.permission === "granted") {
      setPush("on");
      await state.backend.savePushSubscription(state.household.id, sub); // keep it pointed at this household
    } else {
      setPush("off");
    }
  } catch {
    setPush("off");
  }
}

function setPush(value) {
  if (state.push !== value) {
    state.push = value;
    render();
  }
}

async function enablePush() {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return setPush(permission === "denied" ? "denied" : "off");
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(config.VAPID_PUBLIC_KEY),
    });
    await state.backend.savePushSubscription(state.household.id, sub);
    setPush("on");
    toast("Notifications are on");
  } catch (e) {
    toast(`Couldn't turn on notifications: ${e.message}`, 5000);
  }
}

async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await state.backend.removePushSubscription(sub.endpoint).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
  setPush("off");
}

function updateAppBadge() {
  const count = state.items.filter((i) => !i.done && (isOverdue(i) || isUrgent(i)) && (!i.assignee || i.assignee === me())).length;
  try {
    if (count) navigator.setAppBadge?.(count);
    else navigator.clearAppBadge?.();
  } catch { /* not supported */ }
}

// ─── Loading & live updates ─────────────────────────────────────────────────

const cacheKey = () => `hearth-cache-${me()}`;

function saveCache() {
  if (!state.household) return;
  store.set(cacheKey(), { household: state.household, members: state.members, items: state.items });
}

function loadCache() {
  const cached = store.get(cacheKey(), null);
  if (!cached) return false;
  Object.assign(state, cached, { items: (cached.items ?? []).map(normalize) });
  return true;
}

async function afterAuth() {
  stopLive();
  if (!state.user) {
    state.household = null;
    state.members = [];
    state.items = [];
    renderAuth();
    return;
  }
  const hadCache = loadCache();
  if (hadCache) render();
  else renderLoading();

  try {
    const loaded = await state.backend.loadHousehold(me());
    if (!loaded) {
      state.household = null;
      renderOnboarding();
      return;
    }
    state.household = loaded.household;
    state.members = loaded.members;
    state.items = (await state.backend.listItems(state.household.id)).map(normalize);
    render();
    startLive();
    refreshPushState();
  } catch (e) {
    if (state.household) {
      toast("Offline: showing your last saved lists", 4000);
      render();
    } else {
      renderMessage("Couldn't connect", e.message, "Try again", () => afterAuth());
    }
  }
}

async function refreshAll() {
  if (!state.household) return;
  try {
    const loaded = await state.backend.loadHousehold(me());
    if (!loaded) return afterAuth();
    state.household = loaded.household;
    state.members = loaded.members;
    state.items = (await state.backend.listItems(state.household.id)).map(normalize);
    render();
    if (state.live !== "SUBSCRIBED" && state.live !== "DEMO") startLive();
  } catch {
    /* offline; try again on next focus */
  }
}

function startLive() {
  const householdId = state.household.id;
  state.backend.subscribe(householdId, {
    onItem: (row) => {
      if (row.household_id !== householdId) return;
      upsertLocal(row);
      renderSoon();
    },
    onItemDeleted: (id) => {
      state.items = state.items.filter((i) => i.id !== id);
      renderSoon();
    },
    onMembers: async () => {
      const loaded = await state.backend.loadHousehold(me()).catch(() => null);
      if (loaded) {
        state.members = loaded.members;
        state.household = loaded.household;
        renderSoon();
      }
    },
    onPing: (ping) => {
      if (ping.sender !== me()) toast(`${memberName(ping.sender)}: ${ping.message}`, 6000);
    },
    onStatus: (status) => {
      state.live = status;
      renderSoon();
    },
  });
}

function stopLive() {
  state.backend?.unsubscribe();
  state.live = "connecting";
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshAll();
});
window.addEventListener("online", () => refreshAll());

// ─── Rendering: shell ───────────────────────────────────────────────────────

let shell = null;
let renderQueued = false;

function renderSoon() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    render();
  });
}

function buildShell() {
  const quickInput = h("input", {
    id: "quick-input",
    type: "text",
    autocomplete: "off",
    enterkeyhint: "enter",
    "aria-label": "Add an item",
  });
  const lockBtn = h("button", {
    type: "button",
    class: "lock-btn",
    onclick: () => {
      state.addPrivate = !state.addPrivate;
      toast(state.addPrivate ? "New entries are private: only you will see them" : "New entries are shared");
      render();
      quickInput.focus();
    },
  });
  const quickForm = h("form", {
    class: "quick-add",
    onsubmit: (e) => {
      e.preventDefault();
      const title = quickInput.value.trim();
      if (!title || !LISTS.includes(state.view)) return;
      addItem(title, state.view);
      quickInput.value = "";
      quickInput.focus(); // keep the keyboard up so you can keep dumping things in
    },
  }, h("span", { class: "quick-plus", html: icon("plus") }), quickInput, lockBtn);

  const backBtn = h("button", { class: "back-btn", onclick: () => goBack() },
    h("span", { html: icon("back") }), "Lists");

  const filterBtn = h("button", {
    class: "pill",
    onclick: () => {
      state.mineOnly = !state.mineOnly;
      render();
    },
  });

  const pingBtn = h("button", { class: "icon-btn", "aria-label": "Send a ping", onclick: () => openPingSheet(), html: icon("bell") });
  const gearBtn = h("button", { class: "icon-btn", "aria-label": "Household and settings", onclick: () => go("settings"), html: icon("gear") });
  const title = h("h1");
  const demo = h("span", { class: "demo-pill" }, "Demo");
  const content = h("main", { class: "content" });
  const header = h("header", { class: "top" },
    h("div", { class: "top-row" }, backBtn, filterBtn, h("div", { class: "spacer" }), demo, pingBtn, gearBtn),
    title,
    quickForm);

  const root = h("div", { class: "shell" }, header, content);
  return { root, header, quickInput, quickForm, lockBtn, backBtn, filterBtn, pingBtn, gearBtn, title, demo, content };
}

/** Open the start screen, a list, or settings. */
function go(view, { replace = false } = {}) {
  if (view === state.view) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  state.view = view;
  const url = view === "home" ? location.pathname + location.search : `#${view}`;
  if (replace) history.replaceState(null, "", url);
  else history.pushState({ fromHome: true }, "", url);
  shell.quickInput.value = "";
  render();
  window.scrollTo({ top: 0 });
}

function goBack() {
  if (history.state?.fromHome) history.back();
  else go("home", { replace: true });
}

window.addEventListener("popstate", () => {
  state.view = viewFromHash();
  if (shell) shell.quickInput.value = "";
  render();
  window.scrollTo({ top: 0 });
});

function render() {
  if (!state.user || !state.household) return;
  if (!shell || !app.contains(shell.root)) {
    shell = buildShell();
    app.replaceChildren(shell.root);
  }
  const view = state.view;
  const isList = LISTS.includes(view);
  shell.header.className = `top${isList ? ` k-${view}` : ""}`;
  shell.content.className = `content${isList ? ` k-${view}` : ""}`;
  shell.title.textContent = view === "home" ? state.household.name : view === "settings" ? "Settings" : KINDS[view].title;
  shell.backBtn.hidden = view === "home";
  shell.gearBtn.hidden = view !== "home";
  shell.quickForm.hidden = !isList;
  shell.filterBtn.hidden = !isList;
  shell.filterBtn.textContent = state.mineOnly ? "Mine" : "Everyone's";
  shell.demo.hidden = !state.backend.demo;
  shell.lockBtn.innerHTML = icon(state.addPrivate ? "lock" : "unlock");
  shell.lockBtn.classList.toggle("on", state.addPrivate);
  shell.lockBtn.setAttribute("aria-label", state.addPrivate ? "New entries are private (tap to share them)" : "New entries are shared (tap to make them private)");
  shell.lockBtn.setAttribute("aria-pressed", String(state.addPrivate));

  // Don't rebuild Settings while you're typing in it.
  const typingInContent = shell.content.contains(document.activeElement) && document.activeElement.matches("input, textarea, select");
  if (!(view === "settings" && typingInContent)) {
    shell.content.replaceChildren(view === "home" ? renderStart() : view === "settings" ? renderSettings() : renderList(view));
  }
  if (isList) shell.quickInput.placeholder = placeholderFor(view);

  saveCache();
  updateAppBadge();
}

// ─── Rendering: start screen ────────────────────────────────────────────────

function renderStart() {
  return h("div", { class: "list" }, renderTiles(), renderToday());
}

function renderToday() {
  const mine = (i) => !state.mineOnly || !i.assignee || i.assignee === me();
  const today = todayKey();
  const planned = state.items.filter((i) => !i.done && isPlannedToday(i) && mine(i)).sort(byPriority);
  const tomorrow = state.items.filter((i) => !i.done && isPlannedTomorrow(i) && mine(i)).sort(byPriority);
  const doneToday = state.items.filter((i) => i.done && i.planned_for && i.completed_at && dayKey(new Date(i.completed_at)) === today);
  const heading = (title, sub) => h("h3", {}, title, sub ? h("span", { class: "h3-sub" }, sub) : null);

  const frag = [h("section", { class: "group today" },
    heading("Today's To Do", new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(new Date())),
    planned.length
      ? h("ul", { class: "card" }, planned.map((i) => itemRow(i)))
      : h("div", { class: "card padded today-empty" },
        h("span", { class: "today-empty-icon", html: icon("sun", "icon") }),
        h("p", {}, doneToday.length ? "All done for today! 🎉" : "Nothing planned for today."),
        h("p", { class: "footnote" }, "Open any list and swipe an entry to the right to add it here.")))];
  if (doneToday.length) {
    frag.push(h("details", { class: "group done-group", open: state.showDone.today ? true : null, ontoggle: (e) => { state.showDone.today = e.currentTarget.open; } },
      h("summary", {}, `Done today (${doneToday.length})`),
      h("ul", { class: "card" }, doneToday.map((i) => itemRow(i)))));
  }
  if (tomorrow.length) {
    frag.push(h("section", { class: "group" }, heading("Tomorrow"), h("ul", { class: "card" }, tomorrow.map((i) => itemRow(i)))));
  }
  return frag;
}

function renderTiles() {
  return h("div", { class: "tiles" }, LISTS.map((list) => {
    const open = openItems(list).filter((i) => !state.mineOnly || !i.assignee || i.assignee === me());
    const urgent = open.filter(isUrgent).length;
    const overdue = open.filter((i) => isOverdue(i) && !isUrgent(i)).length;
    const detail = [urgent && `${urgent} urgent`, overdue && `${overdue} overdue`].filter(Boolean).join(" · ");
    const next = open.slice().sort(byPriority).slice(0, 2);
    return h("button", { class: `tile k-${list}`, onclick: () => go(list) },
      h("span", { class: "tile-head" },
        h("span", { class: "tile-icon", html: icon(KINDS[list].icon) }),
        h("span", { class: "tile-count" }, String(open.length))),
      h("span", { class: "tile-title" }, KINDS[list].title),
      h("span", { class: `tile-detail${urgent || overdue ? " danger" : ""}` },
        detail || (open.length ? `${open.length} open` : "All clear")),
      next.length ? h("span", { class: "tile-next" }, next.map((i) => h("span", {}, i.title))) : null);
  }));
}

// ─── Rendering: lists ───────────────────────────────────────────────────────

function placeholderFor(tab) {
  const value = tab === "shopping" ? state.storeFilter : state.category[tab];
  const text = !value ? KINDS[tab].prompt : tab === "shopping" ? `Add to the ${value} list…` : `Add to ${value}…`;
  return state.addPrivate ? `Private: ${text}` : text;
}

function filterBar(tab, filter) {
  if (!filter.options.length) return null;
  const chip = (label, value) => h("button", {
    class: `fchip${norm(value) === norm(filter.value) ? " on" : ""}`,
    "aria-pressed": norm(value) === norm(filter.value) ? "true" : "false",
    onclick: () => setFilter(tab, value),
  }, value && tab === "shopping" ? h("span", { html: icon("store", "icon tiny") }) : null, label);
  return h("div", { class: "filter-bar", role: "group", "aria-label": tab === "shopping" ? "Stores" : "Categories" },
    chip(tab === "shopping" ? "All stores" : "All", null),
    filter.options.map((o) => chip(o, o)));
}

function renderList(kind) {
  const items = visibleItems(kind);
  const filter = activeFilter(kind, items);
  const matches = (i) => !filter.value || norm(i[filter.field]) === norm(filter.value);
  const open = items.filter((i) => !i.done && matches(i));
  const done = items.filter((i) => i.done && matches(i))
    .sort((a, b) => new Date(b.completed_at ?? 0) - new Date(a.completed_at ?? 0));
  const groups = groupItems(kind, open);

  const frag = h("div", { class: "list" }, filterBar(kind, filter));

  if (!groups.length && !done.length) {
    const title = filter.value
      ? `Nothing left for ${filter.value}`
      : state.mineOnly && items.length === 0 && state.items.some((i) => i.kind === kind) ? "Nothing for you here" : KINDS[kind].emptyTitle;
    frag.append(h("div", { class: "empty" },
      h("div", { class: "empty-icon", html: icon(KINDS[kind].icon, "icon big") }),
      h("h2", {}, title),
      filter.value ? null : h("p", {}, KINDS[kind].emptyText)));
    return frag;
  }

  for (const group of groups) {
    frag.append(h("section", { class: "group" },
      h("h3", { class: group.title === "Urgent" || group.title === "Overdue" ? "danger" : "" },
        group.store ? h("span", { class: "h3-icon", html: icon("store", "icon tiny") }) : null,
        group.title),
      h("ul", { class: "card" }, group.items.map((i) => itemRow(i)))));
  }

  if (done.length) {
    const details = h("details", {
      class: "group done-group",
      open: state.showDone[kind] ? true : null,
      ontoggle: (e) => { state.showDone[kind] = e.currentTarget.open; },
    },
    h("summary", {}, `${kind === "shopping" ? "In the basket" : "Done"} (${done.length})`),
    h("ul", { class: "card" }, done.map((i) => itemRow(i))),
    h("button", {
      class: "text-btn danger",
      onclick: () => deleteItems(done.map((i) => i.id)),
    }, `Clear ${done.length} done`));
    frag.append(details);
  }
  return frag;
}

function itemRow(item) {
  const recurring = item.repeat !== "none";
  const checkClass = item.done ? "check done" : recurring ? "check recurring" : "check";
  const checkIcon = item.done ? icon("check") : recurring ? icon("routine") : "";

  const li = h("li", { class: `row k-${kindOf(item)}${item.done ? " is-done" : ""}` },
    h("span", { class: "swipe-hint", "aria-hidden": "true" },
      h("span", { html: icon("sun", "icon small") }), isPlannedToday(item) ? "Plan" : "Today"),
    h("button", {
      class: checkClass,
      "aria-label": recurring && !item.done ? "Mark done for now" : item.done ? "Mark not done" : "Mark done",
      onclick: (e) => complete(item, e.currentTarget),
      html: checkIcon,
    }),
    h("button", { class: "row-body", onclick: () => openEditor(item) },
      h("span", { class: "row-title" }, h("span", { class: "title-text" }, item.title)),
      metaLine(item)),
  );
  enableSwipe(li, item);
  return li;
}

function metaLine(item) {
  const chips = [];
  const chip = (iconName, text, cls = "") => h("span", { class: `chip ${cls}` }, h("span", { html: icon(iconName, "icon tiny") }), text);
  const priority = priorityOf(item);
  if (priority && !item.done) chips.push(chip("flag", `P${priority}`, `p${priority}`));
  if (item.due_at && !item.done) chips.push(chip("calendar", friendlyDue(item.due_at), isOverdue(item) ? "danger" : ""));
  if (item.repeat !== "none") chips.push(chip("repeat", REPEATS[item.repeat][1]));
  if (item.assignee) chips.push(chip("person", memberName(item.assignee), item.assignee === me() ? "accent" : ""));
  if (state.view === "shopping") {
    if (item.kind !== "shopping") chips.push(chip(KINDS[kindOf(item)].icon, KINDS[kindOf(item)].title, `k-${kindOf(item)} list-chip`));
  } else {
    if (item.category && !state.category[state.view]) chips.push(chip("tag", item.category));
    if (item.store) chips.push(chip("store", item.store));
  }
  if (item.private) chips.push(chip("lock", "Private"));
  if (!item.done && item.planned_for) {
    if (state.view !== "home" && isPlannedToday(item)) chips.push(chip("sun", "Today", "today"));
    else if (state.view !== "home" && isPlannedTomorrow(item)) chips.push(chip("sun", "Tomorrow"));
    else if (state.view === "home" && item.planned_for < todayKey()) {
      chips.push(chip("sun", `From ${weekdayFmt.format(fromDayKey(item.planned_for))}`));
    }
  }
  if (item.notes) chips.push(chip("note", "Note"));
  return chips.length ? h("span", { class: "meta" }, chips) : null;
}

// ─── Rendering: home tab ────────────────────────────────────────────────────

function renderSettings() {
  const meMember = state.members.find((m) => m.user_id === me());
  const alone = !partner();
  const inviteText = `Join our home on Hearth! Open ${location.origin}${location.pathname} on your iPhone, tap Share → Add to Home Screen, open it from there, create an account and enter the code ${state.household.join_code}`;

  const nameInput = h("input", {
    type: "text",
    value: meMember?.name ?? "",
    maxlength: "40",
    autocomplete: "given-name",
    onchange: async (e) => {
      const name = e.target.value.trim();
      if (!name || name === meMember?.name) return;
      try {
        await state.backend.renameMe(me(), name);
        state.members = state.members.map((m) => (m.user_id === me() ? { ...m, name } : m));
        toast("Name updated");
      } catch (err) {
        toast(err.message);
      }
    },
  });

  return h("div", { class: "list" },
    h("section", { class: "group" },
      h("h3", {}, "Household"),
      h("ul", { class: "card" },
        state.members.map((m) => h("li", { class: "row static" },
          h("span", { class: "avatar" }, (m.name || "?").slice(0, 1).toUpperCase()),
          h("span", { class: "row-title" }, m.user_id === me() ? `${m.name} (me)` : m.name))),
        alone && h("li", { class: "row static muted" }, "Waiting for your partner to join…")),
      h("div", { class: "invite card padded" },
        h("div", { class: "invite-label" }, "Invite code"),
        h("div", { class: "invite-code" }, state.household.join_code),
        h("p", { class: "footnote" }, "Your partner opens this website, adds it to their Home Screen, creates an account and enters this code."),
        h("button", {
          class: "btn",
          onclick: async () => {
            try {
              if (navigator.share) await navigator.share({ title: "Join our home on Hearth", text: inviteText });
              else {
                await navigator.clipboard.writeText(inviteText);
                toast("Invite copied, paste it in Messages");
              }
            } catch { /* share sheet dismissed */ }
          },
        }, h("span", { html: icon("share") }), "Send invite"))),

    h("section", { class: "group" },
      h("h3", {}, "Pings & notifications"),
      h("ul", { class: "card" },
        h("li", { class: "row static" },
          h("button", { class: "row-body", onclick: () => openPingSheet() },
            h("span", { class: "row-title accent-text" }, `Ping ${partnerName()}`),
            h("span", { class: "meta" }, "Send a quick notification")),
          h("span", { class: "chev", html: icon("chevron") })),
        pushRow(),
        h("li", { class: "row static" },
          h("label", { class: "toggle-row" },
            h("span", {}, `Ping ${partnerName()} when I add things`),
            h("input", {
              type: "checkbox",
              class: "switch",
              checked: settings.notifyOnAdd,
              onchange: (e) => { settings.notifyOnAdd = e.target.checked; },
            })))),
      h("p", { class: "footnote" }, "Assigning something to your partner pings them. Items with a due date send a reminder when they're due.")),

    h("section", { class: "group" },
      h("h3", {}, "You"),
      h("ul", { class: "card" },
        h("li", { class: "row static" }, h("label", { class: "field" }, h("span", {}, "Name"), nameInput)),
        h("li", { class: "row static muted" }, state.user.email ?? ""),
        h("li", { class: "row static" },
          h("button", { class: "text-btn danger", onclick: () => state.backend.signOut() }, "Sign out")))),

    h("p", { class: "footnote center" }, statusText()));
}

function pushRow() {
  const row = (text, action) => h("li", { class: "row static" },
    h("span", { class: "row-title" }, text), action ?? null);
  if (state.backend.demo) return row("Notifications start working once Supabase is connected");
  switch (state.push) {
    case "on":
      return row("Notifications are on ✓", h("button", { class: "text-btn", onclick: disablePush }, "Turn off"));
    case "denied":
      return row("Notifications are blocked. Turn them on in Settings → Notifications → Hearth.");
    case "needs-install":
      return row("To get notifications, add Hearth to your Home Screen: tap Share, then Add to Home Screen, and open it from there.");
    case "unsupported":
      return row("This browser can't receive notifications.");
    default:
      return row("Get pings and reminders on this phone", h("button", { class: "btn small", onclick: enablePush }, "Turn on"));
  }
}

function statusText() {
  if (state.backend.demo) return "Demo mode: everything is saved on this device only.";
  switch (state.live) {
    case "SUBSCRIBED": return "Live: changes appear instantly on both phones.";
    case "CHANNEL_ERROR":
    case "TIMED_OUT":
    case "CLOSED": return "Offline: changes will appear when you reconnect.";
    default: return "Connecting…";
  }
}

// ─── Sheets ─────────────────────────────────────────────────────────────────

function openSheet(title, body, { onSave, saveLabel = "Save" } = {}) {
  sheet.replaceChildren(
    h("div", { class: "sheet-head" },
      h("button", { class: "text-btn", onclick: closeSheet }, "Cancel"),
      h("h2", {}, title),
      onSave ? h("button", { class: "text-btn bold", onclick: onSave }, saveLabel) : h("span", { class: "head-spacer" })),
    h("div", { class: "sheet-body" }, body));
  if (!sheet.open) sheet.showModal();
}

function closeSheet() {
  sheet.close();
}

sheet.addEventListener("click", (e) => {
  if (e.target === sheet) closeSheet();
});

/** A text field with tappable suggestions underneath (things you've used before). */
function suggestField(label, value, suggestions, placeholder, maxlength) {
  const input = h("input", {
    type: "text",
    value: value ?? "",
    placeholder,
    maxlength: String(maxlength),
    autocomplete: "off",
    autocapitalize: "words",
    enterkeyhint: "done",
  });
  const chips = h("div", { class: "suggest" });
  const draw = () => {
    const typed = norm(input.value);
    const picked = suggestions.some((s) => norm(s) === typed); // already a known value: offer the others to switch
    const matches = suggestions.filter((s) => norm(s) !== typed && (!typed || picked || norm(s).includes(typed))).slice(0, 8);
    chips.replaceChildren(...matches.map((s) => h("button", {
      type: "button",
      class: "fchip small",
      onclick: () => { input.value = s; draw(); },
    }, s)));
    if (input.value) {
      chips.append(h("button", { type: "button", class: "fchip small clear", onclick: () => { input.value = ""; draw(); } }, "Clear"));
    }
    chips.hidden = !chips.childElementCount;
  };
  input.addEventListener("input", draw);
  draw();
  const row = h("li", { class: "row static stacked" }, h("label", { class: "field" }, h("span", {}, label), input), chips);
  return { input, row };
}

function openEditor(original) {
  const titleEl = h("textarea", { rows: "2", maxlength: "300", value: original.title, class: "title-input" });
  const notesEl = h("textarea", { rows: "3", maxlength: "4000", value: original.notes ?? "", placeholder: "Notes (size, brand, where it is…)" });
  const kindEl = h("select", { value: kindOf(original) },
    Object.entries(KINDS).map(([k, v]) => h("option", { value: k }, v.title)));
  const whoEl = h("select", { value: original.assignee ?? "" },
    h("option", { value: "" }, "Anyone"),
    state.members.map((m) => h("option", { value: m.user_id }, m.user_id === me() ? `${m.name} (me)` : m.name)));
  let priority = priorityOf(original);
  const segmented = h("div", { class: "segmented", role: "radiogroup", "aria-label": "Priority" });
  const drawPriority = () => segmented.replaceChildren(...[null, 1, 2, 3, 4, 5].map((value) => h("button", {
    type: "button",
    role: "radio",
    "aria-checked": String(priority === value),
    "aria-label": value ? `Priority ${value}${value === 1 ? " (highest)" : value === 5 ? " (lowest)" : ""}` : "No priority",
    class: `seg p${value ?? 0}${priority === value ? " on" : ""}`,
    onclick: () => { priority = value; drawPriority(); },
  }, value ?? "–")));
  drawPriority();
  // Today's To Do: none, today or tomorrow. Something planned for an earlier day counts as today.
  let plan = isPlannedToday(original) ? "today" : isPlannedTomorrow(original) ? "tomorrow" : "none";
  const planSeg = h("div", { class: "segmented", role: "radiogroup", "aria-label": "Today's To Do" });
  const drawPlan = () => planSeg.replaceChildren(...[["none", "Not planned"], ["today", "Today"], ["tomorrow", "Tomorrow"]].map(([value, label]) =>
    h("button", {
      type: "button",
      role: "radio",
      "aria-checked": String(plan === value),
      class: `seg wide-seg${plan === value ? " on" : ""}`,
      onclick: () => { plan = value; drawPlan(); },
    }, label)));
  drawPlan();
  const planRow = h("li", { class: "row static stacked" },
    h("span", { class: "label-with-icon" }, h("span", { html: icon("sun", "icon small") }), "Today's To Do"),
    planSeg);
  const hasDueEl = h("input", { type: "checkbox", class: "switch", checked: !!original.due_at });
  const dueEl = h("input", { type: "datetime-local", value: toLocalInput(original.due_at ?? tomorrowAt(9).toISOString()) });
  const repeatEl = h("select", { value: original.repeat },
    Object.entries(REPEATS).map(([k, [label]]) => h("option", { value: k }, label)));
  const categoryField = suggestField("Tag", original.category, distinct("category", [
    ...state.items.filter((i) => kindOf(i) === kindOf(original)),
    ...(kindOf(original) === "fix" ? DEFAULT_CATEGORIES : []).map((category) => ({ category })),
  ]), "None", 40);
  // Only the person who created an entry can make it private (or public again).
  const canSetPrivate = !original.created_by || original.created_by === me();
  const privateEl = h("input", { type: "checkbox", class: "switch", checked: !!original.private, disabled: !canSetPrivate });
  const privateRow = h("li", { class: "row static stacked" },
    h("label", { class: "toggle-row" },
      h("span", { class: "label-with-icon" }, h("span", { html: icon("lock", "icon small") }), "Private"),
      privateEl),
    h("span", { class: "hint" }, canSetPrivate
      ? `Only you can see private entries. ${partnerName()} won't see them or get reminders for them.`
      : `Only ${memberName(original.created_by)} can change this.`));
  const storeField = suggestField("Buy at", original.store, distinct("store"), "Store (optional)", 60);

  const priorityRow = h("li", { class: "row static stacked" },
    h("div", { class: "toggle-row" }, h("span", {}, "Priority"), h("span", { class: "hint" }, "1 is highest")),
    segmented);
  const dueRow = h("li", { class: "row static" }, h("label", { class: "field" }, h("span", {}, "When"), dueEl));
  const whoRow = h("li", { class: "row static" }, h("label", { class: "field" }, h("span", {}, "Who"), whoEl));
  const pingRow = h("li", { class: "row static" },
    h("button", { class: "text-btn", onclick: () => openPingSheet(original) }, `Ping ${partnerName()} about this`));
  const sync = () => {
    dueRow.hidden = !hasDueEl.checked;
    whoRow.hidden = privateEl.checked; // a private entry can't be handed to someone who can't see it
    pingRow.hidden = privateEl.checked;
  };
  kindEl.addEventListener("change", sync);
  hasDueEl.addEventListener("change", sync);
  privateEl.addEventListener("change", sync);
  sync();

  const save = () => {
    const title = titleEl.value.trim();
    if (!title) return toast("Give it a title");
    const updated = {
      ...original,
      title,
      notes: notesEl.value.trim(),
      kind: kindEl.value,
      private: privateEl.checked,
      assignee: privateEl.checked ? null : whoEl.value || null,
      priority,
      urgent: priority === 1,
      due_at: hasDueEl.checked && dueEl.value ? new Date(dueEl.value).toISOString() : null,
      repeat: repeatEl.value,
      category: clean(categoryField.input.value) || null,
      planned_for: plan === "today"
        ? (isPlannedToday(original) ? original.planned_for : todayKey())
        : plan === "tomorrow" ? tomorrowKey() : null,
      store: clean(storeField.input.value) || null,
    };
    closeSheet();
    saveItem(updated);
    if (!updated.private && updated.assignee && updated.assignee !== original.assignee && updated.assignee !== me()) {
      state.backend.sendPing(state.household.id, `Over to you: ${updated.title}`, updated.id).catch(() => {});
    }
  };

  const extra = [];
  if (original.completed_at && original.last_done_by) {
    extra.push(h("p", { class: "footnote" }, `Last done ${longFmt.format(new Date(original.completed_at))} by ${memberName(original.last_done_by)}`));
  }
  if (original.created_by) {
    extra.push(h("p", { class: "footnote" }, `Added ${shortDateFmt.format(new Date(original.created_at))} by ${memberName(original.created_by)}`));
  }

  openSheet("Details", h("div", { class: "form" },
    h("ul", { class: "card" },
      h("li", { class: "row static" }, titleEl),
      h("li", { class: "row static" }, notesEl)),
    h("ul", { class: "card" }, categoryField.row, storeField.row),
    h("ul", { class: "card" },
      h("li", { class: "row static" }, h("label", { class: "field" }, h("span", {}, "List"), kindEl)),
      whoRow,
      priorityRow),
    h("ul", { class: "card" }, privateRow),
    h("ul", { class: "card" }, planRow),
    h("ul", { class: "card" },
      h("li", { class: "row static" }, h("label", { class: "toggle-row" }, h("span", {}, "Due date"), hasDueEl)),
      dueRow,
      h("li", { class: "row static" }, h("label", { class: "field" }, h("span", {}, "Repeats"), repeatEl))),
    h("ul", { class: "card" },
      pingRow,
      h("li", { class: "row static" },
        h("button", {
          class: "text-btn danger",
          onclick: () => {
            if (confirm(`Delete “${original.title}”?`)) {
              closeSheet();
              deleteItems([original.id]);
            }
          },
        }, "Delete"))),
    extra), { onSave: save });
}

function openPingSheet(item = null) {
  const messageEl = h("textarea", { rows: "3", maxlength: "500", placeholder: "Write a message…" });
  const quick = item
    ? [`Can you take care of “${item.title}”?`, `Done: ${item.title} ✅`, `Don't forget: ${item.title}`]
    : QUICK_PINGS;

  let sending = false;
  const send = async (text) => {
    if (sending || !text.trim()) return;
    sending = true;
    try {
      await sendPing(text, item?.id ?? null);
      closeSheet();
    } catch (e) {
      toast(e.message, 5000);
    }
    sending = false;
  };

  openSheet(`Ping ${partnerName()}`, h("div", { class: "form" },
    h("ul", { class: "card" },
      h("li", { class: "row static" }, messageEl),
      h("li", { class: "row static" },
        h("button", { class: "btn wide", onclick: () => send(messageEl.value) }, h("span", { html: icon("bell") }), `Send to ${partnerName()}`))),
    h("h3", { class: "sheet-sub" }, "Quick pings"),
    h("ul", { class: "card" },
      quick.map((text) => h("li", { class: "row static" },
        h("button", { class: "text-btn left", onclick: () => send(text) }, text))))));
  if (!item) setTimeout(() => messageEl.focus(), 50);
}

// ─── Rendering: sign in & setup ─────────────────────────────────────────────

function screen(...children) {
  shell = null;
  app.replaceChildren(h("div", { class: "center-screen" },
    h("img", { src: "icons/icon-192.png", alt: "", class: "logo" }),
    children));
}

function renderLoading() {
  screen(h("p", { class: "muted" }, "Loading…"));
}

function renderMessage(title, text, buttonLabel, onClick) {
  screen(h("h1", {}, title), h("p", { class: "muted" }, text), h("button", { class: "btn", onclick: onClick }, buttonLabel));
}

function renderAuth(mode = "signin") {
  const signingUp = mode === "signup";
  const email = h("input", { type: "email", placeholder: "Email", autocomplete: "email", required: true });
  const password = h("input", {
    type: "password",
    placeholder: signingUp ? "Choose a password (8+ characters)" : "Password",
    autocomplete: signingUp ? "new-password" : "current-password",
    minlength: "8",
    required: true,
  });
  const error = h("p", { class: "error", role: "alert" });
  const submit = h("button", { class: "btn wide", type: "submit" }, signingUp ? "Create account" : "Sign in");

  const form = h("form", {
    class: "auth-form",
    onsubmit: async (e) => {
      e.preventDefault();
      error.textContent = "";
      submit.disabled = true;
      try {
        if (signingUp) {
          const { needsConfirmation } = await state.backend.signUp(email.value.trim(), password.value);
          if (needsConfirmation) {
            renderMessage("Check your email", "Tap the confirmation link we sent you, then come back here and sign in.", "Sign in", () => renderAuth("signin"));
            return;
          }
        }
        await state.backend.signIn(email.value.trim(), password.value);
        const user = await state.backend.currentUser();
        if (user?.id !== state.user?.id) {
          state.user = user;
          await afterAuth();
        }
      } catch (err) {
        error.textContent = err.message;
      } finally {
        submit.disabled = false;
      }
    },
  }, email, password, submit, error);

  screen(
    h("h1", {}, "Hearth"),
    h("p", { class: "muted" }, "Shared lists for your home: fixes, plans, the girls and shopping."),
    form,
    h("button", { class: "text-btn", onclick: () => renderAuth(signingUp ? "signin" : "signup") },
      signingUp ? "Already have an account? Sign in" : "New here? Create an account"),
    isIOS() && !isStandalone()
      ? h("p", { class: "footnote tip" }, "Tip: first add Hearth to your Home Screen (tap Share, then Add to Home Screen) and sign in from there. The Home Screen app keeps its own login and is the only place notifications work.")
      : null);
}

function renderOnboarding() {
  const name = h("input", { type: "text", placeholder: "Your first name", autocomplete: "given-name", maxlength: "40" });
  const code = h("input", { type: "text", placeholder: "Invite code", autocapitalize: "characters", maxlength: "6", class: "code-input" });
  const error = h("p", { class: "error", role: "alert" });

  const run = async (action) => {
    error.textContent = "";
    if (!name.value.trim()) {
      error.textContent = "Enter your name first";
      name.focus();
      return;
    }
    try {
      await action();
      await afterAuth();
    } catch (e) {
      error.textContent = e.message;
    }
  };

  screen(
    h("h1", {}, "Welcome!"),
    h("p", { class: "muted" }, "What should your partner see you as?"),
    h("div", { class: "auth-form" }, name),
    h("div", { class: "choice card padded" },
      h("h2", {}, "Starting fresh?"),
      h("p", { class: "muted" }, "Create your household, then invite your partner with a code."),
      h("button", { class: "btn wide", onclick: () => run(() => state.backend.createHousehold(name.value.trim())) }, "Create our household")),
    h("div", { class: "choice card padded" },
      h("h2", {}, "Got an invite code?"),
      code,
      h("button", { class: "btn wide secondary", onclick: () => run(() => state.backend.joinHousehold(code.value.trim(), name.value.trim())) }, "Join household")),
    error,
    h("button", { class: "text-btn", onclick: () => state.backend.signOut() }, "Sign out"));
}

// ─── Start ──────────────────────────────────────────────────────────────────

async function boot() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Service worker failed", e));
  }
  try {
    state.backend = await createBackend(config);
  } catch {
    renderMessage("Can't reach Hearth", "Check your internet connection and try again.", "Try again", () => location.reload());
    return;
  }
  state.user = await state.backend.currentUser();
  state.backend.onAuthChange((user) => {
    if (user?.id === state.user?.id) return;
    state.user = user;
    afterAuth();
  });
  await afterAuth();
}

boot();
