/**
 * MeatHub Enterprise – Core Data, 50 Philippine Meat & Poultry Products, Peso Formatting & SVG Chart Renderers
 */

window.MeatHubData = (() => {
  const STORAGE_KEY = 'meathub_enterprise_v1';

  const DEFAULT_STATE = {
    settings: {
      businessName: 'MeatHub Enterprise',
      description: 'Trusted Philippine supplier of fresh pork, beef, frozen cuts, and dressed poultry for households, restaurants, and food enterprises.',
      contactNumber: '0917-845-2390',
      email: 'support@meathub.ph',
      address: '88 Rizal Avenue, Brgy. San Antonio, Bacolod City, Negros Occidental, Philippines',
      adminName: 'MeatHub System Admin',
      adminEmail: 'Admin@gmail.com',
      defaultReorderLevel: 5,
      lowStockNotifications: true,
      expirationAlerts: true,
      deliveryFee: 50,
      deductStockOn: 'Confirmed',
      paymentMethods: ['Cash', 'GCash', 'Maya', 'Bank Transfer'],
      deliveryOptions: ['Delivery', 'Store Pickup'],
      orderStatuses: ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled']
    },
    categories: [
      { id: 'CAT-01', name: 'Fresh Meat', description: 'Fresh pork and beef products.', status: 'Active' },
      { id: 'CAT-02', name: 'Frozen Meat', description: 'Frozen and preserved meat products.', status: 'Active' },
      { id: 'CAT-03', name: 'Poultry', description: 'Chicken and other poultry products.', status: 'Active' }
    ],
    products: [
      // === FRESH MEAT (18) ===
      { id: 'FM-001', name: 'Fresh Pork Belly', category: 'Fresh Meat', unit: 'kg', price: 320.00, stock: 35, reorderLevel: 8, image: 'images/products/pork-belly.jpg', batchNumber: 'B-FM-2612A', expirationDate: '2026-12-14', description: 'Choice fresh pork belly slab with balanced fat-to-lean ratio, ideal for roasting, grilling, and stews.' },
      { id: 'FM-002', name: 'Fresh Beef Sirloin', category: 'Fresh Meat', unit: 'kg', price: 480.00, stock: 20, reorderLevel: 6, image: 'images/products/beef-sirloin.jpg', batchNumber: 'B-FM-2612B', expirationDate: '2026-12-13', description: 'Tender, freshly butchered beef sirloin trimmed cleanly for steaks, bistek, and stir-fry dishes.' },
      { id: 'FM-003', name: 'Fresh Pork Liempo', category: 'Fresh Meat', unit: 'kg', price: 300.00, stock: 25, reorderLevel: 8, image: 'images/products/pork-liempo.jpg', batchNumber: 'B-FM-2612C', expirationDate: '2026-12-14', description: 'Thick-cut pork liempo strips prepared daily for Filipino inihaw na liempo, sinigang, and pan-searing.' },
      { id: 'FM-004', name: 'Fresh Pork Kasim (Shoulder)', category: 'Fresh Meat', unit: 'kg', price: 295.00, stock: 28, reorderLevel: 8, image: 'images/products/pork-kasim.jpg', batchNumber: 'B-FM-2612D', expirationDate: '2026-12-14', description: 'Well-marbled pork shoulder (kasim) ideal for adobo, mechado, and slow-simmered Filipino favorites.' },
      { id: 'FM-005', name: 'Fresh Pork Pigue (Ham Cut)', category: 'Fresh Meat', unit: 'kg', price: 290.00, stock: 24, reorderLevel: 6, image: 'images/products/pork-pigue.jpg', batchNumber: 'B-FM-2612E', expirationDate: '2026-12-14', description: 'Lean hind-leg pork pigue cut trimmed cleanly for menudo, afritada, and everyday home cooking.' },
      { id: 'FM-006', name: 'Fresh Pork Chop', category: 'Fresh Meat', unit: 'kg', price: 310.00, stock: 30, reorderLevel: 8, image: 'images/products/pork-chop.jpg', batchNumber: 'B-FM-2612F', expirationDate: '2026-12-13', description: 'Juicy bone-in center-cut pork chops ready for breading, pan-frying, or backyard grilling.' },
      { id: 'FM-007', name: 'Fresh Pork Giniling (Ground Pork)', category: 'Fresh Meat', unit: 'kg', price: 280.00, stock: 22, reorderLevel: 6, image: 'images/products/pork-giniling.jpg', batchNumber: 'B-FM-2612G', expirationDate: '2026-12-12', description: 'Freshly ground pork shoulder blend perfect for lumpiang shanghai, torta, and savory picadillo.' },
      { id: 'FM-008', name: 'Fresh Pork Pata (Front Hock)', category: 'Fresh Meat', unit: 'kg', price: 250.00, stock: 18, reorderLevel: 5, image: 'images/products/pork-pata.jpg', batchNumber: 'B-FM-2612H', expirationDate: '2026-12-14', description: 'Meaty front pork knuckles cut to order for crispy pata, kare-kare, and humba.' },
      { id: 'FM-009', name: 'Fresh Pork Menudo Cut', category: 'Fresh Meat', unit: 'kg', price: 295.00, stock: 20, reorderLevel: 6, image: 'images/products/pork-menudo-cut.jpg', batchNumber: 'B-FM-2612I', expirationDate: '2026-12-13', description: 'Uniformly diced pork loin and shoulder cubes pre-cut for quick menudo and bicol express.' },
      { id: 'FM-010', name: 'Fresh Pork Tenderloin (Lomo)', category: 'Fresh Meat', unit: 'kg', price: 360.00, stock: 14, reorderLevel: 5, image: 'images/products/pork-tenderloin.jpg', batchNumber: 'B-FM-2612J', expirationDate: '2026-12-13', description: 'Ultra-tender lean pork tenderloin medallions suited for sweet-and-sour pork and stir-fries.' },
      { id: 'FM-011', name: 'Fresh Pork Maskara (Face Cut)', category: 'Fresh Meat', unit: 'kg', price: 220.00, stock: 15, reorderLevel: 5, image: 'images/products/pork-maskara.jpg', batchNumber: 'B-FM-2612K', expirationDate: '2026-12-12', description: 'Cleaned and singed pork jowl and maskara cut prized for authentic sizzling Kapampangan sisig.' },
      { id: 'FM-012', name: 'Fresh Pork Ear (Tenga)', category: 'Fresh Meat', unit: 'kg', price: 230.00, stock: 4, reorderLevel: 5, image: 'images/products/pork-tenga.jpg', batchNumber: 'B-FM-2612L', expirationDate: '2026-12-12', description: 'Fresh cleaned pork ears ready for tokwa at baboy, sisig crunch, or street-style grilled skewers.' },
      { id: 'FM-013', name: 'Fresh Beef Bulalo (Shank with Marrow)', category: 'Fresh Meat', unit: 'kg', price: 420.00, stock: 19, reorderLevel: 6, image: 'images/products/beef-bulalo.jpg', batchNumber: 'B-FM-2612M', expirationDate: '2026-12-14', description: 'Thick cross-cut beef shank with rich bone marrow for comforting Batangas-style bulalo soup.' },
      { id: 'FM-014', name: 'Fresh Beef Brisket (Kabilugan)', category: 'Fresh Meat', unit: 'kg', price: 440.00, stock: 16, reorderLevel: 5, image: 'images/products/beef-brisket.jpg', batchNumber: 'B-FM-2612N', expirationDate: '2026-12-14', description: 'Flavorful beef brisket ideal for pares, nilagang baka, and tender slow-braised kare-kare.' },
      { id: 'FM-015', name: 'Fresh Beef Giniling (Ground Beef)', category: 'Fresh Meat', unit: 'kg', price: 390.00, stock: 21, reorderLevel: 6, image: 'images/products/beef-giniling.jpg', batchNumber: 'B-FM-2612O', expirationDate: '2026-12-12', description: 'Freshly minced pure beef chuck great for Filipino spaghetti, burger patties, and tacos.' },
      { id: 'FM-016', name: 'Fresh Beef Tapa Slices', category: 'Fresh Meat', unit: 'kg', price: 460.00, stock: 15, reorderLevel: 5, image: 'images/products/beef-tapa-fresh.jpg', batchNumber: 'B-FM-2612P', expirationDate: '2026-12-13', description: 'Paper-thin sliced beef sirloin cuts ready for homemade garlic-soy beef tapa marinades.' },
      { id: 'FM-017', name: 'Fresh Beef Short Ribs (Kalbi Cut)', category: 'Fresh Meat', unit: 'kg', price: 490.00, stock: 11, reorderLevel: 4, image: 'images/products/beef-short-ribs.jpg', batchNumber: 'B-FM-2612Q', expirationDate: '2026-12-14', description: 'Marbled bone-in beef short ribs cut across the bone for grilling or rich caldereta.' },
      { id: 'FM-018', name: 'Fresh Beef Oxtail (Buntot ng Baka)', category: 'Fresh Meat', unit: 'kg', price: 470.00, stock: 9, reorderLevel: 4, image: 'images/products/beef-oxtail.jpg', batchNumber: 'B-FM-2612R', expirationDate: '2026-12-14', description: 'Meaty segmented beef oxtail rich in collagen for velvety peanut kare-kare and stews.' },

      // === FROZEN MEAT (17) ===
      { id: 'FR-001', name: 'Frozen Beef Cubes', category: 'Frozen Meat', unit: 'kg', price: 350.00, stock: 18, reorderLevel: 6, image: 'images/products/beef-cubes.jpg', batchNumber: 'B-FR-2611A', expirationDate: '2027-03-15', description: 'Flash-frozen lean beef cubes portioned for caldereta, mechado, bulalo, and slow-cooked stews.' },
      { id: 'FR-002', name: 'Frozen Pork Ribs', category: 'Frozen Meat', unit: 'kg', price: 290.00, stock: 12, reorderLevel: 5, image: 'images/products/pork-ribs.jpg', batchNumber: 'B-FR-2611B', expirationDate: '2027-02-28', description: 'Meaty frozen pork spare ribs vacuum-sealed to lock in freshness for grilling and smokehouse recipes.' },
      { id: 'FR-003', name: 'Frozen Beef Patties', category: 'Frozen Meat', unit: 'pack', price: 180.00, stock: 5, reorderLevel: 5, image: 'images/products/beef-patties.jpg', batchNumber: 'B-FR-2611C', expirationDate: '2027-01-30', description: 'Juicy all-beef seasoned burger patties (6 pcs per pack), ready for quick pan or grill cooking.' },
      { id: 'FR-004', name: 'Frozen Pork Tocino', category: 'Frozen Meat', unit: 'pack', price: 165.00, stock: 34, reorderLevel: 8, image: 'images/products/pork-tocino.jpg', batchNumber: 'B-FR-2611D', expirationDate: '2027-02-20', description: 'Classic sweet-cured Philippine pork tocino (450g pack), breakfast-ready for tosilog meals.' },
      { id: 'FR-005', name: 'Frozen Pampanga Pork Longganisa', category: 'Frozen Meat', unit: 'pack', price: 175.00, stock: 28, reorderLevel: 8, image: 'images/products/pork-longganisa.jpg', batchNumber: 'B-FR-2611E', expirationDate: '2027-02-15', description: 'Authentic sweet-garlicky Pampanga style pork longganisa links (500g pack).' },
      { id: 'FR-006', name: 'Frozen Beef Tapa (Marinated)', category: 'Frozen Meat', unit: 'pack', price: 240.00, stock: 20, reorderLevel: 6, image: 'images/products/frozen-beef-tapa.jpg', batchNumber: 'B-FR-2611F', expirationDate: '2027-03-01', description: 'Tender beef strips cured in soy, calamansi, garlic, and cracked pepper (450g pack).' },
      { id: 'FR-007', name: 'Frozen Pork Siomai (30 pcs)', category: 'Frozen Meat', unit: 'pack', price: 195.00, stock: 26, reorderLevel: 6, image: 'images/products/pork-siomai.jpg', batchNumber: 'B-FR-2611G', expirationDate: '2027-03-10', description: 'Savory Filipino-Chinese style pork and shrimp siomai dumplings, 30 pieces per pack.' },
      { id: 'FR-008', name: 'Frozen Hungarian Sausage', category: 'Frozen Meat', unit: 'pack', price: 260.00, stock: 19, reorderLevel: 5, image: 'images/products/hungarian-sausage.jpg', batchNumber: 'B-FR-2611H', expirationDate: '2027-04-05', description: 'Smoky spiced Hungarian pork sausages (500g pack) ideal for grilling and breakfast platters.' },
      { id: 'FR-009', name: 'Frozen Pork Sisig Pack', category: 'Frozen Meat', unit: 'pack', price: 190.00, stock: 22, reorderLevel: 6, image: 'images/products/pork-sisig.jpg', batchNumber: 'B-FR-2611I', expirationDate: '2027-02-18', description: 'Pre-chopped and seasoned pork maskara and belly sisig mix (400g pack) ready for sizzling plate.' },
      { id: 'FR-010', name: 'Frozen Pork Embutido', category: 'Frozen Meat', unit: 'pack', price: 170.00, stock: 17, reorderLevel: 5, image: 'images/products/pork-embutido.jpg', batchNumber: 'B-FR-2611J', expirationDate: '2027-02-22', description: 'Traditional Filipino pork meatloaf roll stuffed with egg, sausage, and sweet pickle relish.' },
      { id: 'FR-011', name: 'Frozen Smoked Bacon Strips', category: 'Frozen Meat', unit: 'pack', price: 225.00, stock: 24, reorderLevel: 6, image: 'images/products/smoked-bacon.jpg', batchNumber: 'B-FR-2611K', expirationDate: '2027-04-12', description: 'Hickory-smoked sliced pork belly bacon strips (400g pack) for crisp breakfast and samgyup.' },
      { id: 'FR-012', name: 'Frozen Pork Tonkatsu Cutlets', category: 'Frozen Meat', unit: 'pack', price: 210.00, stock: 15, reorderLevel: 5, image: 'images/products/pork-tonkatsu.jpg', batchNumber: 'B-FR-2611L', expirationDate: '2027-03-08', description: 'Panko-breaded pork loin cutlets (4 pcs per pack), freezer-to-fryer crispy perfection.' },
      { id: 'FR-013', name: 'Frozen Samgyupsal Pork Belly Slices', category: 'Frozen Meat', unit: 'pack', price: 235.00, stock: 30, reorderLevel: 8, image: 'images/products/samgyupsal-pork.jpg', batchNumber: 'B-FR-2611M', expirationDate: '2027-03-20', description: 'Thinly shaved Korean-BBQ style pork belly strips (500g tray) for home samgyupsal.' },
      { id: 'FR-014', name: 'Frozen Beef Samgyupsal Slices', category: 'Frozen Meat', unit: 'pack', price: 285.00, stock: 16, reorderLevel: 5, image: 'images/products/samgyupsal-beef.jpg', batchNumber: 'B-FR-2611N', expirationDate: '2027-03-20', description: 'Paper-thin marbled beef shortplate rolls (500g tray) for tabletop grilling.' },
      { id: 'FR-015', name: 'Frozen Crispy Pata (Pre-Seasoned)', category: 'Frozen Meat', unit: 'pack', price: 450.00, stock: 10, reorderLevel: 4, image: 'images/products/frozen-crispy-pata.jpg', batchNumber: 'B-FR-2611O', expirationDate: '2027-02-25', description: 'Slow-simmered and air-dried whole pork leg marinated in bay leaf and peppercorn, ready to fry.' },
      { id: 'FR-016', name: 'Frozen Beef Corned Brisket', category: 'Frozen Meat', unit: 'kg', price: 410.00, stock: 12, reorderLevel: 4, image: 'images/products/corned-beef-brisket.jpg', batchNumber: 'B-FR-2611P', expirationDate: '2027-04-01', description: 'Salt-cured savory beef brisket slab ready for shredding into gourmet corned beef hash.' },
      { id: 'FR-017', name: 'Frozen Pork Hamonado Roll', category: 'Frozen Meat', unit: 'kg', price: 340.00, stock: 3, reorderLevel: 4, image: 'images/products/pork-hamonado.jpg', batchNumber: 'B-FR-2611Q', expirationDate: '2027-01-25', description: 'Netted pork loin roast marinated in pineapple glaze for fiesta hamonado and holiday feasts.' },

      // === POULTRY (15) ===
      { id: 'PL-001', name: 'Whole Chicken', category: 'Poultry', unit: 'kg', price: 190.00, stock: 30, reorderLevel: 8, image: 'images/products/whole-chicken.jpg', batchNumber: 'B-PL-2612A', expirationDate: '2026-12-12', description: 'Farm-fresh dressed whole chicken, thoroughly cleaned and chilled for roasting or tinola.' },
      { id: 'PL-002', name: 'Chicken Breast', category: 'Poultry', unit: 'kg', price: 230.00, stock: 22, reorderLevel: 6, image: 'images/products/chicken-breast.jpg', batchNumber: 'B-PL-2612B', expirationDate: '2026-12-12', description: 'Skinless, boneless chicken breast fillets ideal for high-protein meal prep and pan-grilling.' },
      { id: 'PL-003', name: 'Chicken Wings', category: 'Poultry', unit: 'kg', price: 210.00, stock: 4, reorderLevel: 5, image: 'images/products/chicken-wings.jpg', batchNumber: 'B-PL-2612C', expirationDate: '2026-12-11', description: 'Fresh meaty chicken wings trimmed and ready for buffalo glaze, honey garlic, or crispy frying.' },
      { id: 'PL-004', name: 'Chicken Drumsticks', category: 'Poultry', unit: 'kg', price: 205.00, stock: 27, reorderLevel: 8, image: 'images/products/chicken-drumsticks.jpg', batchNumber: 'B-PL-2612D', expirationDate: '2026-12-12', description: 'Plump, juicy chicken drumsticks loved for Filipino fried chicken, adobo, and curry.' },
      { id: 'PL-005', name: 'Chicken Leg Quarter', category: 'Poultry', unit: 'kg', price: 195.00, stock: 32, reorderLevel: 8, image: 'images/products/chicken-leg-quarter.jpg', batchNumber: 'B-PL-2612E', expirationDate: '2026-12-12', description: 'Generous chicken leg quarters ideal for Bacolod chicken inasal, BBQ, and oven roasting.' },
      { id: 'PL-006', name: 'Chicken Thigh Fillet (Boneless)', category: 'Poultry', unit: 'kg', price: 245.00, stock: 19, reorderLevel: 6, image: 'images/products/chicken-thigh-fillet.jpg', batchNumber: 'B-PL-2612F', expirationDate: '2026-12-12', description: 'Succulent boneless chicken thigh fillets great for chicken teriyaki, karaage, and sisig.' },
      { id: 'PL-007', name: 'Chicken Liver (Atay ng Manok)', category: 'Poultry', unit: 'kg', price: 160.00, stock: 15, reorderLevel: 5, image: 'images/products/chicken-liver.jpg', batchNumber: 'B-PL-2612G', expirationDate: '2026-12-11', description: 'Fresh cleaned chicken livers essential for adobong atay at balun-balunan and pancit.' },
      { id: 'PL-008', name: 'Chicken Gizzard (Balun-balunan)', category: 'Poultry', unit: 'kg', price: 155.00, stock: 14, reorderLevel: 5, image: 'images/products/chicken-gizzard.jpg', batchNumber: 'B-PL-2612H', expirationDate: '2026-12-11', description: 'Thoroughly washed chicken gizzards ready for savory adobo, bopis, and grilled skewers.' },
      { id: 'PL-009', name: 'Chicken Feet (Adidas)', category: 'Poultry', unit: 'kg', price: 135.00, stock: 20, reorderLevel: 5, image: 'images/products/chicken-feet.jpg', batchNumber: 'B-PL-2612I', expirationDate: '2026-12-11', description: 'Cleaned and peeled chicken feet perfect for dim sum braised feet, adobo, or grilled adidas.' },
      { id: 'PL-010', name: 'Native Chicken (Manok Bisaya)', category: 'Poultry', unit: 'kg', price: 280.00, stock: 10, reorderLevel: 4, image: 'images/products/native-chicken.jpg', batchNumber: 'B-PL-2612J', expirationDate: '2026-12-12', description: 'Free-range Philippine native chicken prized for rich broth in tinolang manok and binakol.' },
      { id: 'PL-011', name: 'Chicken Neck (Leeg ng Manok)', category: 'Poultry', unit: 'kg', price: 120.00, stock: 18, reorderLevel: 5, image: 'images/products/chicken-neck.jpg', batchNumber: 'B-PL-2612K', expirationDate: '2026-12-11', description: 'Skinless fresh chicken necks ideal for crispy deep-fried pulutan and savory stock broths.' },
      { id: 'PL-012', name: 'Marinated Chicken Inasal Cut', category: 'Poultry', unit: 'pack', price: 220.00, stock: 25, reorderLevel: 6, image: 'images/products/chicken-inasal.jpg', batchNumber: 'B-PL-2612L', expirationDate: '2026-12-20', description: 'Bacolod-style lemongrass, calamansi, and annatto marinated chicken leg quarters (2 pcs pack).' },
      { id: 'PL-013', name: 'Frozen Chicken Nuggets (500g)', category: 'Poultry', unit: 'pack', price: 160.00, stock: 28, reorderLevel: 6, image: 'images/products/chicken-nuggets.jpg', batchNumber: 'B-PL-2611M', expirationDate: '2027-04-15', description: 'Golden-breaded pure chicken breast nuggets (500g pack), kid-friendly baon favorite.' },
      { id: 'PL-014', name: 'Frozen Chicken Tocino', category: 'Poultry', unit: 'pack', price: 155.00, stock: 21, reorderLevel: 6, image: 'images/products/chicken-tocino.jpg', batchNumber: 'B-PL-2611N', expirationDate: '2027-03-12', description: 'Sweet and tender boneless chicken thigh tocino slices (450g pack), lighter breakfast option.' },
      { id: 'PL-015', name: 'Whole Dressed Duck (Pato)', category: 'Poultry', unit: 'kg', price: 330.00, stock: 8, reorderLevel: 3, image: 'images/products/whole-duck.jpg', batchNumber: 'B-PL-2612O', expirationDate: '2026-12-14', description: 'Clean whole dressed Philippine duck suitable for kalderetang pato, adobo, or crispy roast.' }
    ],
    staff: [
      { id: 'STF-001', fullName: 'MeatHub System Admin', username: 'Admin@gmail.com', email: 'Admin@gmail.com', password: 'admin123', contact: '0917-845-2390', role: 'Admin', status: 'Active', isProtected: true },
      { id: 'STF-002', fullName: 'MeatHub Branch Manager', username: 'Manager@gmail.com', email: 'Manager@gmail.com', password: 'manager123', contact: '0917-612-8840', role: 'Manager', status: 'Active', isProtected: true },
      { id: 'STF-003', fullName: 'MeatHub Store Staff', username: 'Staff@gmail.com', email: 'Staff@gmail.com', password: 'staff123', contact: '0917-332-4411', role: 'Staff', status: 'Active', isProtected: true },
      { id: 'STF-004', fullName: 'Paolo Fernandez', username: 'pfernandez', email: 'paolo.f@meathub.ph', password: 'staff123', contact: '0928-714-5092', role: 'Staff', status: 'Active', isProtected: false },
      { id: 'STF-005', fullName: 'Teresa Lim', username: 'tlim', email: 'teresa.lim@meathub.ph', password: 'staff123', contact: '0919-602-1198', role: 'Staff', status: 'Inactive', isProtected: false }
    ],
    customers: [
      { id: 'CUS-001', fullName: 'Andrea Villanueva', username: 'avillanueva', email: 'andrea.v@example.ph', password: 'customer123', contact: '0917-555-0142', address: '14 Lacson St., Mandalagan, Bacolod City', status: 'Active' },
      { id: 'CUS-002', fullName: 'Marco Bautista', username: 'mbautista', email: 'marco.bautista@example.ph', password: 'customer123', contact: '0918-442-8810', address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City', status: 'Active' },
      { id: 'CUS-003', fullName: 'Clarisse Navarro', username: 'cnavarro', email: 'clarisse.navarro@example.ph', password: 'customer123', contact: '0927-619-3304', address: 'Block 4 Lot 9, Fortune Towne, Bacolod City', status: 'Active' },
      { id: 'CUS-004', fullName: 'Jerome Alcaraz', username: 'jalcaraz', email: 'jerome.alcaraz@example.ph', password: 'customer123', contact: '0995-310-7741', address: '102 Mabini St., Silay City, Negros Occidental', status: 'Inactive' }
    ],
    orders: [
      {
        id: 'ORD-2026-1001', customerId: 'CUS-001', customerName: 'Andrea Villanueva',
        date: '2026-12-09', fulfillment: 'Delivery', address: '14 Lacson St., Mandalagan, Bacolod City',
        paymentMethod: 'GCash', paymentStatus: 'Paid', orderStatus: 'Completed', deliveryFee: 50, stockDeducted: true,
        timeline: [
          { status: 'Pending', at: '2026-12-09 08:15' },
          { status: 'Confirmed', at: '2026-12-09 08:22' },
          { status: 'Preparing', at: '2026-12-09 08:40' },
          { status: 'Out for Delivery', at: '2026-12-09 09:10' },
          { status: 'Completed', at: '2026-12-09 09:48' }
        ],
        items: [
          { productId: 'FM-001', name: 'Fresh Pork Belly', qty: 3, unit: 'kg', unitPrice: 320 },
          { productId: 'PL-001', name: 'Whole Chicken', qty: 2, unit: 'kg', unitPrice: 190 }
        ]
      },
      {
        id: 'ORD-2026-1002', customerId: 'CUS-002', customerName: 'Marco Bautista',
        date: '2026-12-09', fulfillment: 'Delivery', address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City',
        paymentMethod: 'Maya', paymentStatus: 'Paid', orderStatus: 'Out for Delivery', deliveryFee: 50, stockDeducted: true,
        timeline: [
          { status: 'Pending', at: '2026-12-09 09:05' },
          { status: 'Confirmed', at: '2026-12-09 09:12' },
          { status: 'Preparing', at: '2026-12-09 09:30' },
          { status: 'Out for Delivery', at: '2026-12-09 10:05' }
        ],
        items: [
          { productId: 'FM-002', name: 'Fresh Beef Sirloin', qty: 2, unit: 'kg', unitPrice: 480 },
          { productId: 'FR-004', name: 'Frozen Pork Tocino', qty: 3, unit: 'pack', unitPrice: 165 }
        ]
      },
      {
        id: 'ORD-2026-1003', customerId: 'CUS-003', customerName: 'Clarisse Navarro',
        date: '2026-12-08', fulfillment: 'Store Pickup', address: 'Store Pickup — MeatHub Main Branch, Bacolod City',
        paymentMethod: 'Cash', paymentStatus: 'Paid', orderStatus: 'Ready for Pickup', deliveryFee: 0, stockDeducted: true,
        timeline: [
          { status: 'Pending', at: '2026-12-08 14:10' },
          { status: 'Confirmed', at: '2026-12-08 14:18' },
          { status: 'Preparing', at: '2026-12-08 14:35' },
          { status: 'Ready for Pickup', at: '2026-12-08 15:00' }
        ],
        items: [
          { productId: 'FM-013', name: 'Fresh Beef Bulalo (Shank with Marrow)', qty: 2.5, unit: 'kg', unitPrice: 420 },
          { productId: 'PL-012', name: 'Marinated Chicken Inasal Cut', qty: 2, unit: 'pack', unitPrice: 220 }
        ]
      },
      {
        id: 'ORD-2026-1004', customerId: 'CUS-001', customerName: 'Andrea Villanueva',
        date: '2026-12-07', fulfillment: 'Delivery', address: '14 Lacson St., Mandalagan, Bacolod City',
        paymentMethod: 'GCash', paymentStatus: 'Unpaid', orderStatus: 'Pending', deliveryFee: 50, stockDeducted: false,
        timeline: [{ status: 'Pending', at: '2026-12-07 16:40' }],
        items: [
          { productId: 'FR-013', name: 'Frozen Samgyupsal Pork Belly Slices', qty: 4, unit: 'pack', unitPrice: 235 },
          { productId: 'FR-014', name: 'Frozen Beef Samgyupsal Slices', qty: 2, unit: 'pack', unitPrice: 285 }
        ]
      },
      {
        id: 'ORD-2026-1005', customerId: 'CUS-002', customerName: 'Marco Bautista',
        date: '2026-12-05', fulfillment: 'Delivery', address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City',
        paymentMethod: 'Bank Transfer', paymentStatus: 'Paid', orderStatus: 'Completed', deliveryFee: 50, stockDeducted: true,
        timeline: [
          { status: 'Pending', at: '2026-12-05 10:00' },
          { status: 'Confirmed', at: '2026-12-05 10:12' },
          { status: 'Completed', at: '2026-12-05 13:20' }
        ],
        items: [
          { productId: 'FM-003', name: 'Fresh Pork Liempo', qty: 5, unit: 'kg', unitPrice: 300 },
          { productId: 'PL-002', name: 'Chicken Breast', qty: 3, unit: 'kg', unitPrice: 230 }
        ]
      }
    ],
    transactions: [
      { id: 'TXN-2026-1001', orderId: 'ORD-2026-1001', customerName: 'Andrea Villanueva', date: '2026-12-09', paymentMethod: 'GCash', subtotal: 1340, totalAmount: 1390, paymentStatus: 'Paid' },
      { id: 'TXN-2026-1002', orderId: 'ORD-2026-1002', customerName: 'Marco Bautista', date: '2026-12-09', paymentMethod: 'Maya', subtotal: 1455, totalAmount: 1505, paymentStatus: 'Paid' },
      { id: 'TXN-2026-1003', orderId: 'ORD-2026-1003', customerName: 'Clarisse Navarro', date: '2026-12-08', paymentMethod: 'Cash', subtotal: 1490, totalAmount: 1490, paymentStatus: 'Paid' },
      { id: 'TXN-2026-1004', orderId: 'ORD-2026-1004', customerName: 'Andrea Villanueva', date: '2026-12-07', paymentMethod: 'GCash', subtotal: 1510, totalAmount: 1560, paymentStatus: 'Unpaid' },
      { id: 'TXN-2026-1005', orderId: 'ORD-2026-1005', customerName: 'Marco Bautista', date: '2026-12-05', paymentMethod: 'Bank Transfer', subtotal: 2190, totalAmount: 2240, paymentStatus: 'Paid' }
    ],
    stockMovements: [
      { id: 'MOV-1001', productId: 'FM-001', productName: 'Fresh Pork Belly', type: 'Stock In', qty: 40, previousStock: 0, newStock: 40, note: 'Initial morning butcher delivery', actorName: 'MeatHub System Admin', createdAt: '2026-12-08 06:00' },
      { id: 'MOV-1002', productId: 'FM-001', productName: 'Fresh Pork Belly', type: 'Stock Out', qty: 3, previousStock: 38, newStock: 35, note: 'Order ORD-2026-1001', actorName: 'MeatHub Store Staff', createdAt: '2026-12-09 08:22' },
      { id: 'MOV-1003', productId: 'PL-003', productName: 'Chicken Wings', type: 'Stock Out', qty: 6, previousStock: 10, newStock: 4, note: 'Walk-in counter batch', actorName: 'MeatHub Store Staff', createdAt: '2026-12-09 09:15' }
    ]
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPeso(amount) {
    const num = Number(amount) || 0;
    return '₱' + num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function computeStockStatus(stock, reorderLevel) {
    const s = Number(stock) || 0;
    const r = Number(reorderLevel) || 0;
    if (s <= 0) return 'Out of Stock';
    if (s <= r) return 'Low Stock';
    return 'In Stock';
  }

  function badgeHtml(status) {
    const map = {
      'In Stock': 'badge-green',
      'Active': 'badge-green',
      'Paid': 'badge-green',
      'Completed': 'badge-green',
      'Low Stock': 'badge-amber',
      'Pending': 'badge-amber',
      'Preparing': 'badge-blue',
      'Confirmed': 'badge-blue',
      'Ready for Pickup': 'badge-maroon',
      'Out for Delivery': 'badge-maroon',
      'Partially Paid': 'badge-amber',
      'Unpaid': 'badge-amber',
      'Out of Stock': 'badge-red',
      'Cancelled': 'badge-red',
      'Inactive': 'badge-red',
      'Refunded': 'badge-gray'
    };
    const cls = map[status] || 'badge-gray';
    return `<span class="badge ${cls}">${esc(status)}</span>`;
  }

  function calcOrderSubtotal(order) {
    if (typeof order.subtotal === 'number') return order.subtotal;
    return (order.items || []).reduce((sum, it) => sum + Number(it.qty) * Number(it.unitPrice), 0);
  }

  function calcOrderTotal(order) {
    if (typeof order.totalAmount === 'number') return order.totalAmount;
    return calcOrderSubtotal(order) + Number(order.deliveryFee || 0);
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && parsed.products.length >= 9) {
          return parsed;
        }
      }
    } catch { /* ignore */ }
    const fresh = clone(DEFAULT_STATE);
    fresh.products = fresh.products.map((p) => ({
      ...p,
      status: computeStockStatus(p.stock, p.reorderLevel),
      updatedAt: '2026-12-09'
    }));
    saveState(fresh);
    return fresh;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore */ }
  }

  function resetState() {
    const fresh = clone(DEFAULT_STATE);
    fresh.products = fresh.products.map((p) => ({
      ...p,
      status: computeStockStatus(p.stock, p.reorderLevel),
      updatedAt: '2026-12-09'
    }));
    saveState(fresh);
    return fresh;
  }

  function buildBarChartSvg(items, opts = {}) {
    const width = opts.width || 520;
    const height = opts.height || 220;
    const padL = 44;
    const padB = 34;
    const padT = 18;
    const padR = 14;
    const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const barW = Math.max(18, Math.min(48, innerW / Math.max(1, items.length) - 14));
    const step = innerW / Math.max(1, items.length);

    const bars = items.map((it, idx) => {
      const val = Number(it.value) || 0;
      const barH = (val / maxVal) * innerH;
      const x = padL + idx * step + (step - barW) / 2;
      const y = padT + innerH - barH;
      const tip = `${it.label}: ${opts.isCurrency ? formatPeso(val) : val}`;
      return `
        <g data-tip="${esc(tip)}" style="cursor:pointer;">
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, barH).toFixed(1)}" rx="6" fill="${it.color || '#7A1426'}"></rect>
          <text x="${(x + barW / 2).toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="11" fill="#6B7280">${esc(it.shortLabel || it.label)}</text>
        </g>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">
        <line x1="${padL}" y1="${padT + innerH}" x2="${width - padR}" y2="${padT + innerH}" stroke="#E5E7EB" stroke-width="1"/>
        ${bars}
      </svg>
    `;
  }

  function buildLineChartSvg(items, opts = {}) {
    const width = opts.width || 520;
    const height = opts.height || 220;
    const padL = 44;
    const padB = 34;
    const padT = 20;
    const padR = 18;
    const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const denom = Math.max(1, items.length - 1);

    const pts = items.map((it, idx) => {
      const val = Number(it.value) || 0;
      const x = padL + (idx / denom) * innerW;
      const y = padT + innerH - (val / maxVal) * innerH;
      return { x, y, val, label: it.label, shortLabel: it.shortLabel || it.label };
    });

    const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = pts.map((p) => `
      <g data-tip="${esc(p.label + ': ' + (opts.isCurrency ? formatPeso(p.val) : p.val))}" style="cursor:pointer;">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.5" fill="#7A1426" stroke="#FFFFFF" stroke-width="2"></circle>
        <text x="${p.x.toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="11" fill="#6B7280">${esc(p.shortLabel)}</text>
      </g>
    `).join('');

    return `
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">
        <line x1="${padL}" y1="${padT + innerH}" x2="${width - padR}" y2="${padT + innerH}" stroke="#E5E7EB" stroke-width="1"/>
        <polyline fill="none" stroke="#7A1426" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${poly}"></polyline>
        ${dots}
      </svg>
    `;
  }

  return {
    DEFAULT_STATE,
    esc,
    formatPeso,
    computeStockStatus,
    badgeHtml,
    calcOrderSubtotal,
    calcOrderTotal,
    loadState,
    saveState,
    resetState,
    buildBarChartSvg,
    buildLineChartSvg
  };
})();
