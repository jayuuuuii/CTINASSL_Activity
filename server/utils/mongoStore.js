/**
 * MongoDB storage. Same interface as the JSON store, so services don't change:
 * readCollection(name) returns plain objects; writeCollections({ name: list })
 * saves the new list. Only changed documents are written.
 */
import mongoose from 'mongoose';
import { models, KEYS } from '../models/index.js';
import { storageError } from './errors.js';

/** e.g. products -> productId, carts -> userId (one cart per customer). */
export const keyOf = (name) => KEYS[name];

const clean = ({ _id, ...doc }) => doc;

export async function connectMongo(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    await Promise.all(Object.values(models).map((m) => m.init())); // builds unique indexes
  } catch (err) {
    throw storageError(`Could not connect to MongoDB at ${uri}. Is the MongoDB service running?`, err);
  }
}

export const disconnectMongo = () => mongoose.disconnect();

export async function readMongoCollection(name) {
  try {
    const docs = await models[name].find({}).sort({ _id: 1 }).lean();
    return docs.map(clean);
  } catch (err) {
    throw storageError(`Could not read ${name} from MongoDB.`, err);
  }
}

/** Builds the inserts/updates/deletes that turn `before` into `after`. */
function diff(name, before, after) {
  const key = keyOf(name);
  const old = new Map(before.map((d) => [d[key], d]));
  const ops = [];
  const kept = new Set();
  for (const doc of after) {
    kept.add(doc[key]);
    const prev = old.get(doc[key]);
    if (!prev || JSON.stringify(prev) !== JSON.stringify(doc)) {
      ops.push({ replaceOne: { filter: { [key]: doc[key] }, replacement: doc, upsert: true } });
    }
  }
  for (const k of old.keys()) if (!kept.has(k)) ops.push({ deleteOne: { filter: { [key]: k } } });
  return ops;
}

/**
 * Saves several collections. A plain local MongoDB has no multi-document
 * transactions, so each collection is snapshotted first; if a later write fails,
 * collections already written are put back, so an order and its stock change
 * are never half-saved.
 */
export async function writeMongoCollections(updates) {
  const names = Object.keys(updates);
  const snapshots = {};
  for (const name of names) snapshots[name] = await readMongoCollection(name);

  const done = [];
  try {
    for (const name of names) {
      const ops = diff(name, snapshots[name], updates[name]);
      if (ops.length) await models[name].bulkWrite(ops, { ordered: true });
      done.push(name);
    }
  } catch (err) {
    for (const name of [...done, names[done.length]]) {
      try {
        const current = await readMongoCollection(name);
        const ops = diff(name, current, snapshots[name]);
        if (ops.length) await models[name].bulkWrite(ops, { ordered: true });
      } catch { /* best effort */ }
    }
    if (err.code === 11000) throw storageError('That record already exists (duplicate value).', err);
    throw storageError('Could not save your changes. Nothing was modified.', err);
  }
}

/** Replaces a whole collection (used by the import and reset scripts). */
export async function replaceMongoCollection(name, docs) {
  await models[name].deleteMany({});
  if (docs.length) await models[name].insertMany(docs, { ordered: true });
}
