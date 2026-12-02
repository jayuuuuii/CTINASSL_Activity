/**
 * Copies the JSON files in data/ into MongoDB (database from MONGODB_URI).
 * Existing documents in those collections are replaced.
 * Usage: npm run import-json   (add --yes to skip the confirmation prompt)
 */
import '../utils/loadEnv.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { COLLECTIONS, dataDir } from '../utils/fileStore.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set. Add it to server/.env, e.g. MONGODB_URI=mongodb://127.0.0.1:27017/shelfwork');
  process.exit(1);
}

if (!process.argv.includes('--yes')) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`This replaces the collections in ${uri} with the JSON files from ${dataDir()}. Continue? (y/N) `);
  rl.close();
  if (answer.trim().toLowerCase() !== 'y') {
    console.log('Cancelled. Nothing was changed.');
    process.exit(0);
  }
}

const { connectMongo, replaceMongoCollection, disconnectMongo } = await import('../utils/mongoStore.js');
try {
  await connectMongo(uri);
  for (const name of COLLECTIONS) {
    let rows = [];
    try {
      rows = JSON.parse(await fs.readFile(path.join(dataDir(), `${name}.json`), 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') throw new Error(`${name}.json could not be read: ${err.message}`);
    }
    await replaceMongoCollection(name, rows);
    console.log(`  ${name.padEnd(13)} ${rows.length} documents`);
  }
  console.log('Import finished. Refresh MongoDB Compass to see the data.');
} catch (err) {
  console.error('Import failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectMongo();
}
