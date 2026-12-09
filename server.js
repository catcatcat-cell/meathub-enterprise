require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({ limit: '4mb' }));

// Mount Vercel serverless API handlers under /api/*
const routes = {
  '/api/health': require('./api/health'),
  '/api/auth/login': require('./api/auth/login'),
  '/api/auth/register': require('./api/auth/register'),
  '/api/auth/logout': require('./api/auth/logout'),
  '/api/bootstrap': require('./api/bootstrap'),
  '/api/products': require('./api/products'),
  '/api/categories': require('./api/categories'),
  '/api/customers': require('./api/customers'),
  '/api/staff': require('./api/staff'),
  '/api/orders': require('./api/orders'),
  '/api/transactions': require('./api/transactions'),
  '/api/inventory': require('./api/inventory'),
  '/api/settings': require('./api/settings')
};

for (const [routePath, handler] of Object.entries(routes)) {
  app.all(routePath, (req, res) => handler(req, res));
}

// Serve static frontend from public/
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`MeatHub Enterprise running at http://localhost:${PORT}`);
});
