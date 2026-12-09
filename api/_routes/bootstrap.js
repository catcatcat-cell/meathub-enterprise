const { requireRole } = require('../_lib/auth');
const { getBootstrapData } = require('../_lib/db');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const user = requireRole(req, res, ['Admin', 'Manager', 'Staff', 'Customer']);
  if (!user) return;
  try {
    const data = await getBootstrapData(user);
    return res.status(200).json({ user, data });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to load workspace data.' });
  }
};
