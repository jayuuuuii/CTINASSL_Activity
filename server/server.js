import './utils/loadEnv.js'; // must come first: reads server/.env
import { createApp } from './app.js';
import { initStorage, usingMongo } from './utils/fileStore.js';
import { ensureAdminAccount } from './services/authService.js';

const PORT = Number(process.env.PORT) || 3001;

try {
  await initStorage(); // connects to MongoDB, or prepares the JSON files
  console.log(usingMongo() ? `Storage: MongoDB (${process.env.MONGODB_URI})` : 'Storage: JSON files in data/ (set MONGODB_URI in .env to use MongoDB)');
  if (!(await ensureAdminAccount()))
    console.warn('No admin account exists. Run "npm run reset-data" for sample data, or set ADMIN_EMAIL and ADMIN_PASSWORD and restart.');
} catch (err) {
  console.error('Could not start storage:', err.message);
  process.exit(1);
}

createApp().listen(PORT, () => {
  console.log(`Shelfwork API running at http://localhost:${PORT}/api/health`);
});
