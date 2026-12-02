/**
 * Storage switch. When MONGODB_URI is set (in .env), all data lives in MongoDB.
 * Without it, the app falls back to the JSON files in data/ (the automated tests
 * use this mode, so they don't need a database).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as json from './jsonStore.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export const COLLECTIONS = json.COLLECTIONS;

/** Folder for the JSON files, the auth secret and imports. */
export const dataDir = () => process.env.DATA_DIR || path.join(here, '..', 'data');

export const usingMongo = () => Boolean(process.env.MONGODB_URI);

let mongo = null; // loaded only when needed, so JSON mode works without mongoose
async function mongoStore() {
  if (!mongo) mongo = await import('./mongoStore.js');
  return mongo;
}

/* One read-modify-write at a time, in both modes. */
let queue = Promise.resolve();
export function withLock(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

export async function initStorage() {
  if (!usingMongo()) return json.initJsonStorage();
  const m = await mongoStore();
  await m.connectMongo(process.env.MONGODB_URI);
}

export async function readCollection(name) {
  if (!usingMongo()) return json.readJsonCollection(name);
  return (await mongoStore()).readMongoCollection(name);
}

export async function writeCollections(updates) {
  if (!usingMongo()) return json.writeJsonCollections(updates);
  return (await mongoStore()).writeMongoCollections(updates);
}

export async function closeStorage() {
  if (usingMongo() && mongo) await mongo.disconnectMongo();
}
