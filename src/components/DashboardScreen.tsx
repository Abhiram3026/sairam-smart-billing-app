import { motion } from "motion/react";
import { 
  TrendingUp, 
  ShoppingCart, 
  Package, 
  Package2, 
  AlertTriangle, 
  QrCode, 
  Plus, 
  History, 
  Sparkles, 
  Database, 
  UserCheck 
} from "lucide-react";
import { Product, Bill } from "../types";

interface DashboardScreenProps {
  products: Product[];
  bills: Bill[];
  userName: string;
  userRole: "Owner" | "Staff";
  onNavigateToTab: (tab: string) => void;
  onQuickBackup: () => void;
  lastBackupDate: string;
}

export default function DashboardScreen({
  products,
  bills,
  userName,
  userRole,
  onNavigateToTab,
  onQuickBackup,
  lastBackupDate
}: DashboardScreenProps) {
  // Compute Key Analytics
  const todayStr = new Date().toLocaleDateString("en-CA"); // Real YYYY-MM-DD
  const todayBills = bills.filter(b => b.date === todayStr && b.status === "PAID");
  
  const todayRevenue = todayBills.reduce((acc, b) => acc + b.grandTotal, 0);
  const todayBillsCount = todayBills.length;
  
  const todayProductsCount = todayBills.reduce((acc, b) => {
    return acc + b.items.reduce((sum, item) => sum + item.quantity, 0);
  }, 0);

  // Monthly metrics
  const activeBills = bills.filter(b => b.status === "PAID");
  const monthlyRevenue = activeBills.reduce((acc, b) => acc + b.grandTotal, 0);

  // Low stock limits check
  const lowStockProducts = products.filter(p => p.stockQuantity <= p.lowStockLimit && p.stockQuantity > 0);
  const outOfStockProducts = products.filter(p => p.stockQuantity === 0);

  // Dynamically calculate Top Selling products from actual bills
  const productSalesMap: { [name: string]: { quantity: number; revenue: number } } = {};
  activeBills.forEach(b => {
    b.items.forEach(item => {
      const itemRevenue = (item.price * item.quantity) * (1 - item.discountPercent / 100);
      if (!productSalesMap[item.name]) {
        productSalesMap[item.name] = { quantity: 0, revenue: 0 };
      }
      productSalesMap[item.name].quantity += item.quantity;
      productSalesMap[item.name].revenue += itemRevenue;
    });
  });

  const topProducts = Object.keys(productSalesMap)
    .map(name => ({
      name,
      count: productSalesMap[name].quantity,
      revenue: productSalesMap[name].revenue,
      sales: `₹${productSalesMap[name].revenue.toLocaleString("en-IN")}`
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  if (topProducts.length === 0) {
    products.slice(0, 3).forEach(p => {
      topProducts.push({
        name: p.name,
        count: 0,
        revenue: 0,
        sales: "₹0"
      });
    });
  }

  // Calculate yesterday's stats for comparison
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString("en-CA");
  const yesterdayBills = bills.filter(b => b.date === yesterdayStr && b.status === "PAID");
  const yesterdayRevenue = yesterdayBills.reduce((acc, b) => acc + b.grandTotal, 0);

  let revenueComparisonText = "Based on live ledger";
  if (yesterdayRevenue > 0) {
    const percentChange = ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100;
    revenueComparisonText = `${percentChange >= 0 ? "+" : ""}${percentChange.toFixed(0)}% vs yesterday`;
  } else if (todayRevenue > 0) {
    revenueComparisonText = "Initial sales started today";
  }

  // Average items sold per bill
  const avgItemsPerBill = todayBillsCount > 0 
    ? (todayProductsCount / todayBillsCount).toFixed(1) 
    : "0.0";
  const avgItemsText = `Average ${avgItemsPerBill} items/bill`;

  return (
    <div className="space-y-6 font-sans">
      {/* Banner Card */}
      <div className="bg-neutral-950 border border-neutral-900 rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-gold/10 blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] text-neutral-400 font-mono uppercase tracking-[0.1em]">
                Active Cloud Session (Offline-Ready Mode)
              </p>
            </div>
            <h1 className="font-serif text-2xl font-bold text-white tracking-tight">
              Namaste, <span className="text-gold">{userName.split(" ")[0]}</span>!
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Sri Lakshmi Sairam POS is fully loaded. Create & print invoices in under 20 seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono tracking-wider text-gold bg-gold/10 border border-gold/20 px-2.5 py-1 rounded-full flex items-center gap-1">
              <UserCheck size={10} />
              <span>Role: {userRole}</span>
            </span>
            <button
              onClick={onQuickBackup}
              title="Click to trigger persistent store backup"
              className="text-[10px] font-mono tracking-wider text-neutral-300 bg-neutral-900 border border-neutral-800 hover:border-gold/30 hover:bg-neutral-800 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Database size={10} className="text-gold" />
              <span>Backup Store</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Revenue */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 text-gold">
            <TrendingUp size={16} />
          </div>
          <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider">
            Today's Revenue
          </p>
          <div className="mt-2.5">
            <p className="font-serif text-2xl font-black text-charcoal">
              ₹{todayRevenue.toLocaleString("en-IN")}
            </p>
            <span className="text-[9px] text-emerald-600 font-mono mt-0.5 block font-medium">
              {revenueComparisonText}
            </span>
          </div>
        </div>

        {/* Bills Drawn */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 text-neutral-400">
            <ShoppingCart size={16} />
          </div>
          <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider">
            Today's Bills
          </p>
          <div className="mt-2.5">
            <p className="font-serif text-2xl font-black text-[#0A0A0A]">
              {todayBillsCount} <span className="text-xs font-normal text-neutral-404">Ledger</span>
            </p>
            <span className="text-[9px] text-neutral-500 font-mono mt-0.5 block">
              100% completed locally
            </span>
          </div>
        </div>

        {/* Products Sold */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 text-neutral-400">
            <Package size={16} />
          </div>
          <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-wider">
            Products Sold Today
          </p>
          <div className="mt-2.5">
            <p className="font-serif text-2xl font-black text-[#0A0A0A]">
              {todayProductsCount} <span className="text-xs font-normal text-neutral-404">pcs</span>
            </p>
            <span className="text-[9px] text-neutral-500 font-mono mt-0.5 block">
              {avgItemsText}
            </span>
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-neutral-950 border border-neutral-900 rounded-2xl p-4 shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 text-gold/60">
            <Sparkles size={16} className="animate-pulse" />
          </div>
          <p className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider">
            Monthly Aggregate
          </p>
          <div className="mt-2.5">
            <p className="font-serif text-2xl font-black text-gold">
              ₹{monthlyRevenue.toLocaleString("en-IN")}
            </p>
            <span className="text-[9px] text-neutral-500 font-mono mt-0.5 block">
              Sync: {lastBackupDate.split(" ")[0]}
            </span>
          </div>
        </div>
      </div>

      {/* Quick POS Actions */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3 font-mono">
          🚀 Fast Action Panel
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => onNavigateToTab("New Bill")}
            className="flex items-center gap-3 bg-neutral-950 text-white font-sans py-3 px-4 rounded-xl hover:bg-neutral-900 transition-all text-sm font-semibold premium-glow hover:scale-[1.02] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              <Plus size={16} />
            </div>
            <div className="text-left">
              <p className="text-xs">New Bill</p>
              <p className="text-[9px] text-neutral-400 font-mono">&lt; 20 seconds</p>
            </div>
          </button>

          <button
            onClick={() => onNavigateToTab("Add Product")}
            className="flex items-center gap-3 bg-neutral-50 text-neutral-800 font-sans py-3 px-4 rounded-xl hover:bg-neutral-100 transition-all border border-neutral-200 text-sm font-medium hover:scale-[1.02] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-neutral-200 flex items-center justify-center text-neutral-700">
              <Package2 size={16} />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold">Add New Stock</p>
              <p className="text-[9px] text-neutral-400 font-mono">Barcode engine</p>
            </div>
          </button>

          <button
            onClick={() => onNavigateToTab("History")}
            className="flex items-center gap-3 bg-neutral-50 text-neutral-800 font-sans py-3 px-4 rounded-xl hover:bg-neutral-100 transition-all border border-neutral-200 text-sm font-medium hover:scale-[1.02] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-neutral-200 flex items-center justify-center text-neutral-700">
              <History size={16} />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold">Sales Ledger</p>
              <p className="text-[9px] text-neutral-400 font-mono">Search billing history</p>
            </div>
          </button>

          <button
            onClick={() => onNavigateToTab("New Bill")} // Simulated direct barcode workflow trigger
            className="flex items-center gap-3 bg-neutral-50 text-neutral-800 font-sans py-3 px-4 rounded-xl hover:bg-neutral-100 transition-all border border-neutral-200 text-sm font-medium hover:scale-[1.02] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center text-gold">
              <QrCode size={16} />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold">Barcode Scanning</p>
              <p className="text-[9px] text-neutral-400 font-mono">Camera / Bluetooth</p>
            </div>
          </button>
        </div>
      </div>

      {/* Warning/Alert blocks & Top selling in split grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left column: Stock status alerts */}
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 font-mono flex items-center gap-1.5">
                <AlertTriangle size={12} className="text-amber-500 animate-pulse" />
                <span>Inventory Alerts ({lowStockProducts.length + outOfStockProducts.length})</span>
              </h3>
              <button 
                onClick={() => onNavigateToTab("Add Product")}
                className="text-[10px] font-mono text-gold hover:underline font-semibold"
              >
                Manage Inventory
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto premium-scrollbar select-none">
              {outOfStockProducts.map(p => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 border border-red-100">
                  <div className="flex items-center gap-2.5">
                    <img 
                      src={p.image} 
                      alt={p.name} 
                      className="w-10 h-10 object-cover rounded bg-neutral-100 border border-red-200"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <p className="text-xs font-semibold text-neutral-800 line-clamp-1">{p.name}</p>
                      <p className="text-[9px] font-mono text-red-500">Barcode: {p.barcode}</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold bg-red-600 text-white px-2 py-0.5 rounded uppercase">
                    OUT OF STOCK
                  </span>
                </div>
              ))}

              {lowStockProducts.map(p => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50 border border-amber-100">
                  <div className="flex items-center gap-2.5">
                    <img 
                      src={p.image} 
                      alt={p.name} 
                      className="w-10 h-10 object-cover rounded bg-neutral-100 border border-amber-200"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <p className="text-xs font-semibold text-neutral-800 line-clamp-1">{p.name}</p>
                      <p className="text-[9px] font-mono text-amber-600">Barcode: {p.barcode} • Limit: {p.lowStockLimit}pcs</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-mono font-semibold bg-amber-500 text-charcoal px-2 py-0.5 rounded">
                    STOCK: {p.stockQuantity} Left
                  </span>
                </div>
              ))}

              {lowStockProducts.length === 0 && outOfStockProducts.length === 0 && (
                <div className="text-center py-6 text-neutral-400 text-xs">
                  💎 All product stocks are healthy! No low stock limits reached.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Top Selling and analytics mock */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3 font-mono">
            💎 Top Selling Products This Week
          </h3>
          <div className="space-y-3">
            {topProducts.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl border border-neutral-50 hover:bg-neutral-50 transition-all">
                <div className="flex items-center gap-3">
                  <span className="font-serif text-lg font-bold text-neutral-500">#{idx + 1}</span>
                  <div>
                    <p className="text-xs font-semibold text-neutral-800">{p.name}</p>
                    <p className="text-[10px] text-neutral-400 font-mono">Sold: {p.count} units</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-charcoal font-sans bg-gold/10 px-2 py-1 rounded">
                  {p.sales}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 rounded-xl bg-neutral-50 border border-neutral-100">
            <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono mb-1.5 flex items-center gap-1">
              <span>⚡ Cloud Synchronization Status</span>
            </h4>
            <div className="flex justify-between items-center text-[10px] text-neutral-500">
              <span className="flex items-center gap-1 justify-start">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span>Last Synced Auto Backup:</span>
              </span>
              <span className="font-mono text-neutral-600 font-bold">{lastBackupDate}</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
