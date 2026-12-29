/**
 * tests/helpers/fakeFirestore.js
 * A small in-memory stand-in for Firestore — just the surface this API uses:
 * collection/doc/get/set/update/delete/add, where/orderBy/limit, batch, runTransaction,
 * and the FieldValue sentinels (serverTimestamp, increment, arrayUnion, arrayRemove, delete).
 */
const clone = (v) => (v === undefined ? v : structuredCloneSafe(v));
function structuredCloneSafe(v) {
  if (v === null || typeof v !== 'object') return v;
  if (typeof v.toMillis === 'function') return v; // fake Timestamp is immutable
  if (v instanceof Date) return new Date(v.getTime()); // real Firestore stores Dates as Timestamps
  if (Array.isArray(v)) return v.map(structuredCloneSafe);
  const out = {};
  for (const [k, val] of Object.entries(v)) out[k] = structuredCloneSafe(val);
  return out;
}

class FakeTimestamp {
  constructor(ms = Date.now()) { this._ms = ms; }
  toMillis() { return this._ms; }
  toDate() { return new Date(this._ms); }
}

// Firestore compares array elements by deep equality, not identity.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const SENTINEL = Symbol('fieldValue');
const FieldValue = {
  serverTimestamp: () => ({ [SENTINEL]: 'ts' }),
  increment: (n) => ({ [SENTINEL]: 'inc', n }),
  arrayUnion: (...items) => ({ [SENTINEL]: 'union', items }),
  arrayRemove: (...items) => ({ [SENTINEL]: 'remove', items }),
  delete: () => ({ [SENTINEL]: 'del' }),
};
const isSentinel = (v) => v && typeof v === 'object' && SENTINEL in v;

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const setPath = (obj, path, value) => {
  const keys = path.split('.');
  let o = obj;
  keys.slice(0, -1).forEach((k) => { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; });
  o[keys[keys.length - 1]] = value;
};
const delPath = (obj, path) => {
  const keys = path.split('.');
  let o = obj;
  for (const k of keys.slice(0, -1)) { o = o?.[k]; if (!o) return; }
  delete o[keys[keys.length - 1]];
};

/** Resolve a value against the current one (applies FieldValue sentinels). */
const resolve = (current, v) => {
  if (!isSentinel(v)) return clone(v);
  switch (v[SENTINEL]) {
    case 'ts': return new FakeTimestamp();
    case 'inc': return (Number(current) || 0) + v.n;
    case 'union': return [...(Array.isArray(current) ? current : []), ...v.items.filter((i) => !(current || []).some((c) => same(c, i)))];
    case 'remove': return (Array.isArray(current) ? current : []).filter((i) => !v.items.some((r) => same(r, i)));
    default: return undefined;
  }
};

const applyData = (target, data, { dotted }) => {
  for (const [k, v] of Object.entries(data)) {
    if (isSentinel(v) && v[SENTINEL] === 'del') { delPath(target, k); continue; }
    if (dotted) setPath(target, k, resolve(getPath(target, k), v));
    else if (v && typeof v === 'object' && !Array.isArray(v) && !isSentinel(v) && typeof v.toMillis !== 'function') {
      target[k] = {}; applyData(target[k], v, { dotted: false });
    } else target[k] = resolve(target[k], v);
  }
  return target;
};

const cmp = (a, b) => {
  const av = a?.toMillis ? a.toMillis() : a;
  const bv = b?.toMillis ? b.toMillis() : b;
  return av < bv ? -1 : av > bv ? 1 : 0;
};

const OPS = {
  '==': (a, b) => a === b,
  '!=': (a, b) => a !== b,
  '<': (a, b) => cmp(a, b) < 0,
  '<=': (a, b) => cmp(a, b) <= 0,
  '>': (a, b) => cmp(a, b) > 0,
  '>=': (a, b) => cmp(a, b) >= 0,
  in: (a, b) => b.includes(a),
  'array-contains': (a, b) => Array.isArray(a) && a.includes(b),
};

function createFakeFirestore() {
  let txQueue = Promise.resolve();
  const store = new Map(); // collection -> Map(id -> data)
  const col = (name) => { if (!store.has(name)) store.set(name, new Map()); return store.get(name); };

  const snapshot = (name, id) => {
    const data = col(name).get(id);
    return {
      id, exists: data !== undefined, ref: docRef(name, id),
      data: () => (data === undefined ? undefined : clone(data)),
      get: (f) => getPath(data, f),
    };
  };

  const docRef = (name, id) => ({
    id, path: `${name}/${id}`,
    get: async () => snapshot(name, id),
    set: async (data, opts = {}) => {
      if (opts.merge) col(name).set(id, applyData(clone(col(name).get(id) || {}), data, { dotted: false }));
      else col(name).set(id, applyData({}, data, { dotted: false }));
    },
    update: async (data) => {
      if (!col(name).has(id)) { const e = new Error(`No document to update: ${name}/${id}`); e.code = 5; throw e; }
      col(name).set(id, applyData(clone(col(name).get(id)), data, { dotted: true }));
    },
    delete: async () => { col(name).delete(id); },
  });

  const query = (name, filters = [], orders = [], max = Infinity) => ({
    where: (f, op, v) => query(name, [...filters, [f, op, v]], orders, max),
    orderBy: (f, dir = 'asc') => query(name, filters, [...orders, [f, dir]], max),
    limit: (n) => query(name, filters, orders, n),
    get: async () => {
      let rows = [...col(name).entries()].filter(([, d]) =>
        filters.every(([f, op, v]) => OPS[op](getPath(d, f), v)));
      for (const [f, dir] of [...orders].reverse())
        rows.sort(([, a], [, b]) => (dir === 'desc' ? -1 : 1) * cmp(getPath(a, f), getPath(b, f)));
      rows = rows.slice(0, max);
      const docs = rows.map(([id]) => snapshot(name, id));
      return { docs, empty: docs.length === 0, size: docs.length, forEach: (fn) => docs.forEach(fn) };
    },
  });

  let autoId = 0;
  const db = {
    collection: (name) => ({
      ...query(name),
      doc: (id = `auto-${++autoId}`) => docRef(name, id),
      add: async (data) => { const id = `auto-${++autoId}`; await docRef(name, id).set(data); return docRef(name, id); },
    }),
    batch: () => {
      const ops = [];
      return {
        set: (ref, data, o) => { ops.push(() => ref.set(data, o)); },
        update: (ref, data) => { ops.push(() => ref.update(data)); },
        delete: (ref) => { ops.push(() => ref.delete()); },
        commit: async () => { for (const op of ops) await op(); },
      };
    },
    // Firestore transactions are serializable; model that with a queue so concurrent
    // callers cannot both read the same stale value (this is what makes oversell tests meaningful).
    runTransaction: (fn) => {
      const run = async () => {
      const ops = [];
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data, o) => { ops.push(() => ref.set(data, o)); },
        update: (ref, data) => { ops.push(() => ref.update(data)); },
        delete: (ref) => { ops.push(() => ref.delete()); },
      };
      const out = await fn(tx);
      for (const op of ops) await op();
      return out;
      };
      const next = txQueue.then(run, run);
      txQueue = next.catch(() => {});
      return next;
    },
  };

  return {
    db, FieldValue, Timestamp: FakeTimestamp, storage: { bucket: () => ({}) }, admin: {},
    /** test helpers */
    seed: (name, id, data) => { col(name).set(id, applyData({}, data, { dotted: false })); },
    dump: (name) => Object.fromEntries(col(name)),
    reset: () => store.clear(),
  };
}

module.exports = { createFakeFirestore };
