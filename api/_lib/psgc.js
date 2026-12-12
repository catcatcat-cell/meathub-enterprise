const PRIMARY_BASE = 'https://psgc.gitlab.io/api';
const FALLBACK_BASE = 'https://psgc.cloud/api/v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

const cache = new Map();

function sanitizeCode(code) {
  const cleaned = String(code || '').trim();
  if (!/^[a-zA-Z0-9_-]{2,32}$/.test(cleaned)) return '';
  return cleaned;
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'MeatHub-Enterprise/1.0' },
      signal: controller.signal
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    const json = await res.json();
    if (!Array.isArray(json)) {
      if (json && Array.isArray(json.data)) return json.data;
      throw new Error(`Unexpected PSGC payload from ${url}`);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

async function getCachedPsgcList(cacheKey, primaryPath, fallbackPath) {
  const existing = cache.get(cacheKey);
  if (existing && existing.expiresAt > Date.now()) {
    return existing.data;
  }

  let data;
  try {
    data = await fetchJsonWithTimeout(`${PRIMARY_BASE}${primaryPath}`);
  } catch (primaryErr) {
    try {
      data = await fetchJsonWithTimeout(`${FALLBACK_BASE}${fallbackPath || primaryPath.replace(/\.json$/, '')}`);
    } catch (fallbackErr) {
      if (existing) return existing.data;
      throw new Error(`Unable to load Philippine PSGC dataset (${primaryErr.message})`);
    }
  }

  cache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
}

function normalizeRegionLabel(r) {
  const name = String(r.name || '').trim();
  const regionName = String(r.regionName || r.region_name || '').trim();
  if (regionName && regionName.toLowerCase() !== name.toLowerCase()) {
    return `${regionName} — ${name}`;
  }
  return name || regionName;
}

function byNameAsc(a, b) {
  return String(a.name || '').localeCompare(String(b.name || ''), 'en', { numeric: true, sensitivity: 'base' });
}

function dedupeByCode(items) {
  const map = new Map();
  for (const item of items) {
    if (item && item.code && !map.has(item.code)) {
      map.set(item.code, item);
    }
  }
  return Array.from(map.values());
}

async function getRegions() {
  const rows = await getCachedPsgcList('regions', '/regions.json', '/regions');
  return rows
    .map((r) => ({
      code: String(r.code),
      name: normalizeRegionLabel(r),
      shortName: String(r.regionName || r.name || ''),
      rawName: String(r.name || '')
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

async function getRegionCitiesRaw(regionCode) {
  const cleanRegion = sanitizeCode(regionCode);
  if (!cleanRegion) return [];
  return getCachedPsgcList(
    `reg-cities:${cleanRegion}`,
    `/regions/${cleanRegion}/cities-municipalities.json`,
    `/regions/${cleanRegion}/cities-municipalities`
  );
}

async function getProvinces(regionCode) {
  const cleanRegion = sanitizeCode(regionCode);
  if (!cleanRegion) return [];

  const provRows = await getCachedPsgcList(
    `provinces:${cleanRegion}`,
    `/regions/${cleanRegion}/provinces.json`,
    `/regions/${cleanRegion}/provinces`
  );

  const normalized = provRows
    .map((p) => ({
      code: String(p.code),
      name: String(p.name || '').trim(),
      regionCode: cleanRegion
    }))
    .sort(byNameAsc);

  // NCR (130000000) and any province-less region expose Metro Manila / region cities directly
  if (normalized.length === 0) {
    const directCities = await getRegionCitiesRaw(cleanRegion);
    if (directCities.length > 0) {
      return [
        {
          code: `REGION-${cleanRegion}`,
          name: cleanRegion.startsWith('13') ? 'Metro Manila' : 'Independent Cities / Districts',
          regionCode: cleanRegion,
          isRegionContainer: true
        }
      ];
    }
    return [];
  }

  // Detect any independent/HUC city in the region whose 4-digit province prefix has no matching province in this region
  try {
    const regCities = await getRegionCitiesRaw(cleanRegion);
    const provPrefixes = new Set(normalized.map((p) => p.code.slice(0, 4)));
    const hasOrphanCity = regCities.some((c) => {
      const hasExplicitProv = c.provinceCode && c.provinceCode !== 'false';
      if (hasExplicitProv && normalized.some((p) => String(p.code) === String(c.provinceCode))) return false;
      return !provPrefixes.has(String(c.code || '').slice(0, 4));
    });
    if (hasOrphanCity) {
      normalized.push({
        code: `INDEP-${cleanRegion}`,
        name: 'Independent / Special Cities',
        regionCode: cleanRegion,
        isOrphanBucket: true
      });
    }
  } catch {
    // Non-fatal if region city check fails
  }

  return normalized;
}

async function getCities(provinceCode, regionCode = '') {
  const cleanProv = sanitizeCode(provinceCode);
  const cleanRegion = sanitizeCode(regionCode);
  if (!cleanProv) return [];

  // NCR / province-less region container
  if (cleanProv.startsWith('REGION-')) {
    const targetRegion = sanitizeCode(cleanProv.slice(7)) || cleanRegion;
    const rows = await getRegionCitiesRaw(targetRegion);
    return dedupeByCode(
      rows.map((c) => ({
        code: String(c.code),
        name: String(c.name || '').trim(),
        isCity: Boolean(c.isCity || String(c.name || '').startsWith('City of')),
        provinceCode: cleanProv,
        regionCode: targetRegion
      }))
    ).sort(byNameAsc);
  }

  // Independent cities bucket where prefix doesn't match any province in region
  if (cleanProv.startsWith('INDEP-')) {
    const targetRegion = sanitizeCode(cleanProv.slice(6)) || cleanRegion;
    const [provRows, regCities] = await Promise.all([
      getCachedPsgcList(`provinces:${targetRegion}`, `/regions/${targetRegion}/provinces.json`, `/regions/${targetRegion}/provinces`),
      getRegionCitiesRaw(targetRegion)
    ]);
    const provCodes = new Set(provRows.map((p) => String(p.code)));
    const provPrefixes = new Set(provRows.map((p) => String(p.code).slice(0, 4)));
    const orphans = regCities.filter((c) => {
      const explicit = c.provinceCode && c.provinceCode !== 'false' ? String(c.provinceCode) : '';
      if (explicit && provCodes.has(explicit)) return false;
      return !provPrefixes.has(String(c.code || '').slice(0, 4));
    });
    return dedupeByCode(
      orphans.map((c) => ({
        code: String(c.code),
        name: String(c.name || '').trim(),
        isCity: Boolean(c.isCity),
        provinceCode: cleanProv,
        regionCode: targetRegion
      }))
    ).sort(byNameAsc);
  }

  // Normal province: fetch province's component cities/municipalities PLUS any HUCs sharing the province prefix (e.g. Bacolod, Cebu, Davao, Baguio)
  const provCities = await getCachedPsgcList(
    `prov-cities:${cleanProv}`,
    `/provinces/${cleanProv}/cities-municipalities.json`,
    `/provinces/${cleanProv}/cities-municipalities`
  );

  let combined = [...provCities];
  if (cleanRegion) {
    try {
      const regCities = await getRegionCitiesRaw(cleanRegion);
      const provPrefix = cleanProv.slice(0, 4);
      const hucs = regCities.filter((c) => {
        const noProv = !c.provinceCode || c.provinceCode === false || c.provinceCode === 'false';
        return (noProv && String(c.code || '').slice(0, 4) === provPrefix) || String(c.provinceCode) === cleanProv;
      });
      combined = [...provCities, ...hucs];
    } catch {
      // Non-fatal fallback to province component list
    }
  }

  return dedupeByCode(
    combined.map((c) => ({
      code: String(c.code),
      name: String(c.name || '').trim(),
      isCity: Boolean(c.isCity || String(c.name || '').startsWith('City of')),
      provinceCode: cleanProv,
      regionCode: cleanRegion || String(c.regionCode || '')
    }))
  ).sort(byNameAsc);
}

async function getBarangays(cityCode) {
  const cleanCity = sanitizeCode(cityCode);
  if (!cleanCity) return [];
  const rows = await getCachedPsgcList(
    `barangays:${cleanCity}`,
    `/cities-municipalities/${cleanCity}/barangays.json`,
    `/cities-municipalities/${cleanCity}/barangays`
  );
  return dedupeByCode(
    rows.map((b) => ({
      code: String(b.code),
      name: String(b.name || '').trim(),
      cityCode: cleanCity
    }))
  ).sort(byNameAsc);
}

function formatBarangayDisplay(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  if (/^(brgy\.?|barangay|bgy\.?)\s+/i.test(trimmed)) return trimmed;
  return `Brgy. ${trimmed}`;
}

function buildFormattedAddress({ streetAddress, barangayName, cityName, provinceName, regionName }) {
  return [
    String(streetAddress || '').trim(),
    formatBarangayDisplay(barangayName),
    String(cityName || '').trim(),
    String(provinceName || '').trim(),
    String(regionName || '').trim()
  ]
    .filter(Boolean)
    .join(', ');
}

async function validateStructuredAddress(input = {}) {
  const regionCode = sanitizeCode(input.regionCode);
  const provinceCode = sanitizeCode(input.provinceCode);
  const cityCode = sanitizeCode(input.cityCode);
  const barangayCode = sanitizeCode(input.barangayCode);
  const streetAddress = String(input.streetAddress || '').trim().replace(/\s+/g, ' ').slice(0, 220);

  const missingFields = [];
  const fieldErrors = {};

  if (!regionCode) {
    missingFields.push('region');
    fieldErrors.region = 'Please select your Region.';
  }
  if (!provinceCode) {
    missingFields.push('province');
    fieldErrors.province = 'Please select your Province.';
  }
  if (!cityCode) {
    missingFields.push('city');
    fieldErrors.city = 'Please select your City / Municipality.';
  }
  if (!barangayCode) {
    missingFields.push('barangay');
    fieldErrors.barangay = 'Please select your Barangay.';
  }
  if (!streetAddress || streetAddress.length < 3) {
    missingFields.push('streetAddress');
    fieldErrors.streetAddress = !streetAddress
      ? 'Please enter your House Number / Street / Building.'
      : 'Please enter a more complete House Number / Street / Building (at least 3 characters).';
  }

  if (missingFields.length > 0) {
    const firstMsg = fieldErrors[missingFields[0]];
    return { valid: false, error: firstMsg, missingFields, fieldErrors };
  }

  const regions = await getRegions();
  const matchedRegion = regions.find((r) => r.code === regionCode);
  if (!matchedRegion) {
    return {
      valid: false,
      error: 'Selected Region is not recognized in the Philippine PSGC directory.',
      missingFields: ['region'],
      fieldErrors: { region: 'Invalid Philippine Region selected.' }
    };
  }

  const provinces = await getProvinces(matchedRegion.code);
  const matchedProvince = provinces.find((p) => p.code === provinceCode);
  if (!matchedProvince) {
    return {
      valid: false,
      error: 'Selected Province does not belong to the chosen Region.',
      missingFields: ['province'],
      fieldErrors: { province: 'Invalid Province for the selected Region.' }
    };
  }

  const cities = await getCities(matchedProvince.code, matchedRegion.code);
  const matchedCity = cities.find((c) => c.code === cityCode);
  if (!matchedCity) {
    return {
      valid: false,
      error: 'Selected City / Municipality does not belong to the chosen Province.',
      missingFields: ['city'],
      fieldErrors: { city: 'Invalid City / Municipality for the selected Province.' }
    };
  }

  const barangays = await getBarangays(matchedCity.code);
  const matchedBarangay = barangays.find((b) => b.code === barangayCode);
  if (!matchedBarangay) {
    return {
      valid: false,
      error: 'Selected Barangay does not belong to the chosen City / Municipality.',
      missingFields: ['barangay'],
      fieldErrors: { barangay: 'Invalid Barangay for the selected City / Municipality.' }
    };
  }

  const fullAddress = buildFormattedAddress({
    streetAddress,
    barangayName: matchedBarangay.name,
    cityName: matchedCity.name,
    provinceName: matchedProvince.name,
    regionName: matchedRegion.name
  }).slice(0, 500);

  return {
    valid: true,
    missingFields: [],
    fieldErrors: {},
    normalizedAddress: {
      regionCode: matchedRegion.code,
      regionName: matchedRegion.name,
      provinceCode: matchedProvince.code,
      provinceName: matchedProvince.name,
      cityCode: matchedCity.code,
      cityName: matchedCity.name,
      barangayCode: matchedBarangay.code,
      barangayName: matchedBarangay.name,
      streetAddress,
      fullAddress
    }
  };
}

module.exports = {
  getRegions,
  getProvinces,
  getCities,
  getBarangays,
  validateStructuredAddress,
  buildFormattedAddress
};
