/**
 * MeatHub Enterprise – Application Router, Animated Login, Customer Sign-Up, Dual-Mode Sync & Modals
 */

window.MeatHubApp = (() => {
  const { loadState, saveState, esc } = window.MeatHubData;

  const app = {
    state: loadState(),
    session: null,
    adminPage: 'dashboard',
    customerPage: 'home',
    cart: [],
    ui: {
      loginRole: 'Customer',
      loginMode: 'login', // 'login' | 'register'
      loginError: '',
      regDraft: { fullName: '', username: '', contact: '', email: '', password: '' },
      regFieldErrors: {},
      prodView: 'grid',
      dashRange: 'month',
      shopCat: 'All',
      shopSort: 'name',
      shopSearch: ''
    },

    async init() {
      await window.MeatHubApi.detectBackend();
      const token = window.MeatHubApi.getToken();
      if (window.MeatHubApi.isBackendMode && window.MeatHubApi.isDbConnected && token) {
        try {
          const res = await window.MeatHubApi.request('/api/bootstrap', 'GET');
          this.session = res.user;
          this.state = res.data;
        } catch {
          window.MeatHubApi.setToken('');
          this.session = null;
        }
      }
      this.render();
    },

    async refreshFromBackend() {
      if (!window.MeatHubApi.isBackendMode || !window.MeatHubApi.getToken()) return;
      const res = await window.MeatHubApi.request('/api/bootstrap', 'GET');
      this.state = res.data;
    },

    persist() {
      saveState(this.state);
    },

    goAdmin(page) {
      this.adminPage = page;
      this.render();
    },

    goCustomer(page) {
      this.customerPage = page;
      this.render();
    },

    setLoginRole(role) {
      this.ui.loginRole = role;
      this.ui.loginError = '';
      this.ui.loginMode = 'login';
      this.render();
    },

    setLoginMode(mode) {
      this.ui.loginMode = mode;
      this.ui.loginError = '';
      this.ui.regFieldErrors = {};
      this.render();
    },

    toggleLoginPw(inputId = 'loginPassword', btnId = 'loginPwToggle') {
      const inp = document.getElementById(inputId);
      const btn = document.getElementById(btnId);
      if (!inp) return;
      const isHidden = inp.type === 'password';
      inp.type = isHidden ? 'text' : 'password';
      if (btn) btn.textContent = isHidden ? 'Hide' : 'Show';
    },

    async handleLogin(e) {
      e.preventDefault();
      const ident = document.getElementById('loginUsername').value.trim();
      const pw = document.getElementById('loginPassword').value;
      const role = this.ui.loginRole;

      if (!ident || !pw) {
        this.ui.loginError = 'Please enter both your username or email and password.';
        this.render();
        return;
      }

      if (window.MeatHubApi.isBackendMode) {
        try {
          const res = await window.MeatHubApi.request('/api/auth/login', 'POST', { identifier: ident, password: pw, role });
          window.MeatHubApi.setToken(res.token);
          this.session = res.user;
          await this.refreshFromBackend();
          this.adminPage = 'dashboard';
          this.customerPage = 'home';
          this.ui.loginError = '';
          this.toast(`Welcome back, ${res.user.fullName}!`, 'success');
          this.render();
          return;
        } catch (err) {
          this.ui.loginError = err.message || `Invalid ${role} credentials.`;
          this.render();
          return;
        }
      }

      // Local fallback mode
      const identLow = ident.toLowerCase();
      if (role === 'Admin' || role === 'Staff / Manager' || role === 'Manager' || role === 'Staff') {
        const targetRoles = role === 'Admin' ? ['Admin'] : ['Staff', 'Manager'];
        const user = this.state.staff.find((s) =>
          targetRoles.includes(s.role) &&
          (s.username.toLowerCase() === identLow || s.email.toLowerCase() === identLow) &&
          s.password === pw
        );
        if (!user) {
          this.ui.loginError = `Invalid ${role} credentials.`;
          this.render();
          return;
        }
        if (user.status !== 'Active') {
          this.ui.loginError = 'This account is currently Inactive. Contact an Administrator.';
          this.render();
          return;
        }
        this.session = { role: user.role, id: user.id, fullName: user.fullName, email: user.email };
        this.adminPage = 'dashboard';
        this.ui.loginError = '';
        this.toast(`Welcome back, ${user.fullName} (${user.role})!`, 'success');
        this.render();
      } else {
        const cust = this.state.customers.find((c) =>
          (c.username.toLowerCase() === identLow || c.email.toLowerCase() === identLow) && c.password === pw
        );
        if (!cust) {
          this.ui.loginError = 'Invalid Customer credentials.';
          this.render();
          return;
        }
        if (cust.status !== 'Active') {
          this.ui.loginError = 'This customer account is deactivated.';
          this.render();
          return;
        }
        this.session = { role: 'Customer', id: cust.id, customerId: cust.id, fullName: cust.fullName, email: cust.email };
        this.customerPage = 'home';
        this.ui.loginError = '';
        this.toast(`Welcome to MeatHub Enterprise, ${cust.fullName}!`, 'success');
        this.render();
      }
    },

    captureRegDraft() {
      const val = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : undefined;
      };
      const d = this.ui.regDraft || {};
      const fn = val('regFullName');
      const un = val('regUsername');
      const em = val('regEmail');
      const ct = val('regContact');
      const pw = val('regPassword');
      if (fn !== undefined) d.fullName = fn;
      if (un !== undefined) d.username = un;
      if (em !== undefined) d.email = em;
      if (ct !== undefined) d.contact = ct;
      if (pw !== undefined) d.password = pw;
      this.ui.regDraft = d;
    },

    async handleRegisterCustomer(e) {
      e.preventDefault();
      this.captureRegDraft();
      const fullName = document.getElementById('regFullName').value.trim();
      const username = document.getElementById('regUsername').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const contact = document.getElementById('regContact').value.trim();
      const password = document.getElementById('regPassword').value;

      const fieldErrors = {};
      if (!fullName) fieldErrors.fullName = 'Full Name is required.';
      if (!username) fieldErrors.username = 'Username is required.';
      if (!contact) fieldErrors.contact = 'Contact Number is required.';
      if (!email) fieldErrors.email = 'Email Address is required.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = 'Please enter a valid email address.';
      if (!password || password.length < 6) fieldErrors.password = 'Password must be at least 6 characters.';

      const addrResult = window.MeatHubPsgc.validate('register');
      if (!addrResult.valid) {
        Object.assign(fieldErrors, addrResult.fieldErrors);
      }

      if (Object.keys(fieldErrors).length > 0) {
        this.ui.regFieldErrors = fieldErrors;
        const firstMsg = fieldErrors.fullName || fieldErrors.username || fieldErrors.contact || fieldErrors.email || fieldErrors.password || addrResult.error;
        this.ui.loginError = firstMsg;
        this.render();
        window.MeatHubPsgc.applyServerErrors('register', fieldErrors);
        return;
      }

      this.ui.regFieldErrors = {};
      const addr = addrResult.value;

      if (window.MeatHubApi.isBackendMode) {
        try {
          const res = await window.MeatHubApi.request('/api/auth/register', 'POST', {
            fullName,
            username,
            email,
            contact,
            password,
            regionCode: addr.regionCode,
            regionName: addr.regionName,
            provinceCode: addr.provinceCode,
            provinceName: addr.provinceName,
            cityCode: addr.cityCode,
            cityName: addr.cityName,
            barangayCode: addr.barangayCode,
            barangayName: addr.barangayName,
            streetAddress: addr.streetAddress,
            address: addr.fullAddress
          });
          window.MeatHubApi.setToken(res.token);
          this.session = res.user;
          await this.refreshFromBackend();
          this.customerPage = 'home';
          this.ui.loginError = '';
          this.ui.loginMode = 'login';
          this.ui.regDraft = { fullName: '', username: '', contact: '', email: '', password: '' };
          window.MeatHubPsgc.reset('register');
          this.toast(`Account created! Welcome to MeatHub Enterprise, ${fullName}!`, 'success');
          this.render();
          return;
        } catch (err) {
          this.ui.loginError = err.message;
          this.render();
          if (err.fieldErrors) window.MeatHubPsgc.applyServerErrors('register', err.fieldErrors);
          return;
        }
      }

      const dup = this.state.customers.some(
        (c) => c.email.toLowerCase() === email.toLowerCase() || c.username.toLowerCase() === username.toLowerCase()
      );
      if (dup) {
        this.ui.loginError = 'An account with this email or username already exists.';
        this.render();
        return;
      }
      const newId = `CUS-${Date.now().toString().slice(-5)}`;
      const newCust = {
        id: newId,
        fullName,
        username,
        email,
        password,
        contact,
        address: addr.fullAddress,
        regionCode: addr.regionCode,
        regionName: addr.regionName,
        provinceCode: addr.provinceCode,
        provinceName: addr.provinceName,
        cityCode: addr.cityCode,
        cityName: addr.cityName,
        barangayCode: addr.barangayCode,
        barangayName: addr.barangayName,
        streetAddress: addr.streetAddress,
        status: 'Active'
      };
      this.state.customers.push(newCust);
      this.persist();
      this.session = { role: 'Customer', id: newId, customerId: newId, fullName, email, address: addr.fullAddress };
      this.customerPage = 'home';
      this.ui.loginError = '';
      this.ui.loginMode = 'login';
      this.ui.regDraft = { fullName: '', username: '', contact: '', email: '', password: '' };
      window.MeatHubPsgc.reset('register');
      this.toast(`Customer account created! Welcome, ${fullName}!`, 'success');
      this.render();
    },

    confirmLogout() {
      this.confirmModal(
        'Confirm Logout',
        'Are you sure you want to log out of your MeatHub account?',
        async () => {
          if (window.MeatHubApi.isBackendMode) {
            try { await window.MeatHubApi.request('/api/auth/logout', 'POST'); } catch { /* ignore */ }
            window.MeatHubApi.setToken('');
          }
          this.session = null;
          this.cart = [];
          this.ui.loginError = '';
          this.toast('You have logged out of MeatHub Enterprise.', 'info');
          this.render();
        },
        'Logout'
      );
    },

    openModal(title, bodyHtml, footerHtml = '', sizeClass = '') {
      document.getElementById('globalModalTitle').textContent = title;
      document.getElementById('globalModalBody').innerHTML = bodyHtml;
      document.getElementById('globalModalFooter').innerHTML = footerHtml;
      const box = document.getElementById('globalModalBox');
      box.className = 'modal-box ' + sizeClass;
      document.getElementById('globalModal').classList.remove('hidden');
    },

    closeModal() {
      document.getElementById('globalModal').classList.add('hidden');
    },

    confirmModal(title, messageHtml, onConfirm, confirmLabel = 'Confirm') {
      this._pendingConfirm = onConfirm;
      this.openModal(
        title,
        `<p style="margin:0; font-size:14px;">${messageHtml}</p>`,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="button" class="btn btn-primary" onclick="MeatHubApp.runConfirm()">${esc(confirmLabel)}</button>`,
        'modal-sm'
      );
    },

    runConfirm() {
      const fn = this._pendingConfirm;
      this._pendingConfirm = null;
      this.closeModal();
      if (typeof fn === 'function') fn();
    },

    toast(message, type = 'info') {
      const stack = document.getElementById('toastStack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = `toast-item toast-${type}`;
      el.innerHTML = `<span>${esc(message)}</span><button type="button" style="background:none;border:none;color:#fff;font-weight:700;cursor:pointer;" onclick="this.parentElement.remove()">&times;</button>`;
      stack.appendChild(el);
      setTimeout(() => { if (el.parentElement) el.remove(); }, 3800);
    },

    renderLogin() {
      const r = this.ui.loginRole;
      const isReg = this.ui.loginMode === 'register';

      return `
        <div class="login-shell">
          <div class="login-left">
            <div class="login-orb login-orb-1"></div>
            <div class="login-orb login-orb-2"></div>
            <div class="login-orb login-orb-3"></div>

            <div class="login-left-content">
              <div class="login-brand-row">
                <img src="images/meathub-logo.svg" alt="MeatHub Enterprise Logo" width="56" height="56" class="login-logo-anim">
                <div class="login-brand-name">MEATHUB ENTERPRISE</div>
              </div>
              <div class="login-system-badge">MEAT BUSINESS MANAGEMENT SYSTEM</div>
              <h1 class="login-hero-title">Fresh Quality. Smarter Business.</h1>
              <p class="login-hero-desc">
                Manage your meat products, inventory, customer orders, and sales in one convenient workspace.
              </p>
              <div class="login-cat-pills">
                <span class="login-cat-pill">Fresh Meat</span>
                <span class="login-cat-pill">Frozen Meat</span>
                <span class="login-cat-pill">Poultry</span>
              </div>
            </div>

            <div class="login-bottom-note">
              Quality Meat Products &middot; Reliable Inventory &middot; Easy Ordering
            </div>
          </div>

          <div class="login-right">
            <div class="login-card ${isReg ? 'is-register' : ''}">
              ${!isReg ? `
                <h2 style="margin:0 0 6px; font-size:26px; font-weight:800;">Welcome Back</h2>
                <p class="text-muted" style="margin:0 0 18px; font-size:13.5px;">Sign in to access your MeatHub Enterprise account.</p>

                ${window.MeatHubApi.isBackendMode && !window.MeatHubApi.isDbConnected ? `<div style="background:var(--mh-amber-bg); color:var(--mh-amber); padding:10px 12px; border-radius:9px; font-size:12px; font-weight:600; margin-bottom:14px;">${esc(window.MeatHubApi.healthError || 'TiDB Cloud environment variables are not configured on the server.')}</div>` : ''}

                <div class="role-tabs">
                  ${['Admin', 'Staff / Manager', 'Customer'].map((role) => `
                    <button type="button" class="role-tab ${r === role ? 'active' : ''}" onclick="MeatHubApp.setLoginRole('${role}')">${role}</button>
                  `).join('')}
                </div>

                ${this.ui.loginError ? `<div style="background:var(--mh-red-bg); color:var(--mh-red); padding:10px 12px; border-radius:9px; font-size:12.5px; font-weight:600; margin-bottom:14px;">${esc(this.ui.loginError)}</div>` : ''}

                <form onsubmit="MeatHubApp.handleLogin(event)" novalidate autocomplete="off">
                  <div class="form-group">
                    <label class="form-label">Username or Email</label>
                    <input type="text" id="loginUsername" class="form-control" placeholder="Enter your username or email" autocomplete="off">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Password</label>
                    <div class="pw-wrap">
                      <input type="password" id="loginPassword" class="form-control" placeholder="Enter your password" autocomplete="off">
                      <button type="button" id="loginPwToggle" class="pw-toggle" onclick="MeatHubApp.toggleLoginPw('loginPassword','loginPwToggle')">Show</button>
                    </div>
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg" style="width:100%; margin-top:6px;">LOGIN</button>
                </form>

                <div style="margin-top:18px; padding-top:16px; border-top:1px solid var(--mh-border); text-align:center;">
                  <span class="text-muted" style="font-size:13px;">New customer?</span>
                  <button type="button" class="btn btn-sm btn-outline-maroon" style="margin-left:8px;" onclick="MeatHubApp.setLoginMode('register')">Create Customer Account</button>
                </div>
              ` : `
                <h2 style="margin:0 0 6px; font-size:24px; font-weight:800;">Create Customer Account</h2>
                <p class="text-muted" style="margin:0 0 16px; font-size:13px;">Register to browse 50 Philippine meat products and order online.</p>

                ${this.ui.loginError ? `<div style="background:var(--mh-red-bg); color:var(--mh-red); padding:10px 12px; border-radius:9px; font-size:12.5px; font-weight:600; margin-bottom:12px;">${esc(this.ui.loginError)}</div>` : ''}

                <form onsubmit="MeatHubApp.handleRegisterCustomer(event)" novalidate>
                  <div class="form-group">
                    <label class="form-label">Full Name <span class="req-star">*</span></label>
                    <input type="text" id="regFullName" class="form-control ${(this.ui.regFieldErrors || {}).fullName ? 'is-invalid' : ''}" value="${esc((this.ui.regDraft || {}).fullName || '')}" placeholder="Juan Dela Cruz" oninput="MeatHubApp.captureRegDraft()">
                    ${(this.ui.regFieldErrors || {}).fullName ? `<div class="field-error-text">${esc(this.ui.regFieldErrors.fullName)}</div>` : ''}
                  </div>
                  <div class="grid-2" style="gap:10px;">
                    <div class="form-group">
                      <label class="form-label">Username <span class="req-star">*</span></label>
                      <input type="text" id="regUsername" class="form-control ${(this.ui.regFieldErrors || {}).username ? 'is-invalid' : ''}" value="${esc((this.ui.regDraft || {}).username || '')}" placeholder="jdelacruz" oninput="MeatHubApp.captureRegDraft()">
                      ${(this.ui.regFieldErrors || {}).username ? `<div class="field-error-text">${esc(this.ui.regFieldErrors.username)}</div>` : ''}
                    </div>
                    <div class="form-group">
                      <label class="form-label">Contact Number <span class="req-star">*</span></label>
                      <input type="text" id="regContact" class="form-control ${(this.ui.regFieldErrors || {}).contact ? 'is-invalid' : ''}" value="${esc((this.ui.regDraft || {}).contact || '')}" placeholder="0917-000-0000" oninput="MeatHubApp.captureRegDraft()">
                      ${(this.ui.regFieldErrors || {}).contact ? `<div class="field-error-text">${esc(this.ui.regFieldErrors.contact)}</div>` : ''}
                    </div>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Email Address <span class="req-star">*</span></label>
                    <input type="email" id="regEmail" class="form-control ${(this.ui.regFieldErrors || {}).email ? 'is-invalid' : ''}" value="${esc((this.ui.regDraft || {}).email || '')}" placeholder="juan@example.ph" oninput="MeatHubApp.captureRegDraft()">
                    ${(this.ui.regFieldErrors || {}).email ? `<div class="field-error-text">${esc(this.ui.regFieldErrors.email)}</div>` : ''}
                  </div>
                  ${window.MeatHubPsgc.renderFieldsHtml('register')}
                  <div class="form-group" style="margin-top:14px;">
                    <label class="form-label">Password <span class="req-star">*</span></label>
                    <div class="pw-wrap">
                      <input type="password" id="regPassword" class="form-control ${(this.ui.regFieldErrors || {}).password ? 'is-invalid' : ''}" value="${esc((this.ui.regDraft || {}).password || '')}" placeholder="Minimum 6 characters" oninput="MeatHubApp.captureRegDraft()">
                      <button type="button" id="regPwToggle" class="pw-toggle" onclick="MeatHubApp.toggleLoginPw('regPassword','regPwToggle')">Show</button>
                    </div>
                    ${(this.ui.regFieldErrors || {}).password ? `<div class="field-error-text">${esc(this.ui.regFieldErrors.password)}</div>` : ''}
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Create Account</button>
                </form>

                <div style="margin-top:14px; text-align:center;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubApp.setLoginMode('login')">Back to Login</button>
                </div>
              `}
            </div>
          </div>
        </div>
      `;
    },

    render() {
      const root = document.getElementById('appRoot');
      if (!this.session) {
        root.innerHTML = this.renderLogin();
        if (this.ui.loginMode === 'register' && window.MeatHubPsgc) {
          window.MeatHubPsgc.mount('register');
        }
      } else if (this.session.role === 'Customer') {
        root.innerHTML = window.MeatHubCustomer.renderCustomerShell(this);
        if (this.customerPage === 'account' && window.MeatHubPsgc) {
          const cust = this.state.customers.find((c) => c.id === this.session.customerId) || {};
          window.MeatHubPsgc.hydrate('account', cust);
        }
      } else {
        root.innerHTML = window.MeatHubAdmin.renderAdminShell(this);
      }
      this.bindChartTooltips();
    },

    bindChartTooltips() {
      const tip = document.getElementById('chartTooltip');
      if (!tip) return;
      document.querySelectorAll('[data-tip]').forEach((el) => {
        el.addEventListener('mousemove', (ev) => {
          tip.textContent = el.getAttribute('data-tip');
          tip.style.display = 'block';
          tip.style.left = (ev.clientX + 12) + 'px';
          tip.style.top = (ev.clientY - 28) + 'px';
        });
        el.addEventListener('mouseleave', () => {
          tip.style.display = 'none';
        });
      });
    }
  };

  document.addEventListener('DOMContentLoaded', () => app.init());
  return app;
})();
