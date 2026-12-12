const express = require('express');

const app = express();
app.use(express.json({ limit: '4mb' }));

const routes = {
  '/api/health': require('./_routes/health'),
  '/api/auth/login': require('./_routes/auth/login'),
  '/api/auth/register': require('./_routes/auth/register'),
  '/api/auth/logout': require('./_routes/auth/logout'),
  '/api/bootstrap': require('./_routes/bootstrap'),
  '/api/products': require('./_routes/products'),
  '/api/categories': require('./_routes/categories'),
  '/api/customers': require('./_routes/customers'),
  '/api/staff': require('./_routes/staff'),
  '/api/orders': require('./_routes/orders'),
  '/api/transactions': require('./_routes/transactions'),
  '/api/inventory': require('./_routes/inventory'),
  '/api/settings': require('./_routes/settings'),
  '/api/psgc': require('./_routes/psgc')
};

for (const [routePath, handler] of Object.entries(routes)) {
  app.all(routePath, (req, res) => handler(req, res));
}

app.use('/api/integration/v1', require('./_routes/integration'));
app.all('/api/integration/clients', require('./_routes/integration-admin'));

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.originalUrl}` });
});

module.exports = app;
