require('dotenv').config();
const { ensureInitialized, isDbConfigured } = require('../api/_lib/db');

async function main() {
  if (!isDbConfigured()) {
    console.error('Missing TIDB_HOST, TIDB_USER, or TIDB_PASSWORD in .env');
    process.exit(1);
  }
  await ensureInitialized();
  console.log('TiDB Cloud schema verified and MeatHub Enterprise data seeded successfully.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
