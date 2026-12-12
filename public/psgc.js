/**
 * MeatHub Enterprise – Shopee-Style Philippine Standard Geographic Code (PSGC) Cascading Address Selector
 */

window.MeatHubPsgc = (() => {
  const memCache = new Map();
  const scopes = {};
  const seqByScope = {};

  function getScope(scopeName) {
    if (!scopes[scopeName]) {
      scopes[scopeName] = {
        regionCode: '',
        regionName: '',
        provinceCode: '',
        provinceName: '',
        cityCode: '',
        cityName: '',
        barangayCode: '',
        barangayName: '',
        streetAddress: '',
        fieldErrors: {},
        regions: [],
        provinces: [],
        cities: [],
        barangays: []
      };
    }
    return scopes[scopeName];
  }

  function esc(str) {
    return window.MeatHubData.esc(str);
  }

  function nextSeq(scopeName, key) {
    if (!seqByScope[scopeName]) seqByScope[scopeName] = {};
    seqByScope[scopeName][key] = (seqByScope[scopeName][key] || 0) + 1;
    return seqByScope[scopeName][key];
  }

  function isLatestSeq(scopeName, key, token) {
    return seqByScope[scopeName] && seqByScope[scopeName][key] === token;
  }

  async function fetchPsgc(level, params = {}) {
    const qs = new URLSearchParams({ level, ...params }).toString();
    const cacheKey = qs;
    if (memCache.has(cacheKey)) return memCache.get(cacheKey);

    let items = [];
    if (window.MeatHubApi && window.MeatHubApi.isBackendMode) {
      const res = await window.MeatHubApi.request(`/api/psgc?${qs}`, 'GET');
      items = res.items || [];
    } else {
      // Offline file:// fallback directly against public PSGC GitLab endpoint
      const base = 'https://psgc.gitlab.io/api';
      let url = `${base}/regions.json`;
      if (level === 'provinces') url = `${base}/regions/${encodeURIComponent(params.regionCode)}/provinces.json`;
      else if (level === 'cities') {
        url = String(params.provinceCode).startsWith('REGION-')
          ? `${base}/regions/${encodeURIComponent(params.regionCode)}/cities-municipalities.json`
          : `${base}/provinces/${encodeURIComponent(params.provinceCode)}/cities-municipalities.json`;
      } else if (level === 'barangays') {
        url = `${base}/cities-municipalities/${encodeURIComponent(params.cityCode)}/barangays.json`;
      }
      const r = await fetch(url);
      const raw = await r.json();
      if (level === 'provinces' && Array.isArray(raw) && raw.length === 0 && params.regionCode) {
        items = [{ code: `REGION-${params.regionCode}`, name: params.regionCode.startsWith('13') ? 'Metro Manila' : 'Independent Cities' }];
      } else {
        items = (Array.isArray(raw) ? raw : []).map((it) => ({
          code: String(it.code),
          name: level === 'regions' && it.regionName && it.regionName.toLowerCase() !== String(it.name || '').toLowerCase()
            ? `${it.regionName} — ${it.name}`
            : String(it.name || '').trim()
        }));
      }
    }

    memCache.set(cacheKey, items);
    return items;
  }

  function formatBarangayDisplay(name) {
    const trimmed = String(name || '').trim();
    if (!trimmed) return '';
    if (/^(brgy\.?|barangay|bgy\.?)\s+/i.test(trimmed)) return trimmed;
    return `Brgy. ${trimmed}`;
  }

  function formatFullAddress(st) {
    return [
      String(st.streetAddress || '').trim(),
      formatBarangayDisplay(st.barangayName),
      String(st.cityName || '').trim(),
      String(st.provinceName || '').trim(),
      String(st.regionName || '').trim()
    ]
      .filter(Boolean)
      .join(', ');
  }

  function ids(scopeName) {
    return {
      region: `${scopeName}PsgcRegion`,
      province: `${scopeName}PsgcProvince`,
      city: `${scopeName}PsgcCity`,
      barangay: `${scopeName}PsgcBarangay`,
      street: `${scopeName}PsgcStreet`,
      preview: `${scopeName}PsgcPreview`
    };
  }

  function renderFieldError(scopeName, fieldKey) {
    const st = getScope(scopeName);
    const msg = st.fieldErrors && st.fieldErrors[fieldKey];
    return msg ? `<div class="field-error-text" data-err-for="${scopeName}-${fieldKey}">${esc(msg)}</div>` : '';
  }

  function renderFieldsHtml(scopeName) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    const err = st.fieldErrors || {};

    const regOpts = st.regions.length
      ? `<option value="">Select Region</option>` + st.regions.map((r) => `<option value="${esc(r.code)}" ${st.regionCode === r.code ? 'selected' : ''}>${esc(r.name)}</option>`).join('')
      : `<option value="">Loading regions...</option>`;

    const provDisabled = !st.regionCode || !st.provinces.length;
    const provOpts = !st.regionCode
      ? `<option value="">Select Region first</option>`
      : st.provinces.length
        ? `<option value="">Select Province</option>` + st.provinces.map((p) => `<option value="${esc(p.code)}" ${st.provinceCode === p.code ? 'selected' : ''}>${esc(p.name)}</option>`).join('')
        : `<option value="">Loading provinces...</option>`;

    const cityDisabled = !st.provinceCode || !st.cities.length;
    const cityOpts = !st.provinceCode
      ? `<option value="">Select Province first</option>`
      : st.cities.length
        ? `<option value="">Select City / Municipality</option>` + st.cities.map((c) => `<option value="${esc(c.code)}" ${st.cityCode === c.code ? 'selected' : ''}>${esc(c.name)}</option>`).join('')
        : `<option value="">Loading cities / municipalities...</option>`;

    const brgyDisabled = !st.cityCode || !st.barangays.length;
    const brgyOpts = !st.cityCode
      ? `<option value="">Select City / Municipality first</option>`
      : st.barangays.length
        ? `<option value="">Select Barangay</option>` + st.barangays.map((b) => `<option value="${esc(b.code)}" ${st.barangayCode === b.code ? 'selected' : ''}>${esc(b.name)}</option>`).join('')
        : `<option value="">Loading barangays...</option>`;

    const preview = formatFullAddress(st);

    return `
      <div class="address-section" data-psgc-scope="${esc(scopeName)}">
        <div class="address-section-header">
          <span class="address-section-title">Delivery Address (Philippines)</span>
          <span class="address-section-tag">PSGC Standard</span>
        </div>

        <div class="address-stack">
          <div class="form-group address-field-group">
            <label class="form-label" for="${id.region}">Region <span class="req-star">*</span></label>
            <select id="${id.region}" class="form-control psgc-select ${err.region ? 'is-invalid' : ''}" required onchange="MeatHubPsgc.onRegionChange('${esc(scopeName)}', this)">
              ${regOpts}
            </select>
            ${renderFieldError(scopeName, 'region')}
          </div>

          <div class="form-group address-field-group">
            <label class="form-label" for="${id.province}">Province <span class="req-star">*</span></label>
            <select id="${id.province}" class="form-control psgc-select ${err.province ? 'is-invalid' : ''}" ${provDisabled ? 'disabled' : ''} required onchange="MeatHubPsgc.onProvinceChange('${esc(scopeName)}', this)">
              ${provOpts}
            </select>
            ${renderFieldError(scopeName, 'province')}
          </div>

          <div class="form-group address-field-group">
            <label class="form-label" for="${id.city}">City / Municipality <span class="req-star">*</span></label>
            <select id="${id.city}" class="form-control psgc-select ${err.city ? 'is-invalid' : ''}" ${cityDisabled ? 'disabled' : ''} required onchange="MeatHubPsgc.onCityChange('${esc(scopeName)}', this)">
              ${cityOpts}
            </select>
            ${renderFieldError(scopeName, 'city')}
          </div>

          <div class="form-group address-field-group">
            <label class="form-label" for="${id.barangay}">Barangay <span class="req-star">*</span></label>
            <select id="${id.barangay}" class="form-control psgc-select ${err.barangay ? 'is-invalid' : ''}" ${brgyDisabled ? 'disabled' : ''} required onchange="MeatHubPsgc.onBarangayChange('${esc(scopeName)}', this)">
              ${brgyOpts}
            </select>
            ${renderFieldError(scopeName, 'barangay')}
          </div>

          <div class="form-group address-field-group" style="margin-bottom:0;">
            <label class="form-label" for="${id.street}">House Number / Street / Building <span class="req-star">*</span></label>
            <input type="text" id="${id.street}" class="form-control ${err.streetAddress ? 'is-invalid' : ''}" value="${esc(st.streetAddress)}" maxlength="220" placeholder="e.g., Unit 4B, Blk 4 Lot 9, Sampaguita St." required oninput="MeatHubPsgc.onStreetInput('${esc(scopeName)}', this)">
            ${renderFieldError(scopeName, 'streetAddress')}
          </div>
        </div>

        <div id="${id.preview}" class="address-preview ${preview ? '' : 'hidden'}">
          <strong>Complete Address:</strong> <span>${esc(preview)}</span>
        </div>
      </div>
    `;
  }

  function setSelectOptions(el, placeholder, items, selectedCode, disabled) {
    if (!el) return;
    el.innerHTML = `<option value="">${esc(placeholder)}</option>` +
      items.map((it) => `<option value="${esc(it.code)}" ${selectedCode === it.code ? 'selected' : ''}>${esc(it.name)}</option>`).join('');
    el.disabled = Boolean(disabled);
  }

  function updateDomErrorState(scopeName, fieldKey) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    const map = {
      region: id.region,
      province: id.province,
      city: id.city,
      barangay: id.barangay,
      streetAddress: id.street
    };
    const el = document.getElementById(map[fieldKey]);
    if (!el) return;
    const msg = st.fieldErrors && st.fieldErrors[fieldKey];
    el.classList.toggle('is-invalid', Boolean(msg));
    const group = el.closest('.address-field-group');
    if (!group) return;
    const existingErr = group.querySelector('.field-error-text');
    if (msg) {
      if (existingErr) existingErr.textContent = msg;
      else {
        const div = document.createElement('div');
        div.className = 'field-error-text';
        div.textContent = msg;
        group.appendChild(div);
      }
    } else if (existingErr) {
      existingErr.remove();
    }
  }

  function refreshPreviewDom(scopeName) {
    const st = getScope(scopeName);
    const el = document.getElementById(ids(scopeName).preview);
    if (!el) return;
    const preview = formatFullAddress(st);
    if (preview) {
      el.classList.remove('hidden');
      const span = el.querySelector('span');
      if (span) span.textContent = preview;
    } else {
      el.classList.add('hidden');
    }
  }

  async function mount(scopeName) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    const regEl = document.getElementById(id.region);
    if (!regEl) return;

    if (!st.regions.length) {
      const token = nextSeq(scopeName, 'regions');
      try {
        const regions = await fetchPsgc('regions');
        if (!isLatestSeq(scopeName, 'regions', token)) return;
        st.regions = regions;
        setSelectOptions(document.getElementById(id.region), 'Select Region', regions, st.regionCode, false);
      } catch (err) {
        if (!isLatestSeq(scopeName, 'regions', token)) return;
        setSelectOptions(document.getElementById(id.region), 'Failed to load regions — retry', [], '', false);
      }
    }
  }

  async function onRegionChange(scopeName, selectEl) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    const code = selectEl.value;
    const chosen = st.regions.find((r) => r.code === code);

    st.regionCode = code;
    st.regionName = chosen ? chosen.name : '';
    st.provinceCode = '';
    st.provinceName = '';
    st.cityCode = '';
    st.cityName = '';
    st.barangayCode = '';
    st.barangayName = '';
    st.provinces = [];
    st.cities = [];
    st.barangays = [];

    delete st.fieldErrors.region;
    delete st.fieldErrors.province;
    delete st.fieldErrors.city;
    delete st.fieldErrors.barangay;
    ['region', 'province', 'city', 'barangay'].forEach((k) => updateDomErrorState(scopeName, k));

    setSelectOptions(document.getElementById(id.city), 'Select Province first', [], '', true);
    setSelectOptions(document.getElementById(id.barangay), 'Select City / Municipality first', [], '', true);
    refreshPreviewDom(scopeName);

    const provEl = document.getElementById(id.province);
    if (!code) {
      setSelectOptions(provEl, 'Select Region first', [], '', true);
      return;
    }

    setSelectOptions(provEl, 'Loading provinces...', [], '', true);
    const token = nextSeq(scopeName, 'provinces');
    try {
      const provinces = await fetchPsgc('provinces', { regionCode: code });
      if (!isLatestSeq(scopeName, 'provinces', token)) return;
      st.provinces = provinces;
      setSelectOptions(document.getElementById(id.province), 'Select Province', provinces, '', false);
    } catch (err) {
      if (!isLatestSeq(scopeName, 'provinces', token)) return;
      setSelectOptions(document.getElementById(id.province), 'Failed to load provinces', [], '', true);
      if (window.MeatHubApp) window.MeatHubApp.toast(err.message || 'Could not load provinces.', 'error');
    }
  }

  async function onProvinceChange(scopeName, selectEl) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    if (!st.regionCode) {
      selectEl.value = '';
      return;
    }

    const code = selectEl.value;
    const chosen = st.provinces.find((p) => p.code === code);

    st.provinceCode = code;
    st.provinceName = chosen ? chosen.name : '';
    st.cityCode = '';
    st.cityName = '';
    st.barangayCode = '';
    st.barangayName = '';
    st.cities = [];
    st.barangays = [];

    delete st.fieldErrors.province;
    delete st.fieldErrors.city;
    delete st.fieldErrors.barangay;
    ['province', 'city', 'barangay'].forEach((k) => updateDomErrorState(scopeName, k));

    setSelectOptions(document.getElementById(id.barangay), 'Select City / Municipality first', [], '', true);
    refreshPreviewDom(scopeName);

    const cityEl = document.getElementById(id.city);
    if (!code) {
      setSelectOptions(cityEl, 'Select Province first', [], '', true);
      return;
    }

    setSelectOptions(cityEl, 'Loading cities / municipalities...', [], '', true);
    const token = nextSeq(scopeName, 'cities');
    try {
      const cities = await fetchPsgc('cities', { provinceCode: code, regionCode: st.regionCode });
      if (!isLatestSeq(scopeName, 'cities', token)) return;
      st.cities = cities;
      setSelectOptions(document.getElementById(id.city), 'Select City / Municipality', cities, '', false);
    } catch (err) {
      if (!isLatestSeq(scopeName, 'cities', token)) return;
      setSelectOptions(document.getElementById(id.city), 'Failed to load cities', [], '', true);
      if (window.MeatHubApp) window.MeatHubApp.toast(err.message || 'Could not load cities/municipalities.', 'error');
    }
  }

  async function onCityChange(scopeName, selectEl) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    if (!st.provinceCode) {
      selectEl.value = '';
      return;
    }

    const code = selectEl.value;
    const chosen = st.cities.find((c) => c.code === code);

    st.cityCode = code;
    st.cityName = chosen ? chosen.name : '';
    st.barangayCode = '';
    st.barangayName = '';
    st.barangays = [];

    delete st.fieldErrors.city;
    delete st.fieldErrors.barangay;
    ['city', 'barangay'].forEach((k) => updateDomErrorState(scopeName, k));
    refreshPreviewDom(scopeName);

    const brgyEl = document.getElementById(id.barangay);
    if (!code) {
      setSelectOptions(brgyEl, 'Select City / Municipality first', [], '', true);
      return;
    }

    setSelectOptions(brgyEl, 'Loading barangays...', [], '', true);
    const token = nextSeq(scopeName, 'barangays');
    try {
      const barangays = await fetchPsgc('barangays', { cityCode: code });
      if (!isLatestSeq(scopeName, 'barangays', token)) return;
      st.barangays = barangays;
      setSelectOptions(document.getElementById(id.barangay), 'Select Barangay', barangays, '', false);
    } catch (err) {
      if (!isLatestSeq(scopeName, 'barangays', token)) return;
      setSelectOptions(document.getElementById(id.barangay), 'Failed to load barangays', [], '', true);
      if (window.MeatHubApp) window.MeatHubApp.toast(err.message || 'Could not load barangays.', 'error');
    }
  }

  function onBarangayChange(scopeName, selectEl) {
    const st = getScope(scopeName);
    if (!st.cityCode) {
      selectEl.value = '';
      return;
    }
    const code = selectEl.value;
    const chosen = st.barangays.find((b) => b.code === code);
    st.barangayCode = code;
    st.barangayName = chosen ? chosen.name : '';
    delete st.fieldErrors.barangay;
    updateDomErrorState(scopeName, 'barangay');
    refreshPreviewDom(scopeName);
  }

  function onStreetInput(scopeName, inputEl) {
    const st = getScope(scopeName);
    st.streetAddress = inputEl.value;
    if (st.streetAddress.trim().length >= 3) {
      delete st.fieldErrors.streetAddress;
      updateDomErrorState(scopeName, 'streetAddress');
    }
    refreshPreviewDom(scopeName);
  }

  function validate(scopeName) {
    const st = getScope(scopeName);
    const id = ids(scopeName);
    const streetEl = document.getElementById(id.street);
    if (streetEl) st.streetAddress = streetEl.value.trim();

    const errors = {};
    if (!st.regionCode || !st.regionName) errors.region = 'Please select your Region.';
    if (!st.provinceCode || !st.provinceName) errors.province = 'Please select your Province.';
    if (!st.cityCode || !st.cityName) errors.city = 'Please select your City / Municipality.';
    if (!st.barangayCode || !st.barangayName) errors.barangay = 'Please select your Barangay.';
    if (!st.streetAddress || st.streetAddress.trim().length < 3) {
      errors.streetAddress = !st.streetAddress
        ? 'Please enter your House Number / Street / Building.'
        : 'Please enter a complete House Number / Street / Building (at least 3 characters).';
    }

    st.fieldErrors = errors;
    ['region', 'province', 'city', 'barangay', 'streetAddress'].forEach((k) => updateDomErrorState(scopeName, k));

    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      const targetId = firstKey === 'streetAddress' ? id.street : id[firstKey];
      const targetEl = document.getElementById(targetId);
      if (targetEl && typeof targetEl.focus === 'function') targetEl.focus();
      return { valid: false, error: errors[firstKey], fieldErrors: errors };
    }

    const fullAddress = formatFullAddress(st);
    return {
      valid: true,
      fieldErrors: {},
      value: {
        regionCode: st.regionCode,
        regionName: st.regionName,
        provinceCode: st.provinceCode,
        provinceName: st.provinceName,
        cityCode: st.cityCode,
        cityName: st.cityName,
        barangayCode: st.barangayCode,
        barangayName: st.barangayName,
        streetAddress: st.streetAddress.trim(),
        fullAddress
      }
    };
  }

  function applyServerErrors(scopeName, fieldErrors = {}) {
    const st = getScope(scopeName);
    st.fieldErrors = { ...fieldErrors };
    ['region', 'province', 'city', 'barangay', 'streetAddress'].forEach((k) => updateDomErrorState(scopeName, k));
  }

  async function hydrate(scopeName, cust = {}) {
    const st = getScope(scopeName);
    st.regionCode = cust.regionCode || '';
    st.regionName = cust.regionName || '';
    st.provinceCode = cust.provinceCode || '';
    st.provinceName = cust.provinceName || '';
    st.cityCode = cust.cityCode || '';
    st.cityName = cust.cityName || '';
    st.barangayCode = cust.barangayCode || '';
    st.barangayName = cust.barangayName || '';
    st.streetAddress = cust.streetAddress || '';
    st.fieldErrors = {};

    await mount(scopeName);
    const id = ids(scopeName);
    if (st.regionCode) {
      try {
        st.provinces = await fetchPsgc('provinces', { regionCode: st.regionCode });
        setSelectOptions(document.getElementById(id.province), 'Select Province', st.provinces, st.provinceCode, false);
      } catch { /* ignore */ }
    }
    if (st.provinceCode) {
      try {
        st.cities = await fetchPsgc('cities', { provinceCode: st.provinceCode, regionCode: st.regionCode });
        setSelectOptions(document.getElementById(id.city), 'Select City / Municipality', st.cities, st.cityCode, false);
      } catch { /* ignore */ }
    }
    if (st.cityCode) {
      try {
        st.barangays = await fetchPsgc('barangays', { cityCode: st.cityCode });
        setSelectOptions(document.getElementById(id.barangay), 'Select Barangay', st.barangays, st.barangayCode, false);
      } catch { /* ignore */ }
    }
    const streetEl = document.getElementById(id.street);
    if (streetEl) streetEl.value = st.streetAddress || '';
    refreshPreviewDom(scopeName);
  }

  function reset(scopeName) {
    delete scopes[scopeName];
  }

  return {
    getScope,
    renderFieldsHtml,
    mount,
    hydrate,
    reset,
    validate,
    applyServerErrors,
    formatFullAddress,
    onRegionChange,
    onProvinceChange,
    onCityChange,
    onBarangayChange,
    onStreetInput
  };
})();
