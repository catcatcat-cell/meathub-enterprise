require('dotenv').config();
const express = require('express');
const path = require('path');
const apiRouter = require('./api/index');

const app = express();
app.use(apiRouter);

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.get('*', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

const PORT = Number(process.env.PORT || 3000);
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`MeatHub Enterprise running at http://localhost:${PORT}`);
  });
}

module.exports = app;
