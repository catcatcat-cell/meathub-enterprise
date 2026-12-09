// MeatHub Enterprise - Shared Catalog (50 Philippine Meat & Poultry Products) & Seed Data

const DEFAULT_SETTINGS = {
  businessName: 'MeatHub Enterprise',
  description: 'Trusted Philippine supplier of fresh pork, beef, frozen cuts, and dressed poultry for households, restaurants, and food enterprises.',
  contactNumber: '0917-845-2390',
  email: 'support@meathub.ph',
  address: '88 Rizal Avenue, Brgy. San Antonio, Bacolod City, Negros Occidental, Philippines',
  adminName: 'MeatHub Administrator',
  adminEmail: 'Admin@gmail.com',
  defaultReorderLevel: 5,
  lowStockNotifications: true,
  expirationAlerts: true,
  deliveryFee: 50,
  deductStockOn: 'Confirmed',
  paymentMethods: ['Cash', 'GCash', 'Maya', 'Bank Transfer'],
  deliveryOptions: ['Delivery', 'Store Pickup'],
  orderStatuses: ['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled']
};

const DEFAULT_CATEGORIES = [
  { id: 'CAT-01', name: 'Fresh Meat', description: 'Fresh pork and beef products.', status: 'Active' },
  { id: 'CAT-02', name: 'Frozen Meat', description: 'Frozen and preserved meat products.', status: 'Active' },
  { id: 'CAT-03', name: 'Poultry', description: 'Chicken and other poultry products.', status: 'Active' }
];

const DEFAULT_PRODUCTS = [
  // === FRESH MEAT (18) ===
  {
    id: 'FM-001', name: 'Fresh Pork Belly', category: 'Fresh Meat', unit: 'kg', price: 320.00, stock: 35, reorderLevel: 8,
    image: 'images/products/pork-belly.jpg', batchNumber: 'B-FM-2612A', expirationDate: '2026-12-14',
    description: 'Choice fresh pork belly slab with balanced fat-to-lean ratio, ideal for roasting, grilling, and stews.'
  },
  {
    id: 'FM-002', name: 'Fresh Beef Sirloin', category: 'Fresh Meat', unit: 'kg', price: 480.00, stock: 20, reorderLevel: 6,
    image: 'images/products/beef-sirloin.jpg', batchNumber: 'B-FM-2612B', expirationDate: '2026-12-13',
    description: 'Tender, freshly butchered beef sirloin trimmed cleanly for steaks, bistek, and stir-fry dishes.'
  },
  {
    id: 'FM-003', name: 'Fresh Pork Liempo', category: 'Fresh Meat', unit: 'kg', price: 300.00, stock: 25, reorderLevel: 8,
    image: 'images/products/pork-liempo.jpg', batchNumber: 'B-FM-2612C', expirationDate: '2026-12-14',
    description: 'Thick-cut pork liempo strips prepared daily for Filipino inihaw na liempo, sinigang, and pan-searing.'
  },
  {
    id: 'FM-004', name: 'Fresh Pork Kasim (Shoulder)', category: 'Fresh Meat', unit: 'kg', price: 295.00, stock: 28, reorderLevel: 8,
    image: 'images/products/pork-kasim.png', batchNumber: 'B-FM-2612D', expirationDate: '2026-12-14',
    description: 'Well-marbled pork shoulder (kasim) ideal for adobo, mechado, and slow-simmered Filipino favorites.'
  },
  {
    id: 'FM-005', name: 'Fresh Pork Pigue (Ham Cut)', category: 'Fresh Meat', unit: 'kg', price: 290.00, stock: 24, reorderLevel: 6,
    image: 'images/products/pork-pigue.png', batchNumber: 'B-FM-2612E', expirationDate: '2026-12-14',
    description: 'Lean hind-leg pork pigue cut trimmed cleanly for menudo, afritada, and everyday home cooking.'
  },
  {
    id: 'FM-006', name: 'Fresh Pork Chop', category: 'Fresh Meat', unit: 'kg', price: 310.00, stock: 30, reorderLevel: 8,
    image: 'images/products/pork-chop.png', batchNumber: 'B-FM-2612F', expirationDate: '2026-12-13',
    description: 'Juicy bone-in center-cut pork chops ready for breading, pan-frying, or backyard grilling.'
  },
  {
    id: 'FM-007', name: 'Fresh Pork Giniling (Ground Pork)', category: 'Fresh Meat', unit: 'kg', price: 280.00, stock: 22, reorderLevel: 6,
    image: 'images/products/pork-giniling.png', batchNumber: 'B-FM-2612G', expirationDate: '2026-12-12',
    description: 'Freshly ground pork shoulder blend perfect for lumpiang shanghai, torta, and savory picadillo.'
  },
  {
    id: 'FM-008', name: 'Fresh Pork Pata (Front Hock)', category: 'Fresh Meat', unit: 'kg', price: 250.00, stock: 18, reorderLevel: 5,
    image: 'images/products/pork-pata.png', batchNumber: 'B-FM-2612H', expirationDate: '2026-12-14',
    description: 'Meaty front pork knuckles cut to order for crispy pata, kare-kare, and humba.'
  },
  {
    id: 'FM-009', name: 'Fresh Pork Menudo Cut', category: 'Fresh Meat', unit: 'kg', price: 295.00, stock: 20, reorderLevel: 6,
    image: 'images/products/pork-menudo-cut.png', batchNumber: 'B-FM-2612I', expirationDate: '2026-12-13',
    description: 'Uniformly diced pork loin and shoulder cubes pre-cut for quick menudo and bicol express.'
  },
  {
    id: 'FM-010', name: 'Fresh Pork Tenderloin (Lomo)', category: 'Fresh Meat', unit: 'kg', price: 360.00, stock: 14, reorderLevel: 5,
    image: 'images/products/pork-tenderloin.png', batchNumber: 'B-FM-2612J', expirationDate: '2026-12-13',
    description: 'Ultra-tender lean pork tenderloin medallions suited for sweet-and-sour pork and stir-fries.'
  },
  {
    id: 'FM-011', name: 'Fresh Pork Maskara (Face Cut)', category: 'Fresh Meat', unit: 'kg', price: 220.00, stock: 15, reorderLevel: 5,
    image: 'images/products/pork-maskara.png', batchNumber: 'B-FM-2612K', expirationDate: '2026-12-12',
    description: 'Cleaned and singed pork jowl and maskara cut prized for authentic sizzling Kapampangan sisig.'
  },
  {
    id: 'FM-012', name: 'Fresh Pork Ear (Tenga)', category: 'Fresh Meat', unit: 'kg', price: 230.00, stock: 4, reorderLevel: 5,
    image: 'images/products/pork-tenga.png', batchNumber: 'B-FM-2612L', expirationDate: '2026-12-12',
    description: 'Fresh cleaned pork ears ready for tokwa at baboy, sisig crunch, or street-style grilled skewers.'
  },
  {
    id: 'FM-013', name: 'Fresh Beef Bulalo (Shank with Marrow)', category: 'Fresh Meat', unit: 'kg', price: 420.00, stock: 19, reorderLevel: 6,
    image: 'images/products/beef-bulalo.png', batchNumber: 'B-FM-2612M', expirationDate: '2026-12-14',
    description: 'Thick cross-cut beef shank with rich bone marrow for comforting Batangas-style bulalo soup.'
  },
  {
    id: 'FM-014', name: 'Fresh Beef Brisket (Kabilugan)', category: 'Fresh Meat', unit: 'kg', price: 440.00, stock: 16, reorderLevel: 5,
    image: 'images/products/beef-brisket.png', batchNumber: 'B-FM-2612N', expirationDate: '2026-12-14',
    description: 'Flavorful beef brisket ideal for pares, nilagang baka, and tender slow-braised kare-kare.'
  },
  {
    id: 'FM-015', name: 'Fresh Beef Giniling (Ground Beef)', category: 'Fresh Meat', unit: 'kg', price: 390.00, stock: 21, reorderLevel: 6,
    image: 'images/products/beef-giniling.png', batchNumber: 'B-FM-2612O', expirationDate: '2026-12-12',
    description: 'Freshly minced pure beef chuck great for Filipino spaghetti, burger patties, and tacos.'
  },
  {
    id: 'FM-016', name: 'Fresh Beef Tapa Slices', category: 'Fresh Meat', unit: 'kg', price: 460.00, stock: 15, reorderLevel: 5,
    image: 'images/products/beef-tapa-fresh.png', batchNumber: 'B-FM-2612P', expirationDate: '2026-12-13',
    description: 'Paper-thin sliced beef sirloin cuts ready for homemade garlic-soy beef tapa marinades.'
  },
  {
    id: 'FM-017', name: 'Fresh Beef Short Ribs (Kalbi Cut)', category: 'Fresh Meat', unit: 'kg', price: 490.00, stock: 11, reorderLevel: 4,
    image: 'images/products/beef-short-ribs.png', batchNumber: 'B-FM-2612Q', expirationDate: '2026-12-14',
    description: 'Marbled bone-in beef short ribs cut across the bone for grilling or rich caldereta.'
  },
  {
    id: 'FM-018', name: 'Fresh Beef Oxtail (Buntot ng Baka)', category: 'Fresh Meat', unit: 'kg', price: 470.00, stock: 9, reorderLevel: 4,
    image: 'images/products/beef-oxtail.png', batchNumber: 'B-FM-2612R', expirationDate: '2026-12-14',
    description: 'Meaty segmented beef oxtail rich in collagen for velvety peanut kare-kare and stews.'
  },

  // === FROZEN MEAT (17) ===
  {
    id: 'FR-001', name: 'Frozen Beef Cubes', category: 'Frozen Meat', unit: 'kg', price: 350.00, stock: 18, reorderLevel: 6,
    image: 'images/products/beef-cubes.jpg', batchNumber: 'B-FR-2611A', expirationDate: '2027-03-15',
    description: 'Flash-frozen lean beef cubes portioned for caldereta, mechado, bulalo, and slow-cooked stews.'
  },
  {
    id: 'FR-002', name: 'Frozen Pork Ribs', category: 'Frozen Meat', unit: 'kg', price: 290.00, stock: 12, reorderLevel: 5,
    image: 'images/products/pork-ribs.jpg', batchNumber: 'B-FR-2611B', expirationDate: '2027-02-28',
    description: 'Meaty frozen pork spare ribs vacuum-sealed to lock in freshness for grilling and smokehouse recipes.'
  },
  {
    id: 'FR-003', name: 'Frozen Beef Patties', category: 'Frozen Meat', unit: 'pack', price: 180.00, stock: 5, reorderLevel: 5,
    image: 'images/products/beef-patties.jpg', batchNumber: 'B-FR-2611C', expirationDate: '2027-01-30',
    description: 'Juicy all-beef seasoned burger patties (6 pcs per pack), ready for quick pan or grill cooking.'
  },
  {
    id: 'FR-004', name: 'Frozen Pork Tocino', category: 'Frozen Meat', unit: 'pack', price: 165.00, stock: 34, reorderLevel: 8,
    image: 'images/products/pork-tocino.png', batchNumber: 'B-FR-2611D', expirationDate: '2027-02-20',
    description: 'Classic sweet-cured Philippine pork tocino (450g pack), breakfast-ready for tosilog meals.'
  },
  {
    id: 'FR-005', name: 'Frozen Pampanga Pork Longganisa', category: 'Frozen Meat', unit: 'pack', price: 175.00, stock: 28, reorderLevel: 8,
    image: 'images/products/pork-longganisa.png', batchNumber: 'B-FR-2611E', expirationDate: '2027-02-15',
    description: 'Authentic sweet-garlicky Pampanga style pork longganisa links (500g pack).'
  },
  {
    id: 'FR-006', name: 'Frozen Beef Tapa (Marinated)', category: 'Frozen Meat', unit: 'pack', price: 240.00, stock: 20, reorderLevel: 6,
    image: 'images/products/frozen-beef-tapa.png', batchNumber: 'B-FR-2611F', expirationDate: '2027-03-01',
    description: 'Tender beef strips cured in soy, calamansi, garlic, and cracked pepper (450g pack).'
  },
  {
    id: 'FR-007', name: 'Frozen Pork Siomai (30 pcs)', category: 'Frozen Meat', unit: 'pack', price: 195.00, stock: 26, reorderLevel: 6,
    image: 'images/products/pork-siomai.png', batchNumber: 'B-FR-2611G', expirationDate: '2027-03-10',
    description: 'Savory Filipino-Chinese style pork and shrimp siomai dumplings, 30 pieces per pack.'
  },
  {
    id: 'FR-008', name: 'Frozen Hungarian Sausage', category: 'Frozen Meat', unit: 'pack', price: 260.00, stock: 19, reorderLevel: 5,
    image: 'images/products/hungarian-sausage.png', batchNumber: 'B-FR-2611H', expirationDate: '2027-04-05',
    description: 'Smoky spiced Hungarian pork sausages (500g pack) ideal for grilling and breakfast platters.'
  },
  {
    id: 'FR-009', name: 'Frozen Pork Sisig Pack', category: 'Frozen Meat', unit: 'pack', price: 190.00, stock: 22, reorderLevel: 6,
    image: 'images/products/pork-sisig.png', batchNumber: 'B-FR-2611I', expirationDate: '2027-02-18',
    description: 'Pre-chopped and seasoned pork maskara and belly sisig mix (400g pack) ready for sizzling plate.'
  },
  {
    id: 'FR-010', name: 'Frozen Pork Embutido', category: 'Frozen Meat', unit: 'pack', price: 170.00, stock: 17, reorderLevel: 5,
    image: 'images/products/pork-embutido.png', batchNumber: 'B-FR-2611J', expirationDate: '2027-02-22',
    description: 'Traditional Filipino pork meatloaf roll stuffed with egg, sausage, and sweet pickle relish.'
  },
  {
    id: 'FR-011', name: 'Frozen Smoked Bacon Strips', category: 'Frozen Meat', unit: 'pack', price: 225.00, stock: 24, reorderLevel: 6,
    image: 'images/products/smoked-bacon.png', batchNumber: 'B-FR-2611K', expirationDate: '2027-04-12',
    description: 'Hickory-smoked sliced pork belly bacon strips (400g pack) for crisp breakfast and samgyup.'
  },
  {
    id: 'FR-012', name: 'Frozen Pork Tonkatsu Cutlets', category: 'Frozen Meat', unit: 'pack', price: 210.00, stock: 15, reorderLevel: 5,
    image: 'images/products/pork-tonkatsu.png', batchNumber: 'B-FR-2611L', expirationDate: '2027-03-08',
    description: 'Panko-breaded pork loin cutlets (4 pcs per pack), freezer-to-fryer crispy perfection.'
  },
  {
    id: 'FR-013', name: 'Frozen Samgyupsal Pork Belly Slices', category: 'Frozen Meat', unit: 'pack', price: 235.00, stock: 30, reorderLevel: 8,
    image: 'images/products/samgyupsal-pork.png', batchNumber: 'B-FR-2611M', expirationDate: '2027-03-20',
    description: 'Thinly shaved Korean-BBQ style pork belly strips (500g tray) for home samgyupsal.'
  },
  {
    id: 'FR-014', name: 'Frozen Beef Samgyupsal Slices', category: 'Frozen Meat', unit: 'pack', price: 285.00, stock: 16, reorderLevel: 5,
    image: 'images/products/samgyupsal-beef.png', batchNumber: 'B-FR-2611N', expirationDate: '2027-03-20',
    description: 'Paper-thin marbled US-style beef shortplate rolls (500g tray) for tabletop grilling.'
  },
  {
    id: 'FR-015', name: 'Frozen Crispy Pata (Pre-Seasoned)', category: 'Frozen Meat', unit: 'pack', price: 450.00, stock: 10, reorderLevel: 4,
    image: 'images/products/frozen-crispy-pata.png', batchNumber: 'B-FR-2611O', expirationDate: '2027-02-25',
    description: 'Slow-simmered and air-dried whole pork leg marinated in bay leaf and peppercorn, ready to fry.'
  },
  {
    id: 'FR-016', name: 'Frozen Beef Corned Brisket', category: 'Frozen Meat', unit: 'kg', price: 410.00, stock: 12, reorderLevel: 4,
    image: 'images/products/corned-beef-brisket.png', batchNumber: 'B-FR-2611P', expirationDate: '2027-04-01',
    description: 'Salt-cured savory beef brisket slab ready for shredding into gourmet corned beef hash.'
  },
  {
    id: 'FR-017', name: 'Frozen Pork Hamonado Roll', category: 'Frozen Meat', unit: 'kg', price: 340.00, stock: 3, reorderLevel: 4,
    image: 'images/products/pork-hamonado.png', batchNumber: 'B-FR-2611Q', expirationDate: '2027-01-25',
    description: 'Netted pork loin roast marinated in pineapple glaze for fiesta hamonado and holiday feasts.'
  },

  // === POULTRY (15) ===
  {
    id: 'PL-001', name: 'Whole Chicken', category: 'Poultry', unit: 'kg', price: 190.00, stock: 30, reorderLevel: 8,
    image: 'images/products/whole-chicken.jpg', batchNumber: 'B-PL-2612A', expirationDate: '2026-12-12',
    description: 'Farm-fresh dressed whole chicken, thoroughly cleaned and chilled for roasting or tinola.'
  },
  {
    id: 'PL-002', name: 'Chicken Breast', category: 'Poultry', unit: 'kg', price: 230.00, stock: 22, reorderLevel: 6,
    image: 'images/products/chicken-breast.jpg', batchNumber: 'B-PL-2612B', expirationDate: '2026-12-12',
    description: 'Skinless, boneless chicken breast fillets ideal for high-protein meal prep and pan-grilling.'
  },
  {
    id: 'PL-003', name: 'Chicken Wings', category: 'Poultry', unit: 'kg', price: 210.00, stock: 4, reorderLevel: 5,
    image: 'images/products/chicken-wings.jpg', batchNumber: 'B-PL-2612C', expirationDate: '2026-12-11',
    description: 'Fresh meaty chicken wings trimmed and ready for buffalo glaze, honey garlic, or crispy frying.'
  },
  {
    id: 'PL-004', name: 'Chicken Drumsticks', category: 'Poultry', unit: 'kg', price: 205.00, stock: 27, reorderLevel: 8,
    image: 'images/products/chicken-drumsticks.png', batchNumber: 'B-PL-2612D', expirationDate: '2026-12-12',
    description: 'Plump, juicy chicken drumsticks loved for Filipino fried chicken, adobo, and curry.'
  },
  {
    id: 'PL-005', name: 'Chicken Leg Quarter', category: 'Poultry', unit: 'kg', price: 195.00, stock: 32, reorderLevel: 8,
    image: 'images/products/chicken-leg-quarter.png', batchNumber: 'B-PL-2612E', expirationDate: '2026-12-12',
    description: 'Generous chicken leg quarters ideal for Bacolod chicken inasal, BBQ, and oven roasting.'
  },
  {
    id: 'PL-006', name: 'Chicken Thigh Fillet (Boneless)', category: 'Poultry', unit: 'kg', price: 245.00, stock: 19, reorderLevel: 6,
    image: 'images/products/chicken-thigh-fillet.png', batchNumber: 'B-PL-2612F', expirationDate: '2026-12-12',
    description: 'Succulent boneless chicken thigh fillets great for chicken teriyaki, karaage, and sisig.'
  },
  {
    id: 'PL-007', name: 'Chicken Liver (Atay ng Manok)', category: 'Poultry', unit: 'kg', price: 160.00, stock: 15, reorderLevel: 5,
    image: 'images/products/chicken-liver.png', batchNumber: 'B-PL-2612G', expirationDate: '2026-12-11',
    description: 'Fresh cleaned chicken livers essential for adobong atay at balun-balunan and pancit.'
  },
  {
    id: 'PL-008', name: 'Chicken Gizzard (Balun-balunan)', category: 'Poultry', unit: 'kg', price: 155.00, stock: 14, reorderLevel: 5,
    image: 'images/products/chicken-gizzard.png', batchNumber: 'B-PL-2612H', expirationDate: '2026-12-11',
    description: 'Thoroughly washed chicken gizzards ready for savory adobo, bopis, and grilled skewers.'
  },
  {
    id: 'PL-009', name: 'Chicken Feet (Adidas)', category: 'Poultry', unit: 'kg', price: 135.00, stock: 20, reorderLevel: 5,
    image: 'images/products/chicken-feet.png', batchNumber: 'B-PL-2612I', expirationDate: '2026-12-11',
    description: 'Cleaned and peeled chicken feet perfect for dim sum braised feet, adobo, or grilled adidas.'
  },
  {
    id: 'PL-010', name: 'Native Chicken (Manok Bisaya)', category: 'Poultry', unit: 'kg', price: 280.00, stock: 10, reorderLevel: 4,
    image: 'images/products/native-chicken.png', batchNumber: 'B-PL-2612J', expirationDate: '2026-12-12',
    description: 'Free-range Philippine native chicken prized for rich broth in tinolang manok and binakol.'
  },
  {
    id: 'PL-011', name: 'Chicken Neck (Leeg ng Manok)', category: 'Poultry', unit: 'kg', price: 120.00, stock: 18, reorderLevel: 5,
    image: 'images/products/chicken-neck.png', batchNumber: 'B-PL-2612K', expirationDate: '2026-12-11',
    description: 'Skinless fresh chicken necks ideal for crispy deep-fried pulutan and savory stock broths.'
  },
  {
    id: 'PL-012', name: 'Marinated Chicken Inasal Cut', category: 'Poultry', unit: 'pack', price: 220.00, stock: 25, reorderLevel: 6,
    image: 'images/products/chicken-inasal.png', batchNumber: 'B-PL-2612L', expirationDate: '2026-12-20',
    description: 'Bacolod-style lemongrass, calamansi, and annatto marinated chicken leg quarters (2 pcs pack).'
  },
  {
    id: 'PL-013', name: 'Frozen Chicken Nuggets (500g)', category: 'Poultry', unit: 'pack', price: 160.00, stock: 28, reorderLevel: 6,
    image: 'images/products/chicken-nuggets.png', batchNumber: 'B-PL-2611M', expirationDate: '2027-04-15',
    description: 'Golden-breaded pure chicken breast nuggets (500g pack), kid-friendly baon favorite.'
  },
  {
    id: 'PL-014', name: 'Frozen Chicken Tocino', category: 'Poultry', unit: 'pack', price: 155.00, stock: 21, reorderLevel: 6,
    image: 'images/products/chicken-tocino.png', batchNumber: 'B-PL-2611N', expirationDate: '2027-03-12',
    description: 'Sweet and tender boneless chicken thigh tocino slices (450g pack), lighter breakfast option.'
  },
  {
    id: 'PL-015', name: 'Whole Dressed Duck (Pato)', category: 'Poultry', unit: 'kg', price: 330.00, stock: 8, reorderLevel: 3,
    image: 'images/products/whole-duck.png', batchNumber: 'B-PL-2612O', expirationDate: '2026-12-14',
    description: 'Clean whole dressed Philippine duck suitable for kalderetang pato, adobo, or crispy roast.'
  }
];

const DEFAULT_STAFF = [
  {
    id: 'STF-001',
    fullName: 'MeatHub System Admin',
    username: 'Admin@gmail.com',
    email: 'Admin@gmail.com',
    plainPassword: 'admin123',
    contact: '0917-845-2390',
    role: 'Admin',
    status: 'Active',
    isProtected: true
  },
  {
    id: 'STF-002',
    fullName: 'MeatHub Branch Manager',
    username: 'Manager@gmail.com',
    email: 'Manager@gmail.com',
    plainPassword: 'manager123',
    contact: '0917-612-8840',
    role: 'Manager',
    status: 'Active',
    isProtected: true
  },
  {
    id: 'STF-003',
    fullName: 'MeatHub Store Staff',
    username: 'Staff@gmail.com',
    email: 'Staff@gmail.com',
    plainPassword: 'staff123',
    contact: '0917-332-4411',
    role: 'Staff',
    status: 'Active',
    isProtected: true
  },
  {
    id: 'STF-004',
    fullName: 'Paolo Fernandez',
    username: 'pfernandez',
    email: 'paolo.f@meathub.ph',
    plainPassword: 'staff123',
    contact: '0928-714-5092',
    role: 'Staff',
    status: 'Active',
    isProtected: false
  },
  {
    id: 'STF-005',
    fullName: 'Teresa Lim',
    username: 'tlim',
    email: 'teresa.lim@meathub.ph',
    plainPassword: 'staff123',
    contact: '0919-602-1198',
    role: 'Staff',
    status: 'Inactive',
    isProtected: false
  }
];

const DEFAULT_CUSTOMERS = [
  {
    id: 'CUS-001', fullName: 'Andrea Villanueva', username: 'avillanueva', email: 'andrea.v@example.ph',
    plainPassword: 'customer123', contact: '0917-555-0142',
    address: '14 Lacson St., Mandalagan, Bacolod City', status: 'Active'
  },
  {
    id: 'CUS-002', fullName: 'Marco Bautista', username: 'mbautista', email: 'marco.bautista@example.ph',
    plainPassword: 'customer123', contact: '0918-442-8810',
    address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City', status: 'Active'
  },
  {
    id: 'CUS-003', fullName: 'Clarisse Navarro', username: 'cnavarro', email: 'clarisse.navarro@example.ph',
    plainPassword: 'customer123', contact: '0927-619-3304',
    address: 'Block 4 Lot 9, Fortune Towne, Bacolod City', status: 'Active'
  },
  {
    id: 'CUS-004', fullName: 'Jerome Alcaraz', username: 'jalcaraz', email: 'jerome.alcaraz@example.ph',
    plainPassword: 'customer123', contact: '0995-310-7741',
    address: '102 Mabini St., Silay City, Negros Occidental', status: 'Inactive'
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-2026-1001',
    customerId: 'CUS-001',
    customerName: 'Andrea Villanueva',
    date: '2026-12-09',
    fulfillment: 'Delivery',
    address: '14 Lacson St., Mandalagan, Bacolod City',
    paymentMethod: 'GCash',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    deliveryFee: 50,
    stockDeducted: true,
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
    id: 'ORD-2026-1002',
    customerId: 'CUS-002',
    customerName: 'Marco Bautista',
    date: '2026-12-09',
    fulfillment: 'Delivery',
    address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City',
    paymentMethod: 'Maya',
    paymentStatus: 'Paid',
    orderStatus: 'Out for Delivery',
    deliveryFee: 50,
    stockDeducted: true,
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
    id: 'ORD-2026-1003',
    customerId: 'CUS-003',
    customerName: 'Clarisse Navarro',
    date: '2026-12-08',
    fulfillment: 'Store Pickup',
    address: 'Store Pickup — MeatHub Main Branch, Bacolod City',
    paymentMethod: 'Cash',
    paymentStatus: 'Paid',
    orderStatus: 'Ready for Pickup',
    deliveryFee: 0,
    stockDeducted: true,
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
    id: 'ORD-2026-1004',
    customerId: 'CUS-001',
    customerName: 'Andrea Villanueva',
    date: '2026-12-07',
    fulfillment: 'Delivery',
    address: '14 Lacson St., Mandalagan, Bacolod City',
    paymentMethod: 'GCash',
    paymentStatus: 'Unpaid',
    orderStatus: 'Pending',
    deliveryFee: 50,
    stockDeducted: false,
    timeline: [
      { status: 'Pending', at: '2026-12-07 16:40' }
    ],
    items: [
      { productId: 'FR-013', name: 'Frozen Samgyupsal Pork Belly Slices', qty: 4, unit: 'pack', unitPrice: 235 },
      { productId: 'FR-014', name: 'Frozen Beef Samgyupsal Slices', qty: 2, unit: 'pack', unitPrice: 285 }
    ]
  },
  {
    id: 'ORD-2026-1005',
    customerId: 'CUS-002',
    customerName: 'Marco Bautista',
    date: '2026-12-05',
    fulfillment: 'Delivery',
    address: '29 Burgos Ext., Brgy. Villamonte, Bacolod City',
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    orderStatus: 'Completed',
    deliveryFee: 50,
    stockDeducted: true,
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
];

function computeStockStatus(stock, reorderLevel) {
  const s = Number(stock) || 0;
  const r = Number(reorderLevel) || 0;
  if (s <= 0) return 'Out of Stock';
  if (s <= r) return 'Low Stock';
  return 'In Stock';
}

module.exports = {
  DEFAULT_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_STAFF,
  DEFAULT_CUSTOMERS,
  DEFAULT_ORDERS,
  computeStockStatus
};
