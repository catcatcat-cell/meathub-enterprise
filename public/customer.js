/**
 * MeatHub Enterprise – Customer Storefront, 50-Product Shop, Cart, Checkout, Order History & Account
 */

window.MeatHubCustomer = (() => {
  const { esc, formatPeso, computeStockStatus, badgeHtml, calcOrderSubtotal, calcOrderTotal } = window.MeatHubData;

  function renderCustomerShell(app) {
    const cartCount = app.cart.reduce((sum, item) => sum + 1, 0);
    const navs = [
      { key: 'home', label: 'Home' },
      { key: 'shop', label: 'Shop Products' },
      { key: 'orders', label: 'My Orders' },
      { key: 'cart', label: `Cart (${cartCount})` },
      { key: 'account', label: 'My Account' }
    ];

    return `
      <header class="shop-header">
        <div style="display:flex; align-items:center; gap:12px; cursor:pointer;" onclick="MeatHubApp.goCustomer('home')">
          <img src="images/meathub-logo.svg" alt="MeatHub Enterprise" width="40" height="40">
          <div>
            <div style="font-size:19px; font-weight:800; color:var(--mh-maroon); line-height:1;">${esc(app.state.settings.businessName)}</div>
            <small class="text-muted" style="font-size:11px;">Fresh Cuts. Quality Meat. Easy Ordering.</small>
          </div>
        </div>

        <nav class="shop-nav">
          ${navs.map((n) => `
            <button type="button" class="shop-nav-btn ${app.customerPage === n.key || (app.customerPage === 'checkout' && n.key === 'cart') ? 'active' : ''}" onclick="MeatHubApp.goCustomer('${n.key}')">
              ${esc(n.label)}
            </button>
          `).join('')}
          <button type="button" class="btn btn-sm btn-outline-maroon" style="margin-left:8px;" onclick="MeatHubApp.confirmLogout()">Logout</button>
        </nav>
      </header>

      <div style="max-width:1340px; margin:0 auto; padding:28px 32px 52px;">
        ${renderCustomerPage(app)}
      </div>
    `;
  }

  function renderCustomerPage(app) {
    switch (app.customerPage) {
      case 'home': return renderHome(app);
      case 'shop': return renderShop(app);
      case 'cart': return renderCart(app);
      case 'checkout': return renderCheckout(app);
      case 'orders': return renderMyOrders(app);
      case 'account': return renderAccount(app);
      default: return renderHome(app);
    }
  }

  function renderProductCard(p) {
    const st = computeStockStatus(p.stock, p.reorderLevel);
    const step = p.unit === 'kg' ? '0.5' : '1';
    const min = p.unit === 'kg' ? '0.5' : '1';
    const out = p.stock <= 0;

    return `
      <div class="product-card">
        <div class="product-img-wrap" style="cursor:pointer;" onclick="MeatHubCustomer.viewProduct('${esc(p.id)}')">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" class="product-img" loading="lazy">
          <span class="badge badge-maroon" style="position:absolute; top:12px; left:12px;">${esc(p.category)}</span>
          <span style="position:absolute; top:12px; right:12px;">${badgeHtml(st)}</span>
        </div>
        <div class="product-body">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <h4 style="margin:0 0 6px; font-size:16px; font-weight:700; cursor:pointer;" onclick="MeatHubCustomer.viewProduct('${esc(p.id)}')">${esc(p.name)}</h4>
            <span class="text-muted" style="font-size:11px; font-weight:700;">${esc(p.id)}</span>
          </div>
          <p class="text-muted" style="font-size:12.5px; margin:0 0 12px; flex:1;">${esc(p.description)}</p>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span class="text-maroon fw-700" style="font-size:17px;">${formatPeso(p.price)} / ${esc(p.unit)}</span>
            <span style="font-size:12px; font-weight:600; color:var(--mh-muted);">Available: ${p.stock} ${esc(p.unit)}</span>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <input type="number" id="qty_${esc(p.id)}" class="form-control" style="width:88px;" step="${step}" min="${min}" max="${p.stock}" value="${out ? 0 : 1}" ${out ? 'disabled' : ''}>
            <button type="button" class="btn btn-primary" style="flex:1;" ${out ? 'disabled' : ''} onclick="MeatHubCustomer.addToCart('${esc(p.id)}')">
              ${out ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderHome(app) {
    const products = app.state.products;
    const catCounts = {
      'Fresh Meat': products.filter((p) => p.category === 'Fresh Meat').length,
      'Frozen Meat': products.filter((p) => p.category === 'Frozen Meat').length,
      'Poultry': products.filter((p) => p.category === 'Poultry').length
    };

    return `
      <section class="hero-banner">
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.18); color:#fff; margin-bottom:14px;">PHILIPPINE FRESH &amp; FROZEN MEAT MARKET · ${products.length} PRODUCTS</span>
          <h1 style="margin:0 0 12px; font-size:38px; line-height:1.15; font-weight:800;">Quality Meat for Every Meal.</h1>
          <p style="margin:0 0 24px; max-width:560px; font-size:15.5px; color:rgba(255,255,255,0.92);">
            Shop fresh meat, frozen meat, and poultry products from MeatHub. Delivered chilled across the Philippines or ready for fast store pickup.
          </p>
          <div style="display:flex; gap:12px; flex-wrap:wrap;">
            <button type="button" class="btn btn-lg" style="background:#FFFFFF; color:var(--mh-maroon);" onclick="MeatHubApp.goCustomer('shop')">Shop Now</button>
            <button type="button" class="btn btn-lg" style="background:rgba(255,255,255,0.16); color:#FFFFFF; border:1px solid rgba(255,255,255,0.35);" onclick="MeatHubApp.goCustomer('orders')">Track My Orders</button>
          </div>
        </div>
        <div style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.22); border-radius:16px; padding:20px 24px; min-width:260px;">
          <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.6px; opacity:0.85;">Today's Highlights</div>
          <div style="font-size:28px; font-weight:800; margin:6px 0;">${products.length} Cuts Available</div>
          <div style="font-size:13px; opacity:0.9;">Prices in Philippine Peso (₱) · Same-day chilled dispatch</div>
        </div>
      </section>

      <section class="cat-banners">
        <div class="cat-banner" onclick="MeatHubCustomer.openCategory('Fresh Meat')">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="badge badge-maroon">Fresh Meat</span>
            <span class="text-muted" style="font-size:12px; font-weight:700;">${catCounts['Fresh Meat']} items</span>
          </div>
          <h3 style="margin:0 0 6px; font-size:18px;">Fresh Pork &amp; Beef</h3>
          <p class="text-muted" style="margin:0; font-size:13px;">Liempo, kasim, pigue, bulalo, sirloin, and daily market cuts.</p>
        </div>
        <div class="cat-banner" onclick="MeatHubCustomer.openCategory('Frozen Meat')">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="badge badge-blue">Frozen Meat</span>
            <span class="text-muted" style="font-size:12px; font-weight:700;">${catCounts['Frozen Meat']} items</span>
          </div>
          <h3 style="margin:0 0 6px; font-size:18px;">Frozen Cuts &amp; Packs</h3>
          <p class="text-muted" style="margin:0; font-size:13px;">Tocino, longganisa, samgyupsal slices, patties, sisig, and cubes.</p>
        </div>
        <div class="cat-banner" onclick="MeatHubCustomer.openCategory('Poultry')">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span class="badge badge-green">Poultry</span>
            <span class="text-muted" style="font-size:12px; font-weight:700;">${catCounts['Poultry']} items</span>
          </div>
          <h3 style="margin:0 0 6px; font-size:18px;">Dressed Chicken &amp; Duck</h3>
          <p class="text-muted" style="margin:0; font-size:13px;">Whole chicken, native bisaya chicken, breast, wings, inasal, and duck.</p>
        </div>
      </section>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="margin:0; font-size:22px; font-weight:800;">Complete Philippine Meat Catalog (${products.length} Products)</h2>
          <p class="text-muted" style="margin:4px 0 0; font-size:13px;">Select weight in kg or pack quantity and add straight to your cart.</p>
        </div>
        <button type="button" class="btn btn-outline-maroon" onclick="MeatHubApp.goCustomer('shop')">Filter &amp; Search All</button>
      </div>

      <div class="product-grid">
        ${products.map((p) => renderProductCard(p)).join('')}
      </div>
    `;
  }

  function renderShop(app) {
    const ui = app.ui;
    const q = (ui.shopSearch || '').trim().toLowerCase();
    const cat = ui.shopCat || 'All';
    const sort = ui.shopSort || 'name';

    let list = app.state.products.filter((p) => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
      const matchCat = cat === 'All' || p.category === cat;
      return matchQ && matchCat;
    });

    if (sort === 'price_asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') list = [...list].sort((a, b) => b.price - a.price);
    else list = [...list].sort((a, b) => a.name.localeCompare(b.name));

    return `
      <div style="margin-bottom:20px;">
        <h2 style="margin:0 0 6px; font-size:24px; font-weight:800;">Shop MeatHub Products</h2>
        <p class="text-muted" style="margin:0; font-size:13.5px;">Showing ${list.length} of ${app.state.products.length} Philippine meat and poultry products.</p>
      </div>

      <div class="card toolbar">
        <div class="toolbar-group" style="flex:1;">
          <input type="text" class="form-control" style="max-width:300px;" placeholder="Search meat cuts or product ID..." value="${esc(ui.shopSearch || '')}" oninput="MeatHubCustomer.setShopFilter('shopSearch', this.value)">
          <select class="form-control" style="max-width:190px;" onchange="MeatHubCustomer.setShopFilter('shopCat', this.value)">
            <option value="All" ${cat === 'All' ? 'selected' : ''}>All Categories</option>
            ${app.state.categories.map((c) => `<option value="${esc(c.name)}" ${cat === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:190px;" onchange="MeatHubCustomer.setShopFilter('shopSort', this.value)">
            <option value="name" ${sort === 'name' ? 'selected' : ''}>Sort: Name (A–Z)</option>
            <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
          </select>
        </div>
        <button type="button" class="btn btn-primary" onclick="MeatHubApp.goCustomer('cart')">View Cart (${app.cart.length})</button>
      </div>

      ${list.length ? `<div class="product-grid">${list.map((p) => renderProductCard(p)).join('')}</div>` : `
        <div class="card" style="text-align:center; padding:42px;">
          <p class="text-muted" style="margin:0 0 12px;">No meat products matched your search criteria.</p>
          <button type="button" class="btn btn-outline-maroon" onclick="MeatHubCustomer.resetShopFilters()">Clear Filters</button>
        </div>
      `}
    `;
  }

  function renderCart(app) {
    if (!app.cart.length) {
      return `
        <div class="card" style="text-align:center; padding:56px 24px;">
          <h2 style="margin:0 0 10px;">Your Shopping Cart is Empty</h2>
          <p class="text-muted" style="margin:0 0 22px;">Browse our 50 fresh meat, frozen meat, and poultry selections to start your order.</p>
          <button type="button" class="btn btn-primary btn-lg" onclick="MeatHubApp.goCustomer('shop')">Browse Products</button>
        </div>
      `;
    }

    const deliveryFee = Number(app.state.settings.deliveryFee || 0);
    const subtotal = app.cart.reduce((s, item) => s + item.price * item.qty, 0);
    const grandTotal = subtotal + deliveryFee;

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
        <h2 style="margin:0; font-size:24px; font-weight:800;">Shopping Cart</h2>
        <button type="button" class="btn btn-outline" onclick="MeatHubApp.goCustomer('shop')">Continue Shopping</button>
      </div>

      <div class="grid-2" style="grid-template-columns: 1.7fr 1fr; align-items:start;">
        <div class="table-wrap">
          <table class="mh-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Subtotal</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${app.cart.map((item) => {
                const prod = app.state.products.find((p) => p.id === item.productId) || item;
                const step = prod.unit === 'kg' ? 0.5 : 1;
                return `
                  <tr>
                    <td style="min-width:210px;">
                      <div style="display:flex; align-items:center; gap:12px;">
                        <img src="${esc(prod.image)}" alt="${esc(prod.name)}" width="56" height="44" style="border-radius:8px; object-fit:cover; flex-shrink:0;">
                        <div>
                          <div class="fw-700">${esc(prod.name)}</div>
                          <small class="text-muted">${esc(prod.category)} · Max ${prod.stock} ${esc(prod.unit)}</small>
                        </div>
                      </div>
                    </td>
                    <td style="white-space:nowrap;">${formatPeso(item.price)} / ${esc(prod.unit)}</td>
                    <td>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubCustomer.adjustCartQty('${esc(item.productId)}', ${-step})">−</button>
                        <span style="min-width:44px; text-align:center; font-weight:700;">${item.qty} ${esc(prod.unit)}</span>
                        <button type="button" class="btn btn-sm btn-outline" onclick="MeatHubCustomer.adjustCartQty('${esc(item.productId)}', ${step})">+</button>
                      </div>
                    </td>
                    <td class="fw-700 text-maroon">${formatPeso(item.price * item.qty)}</td>
                    <td><button type="button" class="btn btn-sm btn-danger" onclick="MeatHubCustomer.removeCartItem('${esc(item.productId)}')">Remove</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3 style="margin:0 0 16px; font-size:18px;">Order Summary</h3>
          <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
            <span class="text-muted">Order Subtotal</span>
            <strong>${formatPeso(subtotal)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:14px;">
            <span class="text-muted">Estimated Delivery Fee</span>
            <strong>${formatPeso(deliveryFee)}</strong>
          </div>
          <div style="border-top:1px solid var(--mh-border); padding-top:14px; display:flex; justify-content:space-between; font-size:18px; margin-bottom:18px;">
            <strong>Grand Total</strong>
            <strong class="text-maroon">${formatPeso(grandTotal)}</strong>
          </div>
          <button type="button" class="btn btn-primary btn-lg" style="width:100%;" onclick="MeatHubApp.goCustomer('checkout')">Proceed to Checkout</button>
        </div>
      </div>
    `;
  }

  function renderCheckout(app) {
    if (!app.cart.length) {
      return renderCart(app);
    }
    const cust = app.state.customers.find((c) => c.id === app.session.customerId) || {
      fullName: app.session.fullName,
      contact: '',
      address: ''
    };
    const fulfillment = app.ui.checkoutFulfillment || 'Delivery';
    const paymentMethod = app.ui.checkoutPayment || (fulfillment === 'Delivery' ? 'GCash' : 'Cash on Pickup');
    const deliveryFee = fulfillment === 'Delivery' ? Number(app.state.settings.deliveryFee || 0) : 0;
    const subtotal = app.cart.reduce((s, item) => s + item.price * item.qty, 0);
    const total = subtotal + deliveryFee;

    const paymentOpts = fulfillment === 'Delivery'
      ? ['Cash on Delivery', 'GCash', 'Maya']
      : ['Cash on Pickup', 'GCash', 'Maya'];

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
        <h2 style="margin:0; font-size:24px; font-weight:800;">Checkout &amp; Order Placement</h2>
        <button type="button" class="btn btn-outline" onclick="MeatHubApp.goCustomer('cart')">Back to Cart</button>
      </div>

      <form onsubmit="MeatHubCustomer.placeOrder(event)" class="grid-2" style="grid-template-columns: 1.35fr 1fr; align-items:start;">
        <div class="card">
          <h3 style="margin:0 0 16px;">Customer &amp; Fulfillment Details</h3>
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" id="coFullName" class="form-control" value="${esc(cust.fullName || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Contact Number</label>
            <input type="text" id="coContact" class="form-control" value="${esc(cust.contact || '')}" placeholder="09XX-XXX-XXXX" required>
          </div>
          <div class="form-group">
            <label class="form-label">Order Option</label>
            <div style="display:flex; gap:10px;">
              <button type="button" class="btn ${fulfillment === 'Delivery' ? 'btn-primary' : 'btn-outline'}" style="flex:1;" onclick="MeatHubCustomer.setCheckoutFulfillment('Delivery')">Delivery</button>
              <button type="button" class="btn ${fulfillment === 'Store Pickup' ? 'btn-primary' : 'btn-outline'}" style="flex:1;" onclick="MeatHubCustomer.setCheckoutFulfillment('Store Pickup')">Store Pickup</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">${fulfillment === 'Delivery' ? 'Delivery Address' : 'Pickup Branch / Notes'}</label>
            <textarea id="coAddress" class="form-control" rows="2" required>${esc(fulfillment === 'Delivery' ? (cust.address || '') : ('Store Pickup — ' + app.state.settings.address))}</textarea>
            ${fulfillment === 'Delivery' && cust.regionName ? `
              <div class="address-preview" style="margin-top:8px;">
                <strong>Saved Location:</strong>
                <span>${esc([cust.streetAddress, cust.barangayName, cust.cityName, cust.provinceName, cust.regionName].filter(Boolean).join(' · '))}</span>
              </div>
            ` : ''}
          </div>
          <div class="form-group">
            <label class="form-label">Payment Option</label>
            <select id="coPayment" class="form-control" onchange="MeatHubCustomer.setCheckoutPayment(this.value)">
              ${paymentOpts.map((pm) => `<option value="${esc(pm)}" ${paymentMethod === pm ? 'selected' : ''}>${esc(pm)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Payment / Transaction Reference (Optional for GCash / Maya)</label>
            <input type="text" id="coTxRef" class="form-control" maxlength="120" placeholder="e.g., GCASH-902184712 (do not enter card PINs/passwords)">
          </div>
        </div>

        <div class="card">
          <h3 style="margin:0 0 16px;">Order Summary</h3>
          <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
            ${app.cart.map((it) => `
              <div style="display:flex; justify-content:space-between; font-size:13.5px;">
                <span>${esc(it.name)} (${it.qty} ${esc(it.unit)} &times; ${formatPeso(it.price)})</span>
                <strong>${formatPeso(it.price * it.qty)}</strong>
              </div>
            `).join('')}
          </div>
          <div style="border-top:1px solid var(--mh-border); padding-top:12px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span class="text-muted">Subtotal</span><strong>${formatPeso(subtotal)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
              <span class="text-muted">Delivery Fee</span><strong>${formatPeso(deliveryFee)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:19px; margin-bottom:18px;">
              <strong>Total Amount</strong>
              <strong class="text-maroon">${formatPeso(total)}</strong>
            </div>
          </div>
          <button type="submit" id="placeOrderBtn" class="btn btn-primary btn-lg" style="width:100%;">Place Order</button>
        </div>
      </form>
    `;
  }

  function renderMyOrders(app) {
    const myOrders = app.state.orders.filter((o) => o.customerId === app.session.customerId);
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:18px;">
        <div>
          <h2 style="margin:0; font-size:24px; font-weight:800;">My Orders</h2>
          <p class="text-muted" style="margin:4px 0 0; font-size:13px;">Track your current MeatHub orders and view order history.</p>
        </div>
        <button type="button" class="btn btn-primary" onclick="MeatHubApp.goCustomer('shop')">Order More Cuts</button>
      </div>

      ${myOrders.length ? `
        <div class="table-wrap">
          <table class="mh-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Order Date</th>
                <th>Number of Items</th>
                <th>Total Amount</th>
                <th>Payment Status</th>
                <th>Order Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${myOrders.map((o) => `
                <tr>
                  <td class="fw-700">${esc(o.id)}</td>
                  <td>${esc(o.date)}</td>
                  <td>${(o.items || []).length} item(s)</td>
                  <td class="fw-700 text-maroon">${formatPeso(calcOrderTotal(o))}</td>
                  <td>${badgeHtml(o.paymentStatus)}</td>
                  <td>${badgeHtml(o.orderStatus)}</td>
                  <td><button type="button" class="btn btn-sm btn-outline-maroon" onclick="MeatHubCustomer.viewOrderDetails('${esc(o.id)}')">View Details</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="card" style="text-align:center; padding:48px;">
          <p class="text-muted" style="margin:0 0 14px;">You have not placed any orders yet.</p>
          <button type="button" class="btn btn-primary" onclick="MeatHubApp.goCustomer('shop')">Start Shopping</button>
        </div>
      `}
    `;
  }

  function renderAccount(app) {
    const cust = app.state.customers.find((c) => c.id === app.session.customerId) || {};
    return `
      <div class="card" style="max-width:680px;">
        <h2 style="margin:0 0 6px; font-size:22px; font-weight:800;">My Customer Account</h2>
        <p class="text-muted" style="margin:0 0 18px; font-size:13px;">Manage your MeatHub Enterprise delivery details and contact profile.</p>
        <form onsubmit="MeatHubCustomer.saveAccount(event)" novalidate>
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" id="accName" class="form-control" value="${esc(cust.fullName || app.session.fullName)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" id="accEmail" class="form-control" value="${esc(cust.email || app.session.email)}" required>
          </div>
          <div class="form-group">
            <label class="form-label">Contact Number</label>
            <input type="text" id="accContact" class="form-control" value="${esc(cust.contact || '')}" required>
          </div>
          ${cust.address && !cust.regionCode ? `<div class="address-preview" style="margin-bottom:10px;"><strong>Current Saved Address:</strong> <span>${esc(cust.address)}</span></div>` : ''}
          ${window.MeatHubPsgc.renderFieldsHtml('account')}
          <button type="submit" class="btn btn-primary" style="margin-top:16px;">Save Account Changes</button>
        </form>
      </div>
    `;
  }

  return {
    renderCustomerShell,
    openCategory(cat) {
      const app = window.MeatHubApp;
      app.ui.shopCat = cat;
      app.customerPage = 'shop';
      app.render();
    },
    setShopFilter(key, val) {
      const app = window.MeatHubApp;
      app.ui[key] = val;
      app.render();
    },
    resetShopFilters() {
      const app = window.MeatHubApp;
      app.ui.shopSearch = '';
      app.ui.shopCat = 'All';
      app.ui.shopSort = 'name';
      app.render();
    },
    viewProduct(productId) {
      const app = window.MeatHubApp;
      const p = app.state.products.find((x) => x.id === productId);
      if (!p) return;
      const st = computeStockStatus(p.stock, p.reorderLevel);
      app.openModal(
        p.name,
        `
          <div style="display:grid; grid-template-columns: 220px 1fr; gap:18px; align-items:start;">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" style="width:100%; height:180px; object-fit:cover; border-radius:12px;">
            <div>
              <div style="display:flex; gap:8px; margin-bottom:8px;">
                <span class="badge badge-maroon">${esc(p.category)}</span>
                ${badgeHtml(st)}
              </div>
              <div style="font-size:22px; font-weight:800; color:var(--mh-maroon); margin-bottom:8px;">${formatPeso(p.price)} / ${esc(p.unit)}</div>
              <p style="margin:0 0 12px; font-size:13.5px;">${esc(p.description)}</p>
              <div style="font-size:12.5px; color:var(--mh-muted);">
                <div>Product ID: <strong>${esc(p.id)}</strong></div>
                <div>Available Stock: <strong>${p.stock} ${esc(p.unit)}</strong></div>
                ${p.batchNumber ? `<div>Batch: <strong>${esc(p.batchNumber)}</strong></div>` : ''}
                ${p.expirationDate ? `<div>Best Before: <strong>${esc(p.expirationDate)}</strong></div>` : ''}
              </div>
            </div>
          </div>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`
      );
    },
    addToCart(productId) {
      const app = window.MeatHubApp;
      const p = app.state.products.find((x) => x.id === productId);
      if (!p || p.stock <= 0) return app.toast('This product is out of stock.', 'error');
      const input = document.getElementById(`qty_${productId}`);
      const qty = Number(input ? input.value : 1);
      if (!qty || qty <= 0) return app.toast('Enter a valid quantity.', 'error');

      const existing = app.cart.find((c) => c.productId === productId);
      const nextQty = Number(((existing ? existing.qty : 0) + qty).toFixed(2));
      if (nextQty > p.stock) {
        return app.toast(`Cannot order beyond available stock (${p.stock} ${p.unit}).`, 'error');
      }
      if (existing) existing.qty = nextQty;
      else app.cart.push({ productId: p.id, name: p.name, price: p.price, unit: p.unit, qty: nextQty });
      app.toast(`Added ${qty} ${p.unit} of ${p.name} to cart.`, 'success');
      app.render();
    },
    adjustCartQty(productId, delta) {
      const app = window.MeatHubApp;
      const item = app.cart.find((c) => c.productId === productId);
      const prod = app.state.products.find((p) => p.id === productId);
      if (!item || !prod) return;
      const min = prod.unit === 'kg' ? 0.5 : 1;
      const next = Number((item.qty + delta).toFixed(2));
      if (next < min) {
        app.cart = app.cart.filter((c) => c.productId !== productId);
      } else if (next > prod.stock) {
        app.toast(`Maximum available stock is ${prod.stock} ${prod.unit}.`, 'warning');
        return;
      } else {
        item.qty = next;
      }
      app.render();
    },
    removeCartItem(productId) {
      const app = window.MeatHubApp;
      app.cart = app.cart.filter((c) => c.productId !== productId);
      app.render();
    },
    setCheckoutFulfillment(val) {
      const app = window.MeatHubApp;
      app.ui.checkoutFulfillment = val;
      app.ui.checkoutPayment = val === 'Delivery' ? 'GCash' : 'Cash on Pickup';
      app.render();
    },
    setCheckoutPayment(val) {
      window.MeatHubApp.ui.checkoutPayment = val;
    },
    async placeOrder(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      if (app.ui.placingOrder) return;

      const fullName = document.getElementById('coFullName').value.trim();
      const contact = document.getElementById('coContact').value.trim();
      const address = document.getElementById('coAddress').value.trim();
      const fulfillment = app.ui.checkoutFulfillment || 'Delivery';
      const paymentMethod = document.getElementById('coPayment').value;
      const transactionReference = (document.getElementById('coTxRef')?.value || '').trim();

      if (!fullName || !contact || !address) {
        return app.toast('Please complete all required checkout fields.', 'error');
      }

      for (const item of app.cart) {
        const p = app.state.products.find((x) => x.id === item.productId);
        if (!p || p.stock < item.qty) {
          return app.toast(`Insufficient stock for ${item.name}. Available: ${p ? p.stock : 0}.`, 'error');
        }
      }

      app.ui.placingOrder = true;
      const btn = document.getElementById('placeOrderBtn');
      if (btn) btn.disabled = true;

      try {
        const clientRequestId = app.ui.pendingOrderReqId || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        app.ui.pendingOrderReqId = clientRequestId;

        let createdOrder = null;
        if (window.MeatHubApi.isBackendMode) {
          const res = await window.MeatHubApi.request('/api/orders', 'POST', {
            clientRequestId,
            customerId: app.session.customerId,
            customerName: fullName,
            fulfillment,
            address,
            paymentMethod,
            transactionReference,
            items: app.cart.map((c) => ({ productId: c.productId, qty: c.qty }))
          });
          createdOrder = res.order;
          await app.refreshFromBackend();
        } else {
          const deliveryFee = fulfillment === 'Delivery' ? Number(app.state.settings.deliveryFee || 0) : 0;
          const subtotal = app.cart.reduce((s, it) => s + it.price * it.qty, 0);
          const totalAmount = subtotal + deliveryFee;
          const now = new Date();
          const dateStr = now.toISOString().slice(0, 10);
          const stamp = now.toISOString().slice(0, 16).replace('T', ' ');
          const orderId = `ORD-2026-${Date.now().toString().slice(-5)}`;
          const paymentStatus = ['GCash', 'Maya'].includes(paymentMethod) ? 'Paid' : 'Unpaid';
          const deductImmediate = app.state.settings.deductStockOn === 'Pending';

          createdOrder = {
            id: orderId,
            customerId: app.session.customerId,
            customerName: fullName,
            date: dateStr,
            fulfillment,
            address,
            paymentMethod,
            paymentStatus,
            orderStatus: 'Pending',
            deliveryFee,
            subtotal,
            totalAmount,
            stockDeducted: deductImmediate,
            timeline: [{ status: 'Pending', at: stamp }],
            items: app.cart.map((c) => ({
              productId: c.productId, name: c.name, qty: c.qty, unit: c.unit, unitPrice: c.price
            }))
          };

          if (deductImmediate) {
            createdOrder.items.forEach((it) => {
              const p = app.state.products.find((x) => x.id === it.productId);
              if (p) {
                const prev = p.stock;
                p.stock = Number(Math.max(0, p.stock - it.qty).toFixed(2));
                p.status = computeStockStatus(p.stock, p.reorderLevel);
                app.state.stockMovements.unshift({
                  id: `MOV-${Date.now()}`, productId: p.id, productName: p.name, type: 'Stock Out',
                  qty: it.qty, previousStock: prev, newStock: p.stock, note: `Order ${orderId}`,
                  actorName: fullName, createdAt: stamp
                });
              }
            });
          }

          app.state.orders.unshift(createdOrder);
          app.state.transactions.unshift({
            id: `TXN-2026-${Date.now().toString().slice(-5)}`,
            orderId, customerName: fullName, date: dateStr, paymentMethod, subtotal, totalAmount, paymentStatus
          });
          app.persist();
        }

        app.cart = [];
        app.ui.pendingOrderReqId = null;
        app.customerPage = 'orders';
        app.render();

        app.openModal(
          'Order Confirmed',
          `
            <div style="text-align:center; padding:8px 0;">
              <div class="badge badge-green" style="font-size:13px; padding:6px 14px; margin-bottom:12px;">Order Placed Successfully</div>
              <h3 style="margin:0 0 8px;">Order ID: ${esc(createdOrder.id)}</h3>
              <p class="text-muted" style="margin:0 0 14px;">Thank you, ${esc(fullName)}. Total Amount: <strong class="text-maroon">${formatPeso(calcOrderTotal(createdOrder))}</strong></p>
              <p style="margin:0; font-size:13px;">Fulfillment: <strong>${esc(fulfillment)}</strong> · Payment: <strong>${esc(paymentMethod)}</strong></p>
            </div>
          `,
          `<button type="button" class="btn btn-primary" onclick="MeatHubApp.closeModal()">View My Orders</button>`,
          'modal-sm'
        );
      } catch (err) {
        app.toast(err.message || 'Could not place order.', 'error');
      } finally {
        app.ui.placingOrder = false;
        if (btn) btn.disabled = false;
      }
    },
    viewOrderDetails(orderId) {
      const app = window.MeatHubApp;
      const o = app.state.orders.find((x) => x.id === orderId);
      if (!o) return;
      const subtotal = calcOrderSubtotal(o);
      const total = calcOrderTotal(o);
      const timeline = o.timeline || [{ status: o.orderStatus, at: o.date }];

      app.openModal(
        `Order ${o.id}`,
        `
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
            <div>
              <div class="text-muted" style="font-size:12px;">Order Date: ${esc(o.date)}</div>
              <div style="font-weight:700;">${esc(o.customerName)}</div>
              <div style="font-size:12.5px;" class="text-muted">${esc(o.fulfillment)} · ${esc(o.address)}</div>
            </div>
            <div style="text-align:right;">
              <div>${badgeHtml(o.orderStatus)} ${badgeHtml(o.paymentStatus)}</div>
              <div style="font-size:12.5px; margin-top:6px;">Payment: <strong>${esc(o.paymentMethod)}</strong></div>
            </div>
          </div>

          <div class="table-wrap" style="margin-bottom:16px;">
            <table class="mh-table">
              <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
              <tbody>
                ${(o.items || []).map((it) => `
                  <tr>
                    <td>${esc(it.name)}</td>
                    <td>${it.qty} ${esc(it.unit)}</td>
                    <td>${formatPeso(it.unitPrice)}</td>
                    <td class="fw-700">${formatPeso(it.qty * it.unitPrice)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="display:flex; justify-content:space-between; margin-bottom:16px; background:#F9FAFB; padding:12px 14px; border-radius:10px;">
            <span>Subtotal: <strong>${formatPeso(subtotal)}</strong> · Delivery Fee: <strong>${formatPeso(o.deliveryFee || 0)}</strong></span>
            <span style="font-size:16px;">Total: <strong class="text-maroon">${formatPeso(total)}</strong></span>
          </div>

          <h4 style="margin:0 0 10px; font-size:14px;">Order Status Timeline</h4>
          <div class="timeline-list">
            ${timeline.map((step) => `
              <div class="timeline-step">
                <strong>${esc(step.status)}</strong> <span class="text-muted" style="font-size:12px;">· ${esc(step.at)}</span>
              </div>
            `).join('')}
          </div>
        `,
        `<button type="button" class="btn btn-outline" onclick="MeatHubApp.closeModal()">Close</button>`,
        'modal-lg'
      );
    },
    async saveAccount(e) {
      e.preventDefault();
      const app = window.MeatHubApp;
      const addrRes = window.MeatHubPsgc.validate('account');
      if (!addrRes.valid) {
        return app.toast(addrRes.error || 'Please complete all Philippine delivery address fields.', 'error');
      }
      const a = addrRes.value;
      const payload = {
        id: app.session.customerId,
        fullName: document.getElementById('accName').value.trim(),
        email: document.getElementById('accEmail').value.trim(),
        contact: document.getElementById('accContact').value.trim(),
        address: a.fullAddress,
        regionCode: a.regionCode,
        regionName: a.regionName,
        provinceCode: a.provinceCode,
        provinceName: a.provinceName,
        cityCode: a.cityCode,
        cityName: a.cityName,
        barangayCode: a.barangayCode,
        barangayName: a.barangayName,
        streetAddress: a.streetAddress
      };
      try {
        if (window.MeatHubApi.isBackendMode) {
          await window.MeatHubApi.request('/api/customers', 'PUT', payload);
          await app.refreshFromBackend();
        } else {
          const c = app.state.customers.find((x) => x.id === payload.id);
          if (c) Object.assign(c, payload);
          app.persist();
        }
        app.session.fullName = payload.fullName;
        app.session.email = payload.email;
        app.toast('Customer account updated.', 'success');
        app.render();
      } catch (err) {
        if (err.fieldErrors) window.MeatHubPsgc.applyServerErrors('account', err.fieldErrors);
        app.toast(err.message, 'error');
      }
    }
  };
})();
