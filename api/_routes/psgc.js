const { getRegions, getProvinces, getCities, getBarangays } = require('../_lib/psgc');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const level = String(req.query?.level || 'regions').trim().toLowerCase();
  const regionCode = String(req.query?.regionCode || '').trim();
  const provinceCode = String(req.query?.provinceCode || '').trim();
  const cityCode = String(req.query?.cityCode || '').trim();

  try {
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=43200');
    if (level === 'regions') {
      const regions = await getRegions();
      return res.status(200).json({ items: regions });
    }
    if (level === 'provinces') {
      if (!regionCode) return res.status(400).json({ error: 'regionCode is required.' });
      const provinces = await getProvinces(regionCode);
      return res.status(200).json({ items: provinces });
    }
    if (level === 'cities') {
      if (!provinceCode) return res.status(400).json({ error: 'provinceCode is required.' });
      const cities = await getCities(provinceCode, regionCode);
      return res.status(200).json({ items: cities });
    }
    if (level === 'barangays') {
      if (!cityCode) return res.status(400).json({ error: 'cityCode is required.' });
      const barangays = await getBarangays(cityCode);
      return res.status(200).json({ items: barangays });
    }
    return res.status(400).json({ error: 'Unsupported PSGC level.' });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Could not retrieve Philippine PSGC location data.' });
  }
};
