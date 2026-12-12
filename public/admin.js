/**
 * MeatHub Enterprise – Separate Admin & Unified Staff/Manager Dashboards and Full Management Modules
 */

window.MeatHubAdmin = (() => {
  const { esc, formatPeso, computeStockStatus, badgeHtml, calcOrderSubtotal, calcOrderTotal, buildBarChartSvg, buildLineChartSvg } = window.MeatHubData;

  function renderAdminShell(app) {
    const role = app.session.role;
    const isAdmin = role === 'Admin';
    const allNav = [
      { key: 'dashboard', label: 'Dashboard', icon: '📊', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'products', label: 'Products', icon: '🥩', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'categories', label: 'Categories', icon: '🏷️', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'customers', label: 'Customers', icon: '👥', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'orders', label: 'Orders', icon: '🧾', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'transactions', label: 'Transactions', icon: '💳', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'inventory', label: 'Inventory', icon: '📦', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'staff', label: isAdmin ? 'Staff Management' : 'Staff Overview', icon: '🪪', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'reports', label: 'Reports', icon: '📈', roles: ['Admin', 'Manager', 'Staff'] },
      { key: 'settings', label: 'Settings', icon: '⚙️', roles: ['Admin'] }
    ];

    const allowedNav = allNav.filter((n) => n.roles.includes(role));
    if (!allowedNav.some((n) => n.key === app.adminPage)) app.adminPage = 'dashboard';

    const panelLabel = isAdmin ? 'ADMIN PANEL' : 'STAFF / MANAGER PANEL';
    const roleBadge = isAdmin ? 'Admin' : 'Staff / Manager';
    const titles = {
      dashboard: isAdmin ? 'Admin Dashboard' : 'Staff & Manager Operations Dashboard',
      products: 'Product Management',
      categories: 'Category Management',
      customers: 'Customer Management',
      orders: 'Order Management',
      transactions: 'Sales & Transactions',
      inventory: 'Inventory Management',
      staff: isAdmin ? 'Staff Management' : 'Staff Roster Overview',
      reports: 'Reports & Analytics',
      settings: 'System Settings'
    };

    return `
      <div class="app-shell">
        <aside class="sidebar">
          <div class="sidebar-brand">
            <img src="images/meathub-logo.svg" alt="MeatHub Enterprise" width="40" height="40">
            <div>
              <div style="font-size:17px; font-weight:800; color:#1F2428; line-height:1.15;">${esc(app.state.settings.businessName)}</div>
              <div class="sidebar-panel-label">${panelLabel}</div>
            </div>
          </div>
          <nav class="sidebar-nav">
            ${allowedNav.map((n) => `
              <button type="button" class="nav-item ${app.adminPage === n.key ? 'active' : ''}" onclick="MeatHubApp.goAdmin('${n.key}')">
                <span>${n.icon}</span><span>${esc(n.label)}</span>
              </button>
            `).join('')}
          </nav>
          <div style="padding:12px; border-top:1px solid var(--mh-border);">
            <button type="button" class="nav-item" style="color:var(--mh-red);" onclick="MeatHubApp.confirmLogout()">
              <span>🚪</span><span>Logout</span>
            </button>
          </div>
        </aside>

        <div class="main-workspace">
          <header class="topbar">
            <div>
              <h2 style="margin:0; font-size:19px; font-weight:800;">${esc(titles[app.adminPage] || 'Dashboard')}</h2>
              <div class="text-muted" style="font-size:12px;">${esc(app.state.settings.businessName)} · ${esc(app.state.settings.address)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:14px;">
              <span class="badge badge-maroon">${esc(roleBadge)}</span>
              <div style="text-align:right;">
                <div style="font-size:13px; font-weight:700;">${esc(app.session.fullName)}</div>
                <div class="text-muted" style="font-size:11.5px;">${esc(app.session.email)}</div>
              </div>
            </div>
          </header>
          <div class="page-content">
            ${renderPage(app)}
          </div>
        </div>
      </div>
    `;
  }

  function renderPage(app) {
    switch (app.adminPage) {
      case 'dashboard':
        if (app.session.role === 'Admin') return renderAdminDashboard(app);
        return renderStaffManagerDashboard(app);
      case 'products': return renderProducts(app);
      case 'categories': return renderCategories(app);
      case 'customers': return renderCustomers(app);
      case 'orders': return renderOrders(app);
      case 'transactions': return renderTransactions(app);
      case 'inventory': return renderInventory(app);
      case 'staff': return renderStaff(app);
      case 'reports': return renderReports(app);
      case 'settings': return renderSettings(app);
      default: return renderAdminDashboard(app);
    }
  }

  function filterOrdersByRange(orders, range, customFrom, customTo) {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const weekAgoDate = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (range === 'today') return orders.filter((o) => o.date === today);
    if (range === 'week') return orders.filter((o) => o.date >= weekAgoDate && o.date <= today);
    if (range === 'custom' && customFrom && customTo) {
      return orders.filter((o) => o.date >= customFrom && o.date <= customTo);
    }
    return orders;
  }

  function computeDashboardMetrics(app) {
    const { products, customers, orders } = app.state;
    const filteredOrders = filterOrdersByRange(orders, app.ui.dashRange || 'month', app.ui.dashFrom, app.ui.dashTo);
    const totalSales = filteredOrders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + calcOrderTotal(o), 0);
    const totalInventory = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const lowStockItems = products.filter((p) => computeStockStatus(p.stock, p.reorderLevel) !== 'In Stock');
    return { filteredOrders, totalSales, totalInventory, lowStockItems, totalProducts: products.length, totalCustomers: customers.length };
  }

  function renderSharedCharts(app, filteredOrders) {
    const { products, categories } = app.state;
    const byDate = {};
    filteredOrders.filter((o) => o.orderStatus !== 'Cancelled').forEach((o) => {
      byDate[o.date] = (byDate[o.date] || 0) + calcOrderTotal(o);
    });
    const dateItems = Object.keys(byDate).sort().map((d) => ({ label: d, shortLabel: d.slice(5), value: byDate[d] }));
    if (!dateItems.length) dateItems.push({ label: '2026-12-09', shortLabel: '12-09', value: 0 });

    const catItems = categories.map((c) => {
      const sumStock = products.filter((p) => p.category === c.name).reduce((s, p) => s + Number(p.stock || 0), 0);
      return { label: c.name, shortLabel: c.name.split(' ')[0], value: Number(sumStock.toFixed(1)), color: c.name === 'Fresh Meat' ? '#7A1426' : c.name === 'Frozen Meat' ? '#1D4ED8' : '#15803D' };
    });

    const prodSales = {};
    filteredOrders.filter((o) => o.orderStatus !== 'Cancelled').forEach((o) => {
      (o.items || []).forEach((it) => {
        prodSales[it.name] = (prodSales[it.name] || 0) + Number(it.qty) * Number(it.unitPrice);
      });
    });
    const bestSelling = Object.entries(prodSales).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return { dateItems, catItems, bestSelling };
  }

  function renderAdminDashboard(app) {
    const m = computeDashboardMetrics(app);
    const { dateItems, catItems, bestSelling } = renderSharedCharts(app, m.filteredOrders);

    return `
      <div class="card toolbar">
        <div>
          <strong style="font-size:15px;">MeatHub Enterprise Operations Overview</strong>
          <div class="text-muted" style="font-size:12px;">Sample &amp; live enterprise demonstration figures · All monetary totals in Philippine Peso (₱)</div>
        </div>
        <div class="toolbar-group">
          ${['today', 'week', 'month', 'custom'].map((r) => `
            <button type="button" class="btn btn-sm ${app.ui.dashRange === r ? 'btn-primary' : 'btn-outline'}" onclick="MeatHubAdmin.setDashRange('${r}')">
              ${r === 'today' ? 'Today' : r === 'week' ? 'This Week' : r === 'month' ? 'This Month' : 'Custom Date Range'}
            </button>
          `).join('')}
          ${app.ui.dashRange === 'custom' ? `
            <input type="date" class="form-control" style="width:140px; padding:6px 8px;" value="${esc(app.ui.dashFrom || '2026-12-01')}" onchange="MeatHubAdmin.setDashDate('dashFrom', this.value)">
            <input type="date" class="form-control" style="width:140px; padding:6px 8px;" value="${esc(app.ui.dashTo || '2026-12-09')}" onchange="MeatHubAdmin.setDashDate('dashTo', this.value)">
          ` : ''}
        </div>
      </div>

      <div class="kpi-grid">
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('products')">
          <div class="kpi-label">Total Products</div>
          <div class="kpi-value text-maroon">${m.totalProducts}</div>
          <div class="kpi-sub">Philippine meat &amp; poultry catalog</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('customers')">
          <div class="kpi-label">Total Customers</div>
          <div class="kpi-value">${m.totalCustomers}</div>
          <div class="kpi-sub">Registered buyer accounts</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('orders')">
          <div class="kpi-label">Total Orders</div>
          <div class="kpi-value">${m.filteredOrders.length}</div>
          <div class="kpi-sub">Click to manage orders</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('transactions')">
          <div class="kpi-label">Total Sales</div>
          <div class="kpi-value text-maroon">${formatPeso(m.totalSales)}</div>
          <div class="kpi-sub">Verified sales revenue</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('inventory')">
          <div class="kpi-label">Total Inventory</div>
          <div class="kpi-value">${m.totalInventory.toFixed(1)}</div>
          <div class="kpi-sub">Total units (kg &amp; packs) on hand</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubAdmin.openLowStockInventory()">
          <div class="kpi-label">Low Stock Alerts</div>
          <div class="kpi-value" style="color:var(--mh-amber);">${m.lowStockItems.length}</div>
          <div class="kpi-sub">Items at or below reorder level</div>
        </button>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <h3 style="margin:0 0 12px; font-size:16px;">Daily &amp; Period Sales (₱)</h3>
          ${buildBarChartSvg(dateItems, { isCurrency: true })}
        </div>
        <div class="card">
          <h3 style="margin:0 0 12px; font-size:16px;">Revenue Trend (₱)</h3>
          ${buildLineChartSvg(dateItems, { isCurrency: true })}
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <h3 style="margin:0 0 12px; font-size:16px;">Best-Selling Products</h3>
          ${bestSelling.length ? bestSelling.map(([name, amt]) => `
            <div style="display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid #F1F3F5; font-size:13px;">
              <span>${esc(name)}</span>
              <strong class="text-maroon">${formatPeso(amt)}</strong>
            </div>
          `).join('') : '<p class="text-muted">No sales in selected range.</p>'}
        </div>

        <div class="card">
          <h3 style="margin:0 0 12px; font-size:16px;">Recent Orders</h3>
          ${m.filteredOrders.slice(0, 5).map((o) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #F1F3F5; font-size:13px;">
              <div>
                <strong>${esc(o.id)}</strong>
                <div class="text-muted" style="font-size:11.5px;">${esc(o.customerName)}</div>
              </div>
              <div style="text-align:right;">
                <div>${badgeHtml(o.orderStatus)}</div>
                <small class="fw-700">${formatPeso(calcOrderTotal(o))}</small>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <h3 style="margin:0 0 12px; font-size:16px;">Inventory by Category</h3>
          ${buildBarChartSvg(catItems, { height: 165 })}
          <div style="margin-top:8px;">
            <strong style="font-size:12.5px; color:var(--mh-amber);">Low-Stock Alerts:</strong>
            ${m.lowStockItems.slice(0, 3).map((p) => `
              <div style="display:flex; justify-content:space-between; font-size:12px; margin-top:4px;">
                <span>${esc(p.name)}</span>
                <span class="fw-700">${p.stock} ${esc(p.unit)}</span>
              </div>
            `).join('') || '<div class="text-muted" style="font-size:12px;">All items well stocked.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  function renderStaffManagerDashboard(app) {
    const m = computeDashboardMetrics(app);
    const activeOrders = app.state.orders.filter((o) => !['Completed', 'Cancelled'].includes(o.orderStatus));
    const lowStock = app.state.products.filter((p) => computeStockStatus(p.stock, p.reorderLevel) !== 'In Stock');
    const activeStaff = app.state.staff.filter((s) => s.status === 'Active').length;
    const invValue = app.state.products.reduce((sum, p) => sum + Number(p.price) * Number(p.stock), 0);
    const { dateItems } = renderSharedCharts(app, m.filteredOrders);

    return `
      <div class="card" style="margin-bottom:18px; border-left:4px solid var(--mh-maroon);">
        <h3 style="margin:0 0 4px;">Staff &amp; Manager Operations Workspace</h3>
        <p class="text-muted" style="margin:0; font-size:13px;">Process incoming customer orders, update fulfillment statuses, monitor branch revenue and inventory valuation, and track cold-storage stock.</p>
      </div>

      <div class="kpi-grid">
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('orders')">
          <div class="kpi-label">Active Order Queue</div>
          <div class="kpi-value text-maroon">${activeOrders.length}</div>
          <div class="kpi-sub">Pending / Confirmed / Preparing</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('transactions')">
          <div class="kpi-label">Branch Sales Volume</div>
          <div class="kpi-value text-maroon">${formatPeso(m.totalSales)}</div>
          <div class="kpi-sub">Record &amp; print receipts</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('inventory')">
          <div class="kpi-label">Inventory Valuation</div>
          <div class="kpi-value">${formatPeso(invValue)}</div>
          <div class="kpi-sub">${m.totalProducts} SKUs monitored</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubAdmin.openLowStockInventory()">
          <div class="kpi-label">Stock Alerts</div>
          <div class="kpi-value" style="color:var(--mh-amber);">${lowStock.length}</div>
          <div class="kpi-sub">Low or out of stock items</div>
        </button>
        <button type="button" class="kpi-card" onclick="MeatHubApp.goAdmin('staff')">
          <div class="kpi-label">Active Staff &amp; Admins</div>
          <div class="kpi-value">${activeStaff}</div>
          <div class="kpi-sub">View branch roster</div>
        </button>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="margin:0; font-size:16px;">Active Customer Order Queue</h3>
            <button type="button" class="btn btn-sm btn-primary" onclick="MeatHubApp.goAdmin('orders')">All Orders</button>
          </div>
          ${activeOrders.length ? activeOrders.map((o) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #F1F3F5;">
              <div>
                <strong>${esc(o.id)}</strong> · ${esc(o.customerName)}
                <div class="text-muted" style="font-size:12px;">${(o.items || []).length} item(s) · ${esc(o.fulfillment)} · ${formatPeso(calcOrderTotal(o))}</div>
              </div>
              <div style="display:flex; gap:8px; align-items:center;">
                ${badgeHtml(o.orderStatus)}
                <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openOrderModal('${esc(o.id)}')">Process</button>
              </div>
            </div>
          `).join('') : '<p class="text-muted">No pending orders right now.</p>'}
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="margin:0; font-size:16px;">Low Stock Meat Monitor</h3>
            <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubApp.goAdmin('inventory')">Inventory</button>
          </div>
          ${lowStock.length ? lowStock.map((p) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #F1F3F5;">
              <div>
                <strong>${esc(p.name)}</strong>
                <div class="text-muted" style="font-size:12px;">${esc(p.id)} · Reorder at ${p.reorderLevel} ${esc(p.unit)}</div>
              </div>
              <div style="display:flex; gap:8px; align-items:center;">
                ${badgeHtml(computeStockStatus(p.stock, p.reorderLevel))}
                <strong>${p.stock} ${esc(p.unit)}</strong>
              </div>
            </div>
          `).join('') : '<p class="text-muted">All products are currently In Stock.</p>'}
        </div>
      </div>

      <div class="card">
        <h3 style="margin:0 0 12px; font-size:16px;">Branch Revenue Trend (₱)</h3>
        ${buildLineChartSvg(dateItems, { isCurrency: true })}
      </div>
    `;
  }

  function renderProducts(app) {
    const canEdit = ['Admin', 'Manager', 'Staff'].includes(app.session.role);
    const q = (app.ui.prodSearch || '').trim().toLowerCase();
    const cat = app.ui.prodCat || 'All';
    const stFilter = app.ui.prodStatus || 'All';
    const sort = app.ui.prodSort || 'id';

    let list = app.state.products.filter((p) => {
      const st = computeStockStatus(p.stock, p.reorderLevel);
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      const matchCat = cat === 'All' || p.category === cat;
      const matchSt = stFilter === 'All' || st === stFilter;
      return matchQ && matchCat && matchSt;
    });

    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'price') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'stock') list = [...list].sort((a, b) => a.stock - b.stock);

    return `
      <div class="card toolbar">
        <div class="toolbar-group" style="flex:1;">
          <input type="text" class="form-control" style="max-width:230px;" placeholder="Search name or ID..." value="${esc(app.ui.prodSearch || '')}" oninput="MeatHubAdmin.setUi('prodSearch', this.value)">
          <select class="form-control" style="max-width:165px;" onchange="MeatHubAdmin.setUi('prodCat', this.value)">
            <option value="All" ${cat === 'All' ? 'selected' : ''}>All Categories</option>
            ${app.state.categories.map((c) => `<option value="${esc(c.name)}" ${cat === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:160px;" onchange="MeatHubAdmin.setUi('prodStatus', this.value)">
            <option value="All" ${stFilter === 'All' ? 'selected' : ''}>All Stock Status</option>
            <option value="In Stock" ${stFilter === 'In Stock' ? 'selected' : ''}>In Stock</option>
            <option value="Low Stock" ${stFilter === 'Low Stock' ? 'selected' : ''}>Low Stock</option>
            <option value="Out of Stock" ${stFilter === 'Out of Stock' ? 'selected' : ''}>Out of Stock</option>
          </select>
          <select class="form-control" style="max-width:155px;" onchange="MeatHubAdmin.setUi('prodSort', this.value)">
            <option value="id" ${sort === 'id' ? 'selected' : ''}>Sort: Product ID</option>
            <option value="name" ${sort === 'name' ? 'selected' : ''}>Sort: Name</option>
            <option value="price" ${sort === 'price' ? 'selected' : ''}>Sort: Price</option>
            <option value="stock" ${sort === 'stock' ? 'selected' : ''}>Sort: Stock</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-sm ${app.ui.prodView === 'grid' ? 'btn-primary' : 'btn-outline'}" onclick="MeatHubAdmin.setUi('prodView', 'grid')">Grid View</button>
          <button type="button" class="btn btn-sm ${app.ui.prodView === 'table' ? 'btn-primary' : 'btn-outline'}" onclick="MeatHubAdmin.setUi('prodView', 'table')">Table View</button>
          ${canEdit ? `<button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openProductForm()">+ Add Product</button>` : ''}
        </div>
      </div>

      ${app.ui.prodView === 'table' ? `
        <div class="table-wrap">
          <table class="mh-table">
            <thead>
              <tr><th>Product</th><th>ID</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${list.map((p) => {
                const st = computeStockStatus(p.stock, p.reorderLevel);
                return `
                  <tr>
                    <td>
                      <div style="display:flex; align-items:center; gap:10px;">
                        <img src="${esc(p.image)}" alt="${esc(p.name)}" width="46" height="36" style="border-radius:7px; object-fit:cover;">
                        <strong>${esc(p.name)}</strong>
                      </div>
                    </td>
                    <td>${esc(p.id)}</td>
                    <td>${esc(p.category)}</td>
                    <td class="fw-700 text-maroon">${formatPeso(p.price)} / ${esc(p.unit)}</td>
                    <td>${p.stock} ${esc(p.unit)}</td>
                    <td>${badgeHtml(st)}</td>
                    <td>
                      <div style="display:flex; gap:6px;">
                        <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubCustomer.viewProduct('${esc(p.id)}')">View Details</button>
                        ${canEdit ? `<button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openProductForm('${esc(p.id)}')">Edit</button>` : ''}
                        ${canEdit ? `<button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.deleteProduct('${esc(p.id)}')">Delete</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="product-grid">
          ${list.map((p) => {
            const st = computeStockStatus(p.stock, p.reorderLevel);
            return `
              <div class="product-card">
                <div class="product-img-wrap">
                  <img src="${esc(p.image)}" alt="${esc(p.name)}" class="product-img" loading="lazy">
                  <span class="badge badge-maroon" style="position:absolute; top:10px; left:10px;">${esc(p.category)}</span>
                  <span style="position:absolute; top:10px; right:10px;">${badgeHtml(st)}</span>
                </div>
                <div class="product-body">
                  <div style="display:flex; justify-content:space-between; gap:8px;">
                    <h4 style="margin:0 0 4px; font-size:15.5px; font-weight:700;">${esc(p.name)}</h4>
                    <small class="text-muted fw-700">${esc(p.id)}</small>
                  </div>
                  <p class="text-muted" style="font-size:12px; margin:0 0 10px; flex:1;">${esc(p.description)}</p>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <strong class="text-maroon">${formatPeso(p.price)} / ${esc(p.unit)}</strong>
                    <span class="text-muted" style="font-size:12px;">Stock: ${p.stock} ${esc(p.unit)}</span>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-outline" style="flex:1;" onclick="MeatHubCustomer.viewProduct('${esc(p.id)}')">View Details</button>
                    ${canEdit ? `<button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="MeatHubAdmin.openProductForm('${esc(p.id)}')">Edit</button>` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderCategories(app) {
    const q = (app.ui.catSearch || '').trim().toLowerCase();
    const list = app.state.categories.filter((c) => !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    return `
      <div class="card toolbar">
        <input type="text" class="form-control" style="max-width:280px;" placeholder="Search categories..." value="${esc(app.ui.catSearch || '')}" oninput="MeatHubAdmin.setUi('catSearch', this.value)">
        <button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openCategoryForm()">+ Add Category</button>
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead><tr><th>Category Name</th><th>Description</th><th>Number of Products</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${list.map((c) => {
              const count = app.state.products.filter((p) => p.category === c.name).length;
              return `
                <tr>
                  <td><strong class="text-maroon" style="cursor:pointer;" onclick="MeatHubAdmin.openCategoryProducts('${esc(c.name)}')">${esc(c.name)}</strong></td>
                  <td>${esc(c.description)}</td>
                  <td><strong>${count}</strong></td>
                  <td>${badgeHtml(c.status)}</td>
                  <td>
                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.openCategoryProducts('${esc(c.name)}')">View Products</button>
                      <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openCategoryForm('${esc(c.id)}')">Edit</button>
                      <button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.deleteCategory('${esc(c.id)}')">Delete</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCustomers(app) {
    const q = (app.ui.custSearch || '').trim().toLowerCase();
    const st = app.ui.custStatus || 'All';
    const list = app.state.customers.filter((c) => {
      const matchQ = !q || c.fullName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
      const matchSt = st === 'All' || c.status === st;
      return matchQ && matchSt;
    });

    return `
      <div class="card toolbar">
        <div class="toolbar-group">
          <input type="text" class="form-control" style="max-width:260px;" placeholder="Search customers..." value="${esc(app.ui.custSearch || '')}" oninput="MeatHubAdmin.setUi('custSearch', this.value)">
          <select class="form-control" style="max-width:160px;" onchange="MeatHubAdmin.setUi('custStatus', this.value)">
            <option value="All" ${st === 'All' ? 'selected' : ''}>All Statuses</option>
            <option value="Active" ${st === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Inactive" ${st === 'Inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead>
            <tr><th>Customer ID</th><th>Full Name</th><th>Contact Number</th><th>Email Address</th><th>Delivery Address</th><th>Total Orders</th><th>Total Purchases</th><th>Account Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((c) => {
              const cOrders = app.state.orders.filter((o) => o.customerId === c.id);
              const totalPurch = cOrders.filter((o) => o.orderStatus !== 'Cancelled').reduce((s, o) => s + calcOrderTotal(o), 0);
              return `
                <tr>
                  <td class="fw-700">${esc(c.id)}</td>
                  <td>${esc(c.fullName)}</td>
                  <td>${esc(c.contact)}</td>
                  <td>${esc(c.email)}</td>
                  <td style="max-width:210px;">${esc(c.address)}</td>
                  <td>${cOrders.length}</td>
                  <td class="fw-700 text-maroon">${formatPeso(totalPurch)}</td>
                  <td>${badgeHtml(c.status)}</td>
                  <td>
                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.viewCustomer('${esc(c.id)}')">View</button>
                      <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.editCustomer('${esc(c.id)}')">Edit</button>
                      <button type="button" class="btn btn-sm ${c.status === 'Active' ? 'btn-danger' : 'btn-success'}" onclick="MeatHubAdmin.toggleCustomer('${esc(c.id)}')">
                        ${c.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderOrders(app) {
    const q = (app.ui.ordSearch || '').trim().toLowerCase();
    const ordSt = app.ui.ordStatus || 'All';
    const paySt = app.ui.ordPayStatus || 'All';
    const ordDate = app.ui.ordDate || '';

    const list = app.state.orders.filter((o) => {
      const matchQ = !q || o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
      const matchOrd = ordSt === 'All' || o.orderStatus === ordSt;
      const matchPay = paySt === 'All' || o.paymentStatus === paySt;
      const matchDate = !ordDate || o.date === ordDate;
      return matchQ && matchOrd && matchPay && matchDate;
    });

    return `
      <div class="card toolbar">
        <div class="toolbar-group">
          <input type="text" class="form-control" style="max-width:220px;" placeholder="Search order ID or customer..." value="${esc(app.ui.ordSearch || '')}" oninput="MeatHubAdmin.setUi('ordSearch', this.value)">
          <input type="date" class="form-control" style="max-width:155px;" value="${esc(ordDate)}" onchange="MeatHubAdmin.setUi('ordDate', this.value)">
          <select class="form-control" style="max-width:175px;" onchange="MeatHubAdmin.setUi('ordStatus', this.value)">
            <option value="All">All Order Statuses</option>
            ${['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'].map((s) => `<option value="${s}" ${ordSt === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:165px;" onchange="MeatHubAdmin.setUi('ordPayStatus', this.value)">
            <option value="All">All Payment Status</option>
            ${['Unpaid', 'Paid', 'Partially Paid', 'Refunded'].map((s) => `<option value="${s}" ${paySt === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead>
            <tr><th>Order ID</th><th>Customer &amp; Delivery Address</th><th>Order Date</th><th>Items</th><th>Total Amount</th><th>Payment Method</th><th>Payment Status</th><th>Order Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((o) => `
              <tr>
                <td class="fw-700">${esc(o.id)}</td>
                <td style="min-width:220px;">
                  <div class="fw-700">${esc(o.customerName)}</div>
                  <div class="text-muted" style="font-size:11.5px; line-height:1.35;">${esc(o.fulfillment)} · ${esc(o.address)}</div>
                </td>
                <td>${esc(o.date)}</td>
                <td>${(o.items || []).length}</td>
                <td class="fw-700 text-maroon">${formatPeso(calcOrderTotal(o))}</td>
                <td>${esc(o.paymentMethod)}</td>
                <td>${badgeHtml(o.paymentStatus)}</td>
                <td>${badgeHtml(o.orderStatus)}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubCustomer.viewOrderDetails('${esc(o.id)}')">View Details</button>
                    <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openOrderModal('${esc(o.id)}')">Update Status</button>
                    ${o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Completed' ? `<button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.cancelOrderConfirm('${esc(o.id)}')">Cancel</button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderTransactions(app) {
    const q = (app.ui.txSearch || '').trim().toLowerCase();
    const pm = app.ui.txMethod || 'All';
    const ps = app.ui.txStatus || 'All';
    const txDate = app.ui.txDate || '';

    const list = app.state.transactions.filter((t) => {
      const matchQ = !q || t.id.toLowerCase().includes(q) || t.orderId.toLowerCase().includes(q) || t.customerName.toLowerCase().includes(q);
      const matchPm = pm === 'All' || t.paymentMethod === pm;
      const matchPs = ps === 'All' || t.paymentStatus === ps;
      const matchDate = !txDate || t.date === txDate;
      return matchQ && matchPm && matchPs && matchDate;
    });

    return `
      <div class="card toolbar">
        <div class="toolbar-group">
          <input type="text" class="form-control" style="max-width:220px;" placeholder="Search transaction or order..." value="${esc(app.ui.txSearch || '')}" oninput="MeatHubAdmin.setUi('txSearch', this.value)">
          <input type="date" class="form-control" style="max-width:155px;" value="${esc(txDate)}" onchange="MeatHubAdmin.setUi('txDate', this.value)">
          <select class="form-control" style="max-width:160px;" onchange="MeatHubAdmin.setUi('txMethod', this.value)">
            <option value="All">All Methods</option>
            ${['Cash', 'Cash on Delivery', 'Cash on Pickup', 'GCash', 'Maya', 'Bank Transfer'].map((m) => `<option value="${m}" ${pm === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:155px;" onchange="MeatHubAdmin.setUi('txStatus', this.value)">
            <option value="All">All Payment Status</option>
            ${['Paid', 'Unpaid', 'Partially Paid', 'Refunded'].map((s) => `<option value="${s}" ${ps === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openRecordTxModal()">+ Record Sale Transaction</button>
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead>
            <tr><th>Transaction ID</th><th>Order ID</th><th>Customer</th><th>Transaction Date</th><th>Payment Method</th><th>Reference</th><th>Subtotal</th><th>Total Amount</th><th>Payment Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((t) => `
              <tr>
                <td class="fw-700">${esc(t.id)}</td>
                <td>${esc(t.orderId)}</td>
                <td>${esc(t.customerName)}</td>
                <td>${esc(t.date)}</td>
                <td>${esc(t.paymentMethod)}</td>
                <td>${esc(t.transactionReference || '—')}</td>
                <td>${formatPeso(t.subtotal)}</td>
                <td class="fw-700 text-maroon">${formatPeso(t.totalAmount)}</td>
                <td>${badgeHtml(t.paymentStatus)}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.viewTransaction('${esc(t.id)}')">View Details</button>
                    <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.printReceipt('${esc(t.id)}')">Print Receipt</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderInventory(app) {
    const q = (app.ui.invSearch || '').trim().toLowerCase();
    const cat = app.ui.invCat || 'All';
    const stFilter = app.ui.invStatus || 'All';

    const list = app.state.products.filter((p) => {
      const st = computeStockStatus(p.stock, p.reorderLevel);
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || (p.batchNumber || '').toLowerCase().includes(q);
      const matchCat = cat === 'All' || p.category === cat;
      const matchSt = stFilter === 'All' || st === stFilter;
      return matchQ && matchCat && matchSt;
    });

    return `
      <div class="card toolbar">
        <div class="toolbar-group">
          <input type="text" class="form-control" style="max-width:230px;" placeholder="Search product, ID, or batch..." value="${esc(app.ui.invSearch || '')}" oninput="MeatHubAdmin.setUi('invSearch', this.value)">
          <select class="form-control" style="max-width:165px;" onchange="MeatHubAdmin.setUi('invCat', this.value)">
            <option value="All">All Categories</option>
            ${app.state.categories.map((c) => `<option value="${esc(c.name)}" ${cat === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:160px;" onchange="MeatHubAdmin.setUi('invStatus', this.value)">
            <option value="All" ${stFilter === 'All' ? 'selected' : ''}>All Stock Status</option>
            <option value="In Stock" ${stFilter === 'In Stock' ? 'selected' : ''}>In Stock</option>
            <option value="Low Stock" ${stFilter === 'Low Stock' ? 'selected' : ''}>Low Stock</option>
            <option value="Out of Stock" ${stFilter === 'Out of Stock' ? 'selected' : ''}>Out of Stock</option>
          </select>
        </div>
        <button type="button" class="btn btn-outline-maroon" onclick="MeatHubAdmin.viewStockMovements()">Stock Movement History</button>
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead>
            <tr><th>Product ID</th><th>Product Name</th><th>Category</th><th>Qty on Hand</th><th>Unit</th><th>Reorder Level</th><th>Expiration</th><th>Batch</th><th>Stock Status</th><th>Last Updated</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((p) => {
              const st = computeStockStatus(p.stock, p.reorderLevel);
              return `
                <tr>
                  <td class="fw-700">${esc(p.id)}</td>
                  <td>${esc(p.name)}</td>
                  <td>${esc(p.category)}</td>
                  <td class="fw-700">${p.stock}</td>
                  <td>${esc(p.unit)}</td>
                  <td>${p.reorderLevel}</td>
                  <td>${esc(p.expirationDate || '—')}</td>
                  <td>${esc(p.batchNumber || '—')}</td>
                  <td>${badgeHtml(st)}</td>
                  <td>${esc(p.updatedAt || '2026-12-09')}</td>
                  <td>
                    <div style="display:flex; gap:5px;">
                      <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.viewInventoryDetails('${esc(p.id)}')">View</button>
                      <button type="button" class="btn btn-sm btn-success" onclick="MeatHubAdmin.openStockModal('${esc(p.id)}', 'in')">+ In</button>
                      <button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.openStockModal('${esc(p.id)}', 'out')">- Out</button>
                      <button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openStockModal('${esc(p.id)}', 'set')">Update</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderStaff(app) {
    const isAdmin = app.session.role === 'Admin';
    const q = (app.ui.staffSearch || '').trim().toLowerCase();
    const list = app.state.staff.filter((s) =>
      !q || s.fullName.toLowerCase().includes(q) || s.username.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );

    return `
      <div class="card toolbar">
        <input type="text" class="form-control" style="max-width:280px;" placeholder="Search staff name, username, email..." value="${esc(app.ui.staffSearch || '')}" oninput="MeatHubAdmin.setUi('staffSearch', this.value)">
        ${isAdmin ? `<button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openStaffForm()">+ Add Staff</button>` : ''}
      </div>

      <div class="table-wrap">
        <table class="mh-table">
          <thead>
            <tr><th>Staff ID</th><th>Full Name</th><th>Username</th><th>Email</th><th>Contact Number</th><th>Role</th><th>Account Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${list.map((s) => `
              <tr>
                <td class="fw-700">${esc(s.id)}</td>
                <td>${esc(s.fullName)}</td>
                <td>${esc(s.username)}</td>
                <td>${esc(s.email)}</td>
                <td>${esc(s.contact)}</td>
                <td><span class="badge badge-maroon">${esc(s.role)}</span></td>
                <td>${badgeHtml(s.status)}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.viewStaff('${esc(s.id)}')">View</button>
                    ${isAdmin ? `<button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubAdmin.openStaffForm('${esc(s.id)}')">Edit</button>` : ''}
                    ${isAdmin && !s.isProtected ? (
                      s.status === 'Active'
                        ? `<button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.toggleStaffConfirm('${esc(s.id)}', 'Inactive')">Deactivate</button>`
                        : `<button type="button" class="btn btn-sm btn-success" onclick="MeatHubAdmin.toggleStaffConfirm('${esc(s.id)}', 'Active')">Activate</button>`
                    ) : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderReports(app) {
    const rType = app.ui.repType || 'Sales Report';
    const rCat = app.ui.repCat || 'All';
    const rProd = app.ui.repProd || 'All';
    const rOrdSt = app.ui.repOrdSt || 'All';
    const rPaySt = app.ui.repPaySt || 'All';
    const rFrom = app.ui.repFrom || '2026-12-01';
    const rTo = app.ui.repTo || new Date().toISOString().slice(0, 10);

    const orders = app.state.orders.filter((o) => {
      const inRange = o.date >= rFrom && o.date <= rTo;
      const matchOrdSt = rOrdSt === 'All' ? o.orderStatus !== 'Cancelled' : o.orderStatus === rOrdSt;
      const matchPaySt = rPaySt === 'All' || o.paymentStatus === rPaySt;
      const matchProd = rProd === 'All' || (o.items || []).some((it) => it.productId === rProd);
      const matchCat = rCat === 'All' || (o.items || []).some((it) => {
        const p = app.state.products.find((x) => x.id === it.productId);
        return p && p.category === rCat;
      });
      return inRange && matchOrdSt && matchPaySt && matchProd && matchCat;
    });

    const totalSales = orders.reduce((s, o) => s + calcOrderTotal(o), 0);
    const invVal = app.state.products
      .filter((p) => (rCat === 'All' || p.category === rCat) && (rProd === 'All' || p.id === rProd))
      .reduce((s, p) => s + p.price * p.stock, 0);
    const lowStock = app.state.products.filter((p) => computeStockStatus(p.stock, p.reorderLevel) !== 'In Stock');

    const catSales = {};
    orders.forEach((o) => (o.items || []).forEach((it) => {
      const p = app.state.products.find((x) => x.id === it.productId);
      const cat = p ? p.category : 'Fresh Meat';
      catSales[cat] = (catSales[cat] || 0) + it.qty * it.unitPrice;
    }));
    const catChart = Object.entries(catSales).map(([label, value]) => ({ label, shortLabel: label.split(' ')[0], value }));

    return `
      <div class="card toolbar">
        <div class="toolbar-group">
          <select class="form-control" style="max-width:185px;" onchange="MeatHubAdmin.setUi('repType', this.value)">
            ${['Sales Report', 'Product Sales Report', 'Inventory Report', 'Low Stock Report', 'Customer Report', 'Order Report', 'Transaction Report'].map((rt) => `<option value="${rt}" ${rType === rt ? 'selected' : ''}>${rt}</option>`).join('')}
          </select>
          <input type="date" class="form-control" style="max-width:145px;" value="${esc(rFrom)}" onchange="MeatHubAdmin.setUi('repFrom', this.value)">
          <input type="date" class="form-control" style="max-width:145px;" value="${esc(rTo)}" onchange="MeatHubAdmin.setUi('repTo', this.value)">
          <select class="form-control" style="max-width:150px;" onchange="MeatHubAdmin.setUi('repCat', this.value)">
            <option value="All">All Categories</option>
            ${app.state.categories.map((c) => `<option value="${esc(c.name)}" ${rCat === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:170px;" onchange="MeatHubAdmin.setUi('repProd', this.value)">
            <option value="All">All Products</option>
            ${app.state.products.map((p) => `<option value="${esc(p.id)}" ${rProd === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:155px;" onchange="MeatHubAdmin.setUi('repOrdSt', this.value)">
            <option value="All">Order Status: Active</option>
            ${['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'].map((s) => `<option value="${s}" ${rOrdSt === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:155px;" onchange="MeatHubAdmin.setUi('repPaySt', this.value)">
            <option value="All">All Payment Status</option>
            ${['Paid', 'Unpaid', 'Partially Paid', 'Refunded'].map((s) => `<option value="${s}" ${rPaySt === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-primary" onclick="MeatHubApp.toast('Report generated.', 'success'); MeatHubApp.render()">Generate Report</button>
          <button type="button" class="btn btn-outline-maroon" onclick="MeatHubAdmin.exportReportCsv()">Export CSV</button>
          <button type="button" class="btn btn-outline" onclick="window.print()">Print Report</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <div>
            <h3 style="margin:0;">${esc(rType)} — MeatHub Enterprise</h3>
            <small class="text-muted">Date Range: ${esc(rFrom)} to ${esc(rTo)} · MeatHub Enterprise Data Only</small>
          </div>
          <span class="badge badge-maroon">${esc(rCat)}</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Total Sales</div><div class="kpi-value text-maroon">${formatPeso(totalSales)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-value">${orders.length}</div></div>
          <div class="kpi-card"><div class="kpi-label">Low-Stock Products</div><div class="kpi-value" style="color:var(--mh-amber);">${lowStock.length}</div></div>
          <div class="kpi-card"><div class="kpi-label">Inventory Valuation</div><div class="kpi-value">${formatPeso(invVal)}</div></div>
        </div>

        <div class="grid-2">
          <div>
            <h4 style="margin:0 0 10px;">Sales by Category (₱)</h4>
            ${catChart.length ? buildBarChartSvg(catChart, { isCurrency: true }) : '<p class="text-muted">No sales data in range.</p>'}
          </div>
          <div>
            <h4 style="margin:0 0 10px;">Low-Stock Summary</h4>
            <div class="table-wrap">
              <table class="mh-table">
                <thead><tr><th>Product</th><th>Stock</th><th>Reorder</th><th>Status</th></tr></thead>
                <tbody>
                  ${lowStock.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.stock} ${esc(p.unit)}</td><td>${p.reorderLevel}</td><td>${badgeHtml(computeStockStatus(p.stock, p.reorderLevel))}</td></tr>`).join('') || '<tr><td colspan="4">All products well stocked.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSettings(app) {
    const s = app.state.settings;
    return `
      <form onsubmit="MeatHubAdmin.saveSettings(event)" class="grid-2" style="align-items:start; margin-bottom:18px;">
        <div class="card">
          <h3 style="margin:0 0 16px;">Business &amp; Admin Profile</h3>
          <div class="form-group"><label class="form-label">Business Name</label><input id="setBizName" class="form-control" value="${esc(s.businessName)}" required></div>
          <div class="form-group"><label class="form-label">Business Description</label><textarea id="setBizDesc" class="form-control" rows="2">${esc(s.description)}</textarea></div>
          <div class="form-group"><label class="form-label">Contact Number</label><input id="setBizPhone" class="form-control" value="${esc(s.contactNumber)}"></div>
          <div class="form-group"><label class="form-label">Email Address</label><input id="setBizEmail" class="form-control" value="${esc(s.email)}"></div>
          <div class="form-group"><label class="form-label">Business Address</label><input id="setBizAddr" class="form-control" value="${esc(s.address)}"></div>
          <div class="form-group"><label class="form-label">Admin Display Name</label><input id="setAdminName" class="form-control" value="${esc(s.adminName)}"></div>
        </div>

        <div class="card">
          <h3 style="margin:0 0 16px;">Order &amp; Inventory Settings</h3>
          <div class="form-group"><label class="form-label">Default Reorder Level</label><input type="number" id="setReorder" class="form-control" value="${s.defaultReorderLevel}"></div>
          <div class="form-group"><label class="form-label">Delivery Fee (₱)</label><input type="number" id="setDeliveryFee" class="form-control" value="${s.deliveryFee}"></div>
          <div class="form-group">
            <label class="form-label">Deduct Stock Automatically On</label>
            <select id="setDeductOn" class="form-control">
              <option value="Pending" ${s.deductStockOn === 'Pending' ? 'selected' : ''}>Order Placement (Pending)</option>
              <option value="Confirmed" ${s.deductStockOn === 'Confirmed' ? 'selected' : ''}>Order Confirmed</option>
              <option value="Completed" ${s.deductStockOn === 'Completed' ? 'selected' : ''}>Order Completed</option>
            </select>
          </div>
          <div class="form-group" style="display:flex; gap:18px;">
            <label style="font-size:13px; font-weight:600;"><input type="checkbox" id="setLowNotif" ${s.lowStockNotifications ? 'checked' : ''}> Low Stock Notifications</label>
            <label style="font-size:13px; font-weight:600;"><input type="checkbox" id="setExpAlerts" ${s.expirationAlerts ? 'checked' : ''}> Expiration Alerts</label>
          </div>
          <div style="display:flex; gap:10px; margin-top:20px;">
            <button type="submit" class="btn btn-primary">Save Changes</button>
            <button type="button" class="btn btn-outline" onclick="MeatHubApp.render()">Cancel</button>
          </div>
        </div>
      </form>

      <div class="grid-2" style="align-items:start;">
        <form onsubmit="MeatHubAdmin.changePassword(event)" class="card">
          <h3 style="margin:0 0 14px;">Password Settings</h3>
          <div class="form-group"><label class="form-label">Current Password</label><input type="password" id="pwCurrent" class="form-control" required></div>
          <div class="form-group"><label class="form-label">New Password</label><input type="password" id="pwNew" class="form-control" required></div>
          <button type="submit" class="btn btn-outline-maroon">Update Password</button>
        </form>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
            <div>
              <h3 style="margin:0;">Read-Only Integration API</h3>
              <small class="text-muted">Manage approved external BI read-only API tokens (e.g., JO Company BI System)</small>
            </div>
            <button type="button" class="btn btn-sm btn-primary" onclick="MeatHubAdmin.openIntegrationModal()">Manage Tokens</button>
          </div>
          <div style="font-size:12.5px; color:var(--mh-muted); line-height:1.5;">
            <div><strong>API Docs:</strong> <code>/api/integration/v1/docs</code></div>
            <div><strong>Permitted Mode:</strong> Strictly Read-Only (<code>GET</code> only)</div>
            <div><strong>Approval:</strong> Only tokens marked <strong>Approved</strong> by an Administrator can query permitted scopes.</div>
          </div>
        </div>
      </div>
    `;
  }

  return {
    renderAdminShell,
    setUi(k, v) { window.MeatHubApp.ui[k] = v; window.MeatHubApp.render(); },
    setDashRange(r) { window.MeatHubApp.ui.dashRange = r; window.MeatHubApp.render(); },
    setDashDate(k, v) { window.MeatHubApp.ui[k] = v; window.MeatHubApp.render(); },
    openLowStockInventory() {
      const app = window.MeatHubApp;
      app.ui.invStatus = 'Low Stock';
      app.adminPage = 'inventory';
      app.render();
    },
    openCategoryProducts(catName) {
      const app = window.MeatHubApp;
      app.ui.prodCat = catName;
      app.adminPage = 'products';
      app.render();
    },
    openProductForm(id = null) {
      const app = window.MeatHubApp;
      const p = id ? app.state.products.find((x) => x.id === id) : null;
      app.openModal(
        p ? `Edit Product — ${p.name}` : 'Add New Meat Product',
        `
          <form id="prodForm" onsubmit="MeatHubAdmin.saveProduct(event, '${esc(id || '')}')">
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Product ID</label><input id="pfId" class="form-control" value="${esc(p ? p.id : 'FM-' + Date.now().toString().slice(-3))}" ${p ? 'readonly' : ''} required></div>
              <div class="form-group"><label class="form-label">Product Name</label><input id="pfName" class="form-control" value="${esc(p ? p.name : '')}" required></div>
              <div class="form-group">
                <label class="form-label">Category</label>
                <select id="pfCat" class="form-control">
                  ${app.state.categories.map((c) => `<option value="${esc(c.name)}" ${p && p.category === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Unit of Measurement</label>
                <select id="pfUnit" class="form-control">
                  <option value="kg" ${!p || p.unit === 'kg' ? 'selected' : ''}>kg</option>
                  <option value="pack" ${p && p.unit === 'pack' ? 'selected' : ''}>pack</option>
                </select>
              </div>
              <div class="form-group"><label class="form-label">Unit Price (₱)</label><input type="number" step="0.01" id="pfPrice" class="form-control" value="${p ? p.price : ''}" required></div>
              <div class="form-group"><label class="form-label">Quantity on Hand</label><input type="number" step="0.5" id="pfStock" class="form-control" value="${p ? p.stock : 10}" required></div>
              <div class="form-group"><label class="form-label">Reorder Level</label><input type="number" id="pfReorder" class="form-control" value="${p ? p.reorderLevel : app.state.settings.defaultReorderLevel}" required></div>
              <div class="form-group"><label class="form-label">Product Image Path</label><input id="pfImage" class="form-control" value="${esc(p ? p.image : 'images/products/pork-belly.jpg')}"></div>
              <div class="form-group"><label class="form-label">Batch Number</label><input id="pfBatch" class="form-control" value="${esc(p ? p.batchNumber : 'B-MH-2612')}"></div>
              <div class="form-group"><label class="form-label">Expiration Date</label><input type="date" id="pfExp" class="form-control" value="${esc(p ? p.expirationDate : '2026-12-20')}"></div>
            </div>
            <div class="form-group"><label class="form-label">Description</label><textarea id="pfDesc" class="form-control" rows="2">${esc(p ? p.description : '')}</textarea></div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="prodForm" class="btn btn-primary">Save Product</button>`,
        'modal-lg'
      );
    },
    async saveProduct(e, existingId) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const payload = {
        id: document.getElementById('pfId').value.trim(),
        name: document.getElementById('pfName').value.trim(),
        category: document.getElementById('pfCat').value,
        unit: document.getElementById('pfUnit').value,
        price: Number(document.getElementById('pfPrice').value),
        stock: Number(document.getElementById('pfStock').value),
        reorderLevel: Number(document.getElementById('pfReorder').value),
        image: document.getElementById('pfImage').value.trim(),
        batchNumber: document.getElementById('pfBatch').value.trim(),
        expirationDate: document.getElementById('pfExp').value,
        description: document.getElementById('pfDesc').value.trim()
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/products', existingId ? 'PUT' : 'POST', payload);
          await app.refreshFromBackend();
        } else {
          payload.status = computeStockStatus(payload.stock, payload.reorderLevel);
          payload.updatedAt = new Date().toISOString().slice(0, 10);
          if (existingId) {
            const idx = app.state.products.findIndex((x) => x.id === existingId);
            if (idx >= 0) app.state.products[idx] = payload;
          } else {
            if (app.state.products.some((x) => x.id === payload.id)) return app.toast('Product ID already exists.', 'error');
            app.state.products.unshift(payload);
          }
          app.persist();
        }
        app.closeModal();
        app.toast(`Product "${payload.name}" saved.`, 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    deleteProduct(id) {
      const app = window.MeatHubApp;
      const p = app.state.products.find((x) => x.id === id);
      if (!p) return;
      app.confirmModal('Delete Product', `Are you sure you want to delete <strong>${esc(p.name)}</strong>?`, async () => {
        try {
          if (window.MeatHubApi.isBackendMode) {
            await window.MeatHubApi.request(`/api/products?id=${encodeURIComponent(id)}`, 'DELETE');
            await app.refreshFromBackend();
          } else {
            app.state.products = app.state.products.filter((x) => x.id !== id);
            app.persist();
          }
          app.toast('Product deleted.', 'info');
          app.render();
        } catch (err) {
          app.toast(err.message, 'error');
        }
      }, 'Delete');
    },
    openCategoryForm(id = null) {
      const app = window.MeatHubApp;
      const c = id ? app.state.categories.find((x) => x.id === id) : null;
      app.openModal(
        c ? 'Edit Category' : 'Add Category',
        `
          <form id="catForm" onsubmit="MeatHubAdmin.saveCategory(event, '${esc(id || '')}')">
            <div class="form-group"><label class="form-label">Category Name</label><input id="cfName" class="form-control" value="${esc(c ? c.name : '')}" required></div>
            <div class="form-group"><label class="form-label">Description</label><textarea id="cfDesc" class="form-control" rows="2">${esc(c ? c.description : '')}</textarea></div>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select id="cfStatus" class="form-control">
                <option value="Active" ${!c || c.status === 'Active' ? 'selected' : ''}>Active</option>
                <option value="Inactive" ${c && c.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="catForm" class="btn btn-primary">Save Category</button>`,
        'modal-sm'
      );
    },
    async saveCategory(e, id) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const payload = {
        id: id || `CAT-${Date.now().toString().slice(-4)}`,
        name: document.getElementById('cfName').value.trim(),
        description: document.getElementById('cfDesc').value.trim(),
        status: document.getElementById('cfStatus').value
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/categories', id ? 'PUT' : 'POST', payload);
          await app.refreshFromBackend();
        } else {
          if (id) {
            const cat = app.state.categories.find((x) => x.id === id);
            if (cat) {
              const old = cat.name;
              Object.assign(cat, payload);
              if (old !== payload.name) app.state.products.forEach((p) => { if (p.category === old) p.category = payload.name; });
            }
          } else app.state.categories.push(payload);
          app.persist();
        }
        app.closeModal();
        app.toast('Category saved.', 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    async deleteCategory(id) {
      const app = window.MeatHubApp;
      const cat = app.state.categories.find((x) => x.id === id);
      if (!cat) return;
      const count = app.state.products.filter((p) => p.category === cat.name).length;
      if (count > 0) {
        return app.toast(`Cannot delete "${cat.name}" while ${count} products are assigned to it.`, 'error');
      }
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request(`/api/categories?id=${encodeURIComponent(id)}`, 'DELETE');
          await app.refreshFromBackend();
        } else {
          app.state.categories = app.state.categories.filter((x) => x.id !== id);
          app.persist();
        }
        app.toast('Category deleted.', 'info');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    viewCustomer(id) {
      const app = window.MeatHubApp;
      const c = app.state.customers.find((x) => x.id === id);
      if (!c) return;
      const cOrders = app.state.orders.filter((o) => o.customerId === c.id);
      const cOrderIds = new Set(cOrders.map((o) => o.id));
      const cTxs = app.state.transactions.filter((t) => cOrderIds.has(t.orderId) || t.customerName === c.fullName);
      const total = cOrders.filter((o) => o.orderStatus !== 'Cancelled').reduce((s, o) => s + calcOrderTotal(o), 0);
      app.openModal(
        `Customer — ${c.fullName}`,
        `
          <div style="margin-bottom:14px;">
            <div><strong>ID:</strong> ${esc(c.id)} · ${badgeHtml(c.status)}</div>
            <div><strong>Email:</strong> ${esc(c.email)} · <strong>Contact:</strong> ${esc(c.contact)}</div>
            <div style="margin-top:4px;"><strong>Delivery Address:</strong> ${esc(c.address)}</div>
            ${c.regionName ? `
              <div class="address-preview" style="margin-top:8px;">
                <div><strong>Region:</strong> ${esc(c.regionName)} · <strong>Province:</strong> ${esc(c.provinceName)}</div>
                <div><strong>City/Municipality:</strong> ${esc(c.cityName)} · <strong>Barangay:</strong> ${esc(c.barangayName)}</div>
                <div><strong>House / Street / Bldg:</strong> ${esc(c.streetAddress)}</div>
              </div>
            ` : ''}
            <div style="margin-top:8px;"><strong>Total Purchases:</strong> <span class="text-maroon fw-700">${formatPeso(total)}</span></div>
          </div>
          <h4 style="margin:0 0 8px;">Order History (${cOrders.length})</h4>
          <div class="table-wrap" style="margin-bottom:14px;">
            <table class="mh-table">
              <thead><tr><th>Order ID</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>${cOrders.map((o) => `<tr><td>${esc(o.id)}</td><td>${esc(o.date)}</td><td>${formatPeso(calcOrderTotal(o))}</td><td>${badgeHtml(o.orderStatus)}</td></tr>`).join('') || '<tr><td colspan="4">No orders yet.</td></tr>'}</tbody>
            </table>
          </div>
          <h4 style="margin:0 0 8px;">Recent Transactions (${cTxs.length})</h4>
          <div class="table-wrap">
            <table class="mh-table">
              <thead><tr><th>Transaction ID</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>${cTxs.map((t) => `<tr><td>${esc(t.id)}</td><td>${esc(t.paymentMethod)}</td><td>${formatPeso(t.totalAmount)}</td><td>${badgeHtml(t.paymentStatus)}</td></tr>`).join('') || '<tr><td colspan="4">No transactions yet.</td></tr>'}</tbody>
            </table>
          </div>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
        'modal-lg'
      );
    },
    editCustomer(id) {
      const app = window.MeatHubApp;
      const c = app.state.customers.find((x) => x.id === id);
      if (!c) return;
      app.openModal(
        `Edit Customer — ${c.fullName}`,
        `
          <form id="custForm" onsubmit="MeatHubAdmin.saveCustomer(event, '${esc(id)}')">
            <div class="form-group"><label class="form-label">Full Name</label><input id="ecfName" class="form-control" value="${esc(c.fullName)}" required></div>
            <div class="form-group"><label class="form-label">Email</label><input id="ecfEmail" class="form-control" value="${esc(c.email)}" required></div>
            <div class="form-group"><label class="form-label">Contact Number</label><input id="ecfContact" class="form-control" value="${esc(c.contact)}" required></div>
            <div class="form-group"><label class="form-label">Delivery Address</label><textarea id="ecfAddr" class="form-control" rows="2" required>${esc(c.address)}</textarea></div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="custForm" class="btn btn-primary">Save Customer</button>`,
        'modal-sm'
      );
    },
    async saveCustomer(e, id) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const payload = {
        id,
        fullName: document.getElementById('ecfName').value.trim(),
        email: document.getElementById('ecfEmail').value.trim(),
        contact: document.getElementById('ecfContact').value.trim(),
        address: document.getElementById('ecfAddr').value.trim()
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/customers', 'PUT', payload);
          await app.refreshFromBackend();
        } else {
          const c = app.state.customers.find((x) => x.id === id);
          if (c) Object.assign(c, payload);
          app.persist();
        }
        app.closeModal();
        app.toast('Customer updated.', 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    async toggleCustomer(id) {
      const app = window.MeatHubApp;
      const c = app.state.customers.find((x) => x.id === id);
      if (!c) return;
      const next = c.status === 'Active' ? 'Inactive' : 'Active';
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/customers', 'PATCH', { id, status: next });
          await app.refreshFromBackend();
        } else {
          c.status = next;
          app.persist();
        }
        app.toast(`Customer account marked ${next}.`, 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    openOrderModal(orderId) {
      const app = window.MeatHubApp;
      const o = app.state.orders.find((x) => x.id === orderId);
      if (!o) return;
      app.openModal(
        `Update Order ${o.id}`,
        `
          <div style="background:var(--mh-cream); border:1px solid var(--mh-border); border-radius:10px; padding:10px 12px; margin-bottom:14px; font-size:12.5px;">
            <div><strong>Customer:</strong> ${esc(o.customerName)} (${esc(o.fulfillment)})</div>
            <div class="text-muted" style="margin-top:3px;"><strong>Address:</strong> ${esc(o.address)}</div>
          </div>
          <form id="ordUpdateForm" onsubmit="MeatHubAdmin.saveOrderUpdate(event, '${esc(o.id)}')">
            <div class="form-group">
              <label class="form-label">Order Status</label>
              <select id="uoStatus" class="form-control">
                ${['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'].map((s) => `<option value="${s}" ${o.orderStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Payment Status</label>
              <select id="uoPay" class="form-control">
                ${['Unpaid', 'Paid', 'Partially Paid', 'Refunded'].map((s) => `<option value="${s}" ${o.paymentStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="ordUpdateForm" class="btn btn-primary">Update Order</button>`,
        'modal-sm'
      );
    },
    async saveOrderUpdate(e, orderId) {
      e.preventDefault();
      const orderStatus = document.getElementById('uoStatus').value;
      const paymentStatus = document.getElementById('uoPay').value;
      await this.applyOrderStatus(orderId, orderStatus, paymentStatus);
      window.MeatHubApp.closeModal();
    },
    cancelOrderConfirm(orderId) {
      window.MeatHubApp.confirmModal('Cancel Order', `Are you sure you want to cancel order <strong>${esc(orderId)}</strong>?`, async () => {
        await this.applyOrderStatus(orderId, 'Cancelled', null);
      }, 'Cancel Order');
    },
    async applyOrderStatus(orderId, orderStatus, paymentStatus) {
      const app = window.MeatHubApp;
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/orders', 'PATCH', { id: orderId, orderStatus, paymentStatus });
          await app.refreshFromBackend();
        } else {
          const o = app.state.orders.find((x) => x.id === orderId);
          if (!o) return;
          const now = new Date();
          const today = now.toISOString().slice(0, 10);
          const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
          if (orderStatus && orderStatus !== o.orderStatus) {
            o.orderStatus = orderStatus;
            o.timeline = o.timeline || [];
            o.timeline.push({ status: orderStatus, at: stamp });
          }
          if (paymentStatus) o.paymentStatus = paymentStatus;
          const triggers = app.state.settings.deductStockOn === 'Completed' ? ['Completed'] : ['Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed'];
          if (!o.stockDeducted && triggers.includes(o.orderStatus)) {
            (o.items || []).forEach((it) => {
              const p = app.state.products.find((x) => x.id === it.productId);
              if (p) {
                const prev = p.stock;
                p.stock = Number(Math.max(0, p.stock - it.qty).toFixed(2));
                p.status = computeStockStatus(p.stock, p.reorderLevel);
                app.state.stockMovements.unshift({
                  id: `MOV-${Date.now()}`, productId: p.id, productName: p.name, type: 'Stock Out',
                  qty: it.qty, previousStock: prev, newStock: p.stock, note: `Order ${o.id} (${o.orderStatus})`,
                  actorName: app.session.fullName, createdAt: stamp
                });
              }
            });
            o.stockDeducted = true;
          }
          if (o.orderStatus === 'Cancelled' && o.stockDeducted) {
            (o.items || []).forEach((it) => {
              const p = app.state.products.find((x) => x.id === it.productId);
              if (p) {
                const prev = p.stock;
                p.stock = Number((p.stock + it.qty).toFixed(2));
                p.status = computeStockStatus(p.stock, p.reorderLevel);
                app.state.stockMovements.unshift({
                  id: `MOV-${Date.now()}`, productId: p.id, productName: p.name, type: 'Stock In',
                  qty: it.qty, previousStock: prev, newStock: p.stock, note: `Cancelled ${o.id}`,
                  actorName: app.session.fullName, createdAt: stamp
                });
              }
            });
            o.stockDeducted = false;
            if (o.paymentStatus === 'Paid') o.paymentStatus = 'Refunded';
          }
          const tx = app.state.transactions.find((t) => t.orderId === o.id);
          if (tx) tx.paymentStatus = o.paymentStatus;
          app.persist();
        }
        app.toast(`Order ${orderId} updated.`, 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    openRecordTxModal() {
      const app = window.MeatHubApp;
      app.openModal(
        'Record Walk-In Sales Transaction',
        `
          <form id="txForm" onsubmit="MeatHubAdmin.saveWalkInTx(event)">
            <div class="form-group"><label class="form-label">Customer Name</label><input id="txCust" class="form-control" value="Walk-In Customer" required></div>
            <div class="form-group"><label class="form-label">Reference Order ID</label><input id="txOrdId" class="form-control" value="WALK-IN-${Date.now().toString().slice(-4)}" required></div>
            <div class="form-group"><label class="form-label">Payment Method</label>
              <select id="txPm" class="form-control">
                <option>Cash</option><option>GCash</option><option>Maya</option><option>Bank Transfer</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Transaction Reference (Optional)</label><input id="txRef" class="form-control" maxlength="120" placeholder="e.g., GCASH-123456"></div>
            <div class="form-group"><label class="form-label">Total Amount (₱)</label><input type="number" step="0.01" id="txAmt" class="form-control" required></div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="txForm" class="btn btn-primary">Record Sale</button>`,
        'modal-sm'
      );
    },
    async saveWalkInTx(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const amt = Number(document.getElementById('txAmt').value);
      const payload = {
        customerName: document.getElementById('txCust').value.trim(),
        orderId: document.getElementById('txOrdId').value.trim(),
        paymentMethod: document.getElementById('txPm').value,
        transactionReference: (document.getElementById('txRef')?.value || '').trim(),
        subtotal: amt,
        totalAmount: amt,
        paymentStatus: 'Paid',
        date: new Date().toISOString().slice(0, 10)
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/transactions', 'POST', payload);
          await app.refreshFromBackend();
        } else {
          app.state.transactions.unshift({ id: `TXN-2026-${Date.now().toString().slice(-5)}`, ...payload });
          app.persist();
        }
        app.closeModal();
        app.toast('Sales transaction recorded.', 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    viewTransaction(txId) {
      const app = window.MeatHubApp;
      const t = app.state.transactions.find((x) => x.id === txId);
      if (!t) return;
      const o = app.state.orders.find((x) => x.id === t.orderId);
      app.openModal(
        `Transaction ${t.id}`,
        `
          <div style="margin-bottom:12px;">
            <div><strong>Transaction ID:</strong> ${esc(t.id)}</div>
            <div><strong>Order ID:</strong> ${esc(t.orderId)}</div>
            <div><strong>Customer:</strong> ${esc(t.customerName)}</div>
            <div><strong>Date:</strong> ${esc(t.date)} · <strong>Method:</strong> ${esc(t.paymentMethod)}</div>
            ${t.transactionReference ? `<div><strong>Transaction Reference:</strong> ${esc(t.transactionReference)}</div>` : ''}
            <div><strong>Status:</strong> ${badgeHtml(t.paymentStatus)}</div>
          </div>
          ${o ? `<div class="table-wrap"><table class="mh-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>${o.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${it.qty} ${esc(it.unit)}</td><td>${formatPeso(it.unitPrice)}</td><td>${formatPeso(it.qty * it.unitPrice)}</td></tr>`).join('')}</tbody></table></div>` : ''}
          <div style="text-align:right; margin-top:12px; font-size:17px;">Total: <strong class="text-maroon">${formatPeso(t.totalAmount)}</strong></div>
        `,
        `<button type="button" class="btn btn-outline-maroon" onclick="MeatHubAdmin.printReceipt('${esc(t.id)}')">Print Receipt</button>
         <button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`
      );
    },
    printReceipt(txId) {
      this.viewTransaction(txId);
      setTimeout(() => window.print(), 200);
    },
    openStockModal(productId, action) {
      const app = window.MeatHubApp;
      const p = app.state.products.find((x) => x.id === productId);
      if (!p) return;
      const label = action === 'in' ? 'Record Stock In' : action === 'out' ? 'Record Stock Out' : 'Update Stock Level';
      app.openModal(
        `${label} — ${p.name}`,
        `
          <form id="stockForm" onsubmit="MeatHubAdmin.saveStockAction(event, '${esc(productId)}', '${esc(action)}')">
            <div style="margin-bottom:12px;">Current Stock: <strong>${p.stock} ${esc(p.unit)}</strong> · Reorder Level: <strong>${p.reorderLevel}</strong></div>
            <div class="form-group"><label class="form-label">${action === 'set' ? 'New Stock Quantity' : 'Quantity'} (${esc(p.unit)})</label><input type="number" step="0.5" min="0" id="stQty" class="form-control" value="${action === 'set' ? p.stock : 5}" required></div>
            <div class="form-group"><label class="form-label">Batch Number</label><input id="stBatch" class="form-control" value="${esc(p.batchNumber || '')}"></div>
            <div class="form-group"><label class="form-label">Expiration Date</label><input type="date" id="stExp" class="form-control" value="${esc(p.expirationDate || '')}"></div>
            <div class="form-group"><label class="form-label">Movement Note</label><input id="stNote" class="form-control" placeholder="e.g., Cold storage restock"></div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="stockForm" class="btn btn-primary">Confirm Stock Update</button>`,
        'modal-sm'
      );
    },
    async saveStockAction(e, productId, action) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const qty = Number(document.getElementById('stQty').value);
      const batchNumber = document.getElementById('stBatch').value.trim();
      const expirationDate = document.getElementById('stExp').value;
      const note = document.getElementById('stNote').value.trim();
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/inventory', 'POST', { productId, action, qty, batchNumber, expirationDate, note });
          await app.refreshFromBackend();
        } else {
          const p = app.state.products.find((x) => x.id === productId);
          if (!p) return;
          const prev = p.stock;
          if (action === 'in') p.stock = Number((prev + qty).toFixed(2));
          else if (action === 'out') {
            if (qty > prev) return app.toast('Insufficient stock.', 'error');
            p.stock = Number((prev - qty).toFixed(2));
          } else p.stock = Number(qty.toFixed(2));
          p.batchNumber = batchNumber;
          p.expirationDate = expirationDate;
          p.status = computeStockStatus(p.stock, p.reorderLevel);
          p.updatedAt = new Date().toISOString().slice(0, 10);
          app.state.stockMovements.unshift({
            id: `MOV-${Date.now()}`, productId: p.id, productName: p.name,
            type: action === 'in' ? 'Stock In' : action === 'out' ? 'Stock Out' : 'Set Stock',
            qty, previousStock: prev, newStock: p.stock, note: note || action,
            actorName: app.session.fullName, createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
          });
          app.persist();
        }
        app.closeModal();
        const updatedP = app.state.products.find((x) => x.id === productId);
        if (updatedP && computeStockStatus(updatedP.stock, updatedP.reorderLevel) !== 'In Stock') {
          app.toast(`Alert: ${updatedP.name} is ${computeStockStatus(updatedP.stock, updatedP.reorderLevel)} (${updatedP.stock} ${updatedP.unit}).`, 'warning');
        } else {
          app.toast('Inventory updated.', 'success');
        }
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    viewStockMovements() {
      const app = window.MeatHubApp;
      app.openModal(
        'Stock Movement History',
        `
          <div class="table-wrap">
            <table class="mh-table">
              <thead><tr><th>Date/Time</th><th>Product</th><th>Type</th><th>Qty</th><th>Prev → New</th><th>Actor</th><th>Note</th></tr></thead>
              <tbody>
                ${(app.state.stockMovements || []).map((m) => `
                  <tr>
                    <td>${esc(m.createdAt)}</td>
                    <td>${esc(m.productName)}</td>
                    <td>${badgeHtml(m.type === 'Stock In' ? 'In Stock' : 'Low Stock')} ${esc(m.type)}</td>
                    <td>${m.qty}</td>
                    <td>${m.previousStock} &rarr; <strong>${m.newStock}</strong></td>
                    <td>${esc(m.actorName)}</td>
                    <td>${esc(m.note)}</td>
                  </tr>
                `).join('') || '<tr><td colspan="7">No stock movements logged yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
        'modal-lg'
      );
    },
    viewStaff(id) {
      const s = window.MeatHubApp.state.staff.find((x) => x.id === id);
      if (!s) return;
      window.MeatHubApp.openModal(
        `Staff Profile — ${s.fullName}`,
        `<div><strong>ID:</strong> ${esc(s.id)}</div><div><strong>Username:</strong> ${esc(s.username)}</div><div><strong>Email:</strong> ${esc(s.email)}</div><div><strong>Contact:</strong> ${esc(s.contact)}</div><div><strong>Role:</strong> ${esc(s.role)}</div><div><strong>Status:</strong> ${badgeHtml(s.status)}</div>`,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
        'modal-sm'
      );
    },
    openStaffForm(id = null) {
      const app = window.MeatHubApp;
      const s = id ? app.state.staff.find((x) => x.id === id) : null;
      app.openModal(
        s ? `Edit Staff — ${s.fullName}` : 'Add Staff Account',
        `
          <form id="staffForm" onsubmit="MeatHubAdmin.saveStaff(event, '${esc(id || '')}')">
            <div class="form-group"><label class="form-label">Full Name</label><input id="sfName" class="form-control" value="${esc(s ? s.fullName : '')}" required></div>
            <div class="form-group"><label class="form-label">Username</label><input id="sfUser" class="form-control" value="${esc(s ? s.username : '')}" required></div>
            <div class="form-group"><label class="form-label">Email</label><input type="email" id="sfEmail" class="form-control" value="${esc(s ? s.email : '')}" required></div>
            <div class="form-group"><label class="form-label">Contact Number</label><input id="sfContact" class="form-control" value="${esc(s ? s.contact : '')}"></div>
            <div class="form-group">
              <label class="form-label">Role</label>
              <select id="sfRole" class="form-control">
                <option value="Staff" ${!s || s.role === 'Staff' ? 'selected' : ''}>Staff</option>
                <option value="Manager" ${s && s.role === 'Manager' ? 'selected' : ''}>Manager</option>
                <option value="Admin" ${s && s.role === 'Admin' ? 'selected' : ''}>Admin</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">${s ? 'New Password (leave blank to keep current)' : 'Password'}</label><input type="password" id="sfPass" class="form-control" ${s ? '' : 'required'}></div>
          </form>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Cancel</button>
         <button type="submit" form="staffForm" class="btn btn-primary">Save Staff</button>`,
        'modal-sm'
      );
    },
    async saveStaff(e, id) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const payload = {
        id,
        fullName: document.getElementById('sfName').value.trim(),
        username: document.getElementById('sfUser').value.trim(),
        email: document.getElementById('sfEmail').value.trim(),
        contact: document.getElementById('sfContact').value.trim(),
        role: document.getElementById('sfRole').value,
        password: document.getElementById('sfPass').value
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/staff', id ? 'PUT' : 'POST', payload);
          await app.refreshFromBackend();
        } else {
          if (id) {
            const s = app.state.staff.find((x) => x.id === id);
            if (s) {
              s.fullName = payload.fullName; s.username = payload.username; s.email = payload.email;
              s.contact = payload.contact; s.role = payload.role;
              if (payload.password) s.password = payload.password;
            }
          } else {
            app.state.staff.push({ ...payload, id: `STF-${Date.now().toString().slice(-4)}`, status: 'Active', isProtected: false });
          }
          app.persist();
        }
        app.closeModal();
        app.toast('Staff account saved.', 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    toggleStaffConfirm(id, nextStatus) {
      const verb = nextStatus === 'Active' ? 'Activate' : 'Deactivate';
      window.MeatHubApp.confirmModal(`${verb} Staff Account`, `Confirm you want to ${verb.toLowerCase()} this staff account?`, async () => {
        const app = window.MeatHubApp;
        try {
          if (window.MeatHubApi.isBackendMode) {
            await window.MeatHubApi.request('/api/staff', 'PATCH', { id, status: nextStatus });
            await app.refreshFromBackend();
          } else {
            const s = app.state.staff.find((x) => x.id === id);
            if (s) s.status = nextStatus;
            app.persist();
          }
          app.toast(`Staff account ${verb.toLowerCase()}d.`, 'success');
          app.render();
        } catch (err) {
          app.toast(err.message, 'error');
        }
      }, verb);
    },
    exportReportCsv() {
      const app = window.MeatHubApp;
      const rows = [['Product ID', 'Name', 'Category', 'Price (PHP)', 'Stock', 'Unit', 'Status']];
      app.state.products.forEach((p) => rows.push([p.id, p.name, p.category, p.price, p.stock, p.unit, computeStockStatus(p.stock, p.reorderLevel)]));
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'MeatHub_Enterprise_Report.csv';
      a.click();
      app.toast('CSV report downloaded.', 'success');
    },
    async saveSettings(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const payload = {
        ...app.state.settings,
        businessName: document.getElementById('setBizName').value.trim(),
        description: document.getElementById('setBizDesc').value.trim(),
        contactNumber: document.getElementById('setBizPhone').value.trim(),
        email: document.getElementById('setBizEmail').value.trim(),
        address: document.getElementById('setBizAddr').value.trim(),
        adminName: document.getElementById('setAdminName').value.trim(),
        defaultReorderLevel: Number(document.getElementById('setReorder').value),
        deliveryFee: Number(document.getElementById('setDeliveryFee').value),
        deductStockOn: document.getElementById('setDeductOn').value,
        lowStockNotifications: document.getElementById('setLowNotif').checked,
        expirationAlerts: document.getElementById('setExpAlerts').checked
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/settings', 'PUT', payload);
          await app.refreshFromBackend();
        } else {
          app.state.settings = payload;
          app.persist();
        }
        app.toast('Settings saved successfully.', 'success');
        app.render();
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    viewInventoryDetails(productId) {
      const app = window.MeatHubApp;
      const p = app.state.products.find((x) => x.id === productId);
      if (!p) return;
      const st = computeStockStatus(p.stock, p.reorderLevel);
      app.openModal(
        `Inventory Details — ${p.name}`,
        `
          <div><strong>Product ID:</strong> ${esc(p.id)} · ${badgeHtml(st)}</div>
          <div><strong>Category:</strong> ${esc(p.category)}</div>
          <div><strong>Quantity on Hand:</strong> ${p.stock} ${esc(p.unit)} (Reorder Level: ${p.reorderLevel})</div>
          <div><strong>Batch Number:</strong> ${esc(p.batchNumber || '—')}</div>
          <div><strong>Expiration Date:</strong> ${esc(p.expirationDate || '—')}</div>
          <div><strong>Last Updated:</strong> ${esc(p.updatedAt || '—')}</div>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
        'modal-sm'
      );
    },
    async changePassword(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const currentPassword = document.getElementById('pwCurrent').value;
      const newPassword = document.getElementById('pwNew').value;
      if (!newPassword || newPassword.length < 6) {
        return app.toast('New password must be at least 6 characters.', 'error');
      }
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/settings', 'PUT', { passwordChange: { currentPassword, newPassword } });
        } else {
          const u = app.state.staff.find((s) => s.id === app.session.id);
          if (!u || u.password !== currentPassword) return app.toast('Current password is incorrect.', 'error');
          u.password = newPassword;
          app.persist();
        }
        document.getElementById('pwCurrent').value = '';
        document.getElementById('pwNew').value = '';
        app.toast('Password updated successfully.', 'success');
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    async openIntegrationModal() {
      const app = window.MeatHubApp;
      try {
        const res = await window.MeatHubApi.request('/api/integration/clients', 'GET');
        const clients = res.clients || [];
        const scopes = res.availableScopes || ['products', 'categories', 'inventory', 'customers', 'staff', 'orders', 'transactions', 'payments'];

        app.openModal(
          'Read-Only Integration API Tokens',
          `
            <div class="table-wrap" style="margin-bottom:16px;">
              <table class="mh-table">
                <thead><tr><th>Client</th><th>Token Prefix</th><th>Permitted Scopes</th><th>Status</th><th>Last Used</th><th>Actions</th></tr></thead>
                <tbody>
                  ${clients.map((c) => `
                    <tr>
                      <td><strong>${esc(c.clientName)}</strong><div class="text-muted" style="font-size:11px;">${esc(c.contactEmail)}</div></td>
                      <td><code>${esc(c.tokenPrefix)}...</code></td>
                      <td style="font-size:11.5px;">${esc((c.allowedScopes || []).join(', '))}</td>
                      <td>${badgeHtml(c.status === 'Approved' ? 'Active' : c.status === 'Revoked' ? 'Inactive' : 'Pending')} ${esc(c.status)}</td>
                      <td style="font-size:11.5px;">${esc(c.lastUsedAt || 'Never')}</td>
                      <td>
                        <div style="display:flex; gap:4px; flex-wrap:wrap;">
                          ${c.status !== 'Approved' ? `<button type="button" class="btn btn-sm btn-success" onclick="MeatHubAdmin.updateIntegrationClient('${esc(c.id)}', 'Approved')">Approve</button>` : ''}
                          ${c.status === 'Approved' ? `<button type="button" class="btn btn-sm btn-danger" onclick="MeatHubAdmin.updateIntegrationClient('${esc(c.id)}', 'Revoked')">Revoke</button>` : ''}
                          <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubAdmin.updateIntegrationClient('${esc(c.id)}', '${esc(c.status)}', true)">Rotate Key</button>
                        </div>
                      </td>
                    </tr>
                  `).join('') || '<tr><td colspan="6">No integration clients created yet.</td></tr>'}
                </tbody>
              </table>
            </div>

            <form id="intCreateForm" onsubmit="MeatHubAdmin.createIntegrationClient(event)" style="border-top:1px solid var(--mh-border); padding-top:14px;">
              <h4 style="margin:0 0 10px;">Issue New Read-Only Integration Token</h4>
              <div class="grid-2">
                <div class="form-group"><label class="form-label">Client / System Name</label><input id="intName" class="form-control" value="JO Company BI System" required></div>
                <div class="form-group"><label class="form-label">Technical Contact Email</label><input id="intEmail" class="form-control" placeholder="bi-integration@jocompany.ph"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Permitted Read-Only Data Scopes</label>
                <div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12.5px;">
                  ${scopes.map((sc) => `<label><input type="checkbox" name="intScope" value="${esc(sc)}" checked> ${esc(sc)}</label>`).join('')}
                </div>
              </div>
              <button type="submit" class="btn btn-primary">Create &amp; Approve Read-Only Token</button>
            </form>
          `,
          `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
          'modal-lg'
        );
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    async createIntegrationClient(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const clientName = document.getElementById('intName').value.trim();
      const contactEmail = document.getElementById('intEmail').value.trim();
      const allowedScopes = Array.from(document.querySelectorAll('input[name="intScope"]:checked')).map((el) => el.value);
      try {
        const res = await window.MeatHubApi.request('/api/integration/clients', 'POST', {
          clientName,
          contactEmail,
          allowedScopes,
          approveNow: true
        });
        app.openModal(
          'Integration Token Created (Copy Now)',
          `
            <p style="margin:0 0 10px; font-size:13.5px;">Store this read-only Bearer token securely. For security, MeatHub Enterprise stores only its SHA-256 hash and will not show the full token again:</p>
            <pre style="background:#111827; color:#F9FAFB; padding:12px; border-radius:8px; overflow-x:auto; font-size:12.5px;">${esc(res.rawApiToken)}</pre>
            <div style="font-size:12.5px;" class="text-muted">Permitted Scopes: ${esc((res.client.allowedScopes || []).join(', '))}</div>
          `,
          `<button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openIntegrationModal()">Back to Integration Clients</button>`,
          'modal-sm'
        );
      } catch (err) {
        app.toast(err.message, 'error');
      }
    },
    async updateIntegrationClient(id, status, rotateToken = false) {
      const app = window.MeatHubApp;
      try {
        const res = await window.MeatHubApi.request('/api/integration/clients', 'PATCH', { id, status, rotateToken });
        if (res.rawApiToken) {
          app.openModal(
            'New Rotated API Token',
            `<p style="margin:0 0 10px; font-size:13.5px;">Copy this rotated read-only token now:</p><pre style="background:#111827; color:#F9FAFB; padding:12px; border-radius:8px; overflow-x:auto; font-size:12.5px;">${esc(res.rawApiToken)}</pre>`,
            `<button type="button" class="btn btn-primary" onclick="MeatHubAdmin.openIntegrationModal()">Back to Integration Clients</button>`,
            'modal-sm'
          );
        } else {
          app.toast(`Integration client updated to ${status}.`, 'success');
          this.openIntegrationModal();
        }
      } catch (err) {
        app.toast(err.message, 'error');
      }
    }
  };
})();
