/* ==========================================================================
   entr café - Interactive Application Engine
   Tienda 250g, Rueda de Sabores, Suscripción & Calculadora de Envíos
   Admin Mode & Logo Injector (No index.html modification)
   ========================================================================== */

const LOGO_URL = "./logo.jpg";

// --- BASE DE DATOS DEFAULT ---
const DEFAULT_PRODUCTS = [
  { id: "castillo-lavado-1", name: "Castillo • Lavado", origin: "Colombia", process: "Lavado", sca: "N/A", price: 35000, category: "dulce", flavors: ["caramelo"], notes: ["Panela", "Caramelo"], acidity: 75, sweetness: 88, body: 80, bgGradient: "linear-gradient(135deg, #FFF5E6 0%, #FAFBF8 100%)" },
  { id: "caturra-lavado", name: "Caturra • Lavado", origin: "Colombia", process: "Lavado", sca: "N/A", price: 35000, category: "citrico", flavors: ["citrico"], notes: ["Panela", "Limón"], acidity: 82, sweetness: 85, body: 78, bgGradient: "linear-gradient(135deg, #EBF8E7 0%, #FAFBF8 100%)" },
  { id: "castillo-fermentacion", name: "Castillo • Fermentación Prolongada", origin: "Colombia", process: "Fermentación Prolongada", sca: "N/A", price: 40000, category: "cacao", flavors: ["cacao", "caramelo"], notes: ["Caramelo", "Chocolate Oscuro"], acidity: 70, sweetness: 90, body: 88, bgGradient: "linear-gradient(135deg, #F3E8FF 0%, #FAFBF8 100%)" },
  { id: "bourbon-rojo-1", name: "Bourbon Rojo • Proceso Experimental", origin: "Colombia", process: "Experimental", sca: "N/A", price: 50000, category: "frutal", flavors: ["frutos-rojos"], notes: ["Melocotón", "Albaricoque"], acidity: 85, sweetness: 88, body: 82, bgGradient: "linear-gradient(135deg, #FFE8EC 0%, #FAFBF8 100%)" },
  { id: "bourbon-rojo-2", name: "Bourbon Rojo • Proceso Experimental", origin: "Colombia", process: "Experimental", sca: "N/A", price: 50000, category: "floral", flavors: ["jazmin"], notes: ["Té Blanco", "Azahar", "Floral"], acidity: 90, sweetness: 84, body: 76, bgGradient: "linear-gradient(135deg, #F2E7FA 0%, #FAFBF8 100%)" },
  { id: "sl28-honey", name: "SL28 • Honey", origin: "Colombia", process: "Honey", sca: "N/A", price: 60000, category: "frutal", flavors: ["frutos-rojos", "caramelo"], notes: ["Aromático", "Frutos Rojos", "Caramelo (Coffee Delight)"], acidity: 86, sweetness: 92, body: 84, bgGradient: "linear-gradient(135deg, #FFE8EC 0%, #FAFBF8 100%)" },
  { id: "wushwush-natural", name: "Wushwush • Natural", origin: "Colombia", process: "Natural", sca: "N/A", price: 60000, category: "dulce", flavors: ["caramelo", "frutos-rojos"], notes: ["Dulce", "Caramelo", "Frutado"], acidity: 80, sweetness: 95, body: 86, bgGradient: "linear-gradient(135deg, #FFF5E6 0%, #FAFBF8 100%)" },
  { id: "maragesha-semilavado", name: "Maragesha • Semilavado", origin: "Colombia", process: "Semilavado", sca: "N/A", price: 60000, category: "floral", flavors: ["jazmin", "frutos-rojos"], notes: ["Floral", "Frutos Maduros"], acidity: 88, sweetness: 86, body: 80, bgGradient: "linear-gradient(135deg, #F2E7FA 0%, #FAFBF8 100%)" }
];

// APP STATE
let COFFEE_PRODUCTS = [];
let weeklyMicroloteId = 'castillo-lavado-1';
let cart = [];
let currentFilter = 'all';

import { db, collection, getDocs, doc, setDoc, onSnapshot, auth, signInWithEmailAndPassword } from './firebase-init.js';

// REGIONAL SHIPPING RATES (COLOMBIA)
const SHIPPING_RATES = {
  bogota: { name: "Bogotá D.C.", cost: 8000, time: "24 Horas hábiles" },
  medellin: { name: "Medellín y Área Metro", cost: 9000, time: "24-48 Horas hábiles" },
  cali: { name: "Cali y Valle del Cauca", cost: 9000, time: "24-48 Horas hábiles" },
  eje: { name: "Eje Cafetero", cost: 8500, time: "24 Horas hábiles" },
  caribe: { name: "Costa Caribe", cost: 12000, time: "48 Horas hábiles" },
  santander: { name: "Santanderes", cost: 11000, time: "48 Horas hábiles" },
  resto: { name: "Resto de Colombia", cost: 14000, time: "48-72 Horas hábiles" }
};

// INITIALIZATION
function initApp() {
  loadAdminState();
  applyStrictDOMUpdates(); // Apply logo & link updates without touching index.html
  renderWeeklyMicrolote(); // Dynamically rewrite the Hero Bag Card
  renderProductGrid();
  setupFilterTabs();
  setupFlavorWheel();
  setupSubscriptionCalculator();
  setupMobileMenu();
  loadCartFromStorage();
  
  injectAdminModalHTML();
  setupAdminListeners();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// --- LOAD STATE FROM FIREBASE (AND MIGRATE LOCAL IF NEEDED) ---
async function loadAdminState() {
  const productsCol = collection(db, 'products');
  
  // Real-time listener for products
  onSnapshot(productsCol, (snapshot) => {
    if (snapshot.empty) {
      // Migrate from LocalStorage if Firebase is empty
      const savedProds = localStorage.getItem('entr_products');
      if (savedProds) {
        try {
          const localProducts = JSON.parse(savedProds);
          localProducts.forEach(async (p) => {
            await setDoc(doc(db, 'products', p.id), p);
          });
          COFFEE_PRODUCTS = localProducts;
        } catch (e) {
          console.error("Error parsing local products", e);
          uploadDefaultProducts();
        }
      } else {
        uploadDefaultProducts();
      }
    } else {
      COFFEE_PRODUCTS = [];
      snapshot.forEach(doc => {
        COFFEE_PRODUCTS.push(doc.data());
      });
      // Re-render UI when data updates
      renderProductGrid();
      renderWeeklyMicrolote();
    }
  });

  // Listen for global settings (like weekly microlote)
  onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
    if (docSnap.exists()) {
      weeklyMicroloteId = docSnap.data().weeklyMicroloteId || 'castillo-lavado-1';
      renderWeeklyMicrolote();
    } else {
      // Migrate local setting
      const savedWeekly = localStorage.getItem('entr_weekly');
      if (savedWeekly) {
        setDoc(doc(db, 'settings', 'global'), { weeklyMicroloteId: savedWeekly });
      }
    }
  });
}

async function uploadDefaultProducts() {
  COFFEE_PRODUCTS = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
  COFFEE_PRODUCTS.forEach(async (p) => {
    await setDoc(doc(db, 'products', p.id), p);
  });
}

// --- STRICT DOM UPDATES (NO INDEX.HTML MODIFICATION) ---
function applyStrictDOMUpdates() {
  // 1. Update all Instagram links
  const igLinks = document.querySelectorAll('a[href*="instagram.com"]');
  igLinks.forEach(link => link.href = "https://www.instagram.com/entr_cafe/");

  // 2. Remove other social icons (WhatsApp, Email) from footer
  const socialContainer = document.querySelector('.social-links');
  if (socialContainer) {
    const whatsAppLink = socialContainer.querySelector('a i.fa-whatsapp')?.parentElement;
    const emailLink = socialContainer.querySelector('a i.fa-envelope')?.parentElement;
    if (whatsAppLink) whatsAppLink.remove();
    if (emailLink) emailLink.remove();
  }

  // 3. Reemplazar los SVG por el LOGO IMAGEN URL
  const replaceWithLogoImg = (containerSelector) => {
    const containers = document.querySelectorAll(containerSelector);
    containers.forEach(container => {
      const svg = container.querySelector('svg');
      if (svg) {
        svg.remove(); // Remove the hardcoded SVG
        const img = document.createElement('img');
        img.src = LOGO_URL;
        img.className = 'img-logo-real';
        img.alt = "entr café logo";
        container.insertBefore(img, container.firstChild);
      }
    });
  };

  replaceWithLogoImg('.logo-icon-wrap');
  replaceWithLogoImg('.footer-logo');
  replaceWithLogoImg('.coffee-card-img-mock');
  replaceWithLogoImg('.bag-label-inner');
}

// --- RENDER DYNAMIC WEEKLY MICROLOTE (HERO) ---
function renderWeeklyMicrolote() {
  const heroCard = document.querySelector('.hero-bag-card');
  if (!heroCard) return;

  const coffee = COFFEE_PRODUCTS.find(c => c.id === weeklyMicroloteId) || COFFEE_PRODUCTS[0];
  if (!coffee) return;
  const originalPrice = coffee.price;
  const discountedPrice = originalPrice * 0.90; // 10% Discount

  heroCard.innerHTML = `
    <div class="bag-badge" style="background:#E11D48;">Microlote Semanal -10%</div>
    <div class="bag-image-holder" style="background: ${coffee.bgGradient}">
      <div class="coffee-bag-mockup">
        <div class="bag-seal"></div>
        <div class="bag-label-inner">
          <img src="${LOGO_URL}" class="img-logo-real" style="width:32px; height:32px;" alt="logo">
          <span class="bag-label-title" style="font-size: 1rem;">${coffee.name.split('•')[0]}</span>
          <span class="bag-label-sub">${coffee.process}</span>
          <div class="bag-label-notes">
            ${coffee.notes.slice(0, 2).map(n => `<span>${n}</span>`).join(' • ')}
          </div>
          <span class="bag-weight">Cont. Neto 250g</span>
        </div>
      </div>
    </div>
    <div class="bag-info-footer">
      <div>
        <span class="old-price-discount">$${originalPrice.toLocaleString('es-CO')} COP</span>
        <span class="price-tag" style="color:#E11D48;">$${discountedPrice.toLocaleString('es-CO')} <small>COP</small></span>
        <span class="grind-pill"><i class="fa-solid fa-seedling"></i> Grano / Molido</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="quickAddWeekly('${coffee.id}', ${discountedPrice})">
        <i class="fa-solid fa-plus"></i> Pedir
      </button>
    </div>
  `;
}

// --- RENDER TIENDA ONLINE (PRODUCT GRID) ---
function renderProductGrid() {
  const gridContainer = document.getElementById('productGrid');
  if (!gridContainer) return;

  const filtered = currentFilter === 'all' 
    ? COFFEE_PRODUCTS 
    : COFFEE_PRODUCTS.filter(p => p.category === currentFilter);

  gridContainer.innerHTML = filtered.map(product => `
    <div class="product-card">
      <div class="card-top-badges">
        <span class="badge-process">${product.process}</span>
      </div>
      <div class="card-image-holder" style="background: ${product.bgGradient}">
        <div class="coffee-card-img-mock">
          <img src="${LOGO_URL}" class="img-logo-real" alt="logo">
          <span style="font-size:0.60rem; font-weight:800; color:#5E1799; margin-top:4px; text-align:center;">entr café</span>
          <span style="font-size:0.55rem; color:#64748B;">250g</span>
        </div>
      </div>
      <div class="card-content">
        <h3 class="card-title" style="font-size:1.15rem;">${product.name}</h3>
        <p class="card-origin"><i class="fa-solid fa-location-dot" style="color:#5E1799;"></i> ${product.origin}</p>
        <div class="card-tasting-notes">
          ${product.notes.map(note => `<span class="note-chip">${note}</span>`).join('')}
        </div>
        <div class="card-grind-selector">
          <select id="grind-${product.id}" class="form-select-sm">
            <option value="Grano Entero">Grano Entero (Fresco)</option>
            <option value="Molido V60">Molido V60 / Filtrados</option>
            <option value="Molido Espresso">Molido Espresso / Moka</option>
            <option value="Molido Prensa">Molido Prensa Francesa</option>
          </select>
        </div>
        <div class="card-action-row">
          <div>
            <span class="price-tag">$${parseInt(product.price).toLocaleString('es-CO')} <small>COP</small></span>
          </div>
          <button class="btn btn-primary btn-sm" onclick="addToCartFromCard('${product.id}')">
            <i class="fa-solid fa-plus"></i> Pedir
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

// FILTER TABS SETUP
function setupFilterTabs() {
  const tabs = document.querySelectorAll('#coffeeFilters .filter-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      tabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      currentFilter = e.target.getAttribute('data-filter');
      renderProductGrid();
    });
  });
}

// --- RUEDA DE SABORES INTERACTIVA ---
function setupFlavorWheel() {
  const chips = document.querySelectorAll('#flavorWheelBtns .flavor-chip');
  chips.forEach(chip => {
    chip.addEventListener('click', (e) => {
      chips.forEach(c => c.classList.remove('active'));
      const targetBtn = e.target.closest('.flavor-chip');
      targetBtn.classList.add('active');
      const selectedFlavor = targetBtn.getAttribute('data-flavor');
      updateMatchDisplay(selectedFlavor);
    });
  });
}

function updateMatchDisplay(flavorKey) {
  let matchedCoffee;
  if (flavorKey === 'all') {
    matchedCoffee = COFFEE_PRODUCTS[0]; 
  } else {
    matchedCoffee = COFFEE_PRODUCTS.find(c => c.flavors.includes(flavorKey)) || COFFEE_PRODUCTS[0];
  }

  document.getElementById('matchTitle').textContent = matchedCoffee.name;
  document.getElementById('matchPrice').textContent = `$${parseInt(matchedCoffee.price).toLocaleString('es-CO')} COP`;
  
  const bars = document.querySelectorAll('.bar-fill');
  if (bars.length >= 3) {
    bars[0].style.width = `${matchedCoffee.acidity}%`;
    bars[1].style.width = `${matchedCoffee.sweetness}%`;
    bars[2].style.width = `${matchedCoffee.body}%`;
    const vals = document.querySelectorAll('.bar-val');
    vals[0].textContent = (matchedCoffee.acidity / 10).toFixed(1);
    vals[1].textContent = (matchedCoffee.sweetness / 10).toFixed(1);
    vals[2].textContent = (matchedCoffee.body / 10).toFixed(1);
  }

  const matchAddBtn = document.getElementById('matchAddBtn');
  if (matchAddBtn) {
    matchAddBtn.setAttribute('onclick', `quickAdd('${matchedCoffee.id}')`);
  }
}

// --- SUSCRIPCIÓN CALCULATOR ---
function setupSubscriptionCalculator() {
  let selectedBags = 1;
  const bagBtns = document.querySelectorAll('#bagsQtyOptions .sub-opt-btn');
  bagBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      bagBtns.forEach(b => b.classList.remove('active'));
      const btnEl = e.target.closest('.sub-opt-btn');
      btnEl.classList.add('active');
      selectedBags = parseInt(btnEl.getAttribute('data-bags'));
      updateSubPrice(selectedBags);
    });
  });

  const freqBtns = document.querySelectorAll('#freqOptions .sub-opt-btn');
  freqBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      freqBtns.forEach(b => b.classList.remove('active'));
      e.target.closest('.sub-opt-btn').classList.add('active');
      updateSubPrice(selectedBags);
    });
  });
}

function updateSubPrice(bags) {
  const basePricePerBag = 40000; // Average price for subscription
  const subtotal = bags * basePricePerBag;
  const finalPrice = subtotal * 0.85; // 15% Descuento

  const displayEl = document.getElementById('subPriceDisplay');
  if (displayEl) {
    displayEl.innerHTML = `$${finalPrice.toLocaleString('es-CO')} COP <small class="old-price">$${subtotal.toLocaleString('es-CO')}</small>`;
  }
}
function startSubscription() { showToast("¡Suscripción configurada con éxito!", "success"); }

// --- SHOPPING CART SYSTEM ---
function quickAdd(productId) { addToCart(productId, "Grano Entero"); }
function quickAddWeekly(productId, discountedPrice) {
  addToCart(productId, "Grano Entero", discountedPrice);
}

function addToCartFromCard(productId) {
  const grindSelect = document.getElementById(`grind-${productId}`);
  const chosenGrind = grindSelect ? grindSelect.value : "Grano Entero";
  addToCart(productId, chosenGrind);
}

function addToCart(productId, grind, customPrice = null) {
  const product = COFFEE_PRODUCTS.find(p => p.id === productId);
  if (!product) return;
  const finalPrice = customPrice !== null ? customPrice : product.price;

  const existingIndex = cart.findIndex(item => item.id === productId && item.grind === grind && item.price === finalPrice);

  if (existingIndex > -1) {
    cart[existingIndex].qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: finalPrice, grind: grind, qty: 1 });
  }

  saveCartToStorage();
  updateCartUI();
  showToast(`Agregado: ${product.name} (${grind})`);
  toggleCartDrawer(true);
}

function updateCartUI() {
  const countEl = document.getElementById('cartCount');
  const drawerCountEl = document.getElementById('drawerCartCount');
  const container = document.getElementById('cartItemsContainer');
  const emptyState = document.getElementById('emptyCartState');

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  if (countEl) countEl.textContent = totalItems;
  if (drawerCountEl) drawerCountEl.textContent = totalItems;

  if (cart.length === 0) {
    if (container) container.innerHTML = '';
    if (container && emptyState) container.appendChild(emptyState);
    emptyState.style.display = 'block';
  } else {
    if (emptyState) emptyState.style.display = 'none';
    container.innerHTML = cart.map((item, index) => `
      <div class="cart-item-row">
        <div class="cart-item-img"><img src="${LOGO_URL}" class="img-logo-real" style="width:30px; height:30px;"></div>
        <div class="cart-item-info">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-grind"><i class="fa-solid fa-gears"></i> ${item.grind}</div>
          <div class="cart-item-price">$${(item.price * item.qty).toLocaleString('es-CO')} COP</div>
          <div class="cart-item-ctrls">
            <button class="qty-btn" onclick="changeQty(${index}, -1)">-</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" onclick="changeQty(${index}, 1)">+</button>
            <button class="delete-item-btn" onclick="removeItem(${index})"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
      </div>
    `).join('');
  }
  updateCartTotal();
}

function changeQty(index, delta) {
  if (cart[index]) {
    cart[index].qty += delta;
    if (cart[index].qty <= 0) cart.splice(index, 1);
    saveCartToStorage(); updateCartUI();
  }
}
function removeItem(index) { cart.splice(index, 1); saveCartToStorage(); updateCartUI(); }

function updateCartTotal() {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const shippingSelect = document.getElementById('cartShippingSelect');
  let shippingCost = shippingSelect ? parseInt(shippingSelect.value) : 8000;
  const freeThreshold = 120000;
  const progressPercent = Math.min(100, (subtotal / freeThreshold) * 100);

  const fillEl = document.getElementById('shippingProgressFill');
  const textEl = document.getElementById('shippingProgressText');
  if (fillEl) fillEl.style.width = `${progressPercent}%`;

  if (subtotal >= freeThreshold && subtotal > 0) {
    shippingCost = 0;
    if (textEl) textEl.innerHTML = `🎉 ¡Felicidades! Tienes <strong>Envío GRATIS</strong>`;
  } else if (textEl) {
    const remaining = freeThreshold - subtotal;
    textEl.innerHTML = `Agrega $${remaining.toLocaleString('es-CO')} más para <strong>Envío GRATIS</strong>`;
  }
  const finalTotal = subtotal + (subtotal > 0 ? shippingCost : 0);
  const subtotalEl = document.getElementById('cartSubtotal');
  const finalTotalEl = document.getElementById('cartFinalTotal');
  if (subtotalEl) subtotalEl.textContent = `$${subtotal.toLocaleString('es-CO')} COP`;
  if (finalTotalEl) finalTotalEl.textContent = `$${finalTotal.toLocaleString('es-CO')} COP`;
}

function toggleCartDrawer(forceOpen = false) {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  if (!drawer || !overlay) return;
  if (forceOpen) { drawer.classList.add('active'); overlay.classList.add('active'); } 
  else { drawer.classList.toggle('active'); overlay.classList.toggle('active'); }
}

function saveCartToStorage() { localStorage.setItem('entr_cart', JSON.stringify(cart)); }
function loadCartFromStorage() {
  const saved = localStorage.getItem('entr_cart');
  if (saved) { try { cart = JSON.parse(saved); updateCartUI(); } catch(e) { cart = []; } }
}

function checkoutOrder() {
  if (cart.length === 0) { showToast("Tu carrito está vacío.", "warning"); return; }
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const shippingSelect = document.getElementById('cartShippingSelect');
  const shippingCost = subtotal >= 120000 ? 0 : parseInt(shippingSelect.value);
  const total = subtotal + shippingCost;
  let msg = `*NUEVO PEDIDO - ENTR CAFÉ*\n\n☕ *Detalle del Pedido:*\n`;
  cart.forEach(item => { msg += `• ${item.qty}x ${item.name} (${item.grind}) - $${(item.price * item.qty).toLocaleString('es-CO')}\n`; });
  msg += `\n*Subtotal:* $${subtotal.toLocaleString('es-CO')}\n*Envío:* ${shippingCost === 0 ? "GRATIS" : `$${shippingCost.toLocaleString('es-CO')}`}\n*TOTAL A PAGAR:* $${total.toLocaleString('es-CO')} COP\n`;
  window.open(`https://wa.me/573001234567?text=${encodeURIComponent(msg)}`, '_blank');
}

function openShippingModal() { document.getElementById('shippingModal')?.showModal(); calculateModalShipping(); }
function closeShippingModal() { document.getElementById('shippingModal')?.close(); }
function calculateModalShipping() {
  const select = document.getElementById('modalRegionSelect');
  if (!select) return;
  const rateData = SHIPPING_RATES[select.value] || SHIPPING_RATES.bogota;
  document.getElementById('modalRateDisplay').textContent = `$${rateData.cost.toLocaleString('es-CO')} COP`;
  document.getElementById('modalTimeDisplay').textContent = rateData.time;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid fa-circle-check" style="color:#8ED980;"></i> <span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.animation = 'slideInRight 0.3s reverse forwards'; setTimeout(() => toast.remove(), 300); }, 3500);
}
function setupMobileMenu() {
  const toggleBtn = document.getElementById('mobileToggleBtn');
  const navMenu = document.getElementById('navMenu');
  if (toggleBtn && navMenu) toggleBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

// ============================================================================
// ADMIN UI & SECRETS
// ============================================================================

function injectAdminModalHTML() {
  const adminHTML = `
    <div class="admin-modal-overlay" id="adminModalOverlay">
      <div class="admin-modal">
        <div class="admin-header">
          <h2><i class="fa-solid fa-lock"></i> Entr Café Admin</h2>
          <button class="close-btn" id="closeAdminBtn">&times;</button>
        </div>
        
        <!-- LOGIN VIEW -->
        <div class="admin-body" id="adminLoginView">
          <p style="margin-bottom:16px;">Acceso restringido. Por favor inicia sesión.</p>
          <div class="admin-login-form">
            <input type="text" id="adminUser" placeholder="Usuario" class="form-select" />
            <input type="password" id="adminPass" placeholder="Contraseña" class="form-select" />
            <button class="btn btn-purple" id="adminLoginSubmitBtn">Ingresar</button>
            <p id="adminLoginError" style="color:var(--red-accent); font-size:0.8rem; display:none;">Credenciales incorrectas.</p>
          </div>
        </div>

        <!-- DASHBOARD VIEW -->
        <div class="admin-body" id="adminDashboardView" style="display:none;">
          <p style="margin-bottom: 20px; font-size:0.9rem;">
            * Los cambios se guardarán localmente. En el futuro, esto se conectará a Firebase.
          </p>
          
          <h3 style="font-size:1.1rem; margin-bottom:10px; color:var(--purple-primary);">1. Editar Precios</h3>
          <div id="adminProductList" style="margin-bottom:24px;"></div>
          
          <h3 style="font-size:1.1rem; margin-bottom:10px; color:var(--purple-primary);">2. Microlote Semanal (-10%)</h3>
          <select id="adminWeeklySelect" class="form-select"></select>
        </div>

        <div class="admin-footer" id="adminFooter" style="display:none;">
          <button class="btn btn-primary" id="adminSaveBtn">Guardar Cambios</button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', adminHTML);
}

function setupAdminListeners() {
  // Secret Keybind: Ctrl+Shift+A
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      document.getElementById('adminModalOverlay').classList.add('active');
    }
  });

  document.getElementById('closeAdminBtn').addEventListener('click', () => {
    document.getElementById('adminModalOverlay').classList.remove('active');
  });


  document.getElementById('adminLoginSubmitBtn').addEventListener('click', handleAdminLogin);
  document.getElementById('adminSaveBtn').addEventListener('click', saveAdminChanges);
}

// EXPOSE TO GLOBAL SCOPE FOR INLINE HTML ONCLICK
window.startSubscription = startSubscription;
window.quickAdd = quickAdd;
window.quickAddWeekly = quickAddWeekly;
window.addToCartFromCard = addToCartFromCard;
window.changeQty = changeQty;
window.removeItem = removeItem;
window.toggleCartDrawer = toggleCartDrawer;
window.checkoutOrder = checkoutOrder;
window.openShippingModal = openShippingModal;
window.closeShippingModal = closeShippingModal;
window.calculateModalShipping = calculateModalShipping;
window.handleAdminLogin = handleAdminLogin;

async function handleAdminLogin() {
  const u = document.getElementById('adminUser').value;
  const p = document.getElementById('adminPass').value;
  const errorMsg = document.getElementById('adminLoginError');
  errorMsg.style.display = 'none';
  try {
    await signInWithEmailAndPassword(auth, u, p);
    sessionStorage.setItem('entr_admin_logged', 'true');
    window.location.href = 'admin.html';
  } catch (err) {
    console.error(err);
    errorMsg.style.display = 'block';
    errorMsg.textContent = 'Credenciales inválidas. Verifica tu correo y contraseña en Firebase.';
  }
}
// Removed inline dashboard logic as it will be in admin.html

function renderAdminDashboard() {
  const listContainer = document.getElementById('adminProductList');
  const selectContainer = document.getElementById('adminWeeklySelect');
  
  listContainer.innerHTML = '';
  selectContainer.innerHTML = '';

  COFFEE_PRODUCTS.forEach(p => {
    // List item for price edit
    listContainer.innerHTML += `
      <div class="admin-product-row">
        <span class="admin-product-name">${p.name}</span>
        <input type="number" class="form-select admin-product-price" data-id="${p.id}" value="${p.price}" />
      </div>
    `;
    
    // Select option for weekly microlote
    const isSelected = p.id === weeklyMicroloteId ? 'selected' : '';
    selectContainer.innerHTML += `<option value="${p.id}" ${isSelected}>${p.name}</option>`;
  });
}

function saveAdminChanges() {
  // 1. Save Prices
  const priceInputs = document.querySelectorAll('.admin-product-price');
  priceInputs.forEach(input => {
    const pId = input.getAttribute('data-id');
    const newPrice = parseInt(input.value);
    const prod = COFFEE_PRODUCTS.find(c => c.id === pId);
    if (prod && !isNaN(newPrice)) {
      prod.price = newPrice;
    }
  });

  // 2. Save Weekly Selection
  weeklyMicroloteId = document.getElementById('adminWeeklySelect').value;

  // Persist LocalStorage
  localStorage.setItem('entr_products', JSON.stringify(COFFEE_PRODUCTS));
  localStorage.setItem('entr_weekly', weeklyMicroloteId);

  showToast("¡Cambios guardados correctamente!", "success");
  document.getElementById('adminModalOverlay').classList.remove('active');
  
  // Re-render affected UI
  renderWeeklyMicrolote();
  renderProductGrid();
  updateMatchDisplay(currentFilter);
}
