// admin.js - Logic for the Admin Dashboard 2.0 (Advanced Costing)

import { db, collection, getDocs, doc, setDoc, onSnapshot, auth, signOut } from './firebase-init.js';

if (sessionStorage.getItem('entr_admin_logged') !== 'true') {
  window.location.href = 'index.html';
}

const DEFAULT_PRODUCTS = [
  { id: "castillo-lavado-1", name: "Castillo • Lavado", price: 35000, costGreen: 0, costRoast: 0, costBag: 0, stock: 50, imgUrl: "./logo.jpg" },
  { id: "caturra-lavado", name: "Caturra • Lavado", price: 35000, costGreen: 0, costRoast: 0, costBag: 0, stock: 30, imgUrl: "./logo.jpg" },
  { id: "castillo-fermentacion", name: "Castillo • Fermentación", price: 40000, costGreen: 0, costRoast: 0, costBag: 0, stock: 20, imgUrl: "./logo.jpg" },
  { id: "bourbon-rojo-1", name: "Bourbon Rojo • Proceso Experimental", price: 50000, costGreen: 0, costRoast: 0, costBag: 0, stock: 15, imgUrl: "./logo.jpg" },
  { id: "sl28-honey", name: "SL28 • Honey", price: 60000, costGreen: 0, costRoast: 0, costBag: 0, stock: 10, imgUrl: "./logo.jpg" },
  { id: "wushwush-natural", name: "Wushwush • Natural", price: 60000, costGreen: 0, costRoast: 0, costBag: 0, stock: 12, imgUrl: "./logo.jpg" },
  { id: "maragesha-semilavado", name: "Maragesha • Semilavado", price: 60000, costGreen: 0, costRoast: 0, costBag: 0, stock: 8, imgUrl: "./logo.jpg" }
];

let adminProducts = [];
let adminOrders = [];
let weeklyId = 'castillo-lavado-1';

document.addEventListener('DOMContentLoaded', () => {
  loadAdminData();
  setupNavigation();
  renderInventoryTable();
  renderSaleSelects();
  renderMetrics();
  initCharts();
  renderOrdersTable();
  setupListeners();
});

async function syncToFirebase() {
  for (const p of adminProducts) { await setDoc(doc(db, 'products', p.id), p); }
  await setDoc(doc(db, 'settings', 'global'), { weeklyMicroloteId: weeklyId });
  await setDoc(doc(db, 'settings', 'orders'), { data: adminOrders });
}

function loadAdminData() {
  const productsCol = collection(db, 'products');
  
  onSnapshot(productsCol, (snapshot) => {
    adminProducts = [];
    snapshot.forEach(doc => {
      adminProducts.push(doc.data());
    });
    // Migration fallback for older schema
    adminProducts.forEach(p => {
      if(p.costGreen === undefined) p.costGreen = 0;
      if(p.costRoast === undefined) p.costRoast = 0;
      if(p.costBag === undefined) p.costBag = 0;
    });
    
    if (adminProducts.length === 0) {
       adminProducts = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    }
    
    renderInventoryTable();
    renderSaleSelects();
    renderSensoryTable(); // Ensure it updates if on sensory view
  });

  onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
    if (docSnap.exists()) {
      weeklyId = docSnap.data().weeklyMicroloteId || 'castillo-lavado-1';
      document.getElementById('weeklySelect').value = weeklyId;
    }
  });

  const savedOrders = localStorage.getItem('entr_orders');
  try {
    adminOrders = savedOrders ? JSON.parse(savedOrders) : [];
  } catch (e) {
    adminOrders = [];
  }
}

function setupNavigation() {
  const navDash = document.getElementById('navDashboard');
  const navInv = document.getElementById('navInventory');
  const navSensory = document.getElementById('navSensory');
  const viewDash = document.getElementById('viewDashboard');
  const viewInv = document.getElementById('viewInventory');
  const viewSensory = document.getElementById('viewSensory');
  const topTitle = document.getElementById('topbarTitle');

  navDash.addEventListener('click', (e) => {
    e.preventDefault();
    navDash.classList.add('active'); navInv.classList.remove('active'); navSensory.classList.remove('active');
    viewDash.style.display = 'block'; viewInv.style.display = 'none'; viewSensory.style.display = 'none';
    topTitle.textContent = "Resumen Financiero";
  });

  navInv.addEventListener('click', (e) => {
    e.preventDefault();
    navInv.classList.add('active'); navDash.classList.remove('active'); navSensory.classList.remove('active');
    viewInv.style.display = 'block'; viewDash.style.display = 'none'; viewSensory.style.display = 'none';
    topTitle.textContent = "Gestión de Inventario y Cafés";
  });

  navSensory.addEventListener('click', (e) => {
    e.preventDefault();
    navSensory.classList.add('active'); navDash.classList.remove('active'); navInv.classList.remove('active');
    viewSensory.style.display = 'block'; viewDash.style.display = 'none'; viewInv.style.display = 'none';
    topTitle.textContent = "Editor de Guía Sensorial";
    renderSensoryTable();
  });
}

function getProductTotalCost(p) {
  return (p.costGreen || 0) + (p.costRoast || 0) + (p.costBag || 0);
}

function renderInventoryTable() {
  const tbody = document.getElementById('adminInventoryList');
  tbody.innerHTML = adminProducts.map((p, index) => {
    const totalCost = getProductTotalCost(p);
    const grossMargin = p.price - totalCost;
    return `
      <tr class="inv-row" data-id="${p.id}" data-index="${index}">
        <td style="text-align:center;"><input type="checkbox" class="row-checkbox chk-delete" value="${p.id}"></td>
        <td><input type="text" class="i-name" value="${p.name}"></td>
        <td><input type="text" class="input-img i-url" value="${p.imgUrl}"></td>
        <td><input type="number" class="i-cost-green" value="${p.costGreen || 0}"></td>
        <td><input type="number" class="i-cost-roast" value="${p.costRoast || 0}"></td>
        <td><input type="number" class="i-cost-bag" value="${p.costBag || 0}"></td>
        <td class="total-cost-val">$${totalCost.toLocaleString('es-CO')}</td>
        <td><input type="number" class="i-price" value="${p.price}"></td>
        <td><input type="number" class="i-stock" value="${p.stock}"></td>
        <td class="util-val" style="color:var(--mint-primary); font-weight:800;">$${grossMargin.toLocaleString('es-CO')}</td>
        <td>
          <button class="btn-action btn-nostock" onclick="setNoStock('${p.id}')" title="Agotar">0 Stock</button>
          <button class="btn-action btn-delete" onclick="deleteProduct('${p.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');

  // Attach live calculation listeners
  document.querySelectorAll('.inv-row').forEach(row => {
    const inputs = row.querySelectorAll('input[type="number"]');
    inputs.forEach(inp => inp.addEventListener('input', () => {
      const g = parseInt(row.querySelector('.i-cost-green').value) || 0;
      const r = parseInt(row.querySelector('.i-cost-roast').value) || 0;
      const b = parseInt(row.querySelector('.i-cost-bag').value) || 0;
      const price = parseInt(row.querySelector('.i-price').value) || 0;
      
      const sum = g + r + b;
      const util = price - sum;
      
      row.querySelector('.total-cost-val').textContent = `$${sum.toLocaleString('es-CO')}`;
      row.querySelector('.util-val').textContent = `$${util.toLocaleString('es-CO')}`;
    }));
  });
}

function renderSensoryTable() {
  const tbody = document.getElementById('adminSensoryList');
  tbody.innerHTML = adminProducts.map(p => {
    const notesStr = p.notes ? p.notes.join(', ') : '';
    return `
      <tr class="sensory-row" data-id="${p.id}">
        <td style="font-weight:700;">${p.name}</td>
        <td><input type="text" class="s-notes" value="${notesStr}"></td>
        <td><input type="number" class="s-acidity" value="${p.acidity || 0}" min="0" max="100"></td>
        <td><input type="number" class="s-sweetness" value="${p.sweetness || 0}" min="0" max="100"></td>
        <td><input type="number" class="s-body" value="${p.body || 0}" min="0" max="100"></td>
      </tr>
    `;
  }).join('');
}

window.deleteProduct = function(id) {
  if (confirm("¿Estás seguro de eliminar este café por completo?")) {
    adminProducts = adminProducts.filter(p => p.id !== id);
    renderInventoryTable();
  }
};

window.setNoStock = function(id) {
  const prod = adminProducts.find(p => p.id === id);
  if (prod) {
    prod.stock = 0;
    renderInventoryTable();
  }
};

function renderSaleSelects() {
  const saleSel = document.getElementById('saleSelect');
  const weekSel = document.getElementById('adminWeeklySelect');
  
  saleSel.innerHTML = '';
  weekSel.innerHTML = '';

  adminProducts.forEach(p => {
    saleSel.innerHTML += `<option value="${p.id}">${p.name} (Stock: ${p.stock})</option>`;
    const isSel = p.id === weeklyId ? 'selected' : '';
    weekSel.innerHTML += `<option value="${p.id}" ${isSel}>${p.name}</option>`;
  });
}

function renderMetrics() {
  let totalRev = 0;
  let totalCost = 0;
  let coffeeCount = {};

  adminOrders.forEach(ord => {
    totalRev += ord.total;
    totalCost += ord.cost;
    coffeeCount[ord.coffeeId] = (coffeeCount[ord.coffeeId] || 0) + ord.qty;
  });

  const netProfit = totalRev - totalCost;
  
  let topSellerId = null;
  let maxSales = 0;
  for (const [id, count] of Object.entries(coffeeCount)) {
    if (count > maxSales) { maxSales = count; topSellerId = id; }
  }
  let topSellerName = topSellerId ? (adminProducts.find(p=>p.id===topSellerId)?.name || topSellerId) : "Ninguno aún";

  let invCost = adminProducts.reduce((sum, p) => sum + (getProductTotalCost(p) * p.stock), 0);

  document.getElementById('totalRevenue').textContent = `$${totalRev.toLocaleString('es-CO')} COP`;
  document.getElementById('netProfit').textContent = `$${netProfit.toLocaleString('es-CO')} COP`;
  document.getElementById('totalInventoryCost').textContent = `$${invCost.toLocaleString('es-CO')} COP`;
  document.getElementById('topSellingCoffee').textContent = topSellerName;

  let daysActive = adminOrders.length > 0 ? 5 : 1; 
  if (adminOrders.length === 0) daysActive = 1;
  
  let dailyAvg = totalRev / daysActive;
  let projMonth = dailyAvg * 30;
  let projYear = dailyAvg * 365;

  document.getElementById('projMonthly').textContent = `$${projMonth.toLocaleString('es-CO')} COP`;
  document.getElementById('projYearly').textContent = `$${projYear.toLocaleString('es-CO')} COP`;
}

function renderOrdersTable() {
  const tbody = document.getElementById('ordersTableBody');
  if (adminOrders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No hay ventas registradas aún. ¡Registra la primera!</td></tr>`;
    return;
  }
  
  tbody.innerHTML = adminOrders.map(ord => {
    const p = adminProducts.find(x => x.id === ord.coffeeId);
    const pName = p ? p.name : ord.coffeeId;
    const profit = ord.total - ord.cost;
    return `
      <tr>
        <td style="color:var(--purple-primary);">${ord.id}</td>
        <td>${ord.date}</td>
        <td>${pName}</td>
        <td>${ord.qty}x</td>
        <td>$${ord.total.toLocaleString('es-CO')}</td>
        <td style="color:var(--mint-primary);">+$${profit.toLocaleString('es-CO')}</td>
      </tr>
    `;
  }).join('');
}

let revChart, distChart;
function initCharts() {
  Chart.defaults.color = '#94A3B8';
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";

  const ctxRev = document.getElementById('revenueChart').getContext('2d');
  revChart = new Chart(ctxRev, {
    type: 'line',
    data: {
      labels: ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4'],
      datasets: [{
        label: 'Ventas (COP)',
        data: adminOrders.length > 0 ? [50000, 150000, 200000, adminOrders.reduce((a,b)=>a+b.total,0)] : [0,0,0,0],
        borderColor: '#8ED980',
        backgroundColor: 'rgba(142, 217, 128, 0.2)',
        fill: true, tension: 0.4
      }]
    },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#334155' } }, x: { grid: { display: false } } } }
  });

  const ctxDist = document.getElementById('distributionChart').getContext('2d');
  distChart = new Chart(ctxDist, {
    type: 'doughnut',
    data: {
      labels: ['Lavados', 'Naturales', 'Honey', 'Experimentales'],
      datasets: [{
        data: adminOrders.length > 0 ? [45, 25, 15, 15] : [1,1,1,1],
        backgroundColor: ['#8B5CF6', '#8ED980', '#FBBF24', '#F43F5E'],
        borderWidth: 0, hoverOffset: 4
      }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { padding: 20, usePointStyle: true } } }, cutout: '70%' }
  });
}

function updateCharts() {
  if (revChart) {
    const rev = adminOrders.reduce((a,b)=>a+b.total,0);
    revChart.data.datasets[0].data[3] = rev;
    revChart.update();
  }
}

function setupListeners() {
  // BULK DELETE
  const selectAll = document.getElementById('selectAllCheckbox');
  if (selectAll) {
    selectAll.addEventListener('change', (e) => {
      document.querySelectorAll('.chk-delete').forEach(cb => cb.checked = e.target.checked);
    });
  }

  const deleteBtn = document.getElementById('deleteSelectedBtn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      const selectedIds = Array.from(document.querySelectorAll('.chk-delete:checked')).map(cb => cb.value);
      if (selectedIds.length === 0) {
        alert("Selecciona al menos un café para eliminar.");
        return;
      }
      if (confirm(`¿Estás seguro de eliminar ${selectedIds.length} cafés?`)) {
        adminProducts = adminProducts.filter(p => !selectedIds.includes(p.id));
        renderInventoryTable();
        // Update localstorage immediately
        syncToFirebase();

    alert("¡Inventario y Precios Guardados Exitosamente!");
    renderInventoryTable();
    renderSaleSelects();
    renderMetrics();
  });

  // SAVE SENSORY GUIDE
  const saveSensoryBtn = document.getElementById('saveSensoryBtn');
  if (saveSensoryBtn) {
    saveSensoryBtn.addEventListener('click', () => {
      const rows = document.querySelectorAll('.sensory-row');
      rows.forEach(r => {
        const pId = r.getAttribute('data-id');
        const prod = adminProducts.find(c => c.id === pId);
        if (prod) {
          const notesStr = r.querySelector('.s-notes').value || "";
          prod.notes = notesStr.split(',').map(n => n.trim()).filter(n => n);
          prod.acidity = parseInt(r.querySelector('.s-acidity').value) || 0;
          prod.sweetness = parseInt(r.querySelector('.s-sweetness').value) || 0;
          prod.body = parseInt(r.querySelector('.s-body').value) || 0;
        }
      });
      syncToFirebase();
      alert("¡Guía Sensorial Guardada!");
    });
  }

  document.getElementById('adminWeeklySelect').addEventListener('change', (e) => {
    weeklyId = e.target.value;
    syncToFirebase();
    alert("Microlote semanal actualizado.");
  });

  document.getElementById('addSimulatedSaleBtn').addEventListener('click', () => {
    const sId = document.getElementById('saleSelect').value;
    const qty = parseInt(document.getElementById('saleQty').value) || 1;
    const prod = adminProducts.find(c => c.id === sId);
    if (!prod) return;

    if (prod.stock < qty) { alert("⚠️ No tienes suficiente stock de este café."); return; }

    prod.stock -= qty;

    const newOrder = {
      id: `VNT-${Math.floor(Math.random()*10000)}`,
      date: new Date().toLocaleDateString('es-CO', { hour: '2-digit', minute: '2-digit' }),
      coffeeId: prod.id,
      qty: qty,
      total: prod.price * qty,
      cost: getProductTotalCost(prod) * qty
    };
    
    adminOrders.unshift(newOrder); 
    
    syncToFirebase();
    syncToFirebase();

    renderMetrics(); renderOrdersTable(); renderInventoryTable(); renderSaleSelects(); updateCharts();
    alert("Venta registrada con éxito.");
  });

  document.getElementById('btnResetHistory').addEventListener('click', (e) => {
    e.preventDefault();
    if(confirm("🚨 ¿ESTÁS SEGURO? Esto borrará todas las ventas y dejará el balance en cero. El inventario actual NO se borrará.")) {
      adminOrders = [];
      syncToFirebase();
      renderMetrics(); renderOrdersTable(); updateCharts();
      alert("Historial borrado. Balance reseteado a $0.");
    }
  });

  const logoutBtn = document.querySelector('.logout');
  if (logoutBtn) logoutBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await signOut(auth);
      sessionStorage.removeItem('entr_admin_logged');
      window.location.href = 'index.html';
    } catch (e) {
      console.error(e);
    }
  });
}

window.setNoStock = setNoStock;
window.deleteProduct = deleteProduct;
