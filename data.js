// ============================================================
// RGL WAREHOUSING FINANCIAL MIS — SAMPLE DATA
// ============================================================

const WAREHOUSES = [
  { id: 'WH001', name: 'Bhiwandi Mega Hub',    city: 'Bhiwandi',    state: 'Maharashtra', region: 'West',    capacity: 120000, lat: 19.30, lng: 73.06 },
  { id: 'WH002', name: 'Pune Industrial Park', city: 'Pune',        state: 'Maharashtra', region: 'West',    capacity: 85000,  lat: 18.52, lng: 73.85 },
  { id: 'WH003', name: 'Delhi NCR Logistics',  city: 'Gurugram',    state: 'Haryana',     region: 'North',   capacity: 95000,  lat: 28.46, lng: 77.03 },
  { id: 'WH004', name: 'Ludhiana Cold Chain',  city: 'Ludhiana',    state: 'Punjab',      region: 'North',   capacity: 60000,  lat: 30.90, lng: 75.85 },
  { id: 'WH005', name: 'Chennai Port Hub',     city: 'Chennai',     state: 'Tamil Nadu',  region: 'South',   capacity: 78000,  lat: 13.08, lng: 80.27 },
  { id: 'WH006', name: 'Bengaluru Tech Park',  city: 'Bengaluru',   state: 'Karnataka',   region: 'South',   capacity: 68000,  lat: 12.97, lng: 77.59 },
  { id: 'WH007', name: 'Kolkata Gateway',      city: 'Kolkata',     state: 'West Bengal', region: 'East',    capacity: 72000,  lat: 22.57, lng: 88.36 },
  { id: 'WH008', name: 'Bhubaneswar East Hub', city: 'Bhubaneswar', state: 'Odisha',      region: 'East',    capacity: 45000,  lat: 20.30, lng: 85.82 },
  { id: 'WH009', name: 'Nagpur Central Depot', city: 'Nagpur',      state: 'Maharashtra', region: 'Central', capacity: 55000,  lat: 21.15, lng: 79.09 },
  { id: 'WH010', name: 'Indore Distribution',  city: 'Indore',      state: 'MP',          region: 'Central', capacity: 50000,  lat: 22.72, lng: 75.86 },
];

const CUSTOMERS = [
  { id: 'C001', name: 'Reliance Retail Ltd',        category: 'Retail',        tier: 'A' },
  { id: 'C002', name: 'Asian Paints Pvt Ltd',       category: 'Manufacturing', tier: 'A' },
  { id: 'C003', name: 'Flipkart Supply Chain',      category: 'E-Commerce',    tier: 'A' },
  { id: 'C004', name: 'Hindustan Unilever Ltd',     category: 'FMCG',          tier: 'A' },
  { id: 'C005', name: 'Sun Pharma Distributors',    category: 'Pharma',        tier: 'A' },
  { id: 'C006', name: 'Mahindra Logistics',         category: 'Manufacturing', tier: 'B' },
  { id: 'C007', name: 'Dabur India Ltd',            category: 'FMCG',          tier: 'B' },
  { id: 'C008', name: 'Nykaa Fulfillment',          category: 'E-Commerce',    tier: 'B' },
  { id: 'C009', name: 'Tata Steel Processing',      category: 'Manufacturing', tier: 'B' },
  { id: 'C010', name: 'ITC Limited',                category: 'FMCG',          tier: 'B' },
  { id: 'C011', name: 'Cipla Healthcare',           category: 'Pharma',        tier: 'B' },
  { id: 'C012', name: 'Meesho Logistics',           category: 'E-Commerce',    tier: 'C' },
  { id: 'C013', name: 'Godrej Consumer Products',   category: 'FMCG',          tier: 'C' },
  { id: 'C014', name: 'JSW Steel Warehousing',      category: 'Manufacturing', tier: 'C' },
  { id: 'C015', name: 'Dr Reddys Logistics',        category: 'Pharma',        tier: 'C' },
  { id: 'C016', name: 'Mamaearth Distribution',     category: 'FMCG',          tier: 'C' },
  { id: 'C017', name: 'Bajaj Electricals',          category: 'Manufacturing', tier: 'C' },
  { id: 'C018', name: 'Big Basket Supply',          category: 'Retail',        tier: 'C' },
  { id: 'C019', name: 'Voltas Cold Storage',        category: 'Manufacturing', tier: 'D' },
  { id: 'C020', name: 'Spencer\'s Retail',          category: 'Retail',        tier: 'D' },
];

const SERVICE_TYPES = ['Storage', 'Handling', 'Loading', 'Unloading', 'Value-Added Services'];

// Contracted rates per sq ft per month by warehouse (₹)
const CONTRACTED_RATES = {
  WH001: 28.50, WH002: 26.00, WH003: 32.00, WH004: 22.00,
  WH005: 24.50, WH006: 29.00, WH007: 21.50, WH008: 18.00,
  WH009: 20.00, WH010: 19.50,
};

// Generate realistic invoice data
function generateInvoices() {
  const invoices = [];
  let invoiceNum = 1001;
  
  const months = [];
  for (let y = 2025; y <= 2026; y++) {
    for (let m = 1; m <= 12; m++) {
      if (y === 2025 || (y === 2026 && m <= 6)) {
        months.push({ year: y, month: m });
      }
    }
  }

  // Customer-warehouse relationships (which customers use which warehouses)
  const customerWarehouseMap = {
    C001: ['WH001', 'WH003', 'WH005'],
    C002: ['WH001', 'WH002', 'WH009'],
    C003: ['WH001', 'WH003', 'WH006'],
    C004: ['WH002', 'WH005', 'WH007'],
    C005: ['WH004', 'WH006', 'WH011'],
    C006: ['WH001', 'WH009'],
    C007: ['WH002', 'WH010'],
    C008: ['WH003', 'WH006'],
    C009: ['WH007', 'WH009'],
    C010: ['WH001', 'WH010'],
    C011: ['WH004', 'WH005'],
    C012: ['WH003', 'WH008'],
    C013: ['WH002', 'WH007'],
    C014: ['WH009', 'WH010'],
    C015: ['WH005', 'WH006'],
    C016: ['WH001', 'WH002'],
    C017: ['WH003', 'WH009'],
    C018: ['WH006', 'WH008'],
    C019: ['WH007', 'WH010'],
    C020: ['WH003', 'WH005'],
  };

  // Areas used by each customer at each warehouse (sq ft)
  const baseAreas = {
    C001: 18000, C002: 14000, C003: 22000, C004: 16000, C005: 9500,
    C006: 7000,  C007: 6500,  C008: 8000,  C009: 5500,  C010: 7500,
    C011: 4500,  C012: 5000,  C013: 4000,  C014: 6000,  C015: 3500,
    C016: 4200,  C017: 3800,  C018: 3200,  C019: 2800,  C020: 2500,
  };

  // Payment behavior (avg days to pay)
  const paymentBehavior = {
    C001: 22, C002: 18, C003: 25, C004: 15, C005: 30,
    C006: 35, C007: 28, C008: 45, C009: 38, C010: 20,
    C011: 55, C012: 60, C013: 32, C014: 48, C015: 65,
    C016: 42, C017: 70, C018: 35, C019: 90, C020: 85,
  };

  const today = new Date('2026-06-30');

  months.forEach(({ year, month }) => {
    CUSTOMERS.forEach(customer => {
      const warehouses = customerWarehouseMap[customer.id] || ['WH001'];
      
      warehouses.forEach(whId => {
        const wh = WAREHOUSES.find(w => w.id === whId);
        if (!wh) return;

        // Some months have no invoices (simulate gaps)
        if (Math.random() < 0.08) return;

        const contractedRate = CONTRACTED_RATES[whId] || 22;
        // Slight rate variance (+/- 3%)
        const variancePct = (Math.random() * 0.06) - 0.02;
        const invoicedRate = contractedRate * (1 + variancePct);

        const baseArea = baseAreas[customer.id] || 5000;
        // Seasonal + random area variation ±20%
        const seasonalFactor = 1 + 0.15 * Math.sin((month - 1) * Math.PI / 6);
        const area = Math.round(baseArea * seasonalFactor * (0.85 + Math.random() * 0.30));

        // Service type mix
        const serviceType = SERVICE_TYPES[Math.floor(Math.random() * SERVICE_TYPES.length)];
        const serviceMultiplier = { 'Storage': 1.0, 'Handling': 0.35, 'Loading': 0.25, 'Unloading': 0.25, 'Value-Added Services': 0.55 };
        const svcMult = serviceMultiplier[serviceType] || 1.0;

        const baseAmount = area * invoicedRate * svcMult;
        // Growth trend: 1% monthly growth over time
        const monthIndex = (year - 2025) * 12 + (month - 1);
        const growthFactor = 1 + monthIndex * 0.008;
        const invoiceAmount = Math.round(baseAmount * growthFactor);
        const taxAmount = Math.round(invoiceAmount * 0.18);
        const totalAmount = invoiceAmount + taxAmount;

        // Dates
        const invoiceDate = new Date(year, month - 1, Math.floor(Math.random() * 10) + 1);
        const dueDate = new Date(invoiceDate);
        dueDate.setDate(dueDate.getDate() + 30);

        // Payment
        const avgDays = paymentBehavior[customer.id] || 45;
        const actualDays = Math.round(avgDays * (0.7 + Math.random() * 0.6));
        const paymentDate = new Date(invoiceDate);
        paymentDate.setDate(paymentDate.getDate() + actualDays);

        const isPaid = paymentDate <= today;
        const isPartial = !isPaid && Math.random() < 0.25;

        let amountReceived = 0;
        let outstandingAmount = totalAmount;

        if (isPaid) {
          amountReceived = totalAmount;
          outstandingAmount = 0;
        } else if (isPartial) {
          const paidPct = 0.3 + Math.random() * 0.5;
          amountReceived = Math.round(totalAmount * paidPct);
          outstandingAmount = totalAmount - amountReceived;
        }

        // Aging
        const daysSinceDue = Math.round((today - dueDate) / (1000 * 60 * 60 * 24));
        let agingBucket = 'Not Due';
        if (outstandingAmount > 0) {
          if (daysSinceDue <= 0) agingBucket = 'Not Due';
          else if (daysSinceDue <= 30) agingBucket = '1-30 Days';
          else if (daysSinceDue <= 60) agingBucket = '31-60 Days';
          else if (daysSinceDue <= 90) agingBucket = '61-90 Days';
          else agingBucket = '90+ Days';
        }

        // Costs
        const directCost = Math.round(invoiceAmount * (0.42 + Math.random() * 0.12));
        const allocatedOverhead = Math.round(invoiceAmount * (0.14 + Math.random() * 0.06));
        const margin = invoiceAmount - directCost - allocatedOverhead;

        invoices.push({
          id: `INV-2025-${String(invoiceNum++).padStart(4, '0')}`,
          invoiceDate: invoiceDate.toISOString().split('T')[0],
          dueDate: dueDate.toISOString().split('T')[0],
          paymentDate: isPaid ? paymentDate.toISOString().split('T')[0] : null,
          year,
          month,
          warehouseId: whId,
          warehouseName: wh.name,
          city: wh.city,
          state: wh.state,
          region: wh.region,
          customerId: customer.id,
          customerName: customer.name,
          customerCategory: customer.category,
          customerTier: customer.tier,
          serviceType,
          occupiedArea: area,
          warehouseCapacity: wh.capacity,
          contractedRate: Math.round(contractedRate * 100) / 100,
          invoicedRate: Math.round(invoicedRate * 100) / 100,
          rateVariancePct: Math.round(variancePct * 10000) / 100,
          invoiceAmount,
          taxAmount,
          totalAmount,
          amountReceived,
          outstandingAmount,
          isPaid,
          agingBucket,
          daysSinceDue,
          directCost,
          allocatedOverhead,
          margin,
          marginPct: Math.round((margin / invoiceAmount) * 10000) / 100,
        });
      });
    });
  });

  return invoices;
}

// Monthly targets by warehouse
function generateTargets() {
  const targets = [];
  const months = [];
  for (let y = 2025; y <= 2026; y++) {
    for (let m = 1; m <= 12; m++) {
      if (y === 2025 || (y === 2026 && m <= 9)) {
        months.push({ year: y, month: m });
      }
    }
  }

  months.forEach(({ year, month }) => {
    WAREHOUSES.forEach(wh => {
      const baseTarget = wh.capacity * (CONTRACTED_RATES[wh.id] || 22) * 0.80;
      const growth = 1 + ((year - 2025) * 12 + (month - 1)) * 0.006;
      targets.push({
        year, month,
        warehouseId: wh.id,
        warehouseName: wh.name,
        region: wh.region,
        revenueTarget: Math.round(baseTarget * growth),
        collectionsTarget: Math.round(baseTarget * growth * 0.92),
      });
    });
  });
  return targets;
}

// Utilization data by warehouse by month
function generateUtilization() {
  const data = [];
  const utilizationBase = {
    WH001: 0.87, WH002: 0.79, WH003: 0.91, WH004: 0.65,
    WH005: 0.74, WH006: 0.82, WH007: 0.68, WH008: 0.58,
    WH009: 0.72, WH010: 0.69,
  };

  for (let y = 2025; y <= 2026; y++) {
    for (let m = 1; m <= 12; m++) {
      if (y === 2025 || (y === 2026 && m <= 6)) {
        WAREHOUSES.forEach(wh => {
          const base = utilizationBase[wh.id] || 0.70;
          const seasonal = 1 + 0.08 * Math.sin((m - 1) * Math.PI / 6);
          const util = Math.min(0.98, Math.max(0.45, base * seasonal * (0.95 + Math.random() * 0.10)));
          data.push({
            year: y, month: m,
            warehouseId: wh.id,
            warehouseName: wh.name,
            region: wh.region,
            utilizationPct: Math.round(util * 1000) / 10,
            occupiedArea: Math.round(wh.capacity * util),
            capacity: wh.capacity,
          });
        });
      }
    }
  }
  return data;
}

// Initialize all data
const ALL_INVOICES = generateInvoices();
const ALL_TARGETS = generateTargets();
const ALL_UTILIZATION = generateUtilization();

// Helper: format currency in Indian format
function formatINR(amount, compact = false) {
  if (compact) {
    if (amount >= 10000000) return '₹' + (amount / 10000000).toFixed(2) + ' Cr';
    if (amount >= 100000) return '₹' + (amount / 100000).toFixed(2) + ' L';
    if (amount >= 1000) return '₹' + (amount / 1000).toFixed(1) + 'K';
    return '₹' + amount.toFixed(0);
  }
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function formatPct(val) {
  return (val >= 0 ? '+' : '') + val.toFixed(1) + '%';
}

// Filter helpers
function filterInvoices(filters = {}) {
  return ALL_INVOICES.filter(inv => {
    if (filters.year && inv.year !== filters.year) return false;
    if (filters.month && inv.month !== filters.month) return false;
    if (filters.quarter) {
      const q = Math.ceil(inv.month / 3);
      if (q !== filters.quarter) return false;
    }
    if (filters.region && inv.region !== filters.region) return false;
    if (filters.warehouseId && inv.warehouseId !== filters.warehouseId) return false;
    if (filters.customerId && inv.customerId !== filters.customerId) return false;
    if (filters.customerCategory && inv.customerCategory !== filters.customerCategory) return false;
    if (filters.serviceType && inv.serviceType !== filters.serviceType) return false;
    if (filters.agingBucket && inv.agingBucket !== filters.agingBucket) return false;
    return true;
  });
}

// Aggregate by dimension
function aggregateBy(invoices, key) {
  const map = {};
  invoices.forEach(inv => {
    const k = inv[key];
    if (!map[k]) map[k] = { key: k, invoiceAmount: 0, totalAmount: 0, amountReceived: 0, outstandingAmount: 0, taxAmount: 0, directCost: 0, allocatedOverhead: 0, margin: 0, count: 0 };
    map[k].invoiceAmount += inv.invoiceAmount;
    map[k].totalAmount += inv.totalAmount;
    map[k].amountReceived += inv.amountReceived;
    map[k].outstandingAmount += inv.outstandingAmount;
    map[k].taxAmount += inv.taxAmount;
    map[k].directCost += inv.directCost;
    map[k].allocatedOverhead += inv.allocatedOverhead;
    map[k].margin += inv.margin;
    map[k].count += 1;
  });
  return Object.values(map).sort((a, b) => b.invoiceAmount - a.invoiceAmount);
}

// Monthly trend
function getMonthlyTrend(invoices, months = 12) {
  const trend = {};
  invoices.forEach(inv => {
    const key = `${inv.year}-${String(inv.month).padStart(2, '0')}`;
    if (!trend[key]) trend[key] = { key, label: getMonthLabel(inv.year, inv.month), invoiceAmount: 0, amountReceived: 0, outstandingAmount: 0, margin: 0, directCost: 0, count: 0 };
    trend[key].invoiceAmount += inv.invoiceAmount;
    trend[key].amountReceived += inv.amountReceived;
    trend[key].outstandingAmount += inv.outstandingAmount;
    trend[key].margin += inv.margin;
    trend[key].directCost += inv.directCost;
    trend[key].count += inv.count || 1;
  });
  return Object.values(trend).sort((a, b) => a.key.localeCompare(b.key));
}

function getMonthLabel(year, month) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[month - 1]} ${String(year).slice(2)}`;
}

// Export data for use in app
window.RGL_DATA = {
  WAREHOUSES, CUSTOMERS, SERVICE_TYPES, CONTRACTED_RATES,
  ALL_INVOICES, ALL_TARGETS, ALL_UTILIZATION,
  formatINR, formatPct, filterInvoices, aggregateBy, getMonthlyTrend, getMonthLabel,
};

console.log(`RGL Data loaded: ${ALL_INVOICES.length} invoices, ${CUSTOMERS.length} customers, ${WAREHOUSES.length} warehouses`);
