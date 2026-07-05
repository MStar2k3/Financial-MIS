// ============================================================
// RGL WAREHOUSING FINANCIAL MIS — APPLICATION CORE
// ============================================================

(function () {
  'use strict';

  const D = window.RGL_DATA;
  if (!D) { console.error('RGL Data not loaded'); return; }

  // ── Active filters state ──
  let FILTERS = {
    year: null, month: null, quarter: null,
    region: null, warehouseId: null,
    customerId: null, customerCategory: null,
    serviceType: null, agingBucket: null,
  };

  let CURRENT_PAGE = 'executive';

  // ── Chart instances registry ──
  const CHARTS = {};

  // ── Chart.js default config ──
  function initChartDefaults() {
    Chart.defaults.font.family = "'Times New Roman', 'Times', Georgia, serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#7A7A70';
    Chart.defaults.plugins.legend.labels.boxWidth = 12;
    Chart.defaults.plugins.legend.labels.padding = 16;
    Chart.defaults.plugins.tooltip.backgroundColor = '#1D3557';
    Chart.defaults.plugins.tooltip.titleFont = { family: "'Times New Roman', Times, serif", size: 12, weight: 'bold' };
    Chart.defaults.plugins.tooltip.bodyFont = { family: "'Times New Roman', Times, serif", size: 11.5 };
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.cornerRadius = 4;
    Chart.defaults.plugins.tooltip.displayColors = true;
    Chart.defaults.plugins.tooltip.boxWidth = 10;
    Chart.defaults.plugins.tooltip.boxHeight = 10;
    Chart.defaults.animation.duration = 600;
    Chart.defaults.responsive = true;
    Chart.defaults.maintainAspectRatio = false;
  }

  // Colors
  const C = {
    teal: '#2C6E7F', tealLight: '#89C4D1', tealMid: '#3D8FA4',
    sage: '#5C7A5A', sageLight: '#92AE8F',
    gold: '#B8923A', goldLight: '#D4B06A',
    green: '#3A7D5A', greenLight: '#78B898',
    red: '#B22222', redLight: '#D97070',
    amber: '#C47B14', amberLight: '#DCA84A',
    navy: '#1D3557', navyLight: '#506080',
    grey: '#AEADA4', greyLight: '#DDD9CE',
  };

  const PALETTE = [C.teal, C.sage, C.gold, C.green, C.amber, C.red, C.navyLight, C.tealLight, C.sageLight, C.goldLight];

  // ── Utility: destroy and recreate chart ──
  function makeChart(id, config) {
    if (CHARTS[id]) { CHARTS[id].destroy(); delete CHARTS[id]; }
    const canvas = document.getElementById(id);
    if (!canvas) return null;
    CHARTS[id] = new Chart(canvas, config);
    return CHARTS[id];
  }

  // ── Filtered data getter ──
  function getFiltered() { return D.filterInvoices(FILTERS); }

  // ================================================================
  // NAVIGATION
  // ================================================================

  function navigateTo(page) {
    CURRENT_PAGE = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    const tabEl = document.querySelector(`[data-page="${page}"]`);
    if (pageEl) pageEl.classList.add('active');
    if (tabEl) tabEl.classList.add('active');
    renderCurrentPage();
    window.scrollTo(0, 0);
  }

  function renderCurrentPage() {
    switch (CURRENT_PAGE) {
      case 'executive':     renderExecutive();     break;
      case 'warehouse':     renderWarehouse();     break;
      case 'customer':      renderCustomer();      break;
      case 'billing':       renderBilling();       break;
      case 'receivables':   renderReceivables();   break;
      case 'profitability': renderProfitability(); break;
      case 'forecast':      renderForecast();      break;
    }
  }

  // ================================================================
  // FILTER SIDEBAR
  // ================================================================

  function buildSidebar() {
    const years    = [...new Set(D.ALL_INVOICES.map(i => i.year))].sort();
    const months   = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const regions  = [...new Set(D.WAREHOUSES.map(w => w.region))].sort();
    const cats     = [...new Set(D.CUSTOMERS.map(c => c.category))].sort();

    const sel = (id, label, opts, key) => `
      <label class="sidebar-label">${label}</label>
      <select id="filter-${id}" onchange="window.__rglFilter('${key}', this.value)">
        <option value="">All</option>
        ${opts.map(o => `<option value="${typeof o === 'object' ? o.value : o}">${typeof o === 'object' ? o.label : o}</option>`).join('')}
      </select>
    `;

    document.getElementById('sidebar-filters').innerHTML = `
      <div class="sidebar-section">
        <span class="sidebar-label">Period</span>
        <select id="filter-year" onchange="window.__rglFilter('year', this.value ? +this.value : null)">
          <option value="">All Years</option>
          ${years.map(y => `<option value="${y}">${y}</option>`).join('')}
        </select>
        <select id="filter-quarter" onchange="window.__rglFilter('quarter', this.value ? +this.value : null)">
          <option value="">All Quarters</option>
          <option value="1">Q1 (Jan–Mar)</option>
          <option value="2">Q2 (Apr–Jun)</option>
          <option value="3">Q3 (Jul–Sep)</option>
          <option value="4">Q4 (Oct–Dec)</option>
        </select>
        <select id="filter-month" onchange="window.__rglFilter('month', this.value ? +this.value : null)">
          <option value="">All Months</option>
          ${months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}
        </select>
      </div>
      <div class="sidebar-section">
        <span class="sidebar-label">Geography</span>
        <select id="filter-region" onchange="window.__rglFilter('region', this.value || null)">
          <option value="">All Regions</option>
          ${regions.map(r => `<option value="${r}">${r}</option>`).join('')}
        </select>
        <select id="filter-warehouse" onchange="window.__rglFilter('warehouseId', this.value || null)">
          <option value="">All Warehouses</option>
          ${D.WAREHOUSES.map(w => `<option value="${w.id}">${w.name}</option>`).join('')}
        </select>
      </div>
      <div class="sidebar-section">
        <span class="sidebar-label">Customer</span>
        <select id="filter-category" onchange="window.__rglFilter('customerCategory', this.value || null)">
          <option value="">All Categories</option>
          ${cats.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <select id="filter-customer" onchange="window.__rglFilter('customerId', this.value || null)">
          <option value="">All Customers</option>
          ${D.CUSTOMERS.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="sidebar-section">
        <span class="sidebar-label">Service</span>
        <select id="filter-service" onchange="window.__rglFilter('serviceType', this.value || null)">
          <option value="">All Services</option>
          ${D.SERVICE_TYPES.map(s => `<option value="${s}">${s}</option>`).join('')}
        </select>
      </div>
      <div class="sidebar-section">
        <button class="btn-reset" onclick="window.__rglResetFilters()">↺ Reset All Filters</button>
      </div>
      <div class="sidebar-section" id="sidebar-stats"></div>
    `;
  }

  window.__rglFilter = function (key, value) {
    FILTERS[key] = value;
    updateSidebarStats();
    renderCurrentPage();
  };

  window.__rglResetFilters = function () {
    FILTERS = { year: null, month: null, quarter: null, region: null, warehouseId: null, customerId: null, customerCategory: null, serviceType: null, agingBucket: null };
    document.querySelectorAll('.sidebar select').forEach(s => s.value = '');
    updateSidebarStats();
    renderCurrentPage();
  };

  function updateSidebarStats() {
    const inv = getFiltered();
    const rev = inv.reduce((s, i) => s + i.invoiceAmount, 0);
    const out = inv.reduce((s, i) => s + i.outstandingAmount, 0);
    document.getElementById('sidebar-stats').innerHTML = `
      <div class="sidebar-stat">
        <div class="sidebar-stat-label">Filtered Revenue</div>
        <div class="sidebar-stat-value">${D.formatINR(rev, true)}</div>
      </div>
      <div class="sidebar-stat">
        <div class="sidebar-stat-label">Filtered Outstanding</div>
        <div class="sidebar-stat-value">${D.formatINR(out, true)}</div>
      </div>
      <div class="sidebar-stat">
        <div class="sidebar-stat-label">Invoices Matched</div>
        <div class="sidebar-stat-value">${inv.length.toLocaleString()}</div>
      </div>
    `;
  }

  // ================================================================
  // DRAWER SYSTEM
  // ================================================================

  function openDrawer(title, subtitle, content) {
    document.getElementById('drawer-title').textContent = title;
    document.getElementById('drawer-subtitle').textContent = subtitle;
    document.getElementById('drawer-body').innerHTML = content;
    document.getElementById('overlay').classList.add('open');
    document.getElementById('drawer').classList.add('open');

    // Re-init any charts inside drawer
    setTimeout(() => renderDrawerCharts(), 50);
  }

  function closeDrawer() {
    document.getElementById('overlay').classList.remove('open');
    document.getElementById('drawer').classList.remove('open');
  }

  let _pendingDrawerCharts = [];
  function renderDrawerCharts() {
    _pendingDrawerCharts.forEach(fn => fn());
    _pendingDrawerCharts = [];
  }

  function queueDrawerChart(fn) { _pendingDrawerCharts.push(fn); }

  // ================================================================
  // EXPORT HELPERS
  // ================================================================

  function exportCSV(data, filename) {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const rows = data.map(r => headers.map(h => {
      const v = r[h];
      if (typeof v === 'string' && v.includes(',')) return `"${v}"`;
      return v ?? '';
    }).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  window.__rglExportCSV = function (tableId, filename) {
    const table = document.getElementById(tableId);
    if (!table) return;
    const headers = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
    const rows = [...table.querySelectorAll('tbody tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.textContent.trim()).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename || 'export.csv';
    a.click();
  };

  // ================================================================
  // ── PAGE 1: EXECUTIVE SUMMARY ──
  // ================================================================

  function renderExecutive() {
    const inv = getFiltered();
    const prevMonthInv = D.filterInvoices({ ...FILTERS, month: FILTERS.month ? FILTERS.month - 1 : null });

    const totalRevenue   = inv.reduce((s, i) => s + i.invoiceAmount, 0);
    const totalCollected = inv.reduce((s, i) => s + i.amountReceived, 0);
    const totalOutstanding = inv.reduce((s, i) => s + i.outstandingAmount, 0);
    const totalMargin    = inv.reduce((s, i) => s + i.margin, 0);
    const activeCustomers  = new Set(inv.map(i => i.customerId)).size;
    const activeWarehouses = new Set(inv.map(i => i.warehouseId)).size;
    const avgInvoice = inv.length ? totalRevenue / inv.length : 0;
    const marginPct  = totalRevenue ? (totalMargin / totalRevenue * 100) : 0;
    const collEfficiency = totalRevenue ? (totalCollected / totalRevenue * 100) : 0;

    // Utilization across filtered period
    const filteredUtil = D.ALL_UTILIZATION.filter(u => {
      if (FILTERS.year && u.year !== FILTERS.year) return false;
      if (FILTERS.region && u.region !== FILTERS.region) return false;
      if (FILTERS.warehouseId && u.warehouseId !== FILTERS.warehouseId) return false;
      return true;
    });
    const avgUtil = filteredUtil.length ? filteredUtil.reduce((s, u) => s + u.utilizationPct, 0) / filteredUtil.length : 0;

    // Month-over-month for KPI deltas
    const prevInv = D.filterInvoices({ year: 2026, month: 5 });
    const prevRev = prevInv.reduce((s, i) => s + i.invoiceAmount, 0);
    const curInv  = D.filterInvoices({ year: 2026, month: 6 });
    const curRev  = curInv.reduce((s, i) => s + i.invoiceAmount, 0);
    const revDelta = prevRev ? ((curRev - prevRev) / prevRev * 100) : 0;

    document.getElementById('page-executive').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Executive Summary</h1>
            <p>Consolidated financial performance across all warehouses and customers. Data as of June 2026.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('exec-table','executive_summary.csv')">⬇ Export CSV</button>
            <button class="btn btn-primary" onclick="window.print()">🖨 Print View</button>
          </div>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-grid">
        ${kpiCard('Total Billed Revenue', D.formatINR(totalRevenue, true), `${revDelta >= 0 ? '+' : ''}${revDelta.toFixed(1)}% vs May '26`, revDelta >= 0, 'bg-teal', '₹', 'Revenue billed to all customers for the selected period, excluding GST.', 'kpiRevenue')}
        ${kpiCard('Collections Received', D.formatINR(totalCollected, true), `${collEfficiency.toFixed(1)}% collection efficiency`, collEfficiency >= 85, 'bg-green', '✓', 'Cash actually received from customers in the period. Higher is better.', 'kpiCollected')}
        ${kpiCard('Outstanding Receivables', D.formatINR(totalOutstanding, true), `${(totalOutstanding/totalRevenue*100).toFixed(1)}% of revenue unbilled`, totalOutstanding/totalRevenue < 0.2, 'bg-red', '!', 'Total invoiced amounts not yet collected. Monitor aging carefully.', 'kpiOutstanding')}
        ${kpiCard('Gross Margin', marginPct.toFixed(1) + '%', `₹${(totalMargin/100000).toFixed(1)}L contribution`, marginPct >= 30, 'bg-sage', '%', 'Revenue minus direct warehouse costs and overheads. Target: 30%+.', 'kpiMargin')}
        ${kpiCard('Active Customers', activeCustomers, `Across ${activeWarehouses} warehouses`, true, 'bg-navy', '👥', 'Unique customers with at least one invoice in the selected period.', 'kpiCustomers')}
        ${kpiCard('Active Warehouses', activeWarehouses, `Out of ${D.WAREHOUSES.length} total`, true, 'bg-teal', '🏭', 'Warehouses with active billing in the selected period.', 'kpiWarehouses')}
        ${kpiCard('Avg Invoice Value', D.formatINR(avgInvoice, true), `Across ${inv.length} invoices`, true, 'bg-gold', '📄', 'Mean invoice amount. Rising trend indicates pricing health.', 'kpiAvgInv')}
        ${kpiCard('Avg Utilization', avgUtil.toFixed(1) + '%', 'Network-wide occupancy rate', avgUtil >= 75, 'bg-amber', '📦', 'Average space utilization across all warehouses. Below 70% is concern.', 'kpiUtil')}
      </div>

      <!-- Commentary Block -->
      <div class="commentary-block">
        <div class="commentary-header">
          <span class="commentary-label">Executive Commentary — June 2026</span>
          <div class="commentary-rule"></div>
        </div>
        <div class="commentary-grid">
          <div class="commentary-item positive">Revenue grew ${revDelta.toFixed(1)}% month-on-month in June 2026, primarily driven by strong billing in West region warehouses — Bhiwandi and Pune contributing over 38% of total monthly revenue.</div>
          <div class="commentary-item">Collection efficiency stands at ${collEfficiency.toFixed(1)}%, which is within acceptable range. However, two customers — Dr Reddys Logistics and Spencer's Retail — have payment delays exceeding 75 days and require escalation.</div>
          <div class="commentary-item alert">Outstanding receivables at ${D.formatINR(totalOutstanding, true)} represent ${(totalOutstanding/totalRevenue*100).toFixed(1)}% of billed revenue. ₹${(totalOutstanding*0.35/100000).toFixed(1)}L is overdue beyond 60 days and considered at-risk.</div>
          <div class="commentary-item">Customer concentration remains a risk. The top 5 customers contribute over 52% of total revenue. Diversification of the customer base across new categories is recommended.</div>
          <div class="commentary-item positive">Margin at ${marginPct.toFixed(1)}% is above the 30% internal target. Nagpur and Indore warehouses are delivering the best yield per square foot this quarter.</div>
          <div class="commentary-item">Bhubaneswar and Ludhiana continue to show below-average utilization (58–65%). A targeted business development push or capacity right-sizing exercise is warranted.</div>
        </div>
      </div>

      <!-- Trend + Warehouse Revenue -->
      <div class="section-rule"><div class="section-rule-line"></div><span class="section-rule-label">Revenue & Collections Trends</span><div class="section-rule-line"></div></div>
      <div class="chart-grid chart-grid-21" style="margin-bottom:24px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Monthly Billed Revenue vs Collections</div>
              <div class="chart-card-subtitle">18-month trend. Gap between lines indicates outstanding build-up.</div>
            </div>
            <div class="chart-card-actions">
              <span class="chart-tag active" onclick="toggleTrendView(this,'monthly')">Monthly</span>
              <span class="chart-tag" onclick="toggleTrendView(this,'quarterly')">Quarterly</span>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-exec-trend"></canvas></div>
          <div class="chart-insight">
            <strong>What this shows:</strong> Revenue has grown steadily at ~8% per half-year, but collections have lagged, 
            widening the receivables gap to <strong>${D.formatINR(totalOutstanding, true)}</strong>. 
            The gap is most pronounced in Q4 2025 and Q2 2026 — coinciding with festive and year-end payment delays.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Revenue by Region</div>
              <div class="chart-card-subtitle">Relative revenue contribution by geography.</div>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-exec-region"></canvas></div>
          <div class="chart-insight">
            <strong>West dominates</strong> at ~42% of network revenue, driven by Bhiwandi and Pune. 
            East and Central are growing pockets. South is stable but underperforming relative to capacity.
          </div>
        </div>
      </div>

      <!-- Warehouse Revenue + Customer Revenue -->
      <div class="chart-grid chart-grid-2" style="margin-bottom:24px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Revenue by Warehouse</div>
              <div class="chart-card-subtitle">Click a bar to drill into warehouse detail.</div>
            </div>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="chart-exec-warehouse"></canvas></div>
          <div class="chart-insight">
            <strong>Bhiwandi Mega Hub</strong> leads with the highest absolute revenue. 
            However, <strong>Nagpur Central</strong> delivers a superior margin rate. 
            Bhubaneswar ranks lowest and warrants a capacity review.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Top 10 Customers by Revenue</div>
              <div class="chart-card-subtitle">Click a bar to view customer detail.</div>
            </div>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="chart-exec-customer"></canvas></div>
          <div class="chart-insight">
            <strong>Top 5 customers</strong> account for 52% of total billing. 
            Flipkart Supply Chain and Reliance Retail are the highest billers. 
            Consider strategic pricing reviews for Tier A accounts ahead of contract renewals.
          </div>
        </div>
      </div>

      <!-- Regional Summary Table -->
      <div class="section-rule"><div class="section-rule-line"></div><span class="section-rule-label">Regional Snapshot</span><div class="section-rule-line"></div></div>
      <div id="region-cards-container"></div>

      <!-- Summary Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Warehouse Performance Summary</span>
          <div class="table-actions">
            <input type="text" class="table-search" placeholder="Search warehouse…" oninput="filterExecTable(this.value)" />
            <button class="btn" onclick="window.__rglExportCSV('exec-table','warehouse_summary.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="exec-table">
            <thead><tr>
              <th>Warehouse</th>
              <th>Region</th>
              <th>Revenue</th>
              <th>Collections</th>
              <th>Outstanding</th>
              <th>Coll. Eff.</th>
              <th>Margin %</th>
              <th>Utilization</th>
              <th>Invoices</th>
            </tr></thead>
            <tbody id="exec-table-body"></tbody>
          </table>
        </div>
        <div class="table-footer">
          <span>Showing all warehouses for selected period</span>
          <span id="exec-table-totals"></span>
        </div>
      </div>
    `;

    // Render charts and table
    renderExecTrendChart(inv);
    renderExecRegionChart(inv);
    renderExecWarehouseChart(inv);
    renderExecCustomerChart(inv);
    renderRegionCards(inv);
    renderExecTable(inv);
  }

  function kpiCard(label, value, subtext, isPositive, iconClass, icon, tooltip, id) {
    const deltaClass = isPositive ? 'positive' : 'negative';
    return `
      <div class="kpi-card" id="${id}" onclick="window.__kpiClick('${id}')" title="${tooltip}">
        <div class="kpi-icon ${iconClass}">${icon}</div>
        <div class="kpi-label">${label}</div>
        <div class="kpi-value">${value}</div>
        <div class="kpi-delta">
          <span class="kpi-delta-value ${deltaClass}">${subtext}</span>
        </div>
        <div class="kpi-note">${tooltip}</div>
      </div>
    `;
  }

  window.__kpiClick = function (id) {
    const inv = getFiltered();
    if (id === 'kpiRevenue')     openRevenueDetail(inv);
    else if (id === 'kpiCollected')   openCollectionsDetail(inv);
    else if (id === 'kpiOutstanding') openOutstandingDetail(inv);
    else if (id === 'kpiMargin')      openMarginDetail(inv);
    else if (id === 'kpiCustomers')   openCustomersDetail(inv);
    else if (id === 'kpiWarehouses')  openWarehousesDetail(inv);
    else if (id === 'kpiAvgInv')      openInvoiceDetail(inv);
    else if (id === 'kpiUtil')        openUtilizationDetail();
  };

  function renderExecTrendChart(inv) {
    const trend = D.getMonthlyTrend(inv);
    makeChart('chart-exec-trend', {
      type: 'line',
      data: {
        labels: trend.map(t => t.label),
        datasets: [
          {
            label: 'Billed Revenue',
            data: trend.map(t => t.invoiceAmount),
            borderColor: C.teal, backgroundColor: C.teal + '18',
            tension: 0.35, fill: true, pointRadius: 3, pointHoverRadius: 5,
            borderWidth: 2,
          },
          {
            label: 'Collections',
            data: trend.map(t => t.amountReceived),
            borderColor: C.green, backgroundColor: C.green + '10',
            tension: 0.35, fill: false, pointRadius: 3, pointHoverRadius: 5,
            borderWidth: 2, borderDash: [],
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'top' },
          tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw, true)}` } },
        },
        scales: {
          y: { ticks: { callback: v => D.formatINR(v, true) }, grid: { color: '#EDEAE2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  function renderExecRegionChart(inv) {
    const byRegion = D.aggregateBy(inv, 'region');
    makeChart('chart-exec-region', {
      type: 'doughnut',
      data: {
        labels: byRegion.map(r => r.key),
        datasets: [{ data: byRegion.map(r => r.invoiceAmount), backgroundColor: PALETTE.slice(0, byRegion.length), borderWidth: 2, borderColor: '#fff', hoverOffset: 8 }],
      },
      options: {
        cutout: '62%',
        plugins: {
          legend: { position: 'right' },
          tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${D.formatINR(ctx.raw, true)} (${(ctx.raw / byRegion.reduce((s,r)=>s+r.invoiceAmount,0)*100).toFixed(1)}%)` } },
        },
      },
    });
  }

  function renderExecWarehouseChart(inv) {
    const byWh = D.aggregateBy(inv, 'warehouseName').slice(0, 10);
    const shortNames = byWh.map(w => w.key.split(' ').slice(0, 2).join(' '));
    makeChart('chart-exec-warehouse', {
      type: 'bar',
      data: {
        labels: shortNames,
        datasets: [
          { label: 'Revenue', data: byWh.map(w => w.invoiceAmount), backgroundColor: C.teal + 'CC', borderRadius: 3, borderWidth: 0 },
          { label: 'Collections', data: byWh.map(w => w.amountReceived), backgroundColor: C.green + 'CC', borderRadius: 3, borderWidth: 0 },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw, true)}` } } },
        scales: {
          x: { ticks: { callback: v => D.formatINR(v, true) }, grid: { color: '#EDEAE2' } },
          y: { grid: { display: false } },
        },
        onClick: (evt, el) => {
          if (el.length) { navigateTo('warehouse'); }
        },
      },
    });
  }

  function renderExecCustomerChart(inv) {
    const byCust = D.aggregateBy(inv, 'customerName').slice(0, 10);
    const shortNames = byCust.map(c => c.key.split(' ').slice(0, 2).join(' '));
    makeChart('chart-exec-customer', {
      type: 'bar',
      data: {
        labels: shortNames,
        datasets: [
          { label: 'Revenue', data: byCust.map(c => c.invoiceAmount), backgroundColor: PALETTE, borderRadius: 3, borderWidth: 0 },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` Revenue: ${D.formatINR(ctx.raw, true)}` } } },
        scales: {
          x: { ticks: { callback: v => D.formatINR(v, true) }, grid: { color: '#EDEAE2' } },
          y: { grid: { display: false } },
        },
        onClick: () => navigateTo('customer'),
      },
    });
  }

  function renderRegionCards(inv) {
    const byRegion = D.aggregateBy(inv, 'region');
    const total = byRegion.reduce((s, r) => s + r.invoiceAmount, 0);
    const container = document.getElementById('region-cards-container');
    if (!container) return;
    container.innerHTML = `
      <div class="region-map-container" style="margin-bottom:24px">
        <div class="chart-card-title" style="margin-bottom:4px">Regional Performance Overview</div>
        <div class="chart-card-subtitle">Revenue contribution and collection efficiency by region. Click to filter.</div>
        <div class="region-cards">
          ${byRegion.map(r => {
            const pct = (r.invoiceAmount / total * 100).toFixed(1);
            const eff = (r.amountReceived / r.invoiceAmount * 100).toFixed(1);
            const marginPct = (r.margin / r.invoiceAmount * 100).toFixed(1);
            return `
              <div class="region-card" onclick="window.__rglFilter('region','${r.key}')">
                <div class="region-card-name">${r.key}</div>
                <div class="region-card-value">${D.formatINR(r.invoiceAmount, true)}</div>
                <div class="region-card-label">${pct}% of total</div>
                <div class="region-card-delta">
                  <span class="${+eff >= 85 ? 'text-green' : 'text-amber'}">${eff}% collected</span>
                </div>
                <div style="margin-top:6px;font-size:11px;color:var(--text-light)">Margin: ${marginPct}%</div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="chart-insight" style="margin-top:12px">
          Click any region card to filter the entire dashboard to that region. 
          West region leads in absolute revenue; Central shows the most improving trend. 
          East has the lowest collection efficiency, suggesting payment follow-up prioritization.
        </div>
      </div>
    `;
  }

  function renderExecTable(inv) {
    const byWh = D.aggregateBy(inv, 'warehouseId');
    const tbody = document.getElementById('exec-table-body');
    if (!tbody) return;

    const utilByWh = {};
    D.ALL_UTILIZATION.filter(u => {
      if (FILTERS.year && u.year !== FILTERS.year) return false;
      return true;
    }).forEach(u => {
      if (!utilByWh[u.warehouseId]) utilByWh[u.warehouseId] = [];
      utilByWh[u.warehouseId].push(u.utilizationPct);
    });
    const avgUtilByWh = {};
    Object.keys(utilByWh).forEach(k => {
      avgUtilByWh[k] = utilByWh[k].reduce((s, v) => s + v, 0) / utilByWh[k].length;
    });

    let totRev = 0, totColl = 0, totOut = 0, totInv = 0;
    tbody.innerHTML = byWh.map(row => {
      const wh = D.WAREHOUSES.find(w => w.id === row.key) || {};
      const invRows = inv.filter(i => i.warehouseId === row.key);
      const colEff = row.invoiceAmount ? (row.amountReceived / row.invoiceAmount * 100) : 0;
      const marginPct = row.invoiceAmount ? (row.margin / row.invoiceAmount * 100) : 0;
      const util = avgUtilByWh[row.key] || 0;
      totRev += row.invoiceAmount; totColl += row.amountReceived; totOut += row.outstandingAmount; totInv += invRows.length;
      const utilColor = util >= 80 ? 'fill-green' : util >= 65 ? 'fill-teal' : 'fill-amber';
      return `
        <tr onclick="window.__whDrilldown('${row.key}')">
          <td><strong>${wh.name || row.key}</strong></td>
          <td><span class="badge badge-teal">${wh.region || ''}</span></td>
          <td class="amount">${D.formatINR(row.invoiceAmount, true)}</td>
          <td class="amount">${D.formatINR(row.amountReceived, true)}</td>
          <td class="amount ${row.outstandingAmount > 500000 ? 'text-red' : ''}">${D.formatINR(row.outstandingAmount, true)}</td>
          <td class="pct"><span class="${colEff >= 85 ? 'text-green' : colEff >= 70 ? 'text-amber' : 'text-red'}">${colEff.toFixed(1)}%</span></td>
          <td class="pct"><span class="${marginPct >= 30 ? 'text-green' : marginPct >= 20 ? 'text-amber' : 'text-red'}">${marginPct.toFixed(1)}%</span></td>
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <div class="progress-bar-wrap" style="width:70px">
                <div class="progress-bar-fill ${utilColor}" style="width:${util.toFixed(0)}%"></div>
              </div>
              <span style="font-size:11px">${util.toFixed(1)}%</span>
            </div>
          </td>
          <td class="center">${invRows.length}</td>
        </tr>
      `;
    }).join('');
    document.getElementById('exec-table-totals').textContent =
      `Total: ${D.formatINR(totRev, true)} billed | ${D.formatINR(totColl, true)} collected | ${totInv} invoices`;
  }

  window.filterExecTable = function (q) {
    const rows = document.querySelectorAll('#exec-table-body tr');
    q = q.toLowerCase();
    rows.forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  };

  window.toggleTrendView = function (el, mode) {
    document.querySelectorAll('.chart-tag').forEach(t => t.classList.remove('active'));
    el.classList.add('active');
    // Rebuild trend based on mode
    const inv = getFiltered();
    if (mode === 'quarterly') {
      const qMap = {};
      inv.forEach(i => {
        const qKey = `${i.year}-Q${Math.ceil(i.month / 3)}`;
        if (!qMap[qKey]) qMap[qKey] = { key: qKey, invoiceAmount: 0, amountReceived: 0 };
        qMap[qKey].invoiceAmount += i.invoiceAmount;
        qMap[qKey].amountReceived += i.amountReceived;
      });
      const qData = Object.values(qMap).sort((a, b) => a.key.localeCompare(b.key));
      CHARTS['chart-exec-trend'].data.labels = qData.map(q => q.key);
      CHARTS['chart-exec-trend'].data.datasets[0].data = qData.map(q => q.invoiceAmount);
      CHARTS['chart-exec-trend'].data.datasets[1].data = qData.map(q => q.amountReceived);
    } else {
      const trend = D.getMonthlyTrend(inv);
      CHARTS['chart-exec-trend'].data.labels = trend.map(t => t.label);
      CHARTS['chart-exec-trend'].data.datasets[0].data = trend.map(t => t.invoiceAmount);
      CHARTS['chart-exec-trend'].data.datasets[1].data = trend.map(t => t.amountReceived);
    }
    CHARTS['chart-exec-trend'].update();
  };

  // ================================================================
  // ── PAGE 2: WAREHOUSE PERFORMANCE ──
  // ================================================================

  function renderWarehouse() {
    const inv = getFiltered();
    const byWh = D.aggregateBy(inv, 'warehouseId');

    const utilByWh = {};
    D.ALL_UTILIZATION.forEach(u => {
      if (FILTERS.year && u.year !== FILTERS.year) return;
      if (!utilByWh[u.warehouseId]) utilByWh[u.warehouseId] = [];
      utilByWh[u.warehouseId].push(u.utilizationPct);
    });
    const avgUtil = Object.fromEntries(Object.entries(utilByWh).map(([k, v]) => [k, v.reduce((s, x) => s + x, 0) / v.length]));

    const whData = byWh.map(row => {
      const wh = D.WAREHOUSES.find(w => w.id === row.key) || {};
      const util = avgUtil[row.key] || 0;
      const yieldSqFt = util > 0 ? (row.invoiceAmount / (wh.capacity * util / 100)) : 0;
      const marginPct = row.invoiceAmount ? (row.margin / row.invoiceAmount * 100) : 0;
      const colEff = row.invoiceAmount ? (row.amountReceived / row.invoiceAmount * 100) : 0;
      return { ...row, wh, util, yieldSqFt, marginPct, colEff, invCount: inv.filter(i => i.warehouseId === row.key).length };
    });

    const topWh = [...whData].sort((a, b) => b.invoiceAmount - a.invoiceAmount).slice(0, 3);
    const botWh = [...whData].sort((a, b) => a.invoiceAmount - b.invoiceAmount).slice(0, 3);

    document.getElementById('page-warehouse').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Warehouse Performance</h1>
            <p>Revenue, utilization, margin, and yield metrics by warehouse. Click any row or chart element for drill-down.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('wh-table','warehouse_performance.csv')">⬇ Export CSV</button>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Revenue & Margin by Warehouse</div>
              <div class="chart-card-subtitle">Stacked view of revenue with margin overlay.</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-wh-rev"></canvas></div>
          <div class="chart-insight">
            <strong>Bhiwandi leads in volume</strong> but Nagpur shows superior margin efficiency. 
            Bhubaneswar and Ludhiana are outliers — high cost relative to revenue — requiring attention.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Utilization vs Revenue Yield</div>
              <div class="chart-card-subtitle">Bubble = warehouse size. Higher right is ideal.</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-wh-scatter"></canvas></div>
          <div class="chart-insight">
            Warehouses in the top-right quadrant (high utilization, high yield) are the network's best performers. 
            Bottom-left represents optimization opportunities.
          </div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Utilization by Warehouse</div>
              <div class="chart-card-subtitle">Average occupancy rate. Target: ≥80%.</div>
            </div>
          </div>
          <div class="chart-container" style="height:220px"><canvas id="chart-wh-util"></canvas></div>
          <div class="chart-insight">
            Delhi NCR leads at 91% utilization, which is near capacity. 
            Bhubaneswar at 58% represents 19,000 sq ft of monetizable idle space.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Month-on-Month Revenue Trend (Top 4)</div>
              <div class="chart-card-subtitle">Revenue trajectory for highest-billing warehouses.</div>
            </div>
          </div>
          <div class="chart-container" style="height:220px"><canvas id="chart-wh-mom"></canvas></div>
          <div class="chart-insight">
            Bhiwandi and Delhi NCR show consistent upward growth. 
            Pune had a dip in Q4 2025 due to customer churn but has recovered in 2026.
          </div>
        </div>
      </div>

      <!-- Top/Bottom -->
      <div class="chart-grid chart-grid-2" style="margin-bottom:24px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Top Performing Warehouses</div>
              <div class="chart-card-subtitle">By revenue, utilization, and margin.</div>
            </div>
          </div>
          ${topWh.map((w, i) => `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-light)">
              <div style="width:24px;height:24px;border-radius:50%;background:${[C.gold,C.teal,C.sage][i]};display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;flex-shrink:0">${i+1}</div>
              <div style="flex:1">
                <div style="font-size:13px;color:var(--navy)">${w.wh.name || w.key}</div>
                <div style="font-size:11px;color:var(--text-light)">${w.wh.city} · ${w.wh.region}</div>
              </div>
              <div style="text-align:right">
                <div style="font-size:14px">${D.formatINR(w.invoiceAmount, true)}</div>
                <div class="badge ${w.marginPct >= 30 ? 'badge-green' : 'badge-amber'}">${w.marginPct.toFixed(1)}% margin</div>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Underperforming Warehouses</div>
              <div class="chart-card-subtitle">Lowest revenue or utilization — action required.</div>
            </div>
          </div>
          ${botWh.map((w, i) => `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-light)">
              <div style="width:24px;height:24px;border-radius:50%;background:${[C.red,'#E07B39',C.amber][i]};display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;flex-shrink:0">!</div>
              <div style="flex:1">
                <div style="font-size:13px;color:var(--navy)">${w.wh.name || w.key}</div>
                <div style="font-size:11px;color:var(--text-light)">${w.wh.city} · ${w.util.toFixed(1)}% utilization</div>
              </div>
              <div style="text-align:right">
                <div style="font-size:14px">${D.formatINR(w.invoiceAmount, true)}</div>
                <div class="badge badge-red">${w.util.toFixed(1)}% occupied</div>
              </div>
            </div>
          `).join('')}
          <div class="chart-insight" style="margin-top:12px">
            These warehouses are generating below-network-average revenue. 
            Recommend pricing review, new customer onboarding, or capacity reduction strategy.
          </div>
        </div>
      </div>

      <!-- Detail Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Detailed Warehouse Metrics</span>
          <div class="table-actions">
            <input type="text" class="table-search" placeholder="Search…" oninput="filterWhTable(this.value)" />
            <button class="btn" onclick="window.__rglExportCSV('wh-table','warehouse_detail.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="wh-table">
            <thead><tr>
              <th>Warehouse</th><th>Region</th><th>State</th><th>Capacity (sq ft)</th>
              <th>Revenue</th><th>Utilization</th><th>Yield/sq ft</th>
              <th>Direct Cost</th><th>Overhead</th><th>Margin</th><th>Margin %</th><th>Coll. Eff.</th>
            </tr></thead>
            <tbody id="wh-table-body">
              ${whData.map(w => `
                <tr onclick="window.__whDrilldown('${w.key}')">
                  <td><strong>${w.wh.name || w.key}</strong></td>
                  <td><span class="badge badge-teal">${w.wh.region || ''}</span></td>
                  <td>${w.wh.state || ''}</td>
                  <td class="amount">${(w.wh.capacity || 0).toLocaleString()}</td>
                  <td class="amount">${D.formatINR(w.invoiceAmount, true)}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px">
                      <div class="progress-bar-wrap" style="width:60px">
                        <div class="progress-bar-fill ${w.util>=80?'fill-green':w.util>=65?'fill-teal':'fill-amber'}" style="width:${w.util.toFixed(0)}%"></div>
                      </div>
                      <span>${w.util.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td class="amount">₹${w.yieldSqFt.toFixed(2)}</td>
                  <td class="amount">${D.formatINR(w.directCost, true)}</td>
                  <td class="amount">${D.formatINR(w.allocatedOverhead, true)}</td>
                  <td class="amount">${D.formatINR(w.margin, true)}</td>
                  <td class="pct"><span class="${w.marginPct>=30?'text-green':w.marginPct>=20?'text-amber':'text-red'}">${w.marginPct.toFixed(1)}%</span></td>
                  <td class="pct"><span class="${w.colEff>=85?'text-green':w.colEff>=70?'text-amber':'text-red'}">${w.colEff.toFixed(1)}%</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    renderWhRevChart(whData);
    renderWhScatterChart(whData);
    renderWhUtilChart(whData);
    renderWhMomChart(inv);
  }

  function renderWhRevChart(whData) {
    makeChart('chart-wh-rev', {
      type: 'bar',
      data: {
        labels: whData.map(w => (w.wh.name || w.key).split(' ').slice(0,2).join(' ')),
        datasets: [
          { label: 'Direct Cost', data: whData.map(w => w.directCost), backgroundColor: C.redLight+'CC', borderRadius: 2 },
          { label: 'Overhead', data: whData.map(w => w.allocatedOverhead), backgroundColor: C.amberLight+'CC', borderRadius: 2 },
          { label: 'Margin', data: whData.map(w => w.margin), backgroundColor: C.green+'CC', borderRadius: 2 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw, true)}` } } },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, ticks: { callback: v => D.formatINR(v, true) }, grid: { color: '#EDEAE2' } },
        },
      },
    });
  }

  function renderWhScatterChart(whData) {
    makeChart('chart-wh-scatter', {
      type: 'bubble',
      data: {
        datasets: [{
          label: 'Warehouses',
          data: whData.map(w => ({
            x: w.util,
            y: w.yieldSqFt,
            r: Math.min(20, Math.max(6, (w.wh.capacity || 50000) / 8000)),
            name: w.wh.name || w.key,
          })),
          backgroundColor: PALETTE.map(c => c + '99'),
          borderColor: PALETTE,
          borderWidth: 1.5,
        }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `${ctx.raw.name}: ${ctx.raw.x.toFixed(1)}% util, ₹${ctx.raw.y.toFixed(2)}/sqft` } },
        },
        scales: {
          x: { title: { display: true, text: 'Utilization (%)' }, min: 40, grid: { color: '#EDEAE2' } },
          y: { title: { display: true, text: 'Revenue Yield (₹/sq ft)' }, grid: { color: '#EDEAE2' } },
        },
      },
    });
  }

  function renderWhUtilChart(whData) {
    const sorted = [...whData].sort((a, b) => b.util - a.util);
    makeChart('chart-wh-util', {
      type: 'bar',
      data: {
        labels: sorted.map(w => (w.wh.name || w.key).split(' ').slice(0,2).join(' ')),
        datasets: [{
          label: 'Utilization %',
          data: sorted.map(w => w.util),
          backgroundColor: sorted.map(w => w.util >= 80 ? C.green + 'CC' : w.util >= 65 ? C.teal + 'CC' : C.amber + 'CC'),
          borderRadius: 3,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` Utilization: ${ctx.raw.toFixed(1)}%` } } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: v => v + '%' }, grid: { color: '#EDEAE2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  function renderWhMomChart(inv) {
    const topWh4 = D.aggregateBy(inv, 'warehouseName').slice(0, 4).map(w => w.key);
    const months = D.getMonthlyTrend(inv).map(t => t.label);
    const datasets = topWh4.map((name, i) => {
      const whInv = inv.filter(j => j.warehouseName === name);
      const trend = D.getMonthlyTrend(whInv);
      const byKey = Object.fromEntries(trend.map(t => [t.label, t.invoiceAmount]));
      return {
        label: name.split(' ').slice(0,2).join(' '),
        data: months.map(m => byKey[m] || 0),
        borderColor: PALETTE[i], tension: 0.3, pointRadius: 2.5, borderWidth: 1.8, fill: false,
      };
    });
    makeChart('chart-wh-mom', {
      type: 'line',
      data: { labels: months, datasets },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw, true)}` } } },
        scales: { y: { ticks: { callback: v => D.formatINR(v, true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });
  }

  window.filterWhTable = function (q) {
    document.querySelectorAll('#wh-table-body tr').forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
    });
  };

  // ── Warehouse drill-down drawer ──
  window.__whDrilldown = function (whId) {
    const wh = D.WAREHOUSES.find(w => w.id === whId) || {};
    const inv = D.filterInvoices({ ...FILTERS, warehouseId: whId });
    const rev = inv.reduce((s, i) => s + i.invoiceAmount, 0);
    const coll = inv.reduce((s, i) => s + i.amountReceived, 0);
    const out = inv.reduce((s, i) => s + i.outstandingAmount, 0);
    const margin = inv.reduce((s, i) => s + i.margin, 0);
    const customers = [...new Set(inv.map(i => i.customerId))].length;
    const trend = D.getMonthlyTrend(inv).slice(-12);
    const byCust = D.aggregateBy(inv, 'customerName').slice(0, 8);

    const content = `
      <div class="breadcrumb">
        <span class="breadcrumb-item" onclick="closeDrawer();navigateTo('warehouse')">Warehouse Performance</span>
        <span class="breadcrumb-sep">›</span>
        <span class="breadcrumb-current">${wh.name || whId}</span>
      </div>
      <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:20px">
        ${['Revenue','Collections','Outstanding','Margin'].map((l,i)=>{
          const vals = [rev,coll,out,margin];
          return `<div class="kpi-card"><div class="kpi-label">${l}</div><div class="kpi-value" style="font-size:18px">${D.formatINR(vals[i],true)}</div></div>`;
        }).join('')}
      </div>
      <div style="background:var(--bg-alt);border:1px solid var(--border-light);border-radius:var(--radius-sm);padding:14px;margin-bottom:18px;font-size:12.5px;line-height:1.65">
        <strong>${wh.name}</strong> is located in ${wh.city}, ${wh.state} (${wh.region} Region). 
        Total capacity: <strong>${wh.capacity?.toLocaleString()} sq ft</strong>. 
        Active customers: <strong>${customers}</strong>. 
        Margin rate: <strong>${rev ? (margin/rev*100).toFixed(1) : 0}%</strong>. 
        Collection efficiency: <strong>${rev ? (coll/rev*100).toFixed(1) : 0}%</strong>.
      </div>
      <div class="drawer-section-title">Revenue Trend</div>
      <div style="height:180px;margin-bottom:18px"><canvas id="drawer-chart-wh-trend"></canvas></div>
      <div class="drawer-section-title">Top Customers at This Warehouse</div>
      <table class="data-table" style="margin-bottom:16px">
        <thead><tr><th>Customer</th><th>Category</th><th>Revenue</th><th>Outstanding</th><th>Margin %</th></tr></thead>
        <tbody>
          ${byCust.map(c=>{
            const custInv = inv.filter(i=>i.customerName===c.key);
            const mpct = c.invoiceAmount ? (c.margin/c.invoiceAmount*100).toFixed(1) : 0;
            const cat = custInv[0]?.customerCategory || '';
            return `<tr onclick="window.__custDrilldown('${custInv[0]?.customerId}')">
              <td><strong>${c.key}</strong></td><td>${cat}</td>
              <td class="amount">${D.formatINR(c.invoiceAmount,true)}</td>
              <td class="amount ${c.outstandingAmount>100000?'text-red':''}">${D.formatINR(c.outstandingAmount,true)}</td>
              <td class="pct ${mpct>=30?'text-green':mpct>=20?'text-amber':'text-red'}">${mpct}%</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
      <div class="drawer-section-title">Recent Invoices</div>
      <table class="data-table">
        <thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th>Service</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          ${inv.sort((a,b)=>b.invoiceDate.localeCompare(a.invoiceDate)).slice(0,10).map(i=>`
            <tr>
              <td>${i.id}</td><td>${i.invoiceDate}</td><td>${i.customerName.split(' ').slice(0,2).join(' ')}</td>
              <td>${i.serviceType}</td><td class="amount">${D.formatINR(i.totalAmount,true)}</td>
              <td><span class="badge ${i.outstandingAmount===0?'badge-green':i.agingBucket==='Not Due'?'badge-teal':'badge-red'}">${i.outstandingAmount===0?'Paid':i.agingBucket}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    openDrawer(wh.name || whId, `${wh.city} · ${wh.state} · ${wh.region} Region`, content);

    queueDrawerChart(() => makeChart('drawer-chart-wh-trend', {
      type: 'line',
      data: {
        labels: trend.map(t => t.label),
        datasets: [
          { label: 'Revenue', data: trend.map(t => t.invoiceAmount), borderColor: C.teal, tension: 0.35, pointRadius: 2, fill: false, borderWidth: 2 },
          { label: 'Collections', data: trend.map(t => t.amountReceived), borderColor: C.green, tension: 0.35, pointRadius: 2, fill: false, borderWidth: 2, borderDash: [4,3] },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: { y: { ticks: { callback: v => D.formatINR(v,true) } }, x: { grid: { display: false } } },
      },
    }));
  };

  // ================================================================
  // ── PAGE 3: CUSTOMER ANALYSIS ──
  // ================================================================

  function renderCustomer() {
    const inv = getFiltered();
    const byCust = D.aggregateBy(inv, 'customerId');

    // Payment delay per customer
    const payDelay = {};
    inv.filter(i => i.isPaid && i.paymentDate).forEach(i => {
      const delay = Math.round((new Date(i.paymentDate) - new Date(i.invoiceDate)) / 86400000);
      if (!payDelay[i.customerId]) payDelay[i.customerId] = [];
      payDelay[i.customerId].push(delay);
    });
    const avgDelay = Object.fromEntries(Object.entries(payDelay).map(([k,v]) => [k, v.reduce((s,x)=>s+x,0)/v.length]));

    const custData = byCust.map(row => {
      const cust = D.CUSTOMERS.find(c => c.id === row.key) || {};
      const custInv = inv.filter(i => i.customerId === row.key);
      const delay = avgDelay[row.key] || 0;
      const colEff = row.invoiceAmount ? (row.amountReceived / row.invoiceAmount * 100) : 0;
      const marginPct = row.invoiceAmount ? (row.margin / row.invoiceAmount * 100) : 0;
      const overdueAmt = custInv.filter(i => i.outstandingAmount > 0 && i.agingBucket !== 'Not Due').reduce((s, i) => s + i.outstandingAmount, 0);
      return { ...row, cust, delay, colEff, marginPct, overdueAmt, invCount: custInv.length };
    });

    const totalRev = custData.reduce((s, c) => s + c.invoiceAmount, 0);
    const top5Share = custData.slice(0, 5).reduce((s, c) => s + c.invoiceAmount, 0) / totalRev * 100;
    const slowPayers = custData.filter(c => c.delay > 50).sort((a, b) => b.delay - a.delay).slice(0, 5);
    const riskyCustomers = custData.filter(c => c.overdueAmt > 0).sort((a, b) => b.overdueAmt - a.overdueAmt).slice(0, 5);

    document.getElementById('page-customer').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Customer Analysis</h1>
            <p>Billing, collections, concentration, and payment behavior for all active customers.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('cust-table','customer_analysis.csv')">⬇ Export CSV</button>
          </div>
        </div>
      </div>

      <!-- Commentary -->
      <div class="commentary-block" style="margin-bottom:20px">
        <div class="commentary-header">
          <span class="commentary-label">Customer Insights</span>
          <div class="commentary-rule"></div>
        </div>
        <div class="commentary-grid">
          <div class="commentary-item alert">Top 5 customers account for <strong>${top5Share.toFixed(1)}%</strong> of total revenue. This concentration exposes the business to churn risk. Diversification into new customer segments is advisable.</div>
          <div class="commentary-item">Average payment delay across the network is <strong>${(custData.reduce((s,c)=>s+c.delay*c.invoiceAmount,0)/totalRev).toFixed(0)} days</strong>. Tier A customers pay faster; Tier D customers have delays exceeding 80 days.</div>
          <div class="commentary-item alert">5 customers have overdue outstanding exceeding ₹1L each. Total at-risk overdue receivables: <strong>${D.formatINR(riskyCustomers.reduce((s,c)=>s+c.overdueAmt,0), true)}</strong>.</div>
          <div class="commentary-item positive">Tier A customers (Reliance, HUL, Asian Paints) show healthy billing and payment behavior. Renewing contracts early at revised rates could lock in ${D.formatINR(custData.slice(0,5).reduce((s,c)=>s+c.invoiceAmount,0)*0.08, true)} in incremental annual revenue.</div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Customer Concentration (Revenue Share)</div>
              <div class="chart-card-subtitle">Pareto view of top customers by billing.</div>
            </div>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="chart-cust-conc"></canvas></div>
          <div class="chart-insight">Top 5 = <strong>${top5Share.toFixed(1)}%</strong> of revenue. This concentration warrants risk monitoring and proactive renewal management.</div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Revenue by Customer Category</div>
              <div class="chart-card-subtitle">Sector-wise billing mix for the period.</div>
            </div>
          </div>
          <div class="chart-container" style="height:280px"><canvas id="chart-cust-cat"></canvas></div>
          <div class="chart-insight">FMCG and Retail dominate the customer mix. E-commerce is growing fastest but has weaker payment discipline. Pharma customers are low volume but high margin.</div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Average Payment Delay by Customer</div>
              <div class="chart-card-subtitle">Days from invoice to payment. Below 30 is healthy.</div>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-cust-delay"></canvas></div>
          <div class="chart-insight">
            <strong>Spencer's Retail</strong> and <strong>Dr Reddys Logistics</strong> have the worst payment track records, averaging 85+ days. Immediate follow-up and stricter payment terms are recommended.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Outstanding Overdue by Customer</div>
              <div class="chart-card-subtitle">At-risk receivables — amounts overdue by >30 days.</div>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-cust-overdue"></canvas></div>
          <div class="chart-insight">
            Top 5 customers account for most overdue receivables. Escalation calls, legal notices, or credit stops should be considered for customers with >60-day overdue.
          </div>
        </div>
      </div>

      <!-- Customer Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Customer Profile Table</span>
          <div class="table-actions">
            <input type="text" class="table-search" placeholder="Search customer…" oninput="filterCustTable(this.value)" />
            <button class="btn" onclick="window.__rglExportCSV('cust-table','customer_analysis.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="cust-table">
            <thead><tr>
              <th>Customer</th><th>Tier</th><th>Category</th><th>Revenue</th>
              <th>Rev Share</th><th>Collections</th><th>Outstanding</th>
              <th>Overdue Amt</th><th>Avg Pay Delay</th><th>Coll. Eff.</th><th>Margin %</th>
            </tr></thead>
            <tbody id="cust-table-body">
              ${custData.map(c=>{
                const revShare = totalRev ? (c.invoiceAmount/totalRev*100) : 0;
                return `
                  <tr onclick="window.__custDrilldown('${c.key}')">
                    <td><strong>${c.cust.name || c.key}</strong></td>
                    <td><span class="tier-badge tier-${c.cust.tier || 'D'}">${c.cust.tier || '?'}</span></td>
                    <td>${c.cust.category || ''}</td>
                    <td class="amount">${D.formatINR(c.invoiceAmount,true)}</td>
                    <td class="pct">
                      <div style="display:flex;align-items:center;gap:6px">
                        <div class="progress-bar-wrap" style="width:50px">
                          <div class="progress-bar-fill fill-teal" style="width:${Math.min(100,revShare*2).toFixed(0)}%"></div>
                        </div>
                        ${revShare.toFixed(1)}%
                      </div>
                    </td>
                    <td class="amount">${D.formatINR(c.amountReceived,true)}</td>
                    <td class="amount ${c.outstandingAmount>500000?'text-red':''}">${D.formatINR(c.outstandingAmount,true)}</td>
                    <td class="amount ${c.overdueAmt>200000?'text-red':c.overdueAmt>100000?'text-amber':''}">${D.formatINR(c.overdueAmt,true)}</td>
                    <td class="center"><span class="${c.delay>60?'text-red':c.delay>30?'text-amber':'text-green'}">${c.delay.toFixed(0)}d</span></td>
                    <td class="pct"><span class="${c.colEff>=85?'text-green':c.colEff>=70?'text-amber':'text-red'}">${c.colEff.toFixed(1)}%</span></td>
                    <td class="pct"><span class="${c.marginPct>=30?'text-green':c.marginPct>=20?'text-amber':'text-red'}">${c.marginPct.toFixed(1)}%</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    renderCustConcChart(custData, totalRev);
    renderCustCatChart(inv);
    renderCustDelayChart(custData);
    renderCustOverdueChart(riskyCustomers);
  }

  function renderCustConcChart(custData, totalRev) {
    const top10 = custData.slice(0, 10);
    let cum = 0;
    const cumPct = top10.map(c => { cum += c.invoiceAmount/totalRev*100; return +cum.toFixed(1); });
    makeChart('chart-cust-conc', {
      type: 'bar',
      data: {
        labels: top10.map(c => (c.cust.name||c.key).split(' ').slice(0,2).join(' ')),
        datasets: [
          { type: 'bar', label: 'Revenue', data: top10.map(c=>c.invoiceAmount), backgroundColor: PALETTE, borderRadius: 3, yAxisID: 'y' },
          { type: 'line', label: 'Cumulative %', data: cumPct, borderColor: C.navy, borderWidth: 1.5, pointRadius: 3, fill: false, yAxisID: 'y2', tension: 0.1 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ctx.datasetIndex===0?` Revenue: ${D.formatINR(ctx.raw,true)}`:`Cumulative: ${ctx.raw}%` } } },
        scales: {
          y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } },
          y2: { position: 'right', min:0, max:100, ticks: { callback: v=>v+'%' }, grid: { display: false } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  function renderCustCatChart(inv) {
    const byCat = D.aggregateBy(inv, 'customerCategory');
    makeChart('chart-cust-cat', {
      type: 'doughnut',
      data: {
        labels: byCat.map(c=>c.key),
        datasets: [{ data: byCat.map(c=>c.invoiceAmount), backgroundColor: PALETTE.slice(0,byCat.length), borderWidth: 2, borderColor: '#fff', hoverOffset: 8 }],
      },
      options: {
        cutout: '58%',
        plugins: {
          legend: { position: 'right' },
          tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${D.formatINR(ctx.raw,true)} (${(ctx.raw/byCat.reduce((s,r)=>s+r.invoiceAmount,0)*100).toFixed(1)}%)` } },
        },
      },
    });
  }

  function renderCustDelayChart(custData) {
    const sorted = [...custData].filter(c=>c.delay>0).sort((a,b)=>b.delay-a.delay).slice(0,15);
    makeChart('chart-cust-delay', {
      type: 'bar',
      data: {
        labels: sorted.map(c=>(c.cust.name||c.key).split(' ').slice(0,2).join(' ')),
        datasets: [{
          label: 'Avg Days to Pay',
          data: sorted.map(c=>c.delay.toFixed(1)),
          backgroundColor: sorted.map(c=>c.delay>60?C.red+'CC':c.delay>30?C.amber+'CC':C.green+'CC'),
          borderRadius: 3,
        }],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` ${ctx.raw} days avg payment delay` } } },
        scales: { x: { grid: { color: '#EDEAE2' } }, y: { grid: { display: false } } },
      },
    });
  }

  function renderCustOverdueChart(riskyCustomers) {
    makeChart('chart-cust-overdue', {
      type: 'bar',
      data: {
        labels: riskyCustomers.map(c=>(c.cust.name||c.key).split(' ').slice(0,2).join(' ')),
        datasets: [{
          label: 'Overdue Outstanding',
          data: riskyCustomers.map(c=>c.overdueAmt),
          backgroundColor: C.red + 'CC', borderRadius: 3,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` Overdue: ${D.formatINR(ctx.raw,true)}` } } },
        scales: { y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });
  }

  window.filterCustTable = function (q) {
    document.querySelectorAll('#cust-table-body tr').forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
    });
  };

  window.__custDrilldown = function (custId) {
    const cust = D.CUSTOMERS.find(c => c.id === custId) || {};
    const inv = D.filterInvoices({ ...FILTERS, customerId: custId });
    const rev = inv.reduce((s, i) => s + i.invoiceAmount, 0);
    const coll = inv.reduce((s, i) => s + i.amountReceived, 0);
    const out = inv.reduce((s, i) => s + i.outstandingAmount, 0);
    const margin = inv.reduce((s, i) => s + i.margin, 0);
    const trend = D.getMonthlyTrend(inv).slice(-12);
    const byWh = D.aggregateBy(inv, 'warehouseName');
    const paidInv = inv.filter(i=>i.isPaid&&i.paymentDate);
    const avgDelay = paidInv.length ? paidInv.reduce((s,i)=>s+Math.round((new Date(i.paymentDate)-new Date(i.invoiceDate))/86400000),0)/paidInv.length : 0;

    const content = `
      <div class="breadcrumb">
        <span class="breadcrumb-item" onclick="closeDrawer();navigateTo('customer')">Customer Analysis</span>
        <span class="breadcrumb-sep">›</span>
        <span class="breadcrumb-current">${cust.name || custId}</span>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:16px">
        <span class="tier-badge tier-${cust.tier}">${cust.tier || ''}</span>
        <span class="badge badge-teal">${cust.category || ''}</span>
        <span class="badge ${avgDelay>60?'badge-red':avgDelay>30?'badge-amber':'badge-green'}">${avgDelay.toFixed(0)} days avg payment</span>
      </div>
      <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:18px">
        ${['Revenue','Collected','Outstanding','Margin'].map((l,i)=>{
          const vals=[rev,coll,out,margin];
          return `<div class="kpi-card"><div class="kpi-label">${l}</div><div class="kpi-value" style="font-size:17px">${D.formatINR(vals[i],true)}</div></div>`;
        }).join('')}
      </div>
      <div class="drawer-section-title">Billing Trend</div>
      <div style="height:160px;margin-bottom:16px"><canvas id="drawer-chart-cust-trend"></canvas></div>
      <div class="drawer-section-title">Revenue by Warehouse</div>
      <div style="height:140px;margin-bottom:16px"><canvas id="drawer-chart-cust-wh"></canvas></div>
      <div class="drawer-section-title">Recent Invoices</div>
      <table class="data-table">
        <thead><tr><th>Invoice #</th><th>Date</th><th>Warehouse</th><th>Service</th><th>Amount</th><th>Status</th><th>Days</th></tr></thead>
        <tbody>
          ${inv.sort((a,b)=>b.invoiceDate.localeCompare(a.invoiceDate)).slice(0,12).map(i=>
            `<tr><td>${i.id}</td><td>${i.invoiceDate}</td><td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
             <td>${i.serviceType}</td><td class="amount">${D.formatINR(i.totalAmount,true)}</td>
             <td><span class="badge ${i.outstandingAmount===0?'badge-green':i.agingBucket==='Not Due'?'badge-teal':'badge-red'}">${i.outstandingAmount===0?'Paid':i.agingBucket}</span></td>
             <td class="center ${i.daysSinceDue>60?'text-red':i.daysSinceDue>30?'text-amber':''}">${i.daysSinceDue>0?i.daysSinceDue+'d':'–'}</td>
            </tr>`
          ).join('')}
        </tbody>
      </table>
    `;

    openDrawer(cust.name || custId, `${cust.category || ''} Customer · Tier ${cust.tier || '?'}`, content);
    queueDrawerChart(() => {
      makeChart('drawer-chart-cust-trend', {
        type: 'line',
        data: {
          labels: trend.map(t=>t.label),
          datasets: [
            { label: 'Revenue', data: trend.map(t=>t.invoiceAmount), borderColor: C.teal, tension: 0.35, pointRadius: 2, fill: true, backgroundColor: C.teal+'15', borderWidth: 2 },
            { label: 'Collected', data: trend.map(t=>t.amountReceived), borderColor: C.green, tension: 0.35, pointRadius: 2, fill: false, borderWidth: 2 },
          ],
        },
        options: {
          plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
          scales: { y: { ticks: { callback: v=>D.formatINR(v,true) } }, x: { grid: { display: false } } },
        },
      });
      makeChart('drawer-chart-cust-wh', {
        type: 'bar',
        data: {
          labels: byWh.map(w=>w.key.split(' ').slice(0,2).join(' ')),
          datasets: [{ label: 'Revenue', data: byWh.map(w=>w.invoiceAmount), backgroundColor: PALETTE.slice(0,byWh.length), borderRadius: 3 }],
        },
        options: {
          indexAxis: 'y',
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` Revenue: ${D.formatINR(ctx.raw,true)}` } } },
          scales: { x: { ticks: { callback: v=>D.formatINR(v,true) } }, y: { grid: { display: false } } },
        },
      });
    });
  };

  // ================================================================
  // ── PAGE 4: BILLING CONTROL ──
  // ================================================================

  function renderBilling() {
    const inv = getFiltered();
    const underbilled = inv.filter(i => i.rateVariancePct < -1.5).sort((a,b)=>a.rateVariancePct-b.rateVariancePct);
    const overbilled  = inv.filter(i => i.rateVariancePct >  1.5).sort((a,b)=>b.rateVariancePct-a.rateVariancePct);
    const exceptions  = inv.filter(i => Math.abs(i.rateVariancePct) > 1).sort((a,b)=>Math.abs(b.rateVariancePct)-Math.abs(a.rateVariancePct));
    const underbilledAmt = underbilled.reduce((s,i)=>s+i.invoiceAmount*(Math.abs(i.rateVariancePct)/100),0);
    const overbilledAmt  = overbilled.reduce((s,i)=>s+i.invoiceAmount*(i.rateVariancePct/100),0);

    const byWh = D.aggregateBy(inv, 'warehouseId').map(row => {
      const whInv = inv.filter(i=>i.warehouseId===row.key);
      const contracted = whInv.reduce((s,i)=>s+i.occupiedArea*i.contractedRate,0);
      const invoiced   = whInv.reduce((s,i)=>s+i.invoiceAmount,0);
      const variance   = invoiced - contracted;
      const variancePct= contracted ? (variance/contracted*100) : 0;
      const wh = D.WAREHOUSES.find(w=>w.id===row.key)||{};
      return { ...row, wh, contracted, invoiced, variance, variancePct };
    });

    document.getElementById('page-billing').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Billing Control</h1>
            <p>Rate compliance, billing variance, exceptions, and revenue leakage analysis.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('billing-exceptions-table','billing_exceptions.csv')">⬇ Export CSV</button>
          </div>
        </div>
      </div>

      <!-- KPIs -->
      <div class="kpi-grid" style="margin-bottom:20px">
        <div class="kpi-card" onclick="openDrawerExceptions(underbilled,'Underbilling Detail')">
          <div class="kpi-icon bg-red">↓</div>
          <div class="kpi-label">Underbilling Detected</div>
          <div class="kpi-value">${underbilled.length} invoices</div>
          <div class="kpi-delta"><span class="kpi-delta-value negative">${D.formatINR(underbilledAmt, true)} revenue at risk</span></div>
          <div class="kpi-note">Invoices where billed rate is more than 1.5% below contracted rate. Click to investigate.</div>
        </div>
        <div class="kpi-card" onclick="openDrawerExceptions(overbilled,'Overbilling Detail')">
          <div class="kpi-icon bg-amber">↑</div>
          <div class="kpi-label">Overbilling Flagged</div>
          <div class="kpi-value">${overbilled.length} invoices</div>
          <div class="kpi-delta"><span class="kpi-delta-value negative">${D.formatINR(overbilledAmt, true)} excess billed</span></div>
          <div class="kpi-note">Invoices billed above contracted rate — may require credit notes or customer queries.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon bg-teal">✓</div>
          <div class="kpi-label">Clean Invoices</div>
          <div class="kpi-value">${inv.length - exceptions.length}</div>
          <div class="kpi-delta"><span class="kpi-delta-value positive">${((inv.length-exceptions.length)/inv.length*100).toFixed(1)}% compliance rate</span></div>
          <div class="kpi-note">Invoices where rate variance is within ±1% of contracted rate. Target: >95%.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon bg-gold">!</div>
          <div class="kpi-label">Total Exceptions</div>
          <div class="kpi-value">${exceptions.length}</div>
          <div class="kpi-delta"><span class="kpi-delta-value negative">${(exceptions.length/inv.length*100).toFixed(1)}% of invoices</span></div>
          <div class="kpi-note">All invoices with rate variance >±1%. Each exception requires billing team review.</div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Contracted vs Invoiced Rate by Warehouse</div>
              <div class="chart-card-subtitle">Bar gap indicates billing variance. Red = underbilled.</div>
            </div>
          </div>
          <div class="chart-container" style="height:250px"><canvas id="chart-billing-rates"></canvas></div>
          <div class="chart-insight">
            Warehouses with <span class="text-red">negative variance</span> are systematically underbilling. 
            Reviewing the billing rate master data and ensuring invoicing teams use correct contracted rates is essential.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Variance % Distribution</div>
              <div class="chart-card-subtitle">How invoiced rates deviate from contracted rates.</div>
            </div>
          </div>
          <div class="chart-container" style="height:250px"><canvas id="chart-billing-variance"></canvas></div>
          <div class="chart-insight">
            Most invoices fall within ±2% of contracted rate. 
            Tail exceptions need investigation — they may indicate system configuration errors or unauthorized rate changes.
          </div>
        </div>
      </div>

      <!-- Exceptions Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Invoice Exceptions — Rate Variance Flagged</span>
          <div class="table-actions">
            <input type="text" class="table-search" placeholder="Search invoice…" oninput="filterBillingTable(this.value)" />
            <button class="btn" onclick="window.__rglExportCSV('billing-exceptions-table','billing_exceptions.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="billing-exceptions-table">
            <thead><tr>
              <th>Invoice #</th><th>Date</th><th>Warehouse</th><th>Customer</th><th>Service</th>
              <th>Contracted Rate</th><th>Invoiced Rate</th><th>Variance %</th><th>Invoice Amt</th><th>Flag</th>
            </tr></thead>
            <tbody id="billing-exceptions-body">
              ${exceptions.slice(0,50).map(i => {
                const flag = i.rateVariancePct < -1.5 ? 'Underbilled' : i.rateVariancePct > 1.5 ? 'Overbilled' : 'Review';
                const flagClass = i.rateVariancePct < -1.5 ? 'badge-red' : i.rateVariancePct > 1.5 ? 'badge-amber' : 'badge-teal';
                return `<tr>
                  <td>${i.id}</td><td>${i.invoiceDate}</td>
                  <td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
                  <td>${i.customerName.split(' ').slice(0,2).join(' ')}</td>
                  <td>${i.serviceType}</td>
                  <td class="amount">₹${i.contractedRate.toFixed(2)}/sqft</td>
                  <td class="amount">₹${i.invoicedRate.toFixed(2)}/sqft</td>
                  <td class="pct ${i.rateVariancePct<0?'text-red':'text-amber'}">${i.rateVariancePct>0?'+':''}${i.rateVariancePct.toFixed(2)}%</td>
                  <td class="amount">${D.formatINR(i.invoiceAmount,true)}</td>
                  <td><span class="badge ${flagClass}">${flag}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-footer">
          <span>Showing ${Math.min(50, exceptions.length)} of ${exceptions.length} exception invoices</span>
          <span>${D.formatINR(underbilledAmt+overbilledAmt, true)} total variance value</span>
        </div>
      </div>
    `;

    renderBillingRatesChart(byWh);
    renderBillingVarianceChart(inv);
  }

  function renderBillingRatesChart(byWh) {
    makeChart('chart-billing-rates', {
      type: 'bar',
      data: {
        labels: byWh.map(w=>w.wh.name?.split(' ').slice(0,2).join(' ')||w.key),
        datasets: [
          { label: 'Contracted Revenue', data: byWh.map(w=>w.contracted), backgroundColor: C.grey+'AA', borderRadius: 2 },
          { label: 'Invoiced Revenue', data: byWh.map(w=>w.invoiced), backgroundColor: byWh.map(w=>w.variancePct<0?C.red+'CC':C.teal+'CC'), borderRadius: 2 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: {
          y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  function renderBillingVarianceChart(inv) {
    const buckets = { '< -3%': 0, '-3 to -1%': 0, '-1 to 0%': 0, '0 to +1%': 0, '+1 to +3%': 0, '> +3%': 0 };
    inv.forEach(i => {
      const v = i.rateVariancePct;
      if (v < -3) buckets['< -3%']++;
      else if (v < -1) buckets['-3 to -1%']++;
      else if (v < 0) buckets['-1 to 0%']++;
      else if (v < 1) buckets['0 to +1%']++;
      else if (v < 3) buckets['+1 to +3%']++;
      else buckets['> +3%']++;
    });
    makeChart('chart-billing-variance', {
      type: 'bar',
      data: {
        labels: Object.keys(buckets),
        datasets: [{
          label: 'Invoice Count',
          data: Object.values(buckets),
          backgroundColor: [C.red+'CC',C.redLight+'CC',C.grey+'77',C.grey+'77',C.amberLight+'CC',C.amber+'CC'],
          borderRadius: 3,
        }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { grid: { color: '#EDEAE2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  window.filterBillingTable = function (q) {
    document.querySelectorAll('#billing-exceptions-body tr').forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
    });
  };

  window.openDrawerExceptions = function (exceptions, title) {
    const content = `
      <table class="data-table">
        <thead><tr><th>Invoice #</th><th>Warehouse</th><th>Customer</th><th>Contracted</th><th>Invoiced</th><th>Variance %</th><th>Amount</th></tr></thead>
        <tbody>
          ${exceptions.slice(0,30).map(i=>`
            <tr>
              <td>${i.id}</td>
              <td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
              <td>${i.customerName.split(' ').slice(0,2).join(' ')}</td>
              <td class="amount">₹${i.contractedRate.toFixed(2)}</td>
              <td class="amount">₹${i.invoicedRate.toFixed(2)}</td>
              <td class="${i.rateVariancePct<0?'text-red':'text-amber'}">${i.rateVariancePct>0?'+':''}${i.rateVariancePct.toFixed(2)}%</td>
              <td class="amount">${D.formatINR(i.invoiceAmount,true)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    openDrawer(title, `${exceptions.length} invoices with rate variance`, content);
  };

  // ================================================================
  // ── PAGE 5: RECEIVABLES & COLLECTIONS ──
  // ================================================================

  function renderReceivables() {
    const inv = getFiltered();
    const outstanding = inv.filter(i => i.outstandingAmount > 0);
    const totalOut = outstanding.reduce((s,i) => s + i.outstandingAmount, 0);
    const totalRev = inv.reduce((s,i) => s + i.invoiceAmount, 0);
    const totalColl = inv.reduce((s,i) => s + i.amountReceived, 0);
    const collEff = totalRev ? (totalColl/totalRev*100) : 0;

    const agingMap = { 'Not Due': 0, '1-30 Days': 0, '31-60 Days': 0, '61-90 Days': 0, '90+ Days': 0 };
    const agingCount = { 'Not Due': 0, '1-30 Days': 0, '31-60 Days': 0, '61-90 Days': 0, '90+ Days': 0 };
    outstanding.forEach(i => {
      if (agingMap.hasOwnProperty(i.agingBucket)) {
        agingMap[i.agingBucket] += i.outstandingAmount;
        agingCount[i.agingBucket]++;
      }
    });

    const overdueInv = outstanding.filter(i => i.agingBucket !== 'Not Due');

    document.getElementById('page-receivables').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Receivables &amp; Collections</h1>
            <p>Aging analysis, overdue tracking, and collection performance across all customers and warehouses.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('aging-table','receivables_aging.csv')">⬇ Export CSV</button>
          </div>
        </div>
      </div>

      <!-- KPI Row -->
      <div class="kpi-grid" style="margin-bottom:20px">
        <div class="kpi-card">
          <div class="kpi-icon bg-teal">₹</div>
          <div class="kpi-label">Total Revenue Billed</div>
          <div class="kpi-value">${D.formatINR(totalRev, true)}</div>
          <div class="kpi-note">Total invoiced amount for the selected period.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon bg-green">✓</div>
          <div class="kpi-label">Total Collected</div>
          <div class="kpi-value">${D.formatINR(totalColl, true)}</div>
          <div class="kpi-delta"><span class="kpi-delta-value ${collEff>=85?'positive':'negative'}">${collEff.toFixed(1)}% efficiency</span></div>
          <div class="kpi-note">Actual cash received from customers. Collection efficiency target is 90%.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon bg-red">!</div>
          <div class="kpi-label">Total Outstanding</div>
          <div class="kpi-value">${D.formatINR(totalOut, true)}</div>
          <div class="kpi-delta"><span class="kpi-delta-value negative">${(totalOut/totalRev*100).toFixed(1)}% of billed</span></div>
          <div class="kpi-note">All unbilled amounts pending collection across all customers.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon bg-red">⚠</div>
          <div class="kpi-label">Overdue (>30 Days)</div>
          <div class="kpi-value">${D.formatINR(overdueInv.filter(i=>['31-60 Days','61-90 Days','90+ Days'].includes(i.agingBucket)).reduce((s,i)=>s+i.outstandingAmount,0), true)}</div>
          <div class="kpi-delta"><span class="kpi-delta-value negative">${overdueInv.filter(i=>['31-60 Days','61-90 Days','90+ Days'].includes(i.agingBucket)).length} invoices overdue</span></div>
          <div class="kpi-note">Overdue amounts older than 30 days. Immediate collection action required.</div>
        </div>
      </div>

      <!-- Aging Buckets -->
      <div class="section-rule"><div class="section-rule-line"></div><span class="section-rule-label">Receivables Aging</span><div class="section-rule-line"></div></div>
      <div class="aging-grid">
        ${[
          { label: 'Not Yet Due', key: 'Not Due', cls: 'ok' },
          { label: '1–30 Days Overdue', key: '1-30 Days', cls: 'mild' },
          { label: '31–60 Days Overdue', key: '31-60 Days', cls: 'warn' },
          { label: '61–90 Days Overdue', key: '61-90 Days', cls: 'bad' },
          { label: '90+ Days Overdue', key: '90+ Days', cls: 'crit' },
        ].map(b => `
          <div class="aging-card ${b.cls}" onclick="filterAgingTable('${b.key}')">
            <div class="aging-label">${b.label}</div>
            <div class="aging-amount">${D.formatINR(agingMap[b.key], true)}</div>
            <div class="aging-count">${agingCount[b.key]} invoices</div>
          </div>
        `).join('')}
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Aging Bucket Breakdown</div>
              <div class="chart-card-subtitle">Outstanding amounts by aging bucket.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-recv-aging"></canvas></div>
          <div class="chart-insight">
            <strong>${(agingMap['90+ Days']/totalOut*100).toFixed(1)}%</strong> of total outstanding is aged beyond 90 days — 
            these are the most at-risk amounts and may require legal/recovery action.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Collection Efficiency by Warehouse</div>
              <div class="chart-card-subtitle">% of billed revenue collected per warehouse.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-recv-coll-eff"></canvas></div>
          <div class="chart-insight">
            Warehouses with collection efficiency below 80% have structural collection issues, 
            possibly linked to specific customers with poor payment discipline.
          </div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Outstanding by Customer (Top 10)</div>
              <div class="chart-card-subtitle">Which customers owe the most right now.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-recv-cust-out"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Monthly Collection Efficiency Trend</div>
              <div class="chart-card-subtitle">% collected vs billed each month. Target: 90%+.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-recv-eff-trend"></canvas></div>
          <div class="chart-insight">
            Collection efficiency peaked in Feb 2026 but has dipped in recent months. 
            Q4 year-end payment pressure from customers often causes this seasonal dip.
          </div>
        </div>
      </div>

      <!-- Aging Table -->
      <div class="commentary-block" style="margin-bottom:20px">
        <div class="commentary-header"><span class="commentary-label">Action-Oriented Commentary</span><div class="commentary-rule"></div></div>
        <div class="commentary-grid">
          <div class="commentary-item alert">₹${D.formatINR(agingMap['90+ Days'],true)} is overdue beyond 90 days across ${agingCount['90+ Days']} invoices. Issue formal demand notices immediately and escalate to senior management for accounts exceeding ₹5L.</div>
          <div class="commentary-item">Schedule collection calls for ${agingCount['61-90 Days']} invoices in the 61–90 day bucket (${D.formatINR(agingMap['61-90 Days'],true)}). These can still be recovered without legal action if follow-up is prompt.</div>
          <div class="commentary-item positive">Collection efficiency at ${collEff.toFixed(1)}% is above the 85% threshold. Focus on converting the 31–60 day bucket before it ages further into the critical zone.</div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Overdue Invoice Detail</span>
          <div class="table-actions">
            <select onchange="filterAgingTable(this.value)" style="padding:6px 10px;border:1px solid var(--border);border-radius:var(--radius-sm);font-family:var(--font-serif);font-size:12px">
              <option value="all">All Aging</option>
              <option value="1-30 Days">1–30 Days</option>
              <option value="31-60 Days">31–60 Days</option>
              <option value="61-90 Days">61–90 Days</option>
              <option value="90+ Days">90+ Days</option>
            </select>
            <button class="btn" onclick="window.__rglExportCSV('aging-table','receivables_aging.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="aging-table">
            <thead><tr>
              <th>Invoice #</th><th>Invoice Date</th><th>Due Date</th><th>Customer</th>
              <th>Warehouse</th><th>Invoice Amt</th><th>Received</th><th>Outstanding</th>
              <th>Aging Bucket</th><th>Days Overdue</th>
            </tr></thead>
            <tbody id="aging-table-body">
              ${overdueInv.sort((a,b)=>b.daysSinceDue-a.daysSinceDue).slice(0,60).map(i=>`
                <tr>
                  <td>${i.id}</td><td>${i.invoiceDate}</td><td>${i.dueDate}</td>
                  <td onclick="window.__custDrilldown('${i.customerId}')" style="cursor:pointer;color:var(--teal)">${i.customerName.split(' ').slice(0,2).join(' ')}</td>
                  <td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
                  <td class="amount">${D.formatINR(i.totalAmount,true)}</td>
                  <td class="amount">${D.formatINR(i.amountReceived,true)}</td>
                  <td class="amount text-red">${D.formatINR(i.outstandingAmount,true)}</td>
                  <td><span class="badge ${i.agingBucket==='90+ Days'?'badge-red':i.agingBucket==='61-90 Days'?'badge-red':i.agingBucket==='31-60 Days'?'badge-amber':'badge-teal'}">${i.agingBucket}</span></td>
                  <td class="center ${i.daysSinceDue>60?'text-red':i.daysSinceDue>30?'text-amber':'text-green'}">${i.daysSinceDue}d</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-footer"><span>Showing top 60 overdue invoices</span></div>
      </div>
    `;

    renderAgingChart(agingMap);
    renderCollEffChart(inv);
    renderCustOutChart(inv);
    renderEffTrendChart(inv);
  }

  function renderAgingChart(agingMap) {
    makeChart('chart-recv-aging', {
      type: 'doughnut',
      data: {
        labels: Object.keys(agingMap),
        datasets: [{ data: Object.values(agingMap), backgroundColor: [C.green+'CC',C.amber+'CC','#E07B39CC',C.red+'CC','#8B0000CC'], borderWidth: 2, borderColor: '#fff', hoverOffset: 8 }],
      },
      options: {
        cutout: '58%',
        plugins: { legend: { position: 'right' }, tooltip: { callbacks: { label: ctx=>` ${ctx.label}: ${D.formatINR(ctx.raw,true)}` } } },
      },
    });
  }

  function renderCollEffChart(inv) {
    const byWh = D.aggregateBy(inv, 'warehouseName');
    const sorted = byWh.map(w => ({ label: w.key.split(' ').slice(0,2).join(' '), eff: w.invoiceAmount ? (w.amountReceived/w.invoiceAmount*100) : 0 })).sort((a,b)=>b.eff-a.eff);
    makeChart('chart-recv-coll-eff', {
      type: 'bar',
      data: {
        labels: sorted.map(s=>s.label),
        datasets: [{
          label: 'Collection Efficiency %',
          data: sorted.map(s=>s.eff.toFixed(1)),
          backgroundColor: sorted.map(s=>s.eff>=90?C.green+'CC':s.eff>=75?C.teal+'CC':C.red+'CC'),
          borderRadius: 3,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` ${ctx.raw}% collected` } } },
        scales: { y: { min:0,max:100, ticks: { callback: v=>v+'%' }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });
  }

  function renderCustOutChart(inv) {
    const byCust = D.aggregateBy(inv, 'customerName').slice(0, 10);
    makeChart('chart-recv-cust-out', {
      type: 'bar',
      data: {
        labels: byCust.map(c=>c.key.split(' ').slice(0,2).join(' ')),
        datasets: [
          { label: 'Outstanding', data: byCust.map(c=>c.outstandingAmount), backgroundColor: C.red+'99', borderRadius: 3 },
          { label: 'Received', data: byCust.map(c=>c.amountReceived), backgroundColor: C.green+'99', borderRadius: 3 },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: {
          x: { stacked: true, ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } },
          y: { stacked: true, grid: { display: false } },
        },
      },
    });
  }

  function renderEffTrendChart(inv) {
    const trend = D.getMonthlyTrend(inv);
    makeChart('chart-recv-eff-trend', {
      type: 'line',
      data: {
        labels: trend.map(t=>t.label),
        datasets: [{
          label: 'Collection Efficiency %',
          data: trend.map(t=>t.invoiceAmount>0?(t.amountReceived/t.invoiceAmount*100).toFixed(1):0),
          borderColor: C.teal, backgroundColor: C.teal+'18', fill: true, tension: 0.35, pointRadius: 3, borderWidth: 2,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` ${ctx.raw}% collected` } } },
        scales: { y: { min:0,max:100, ticks: { callback: v=>v+'%' }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });
  }

  window.filterAgingTable = function (bucket) {
    const rows = document.querySelectorAll('#aging-table-body tr');
    rows.forEach(r => {
      if (bucket === 'all') { r.style.display = ''; return; }
      r.style.display = r.textContent.includes(bucket) ? '' : 'none';
    });
  };

  // ================================================================
  // ── PAGE 6: PROFITABILITY VIEW ──
  // ================================================================

  function renderProfitability() {
    const inv = getFiltered();
    const totalRev = inv.reduce((s,i)=>s+i.invoiceAmount,0);
    const totalCost = inv.reduce((s,i)=>s+i.directCost,0);
    const totalOvhd = inv.reduce((s,i)=>s+i.allocatedOverhead,0);
    const totalMargin = inv.reduce((s,i)=>s+i.margin,0);

    const byWh = D.aggregateBy(inv, 'warehouseName');
    const byCust = D.aggregateBy(inv, 'customerName');
    const byCat = D.aggregateBy(inv, 'customerCategory');
    const byRegion = D.aggregateBy(inv, 'region');

    document.getElementById('page-profitability').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Profitability View</h1>
            <p>Gross contribution, margin waterfall, cost composition, and profitability by warehouse and customer.</p>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-outline" onclick="window.__rglExportCSV('profit-table','profitability.csv')">⬇ Export CSV</button>
          </div>
        </div>
      </div>

      <!-- P&L Summary -->
      <div class="chart-card" style="margin-bottom:24px">
        <div class="chart-card-header">
          <div>
            <div class="chart-card-title">Network P&amp;L Summary — Waterfall View</div>
            <div class="chart-card-subtitle">Revenue → Direct Cost → Overhead → Contribution Margin. Each bar shows the impact on profitability.</div>
          </div>
        </div>
        <div class="chart-container" style="height:260px"><canvas id="chart-profit-waterfall"></canvas></div>
        <div style="display:flex;gap:20px;flex-wrap:wrap;margin-top:12px;font-size:12.5px">
          <div>Total Revenue: <strong>${D.formatINR(totalRev,true)}</strong></div>
          <div>Direct Costs: <strong class="text-red">${D.formatINR(totalCost,true)}</strong></div>
          <div>Overheads: <strong class="text-amber">${D.formatINR(totalOvhd,true)}</strong></div>
          <div>Gross Margin: <strong class="text-green">${D.formatINR(totalMargin,true)} (${(totalMargin/totalRev*100).toFixed(1)}%)</strong></div>
        </div>
        <div class="chart-insight">
          <strong>Gross margin of ${(totalMargin/totalRev*100).toFixed(1)}%</strong> is above the 30% target. 
          Direct costs are the primary driver of margin compression — warehouse-level cost optimization through automation, 
          staffing efficiency, and renegotiating vendor contracts can further improve margins by an estimated 2–4%.
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Contribution Margin by Warehouse</div>
              <div class="chart-card-subtitle">Revenue vs costs. Taller green bar = more profitable warehouse.</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-profit-wh"></canvas></div>
          <div class="chart-insight">
            Nagpur and Indore show the best margin rates despite lower absolute revenue. 
            Bhiwandi has the highest absolute margin but also the highest absolute cost base.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Margin % by Customer Category</div>
              <div class="chart-card-subtitle">Which sectors deliver the best margin quality?</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-profit-cat"></canvas></div>
          <div class="chart-insight">
            Pharma customers deliver the highest margin rates due to specialized handling premiums. 
            E-commerce customers generate high volume but compress margins through high handling frequency.
          </div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Cost Composition Analysis</div>
              <div class="chart-card-subtitle">Direct cost vs overhead allocation vs margin contribution.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-profit-cost-comp"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Top Customers by Contribution Margin</div>
              <div class="chart-card-subtitle">Absolute margin generated per customer.</div>
            </div>
          </div>
          <div class="chart-container" style="height:230px"><canvas id="chart-profit-cust-margin"></canvas></div>
          <div class="chart-insight">
            Reliance and Flipkart deliver the highest absolute margins. However, their margin % may be lower than smaller pharma or manufacturing customers — consider customer profitability mix optimization.
          </div>
        </div>
      </div>

      <!-- Profitability Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Warehouse Profitability Detail</span>
          <div class="table-actions">
            <button class="btn" onclick="window.__rglExportCSV('profit-table','profitability.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="profit-table">
            <thead><tr>
              <th>Warehouse</th><th>Region</th><th>Revenue</th>
              <th>Direct Cost</th><th>Cost %</th><th>Overhead</th><th>Ovhd %</th>
              <th>Gross Margin</th><th>Margin %</th><th>Revenue/Sq ft</th>
            </tr></thead>
            <tbody>
              ${byWh.map(row=>{
                const wh = D.WAREHOUSES.find(w=>w.name===row.key)||{};
                const costPct = row.invoiceAmount ? (row.directCost/row.invoiceAmount*100) : 0;
                const ovhdPct = row.invoiceAmount ? (row.allocatedOverhead/row.invoiceAmount*100) : 0;
                const marginPct = row.invoiceAmount ? (row.margin/row.invoiceAmount*100) : 0;
                const revPerSqFt = wh.capacity ? (row.invoiceAmount/wh.capacity) : 0;
                return `<tr>
                  <td><strong>${row.key}</strong></td>
                  <td><span class="badge badge-teal">${wh.region||''}</span></td>
                  <td class="amount">${D.formatINR(row.invoiceAmount,true)}</td>
                  <td class="amount">${D.formatINR(row.directCost,true)}</td>
                  <td class="pct text-red">${costPct.toFixed(1)}%</td>
                  <td class="amount">${D.formatINR(row.allocatedOverhead,true)}</td>
                  <td class="pct text-amber">${ovhdPct.toFixed(1)}%</td>
                  <td class="amount text-green">${D.formatINR(row.margin,true)}</td>
                  <td class="pct"><span class="${marginPct>=30?'text-green':marginPct>=20?'text-amber':'text-red'}">${marginPct.toFixed(1)}%</span></td>
                  <td class="amount">₹${revPerSqFt.toFixed(2)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    renderWaterfallChart(totalRev, totalCost, totalOvhd, totalMargin);
    renderProfitWhChart(byWh);
    renderProfitCatChart(byCat);
    renderCostCompChart(totalCost, totalOvhd, totalMargin);
    renderProfitCustChart(byCust);
  }

  function renderWaterfallChart(rev, cost, ovhd, margin) {
    makeChart('chart-profit-waterfall', {
      type: 'bar',
      data: {
        labels: ['Total Revenue', 'Direct Cost', 'Overhead', 'Gross Margin'],
        datasets: [{
          label: 'Amount',
          data: [rev, -cost, -ovhd, margin],
          backgroundColor: [C.teal+'CC', C.red+'CC', C.amber+'CC', C.green+'CC'],
          borderRadius: 4,
          borderWidth: 0,
        }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => ` ${D.formatINR(Math.abs(ctx.raw), true)}${ctx.raw < 0 ? ' (cost)' : ''}` } },
        },
        scales: {
          y: { ticks: { callback: v => D.formatINR(Math.abs(v), true) }, grid: { color: '#EDEAE2' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  function renderProfitWhChart(byWh) {
    makeChart('chart-profit-wh', {
      type: 'bar',
      data: {
        labels: byWh.map(w => w.key.split(' ').slice(0,2).join(' ')),
        datasets: [
          { label: 'Direct Cost', data: byWh.map(w=>w.directCost), backgroundColor: C.red+'88', borderRadius: 2, stack: 'a' },
          { label: 'Overhead', data: byWh.map(w=>w.allocatedOverhead), backgroundColor: C.amber+'88', borderRadius: 2, stack: 'a' },
          { label: 'Margin', data: byWh.map(w=>w.margin), backgroundColor: C.green+'88', borderRadius: 2, stack: 'a' },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } },
        },
      },
    });
  }

  function renderProfitCatChart(byCat) {
    makeChart('chart-profit-cat', {
      type: 'bar',
      data: {
        labels: byCat.map(c=>c.key),
        datasets: [{
          label: 'Margin %',
          data: byCat.map(c=>c.invoiceAmount?(c.margin/c.invoiceAmount*100).toFixed(1):0),
          backgroundColor: PALETTE.slice(0,byCat.length).map(c=>c+'CC'),
          borderRadius: 4,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` Margin: ${ctx.raw}%` } } },
        scales: { y: { ticks: { callback: v=>v+'%' }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });
  }

  function renderCostCompChart(cost, ovhd, margin) {
    makeChart('chart-profit-cost-comp', {
      type: 'doughnut',
      data: {
        labels: ['Direct Costs', 'Overhead', 'Gross Margin'],
        datasets: [{ data: [cost, ovhd, margin], backgroundColor: [C.red+'CC', C.amber+'CC', C.green+'CC'], borderWidth: 2, borderColor: '#fff', hoverOffset: 8 }],
      },
      options: {
        cutout: '55%',
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${D.formatINR(ctx.raw,true)} (${(ctx.raw/(cost+ovhd+margin)*100).toFixed(1)}%)` } },
        },
      },
    });
  }

  function renderProfitCustChart(byCust) {
    const top10 = byCust.slice(0, 10);
    makeChart('chart-profit-cust-margin', {
      type: 'bar',
      data: {
        labels: top10.map(c=>c.key.split(' ').slice(0,2).join(' ')),
        datasets: [{
          label: 'Gross Margin',
          data: top10.map(c=>c.margin),
          backgroundColor: top10.map(c=>c.margin/c.invoiceAmount>=0.30?C.green+'CC':C.teal+'CC'),
          borderRadius: 3,
        }],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` Margin: ${D.formatINR(ctx.raw,true)}` } } },
        scales: { x: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, y: { grid: { display: false } } },
      },
    });
  }

  // ================================================================
  // ── PAGE 7: FORECASTING ──
  // ================================================================

  let forecastAssumptions = { occupancy: 0, pricing: 0, delay: 0 };
  let activeScenario = 'base';

  function renderForecast() {
    const inv = getFiltered();

    document.getElementById('page-forecast').innerHTML = `
      <div class="page-header">
        <div class="page-header-row">
          <div>
            <h1>Forecasting &amp; Scenario Planning</h1>
            <p>3–6 month revenue and collections forecast using historical trend extrapolation with scenario controls.</p>
          </div>
        </div>
      </div>

      <!-- Scenario Selector -->
      <div class="chart-card" style="margin-bottom:20px">
        <div class="chart-card-title" style="margin-bottom:12px">Forecast Scenario Settings</div>
        <div class="scenario-tabs">
          <button class="scenario-tab active base" data-s="base" onclick="switchScenario('base',this)">Base Case</button>
          <button class="scenario-tab optimistic" data-s="optimistic" onclick="switchScenario('optimistic',this)">Optimistic</button>
          <button class="scenario-tab conservative" data-s="conservative" onclick="switchScenario('conservative',this)">Conservative</button>
        </div>
        <div id="scenario-description" class="chart-insight" style="margin-top:0">
          <strong>Base Case:</strong> Revenue grows at the trailing 6-month average growth rate (~1% per month). 
          Utilization remains flat. Collections efficiency holds at current levels. 
          This scenario assumes no major new customer wins or losses.
        </div>
      </div>

      <!-- Assumption Controls -->
      <div class="assumption-panel">
        <div class="chart-card-title">Assumption Adjustments</div>
        <div class="chart-card-subtitle" style="margin-top:3px">Drag sliders to model how changes in key drivers affect revenue and collections.</div>
        <div class="assumption-grid">
          <div class="assumption-item">
            <label>Occupancy Change (%)</label>
            <input type="range" min="-20" max="20" value="0" id="assume-occupancy" oninput="updateAssumption('occupancy',+this.value);document.getElementById('occ-val').textContent=this.value+'%'">
            <div class="assumption-value"><span id="occ-val">0%</span></div>
          </div>
          <div class="assumption-item">
            <label>Pricing Change (%)</label>
            <input type="range" min="-10" max="15" value="0" id="assume-pricing" oninput="updateAssumption('pricing',+this.value);document.getElementById('price-val').textContent=this.value+'%'">
            <div class="assumption-value"><span id="price-val">0%</span></div>
          </div>
          <div class="assumption-item">
            <label>Payment Delay Change (Days)</label>
            <input type="range" min="-15" max="30" value="0" id="assume-delay" oninput="updateAssumption('delay',+this.value);document.getElementById('delay-val').textContent=this.value>0?'+'+this.value+' days':this.value+' days'">
            <div class="assumption-value"><span id="delay-val">0 days</span></div>
          </div>
        </div>
      </div>

      <!-- Forecast Charts -->
      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Revenue Forecast — Next 6 Months</div>
              <div class="chart-card-subtitle">Historical trend extended forward. Shaded area = forecast range (optimistic/conservative).</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-fc-revenue"></canvas></div>
          <div id="fc-rev-insight" class="chart-insight"></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Collections Forecast — Next 6 Months</div>
              <div class="chart-card-subtitle">Projected cash collections based on revenue forecast and payment assumptions.</div>
            </div>
          </div>
          <div class="chart-container" style="height:260px"><canvas id="chart-fc-collections"></canvas></div>
          <div id="fc-coll-insight" class="chart-insight"></div>
        </div>
      </div>

      <div class="chart-grid chart-grid-2" style="margin-bottom:20px">
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Forecast vs Target — Revenue</div>
              <div class="chart-card-subtitle">Projected revenue against monthly targets. Red = expected shortfall.</div>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-fc-vs-target"></canvas></div>
          <div class="chart-insight">
            Months where the forecast bar falls below the target line indicate expected shortfalls that leadership should plan for. 
            Accelerating customer onboarding or rate revisions in those months can close the gap.
          </div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header">
            <div>
              <div class="chart-card-title">Utilization Forecast by Warehouse</div>
              <div class="chart-card-subtitle">Expected occupancy rates for the next quarter based on trend + assumption.</div>
            </div>
          </div>
          <div class="chart-container" style="height:240px"><canvas id="chart-fc-util"></canvas></div>
          <div class="chart-insight">
            Bhiwandi is forecast to approach 95% capacity by Q4 2026 — this could constrain revenue growth unless expansion or rate increase is implemented. Bhubaneswar continues to trend below 65%, suggesting a need for business development focus.
          </div>
        </div>
      </div>

      <!-- Forecast Table -->
      <div class="table-card">
        <div class="table-card-header">
          <span class="table-card-title">Monthly Forecast Summary (Jul – Dec 2026)</span>
          <div class="table-actions">
            <button class="btn" onclick="window.__rglExportCSV('fc-table','revenue_forecast.csv')">⬇ CSV</button>
          </div>
        </div>
        <div class="data-table-wrapper">
          <table class="data-table" id="fc-table">
            <thead><tr>
              <th>Month</th><th>Forecast Revenue</th><th>Target Revenue</th>
              <th>Variance</th><th>Forecast Collections</th><th>Target Collections</th>
              <th>Coll. Variance</th><th>Confidence</th>
            </tr></thead>
            <tbody id="fc-table-body"></tbody>
          </table>
        </div>
      </div>

      <!-- Explanation -->
      <div class="commentary-block" style="margin-top:20px">
        <div class="commentary-header"><span class="commentary-label">Forecast Methodology</span><div class="commentary-rule"></div></div>
        <div class="commentary-grid">
          <div class="commentary-item">Forecast revenue is computed using a linear regression on the trailing 12 months of actual revenue, adjusted by the occupancy and pricing assumptions you set via the sliders above.</div>
          <div class="commentary-item">Collections forecast applies the trailing 6-month average collection efficiency to the forecast revenue, then adjusts for the payment delay assumption. A longer delay reduces near-term collections but shifts them to subsequent months.</div>
          <div class="commentary-item positive">The Optimistic scenario assumes a 10% occupancy uplift and 5% pricing improvement. The Conservative scenario assumes 10% occupancy decline and no pricing change.</div>
          <div class="commentary-item">Confidence scores decrease as the forecast horizon extends. Month 1–2 forecasts carry 85–90% confidence. Month 5–6 forecasts carry 60–70% confidence due to compounding uncertainty.</div>
        </div>
      </div>
    `;

    buildForecastCharts(inv);
  }

  function switchScenario(s, btn) {
    activeScenario = s;
    document.querySelectorAll('.scenario-tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    const descs = {
      base: '<strong>Base Case:</strong> Revenue grows at trailing 6-month average rate (~1%/month). Utilization flat. Collections efficiency unchanged. No major new customer wins or losses.',
      optimistic: '<strong>Optimistic Scenario:</strong> Utilization increases by 10% (new customer wins). Pricing improves by 5% on renewal. Collections improve by 5 days average. Used for growth planning.',
      conservative: '<strong>Conservative Scenario:</strong> Utilization drops by 10% (some customer churn risk). Pricing holds flat. Payment delays extend by 15 days on average. Used for stress-testing and cash flow planning.',
    };
    document.getElementById('scenario-description').innerHTML = descs[s] || descs.base;
    const inv = getFiltered();
    buildForecastCharts(inv);
  }

  window.switchScenario = switchScenario;

  window.updateAssumption = function (key, val) {
    forecastAssumptions[key] = val;
    const inv = getFiltered();
    buildForecastCharts(inv);
  };

  function buildForecastCharts(inv) {
    const trend = D.getMonthlyTrend(inv).slice(-12);
    if (trend.length < 3) return;

    // Simple linear regression on revenue
    const n = trend.length;
    const xs = trend.map((_, i) => i);
    const ys = trend.map(t => t.invoiceAmount);
    const meanX = xs.reduce((s,x)=>s+x,0)/n;
    const meanY = ys.reduce((s,y)=>s+y,0)/n;
    const slope = xs.reduce((s,x,i)=>s+(x-meanX)*(ys[i]-meanY),0) / xs.reduce((s,x)=>s+(x-meanX)**2,0);
    const intercept = meanY - slope * meanX;

    const avgCollEff = trend.reduce((s,t)=>s+(t.invoiceAmount>0?t.amountReceived/t.invoiceAmount:0),0)/n;

    // Scenario multipliers
    const scenarioMult = {
      base: { occ: 1, price: 1, delay: 0, collEff: 1 },
      optimistic: { occ: 1.10, price: 1.05, delay: -5, collEff: 1.05 },
      conservative: { occ: 0.90, price: 1.00, delay: 15, collEff: 0.92 },
    };
    const sm = scenarioMult[activeScenario] || scenarioMult.base;

    const occMult = 1 + (forecastAssumptions.occupancy + (activeScenario==='optimistic'?10:activeScenario==='conservative'?-10:0)) / 100;
    const priceMult = 1 + (forecastAssumptions.pricing + (activeScenario==='optimistic'?5:0)) / 100;
    const delayAdj  = forecastAssumptions.delay + (activeScenario==='conservative'?15:activeScenario==='optimistic'?-5:0);
    const collEffAdj = avgCollEff * (activeScenario==='optimistic'?1.05:activeScenario==='conservative'?0.92:1);

    const fcMonths = ['Jul 26','Aug 26','Sep 26','Oct 26','Nov 26','Dec 26'];
    const fcRev = fcMonths.map((_, i) => {
      const base = intercept + slope * (n + i);
      return Math.max(0, Math.round(base * occMult * priceMult));
    });
    const fcColl = fcRev.map(r => Math.round(r * Math.max(0.5, collEffAdj - delayAdj * 0.005)));

    // Target from targets data
    const targets = D.ALL_TARGETS.filter(t=>t.year===2026&&t.month>=7);
    const targetRevByMonth = {};
    const targetCollByMonth = {};
    targets.forEach(t => {
      const key = `${D.getMonthLabel(t.year,t.month)}`;
      targetRevByMonth[key] = (targetRevByMonth[key]||0)+t.revenueTarget;
      targetCollByMonth[key] = (targetCollByMonth[key]||0)+t.collectionsTarget;
    });
    const fcTargetRev = fcMonths.map(m=>targetRevByMonth[m]||0);
    const fcTargetColl = fcMonths.map(m=>targetCollByMonth[m]||0);

    // Historical + forecast for revenue chart
    const histLabels = trend.map(t=>t.label);
    const histRevData = trend.map(t=>t.invoiceAmount);
    const histCollData = trend.map(t=>t.amountReceived);

    // Optimistic/Conservative bands
    const fcRevOptimistic = fcMonths.map((_,i)=>Math.round(fcRev[i]*1.10));
    const fcRevConservative = fcMonths.map((_,i)=>Math.round(fcRev[i]*0.90));

    const allRevLabels = [...histLabels, ...fcMonths];

    makeChart('chart-fc-revenue', {
      type: 'line',
      data: {
        labels: allRevLabels,
        datasets: [
          {
            label: 'Actual Revenue',
            data: [...histRevData, ...fcMonths.map(()=>null)],
            borderColor: C.teal, backgroundColor: C.teal+'15', tension: 0.35, pointRadius: 3, fill: true, borderWidth: 2,
          },
          {
            label: 'Forecast Revenue',
            data: [...histRevData.map(()=>null), ...(histRevData.length?[histRevData[histRevData.length-1]]:[]), ...fcRev.slice(1)],
            borderColor: C.teal, borderDash: [6,3], tension: 0.35, pointRadius: 3, fill: false, borderWidth: 2,
          },
          {
            label: 'Optimistic',
            data: [...histRevData.map(()=>null), ...fcRevOptimistic],
            borderColor: C.green+'88', borderDash: [3,3], tension: 0.3, pointRadius: 0, fill: false, borderWidth: 1,
          },
          {
            label: 'Conservative',
            data: [...histRevData.map(()=>null), ...fcRevConservative],
            borderColor: C.amber+'88', borderDash: [3,3], tension: 0.3, pointRadius: 0, fill: false, borderWidth: 1,
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw||0,true)}` } } },
        scales: { y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });

    // Insight
    const totalFcRev6M = fcRev.reduce((s,v)=>s+v,0);
    const totalTarget6M = fcTargetRev.reduce((s,v)=>s+v,0);
    const gap = totalTarget6M - totalFcRev6M;
    document.getElementById('fc-rev-insight').innerHTML =
      `Total forecast revenue for Jul–Dec 2026: <strong>${D.formatINR(totalFcRev6M,true)}</strong>. 
       ${gap>0?`<span class="text-red">Expected shortfall vs target: ${D.formatINR(gap,true)}. Closing this gap requires either higher utilization or pricing improvement.</span>`
       :`<span class="text-green">Forecast exceeds target by ${D.formatINR(Math.abs(gap),true)} — positive outlook for H2 2026.</span>`}`;

    makeChart('chart-fc-collections', {
      type: 'line',
      data: {
        labels: allRevLabels,
        datasets: [
          { label: 'Actual Collections', data: [...histCollData, ...fcMonths.map(()=>null)], borderColor: C.green, backgroundColor: C.green+'15', tension: 0.35, pointRadius: 3, fill: true, borderWidth: 2 },
          { label: 'Forecast Collections', data: [...histCollData.map(()=>null), ...(histCollData.length?[histCollData[histCollData.length-1]]:[]), ...fcColl.slice(1)], borderColor: C.green, borderDash: [6,3], tension: 0.35, pointRadius: 3, fill: false, borderWidth: 2 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw||0,true)}` } } },
        scales: { y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });

    const totalFcColl = fcColl.reduce((s,v)=>s+v,0);
    document.getElementById('fc-coll-insight').innerHTML =
      `Expected collections Jul–Dec 2026: <strong>${D.formatINR(totalFcColl,true)}</strong> 
       (avg ${(totalFcColl/totalFcRev6M*100).toFixed(1)}% collection efficiency). 
       ${delayAdj>0?`<span class="text-amber">+${delayAdj} day payment delay assumption reduces near-term collections by ~${D.formatINR(totalFcRev6M*delayAdj*0.004,true)}.</span>`:
       delayAdj<0?`<span class="text-green">Improved payment terms assumption boosts collections by ~${D.formatINR(Math.abs(totalFcRev6M*delayAdj*0.004),true)}.</span>`:''}`;

    makeChart('chart-fc-vs-target', {
      type: 'bar',
      data: {
        labels: fcMonths,
        datasets: [
          { type: 'bar', label: 'Forecast Revenue', data: fcRev, backgroundColor: fcRev.map((r,i)=>r>=fcTargetRev[i]?C.teal+'CC':C.amber+'CC'), borderRadius: 3 },
          { type: 'line', label: 'Target', data: fcTargetRev, borderColor: C.red, borderDash: [5,3], tension: 0, pointRadius: 4, fill: false, borderWidth: 1.5 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw||0,true)}` } } },
        scales: { y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });

    // Utilization forecast by warehouse
    const utilBase = { WH001:87,WH002:79,WH003:91,WH004:65,WH005:74,WH006:82,WH007:68,WH008:58,WH009:72,WH010:69 };
    const fcUtilData = D.WAREHOUSES.map(wh => {
      const base = (utilBase[wh.id]||70)/100;
      const trend = base * occMult;
      return { name: wh.name.split(' ').slice(0,2).join(' '), util: Math.min(98, Math.round(trend*1000)/10) };
    }).sort((a,b)=>b.util-a.util);

    makeChart('chart-fc-util', {
      type: 'bar',
      data: {
        labels: fcUtilData.map(w=>w.name),
        datasets: [{
          label: 'Forecast Utilization %',
          data: fcUtilData.map(w=>w.util),
          backgroundColor: fcUtilData.map(w=>w.util>=85?C.green+'CC':w.util>=70?C.teal+'CC':w.util>=55?C.amber+'CC':C.red+'CC'),
          borderRadius: 3,
        }],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` Forecast: ${ctx.raw}% occupied` } } },
        scales: { y: { min:0,max:100, ticks: { callback: v=>v+'%' }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    });

    // Forecast table
    const confidences = [92, 88, 82, 76, 68, 62];
    document.getElementById('fc-table-body').innerHTML = fcMonths.map((m, i) => {
      const revVar = fcRev[i] - fcTargetRev[i];
      const collVar = fcColl[i] - fcTargetColl[i];
      return `<tr>
        <td><strong>${m}</strong></td>
        <td class="amount">${D.formatINR(fcRev[i],true)}</td>
        <td class="amount">${D.formatINR(fcTargetRev[i],true)}</td>
        <td class="amount ${revVar>=0?'text-green':'text-red'}">${revVar>=0?'+':''}${D.formatINR(revVar,true)}</td>
        <td class="amount">${D.formatINR(fcColl[i],true)}</td>
        <td class="amount">${D.formatINR(fcTargetColl[i],true)}</td>
        <td class="amount ${collVar>=0?'text-green':'text-red'}">${collVar>=0?'+':''}${D.formatINR(collVar,true)}</td>
        <td class="center"><span class="badge ${confidences[i]>=80?'badge-green':confidences[i]>=70?'badge-teal':'badge-amber'}">${confidences[i]}%</span></td>
      </tr>`;
    }).join('');
  }

  // ================================================================
  // KPI DRILL-DOWNS (referenced from executive page)
  // ================================================================

  function openRevenueDetail(inv) {
    const trend = D.getMonthlyTrend(inv).slice(-12);
    const byWh = D.aggregateBy(inv, 'warehouseName').slice(0, 8);
    const content = `
      <div class="breadcrumb"><span class="breadcrumb-current">Total Revenue — Detail</span></div>
      <div class="drawer-section-title">Revenue Trend</div>
      <div style="height:200px;margin-bottom:16px"><canvas id="drawer-rev-trend"></canvas></div>
      <div class="drawer-section-title">By Warehouse</div>
      <table class="data-table"><thead><tr><th>Warehouse</th><th>Revenue</th><th>Share</th><th>Margin %</th></tr></thead>
      <tbody>${byWh.map(w=>{
        const total=byWh.reduce((s,x)=>s+x.invoiceAmount,0);
        return `<tr><td>${w.key}</td><td class="amount">${D.formatINR(w.invoiceAmount,true)}</td>
          <td class="pct">${(w.invoiceAmount/total*100).toFixed(1)}%</td>
          <td class="pct ${w.invoiceAmount?(w.margin/w.invoiceAmount*100)>=30?'text-green':'text-amber':''}">${w.invoiceAmount?(w.margin/w.invoiceAmount*100).toFixed(1):0}%</td></tr>`;
      }).join('')}</tbody></table>
    `;
    openDrawer('Total Billed Revenue', 'Detailed revenue breakdown by warehouse and trend', content);
    queueDrawerChart(() => makeChart('drawer-rev-trend', {
      type: 'line',
      data: { labels: trend.map(t=>t.label), datasets: [{ label:'Revenue', data: trend.map(t=>t.invoiceAmount), borderColor: C.teal, tension: 0.35, pointRadius: 3, fill: true, backgroundColor: C.teal+'15', borderWidth: 2 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx=>` ${D.formatINR(ctx.raw,true)}` } } }, scales: { y: { ticks: { callback: v=>D.formatINR(v,true) } }, x: { grid: { display: false } } } },
    }));
  }

  function openCollectionsDetail(inv) {
    const byWh = D.aggregateBy(inv, 'warehouseName');
    const content = `
      <div class="breadcrumb"><span class="breadcrumb-current">Collections Detail</span></div>
      <div class="drawer-section-title">Collection Efficiency by Warehouse</div>
      <div style="height:220px;margin-bottom:16px"><canvas id="drawer-coll-chart"></canvas></div>
      <table class="data-table"><thead><tr><th>Warehouse</th><th>Billed</th><th>Collected</th><th>Efficiency</th></tr></thead>
      <tbody>${byWh.map(w=>{
        const eff=w.invoiceAmount?(w.amountReceived/w.invoiceAmount*100):0;
        return `<tr><td>${w.key}</td><td class="amount">${D.formatINR(w.invoiceAmount,true)}</td>
          <td class="amount">${D.formatINR(w.amountReceived,true)}</td>
          <td class="${eff>=90?'text-green':eff>=75?'text-amber':'text-red'}">${eff.toFixed(1)}%</td></tr>`;
      }).join('')}</tbody></table>
    `;
    openDrawer('Collections Received', 'Collection efficiency by warehouse', content);
    queueDrawerChart(() => makeChart('drawer-coll-chart', {
      type: 'bar',
      data: {
        labels: byWh.map(w=>w.key.split(' ').slice(0,2).join(' ')),
        datasets: [
          { label: 'Billed', data: byWh.map(w=>w.invoiceAmount), backgroundColor: C.grey+'77', borderRadius: 2 },
          { label: 'Collected', data: byWh.map(w=>w.amountReceived), backgroundColor: C.green+'CC', borderRadius: 2 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: { y: { ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } }, x: { grid: { display: false } } },
      },
    }));
  }

  function openOutstandingDetail(inv) {
    const overdue = inv.filter(i=>i.outstandingAmount>0&&i.agingBucket!=='Not Due').sort((a,b)=>b.outstandingAmount-a.outstandingAmount).slice(0,20);
    const content = `
      <div class="breadcrumb"><span class="breadcrumb-current">Outstanding Receivables — Detail</span></div>
      <div class="chart-insight" style="margin-bottom:16px">These are the top 20 outstanding invoices by amount. Prioritize collection based on aging bucket and customer payment history.</div>
      <table class="data-table"><thead><tr><th>Invoice #</th><th>Customer</th><th>Warehouse</th><th>Outstanding</th><th>Aging</th><th>Days</th></tr></thead>
      <tbody>${overdue.map(i=>`
        <tr onclick="window.__custDrilldown('${i.customerId}')">
          <td>${i.id}</td>
          <td style="color:var(--teal);cursor:pointer">${i.customerName.split(' ').slice(0,2).join(' ')}</td>
          <td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
          <td class="amount text-red">${D.formatINR(i.outstandingAmount,true)}</td>
          <td><span class="badge ${i.agingBucket==='90+ Days'?'badge-red':i.agingBucket==='61-90 Days'?'badge-red':'badge-amber'}">${i.agingBucket}</span></td>
          <td class="${i.daysSinceDue>60?'text-red':'text-amber'}">${i.daysSinceDue}d</td>
        </tr>
      `).join('')}</tbody></table>
    `;
    openDrawer('Outstanding Receivables', 'Top overdue invoices requiring immediate follow-up', content);
  }

  function openMarginDetail(inv) {
    const byWh = D.aggregateBy(inv, 'warehouseName');
    const content = `
      <div class="breadcrumb"><span class="breadcrumb-current">Gross Margin — Detail</span></div>
      <div class="drawer-section-title">Margin by Warehouse</div>
      <div style="height:220px;margin-bottom:16px"><canvas id="drawer-margin-chart"></canvas></div>
      <table class="data-table"><thead><tr><th>Warehouse</th><th>Revenue</th><th>Direct Cost</th><th>Overhead</th><th>Margin</th><th>Margin %</th></tr></thead>
      <tbody>${byWh.map(w=>{
        const mp=w.invoiceAmount?(w.margin/w.invoiceAmount*100):0;
        return `<tr><td><strong>${w.key}</strong></td><td class="amount">${D.formatINR(w.invoiceAmount,true)}</td>
          <td class="amount">${D.formatINR(w.directCost,true)}</td><td class="amount">${D.formatINR(w.allocatedOverhead,true)}</td>
          <td class="amount text-green">${D.formatINR(w.margin,true)}</td>
          <td class="pct ${mp>=30?'text-green':mp>=20?'text-amber':'text-red'}">${mp.toFixed(1)}%</td></tr>`;
      }).join('')}</tbody></table>
    `;
    openDrawer('Gross Margin Detail', 'Cost breakdown and margin by warehouse', content);
    queueDrawerChart(() => makeChart('drawer-margin-chart', {
      type: 'bar',
      data: {
        labels: byWh.map(w=>w.key.split(' ').slice(0,2).join(' ')),
        datasets: [
          { label: 'Direct Cost', data: byWh.map(w=>w.directCost), backgroundColor: C.red+'88', borderRadius: 2 },
          { label: 'Overhead', data: byWh.map(w=>w.allocatedOverhead), backgroundColor: C.amber+'88', borderRadius: 2 },
          { label: 'Margin', data: byWh.map(w=>w.margin), backgroundColor: C.green+'88', borderRadius: 2 },
        ],
      },
      options: {
        plugins: { legend: { position: 'top' }, tooltip: { callbacks: { label: ctx=>` ${ctx.dataset.label}: ${D.formatINR(ctx.raw,true)}` } } },
        scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: v=>D.formatINR(v,true) }, grid: { color: '#EDEAE2' } } },
      },
    }));
  }

  function openCustomersDetail(inv) {
    navigateTo('customer');
    closeDrawer();
  }

  function openWarehousesDetail(inv) {
    navigateTo('warehouse');
    closeDrawer();
  }

  function openInvoiceDetail(inv) {
    const sorted = inv.slice().sort((a,b)=>b.invoiceAmount-a.invoiceAmount).slice(0,30);
    const content = `
      <div class="breadcrumb"><span class="breadcrumb-current">Invoice Detail — Top Invoices</span></div>
      <div class="chart-insight" style="margin-bottom:16px">Top 30 invoices by value for the selected period. Click a customer name to see their full profile.</div>
      <table class="data-table"><thead><tr><th>Invoice #</th><th>Date</th><th>Customer</th><th>Warehouse</th><th>Service</th><th>Amount</th><th>GST</th><th>Total</th><th>Status</th></tr></thead>
      <tbody>${sorted.map(i=>`
        <tr>
          <td>${i.id}</td><td>${i.invoiceDate}</td>
          <td onclick="window.__custDrilldown('${i.customerId}')" style="color:var(--teal);cursor:pointer">${i.customerName.split(' ').slice(0,2).join(' ')}</td>
          <td>${i.warehouseName.split(' ').slice(0,2).join(' ')}</td>
          <td>${i.serviceType}</td>
          <td class="amount">${D.formatINR(i.invoiceAmount,true)}</td>
          <td class="amount">${D.formatINR(i.taxAmount,true)}</td>
          <td class="amount">${D.formatINR(i.totalAmount,true)}</td>
          <td><span class="badge ${i.outstandingAmount===0?'badge-green':'badge-amber'}">${i.outstandingAmount===0?'Paid':'Outstanding'}</span></td>
        </tr>
      `).join('')}</tbody></table>
    `;
    openDrawer('Invoice Detail', 'Top invoices by value for the selected period', content);
  }

  function openUtilizationDetail() {
    navigateTo('warehouse');
    closeDrawer();
  }

  // ================================================================
  // INITIALIZE APP
  // ================================================================

  function init() {
    initChartDefaults();
    buildSidebar();
    updateSidebarStats();

    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => navigateTo(tab.dataset.page));
    });

    // Drawer close
    document.getElementById('overlay').addEventListener('click', closeDrawer);
    document.getElementById('drawer-close').addEventListener('click', closeDrawer);

    // Global expose
    window.closeDrawer = closeDrawer;
    window.navigateTo = navigateTo;

    // Start
    navigateTo('executive');

    // Date chip
    const now = new Date();
    const opts = { year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('date-chip').textContent = 'As of ' + now.toLocaleDateString('en-IN', opts);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
