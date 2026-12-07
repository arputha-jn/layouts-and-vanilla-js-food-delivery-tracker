const STATUSES = ['PREPARING', 'IN_TRANSIT', 'DELIVERED'];
const RESTAURANTS = ['Spice Route', 'Burger Barn', 'Green Bowl', 'Noodle House', 'PizzaCraft'];
const RENDER_LIMIT = 100; // Windowed cap to keep DOM fast while filtering all 25k records

// 1. Generate 25,000 records with pre-indexed search strings
function generateOrders(count = 25000) {
  const t0 = performance.now();
  const orders = new Array(count);

  for (let i = 0; i < count; i++) {
    const id = `ORD-${100000 + i}`;
    const restaurant = RESTAURANTS[i % RESTAURANTS.length];
    const customer = `Customer #${i + 1}`;
    const status = STATUSES[i % STATUSES.length];
    const eta = `${10 + (i % 45)} mins`;

    orders[i] = {
      id,
      restaurant,
      customer,
      status,
      eta,
      searchIndex: `${id} ${restaurant} ${customer}`.toLowerCase(),
    };
  }

  const t1 = performance.now();
  return { orders, genTime: (t1 - t0).toFixed(2) };
}

// 2. Render sliced DOM nodes efficiently via DocumentFragment
function renderOrders(filteredOrders, filterTime, genTime) {
  const r0 = performance.now();
  const grid = document.getElementById('orders-grid');
  const fragment = document.createDocumentFragment();

  let transitCount = 0;
  let deliveredCount = 0;

  for (let i = 0; i < filteredOrders.length; i++) {
    if (filteredOrders[i].status === 'IN_TRANSIT') transitCount++;
    else if (filteredOrders[i].status === 'DELIVERED') deliveredCount++;
  }

  const visibleSlice = filteredOrders.slice(0, RENDER_LIMIT);
  for (const order of visibleSlice) {
    const card = document.createElement('article');
    card.className = 'order-card';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
        <strong>${order.id}</strong>
        <span class="badge">${order.status.replace('_', ' ')}</span>
      </div>
      <p><strong>${order.restaurant}</strong></p>
      <p style="color:var(--muted);font-size:0.9rem;">${order.customer} • ETA: ${order.eta}</p>
    `;
    fragment.appendChild(card);
  }

  grid.replaceChildren(fragment);
  const r1 = performance.now();

  document.getElementById('stat-total').textContent = filteredOrders.length.toLocaleString();
  document.getElementById('stat-transit').textContent = transitCount.toLocaleString();
  document.getElementById('stat-delivered').textContent = deliveredCount.toLocaleString();

  document.getElementById('perf-metrics').textContent =
    `25k Gen: ${genTime}ms | Filter: ${filterTime}ms | DOM Render (${visibleSlice.length} cards): ${(r1 - r0).toFixed(2)}ms`;
}

// 3. Real-time filtering with input validation & debouncing
document.addEventListener('DOMContentLoaded', () => {
  const { orders, genTime } = generateOrders(25000);
  const searchInput = document.getElementById('search-input');
  const statusFilter = document.getElementById('status-filter');
  let debounceTimer;

  function applyFilters() {
    const f0 = performance.now();
    const query = String(searchInput.value || '').trim().toLowerCase().slice(0, 80);
    const status = statusFilter.value;

    const filtered = orders.filter((order) => {
      if (status !== 'ALL' && order.status !== status) return false;
      if (query && !order.searchIndex.includes(query)) return false;
      return true;
    });

    const f1 = performance.now();
    renderOrders(filtered, (f1 - f0).toFixed(2), genTime);
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(applyFilters, 120);
  });

  statusFilter.addEventListener('change', applyFilters);

  // Initial render
  renderOrders(orders, '0.00', genTime);
});
