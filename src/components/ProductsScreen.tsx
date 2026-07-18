import React, { useState } from "react";
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Layers, 
  CheckCircle2, 
  Printer, 
  Tag, 
  Barcode, 
  AlertTriangle,
  Grid,
  FileDown,
  Eye,
  Info,
  Calendar,
  History,
  X
} from "lucide-react";
import { Product } from "../types";
import BarcodeImage from "./BarcodeImage";

interface ProductsScreenProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  onNavigateToTab: (tab: string) => void;
  operatorName?: string;
}

export default function ProductsScreen({
  products,
  setProducts,
  onNavigateToTab,
  operatorName = "System Operator"
}: ProductsScreenProps) {
  // Inventory Screen views: "Catalog" | "Add Product"
  const [currentView, setCurrentView] = useState<"Catalog" | "Add Product" | "Edit Product">("Catalog");
  
  // Search and selector state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Form states for creating a new product
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Jewellery");
  const [formSellingPrice, setFormSellingPrice] = useState("");
  const [formPurchasePrice, setFormPurchasePrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formSupplierName, setFormSupplierName] = useState("");
  const [formSupplierPhone, setFormSupplierPhone] = useState("");
  const [formLowStock, setFormLowStock] = useState("10");
  const [formImage, setFormImage] = useState("");

  // Barcode sheet configuration states
  const [printTargetProduct, setPrintTargetProduct] = useState<Product | null>(null);
  const [printLabelCount, setPrintLabelCount] = useState<number>(12);
  const [printFormat, setPrintFormat] = useState<"Thermal" | "A4">("A4");

  // Product Details and Restocking States
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState("");
  const [restockNotes, setRestockNotes] = useState("");
  const [restockDate, setRestockDate] = useState("2026-06-21");

  const categories = ["Jewellery", "Cosmetics", "Gift Items", "Decorations", "Fancy Items"];

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();

    // Barcode Auto Generation Sequencing
    // SLSF000001 -> SLSF000002...
    const countIndex = products.length + 1;
    const paddedIndex = countIndex.toString().padStart(6, "0");
    const autoBarcode = `SLSF${paddedIndex}`;

    const defaultImage = formImage.trim() || "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=150&auto=format&fit=crop&q=60";

    const newProduct: Product = {
      id: `prod-${Math.random().toString(36).substr(2, 9)}`,
      image: defaultImage,
      name: formName,
      category: formCategory,
      barcode: autoBarcode,
      sellingPrice: parseFloat(formSellingPrice) || 0,
      purchasePrice: parseFloat(formPurchasePrice) || 0,
      stockQuantity: parseInt(formStock) || 0,
      description: formDescription,
      supplierName: formSupplierName || "Universal Market Dist.",
      supplierPhone: formSupplierPhone || "+91 8000123000",
      lowStockLimit: parseInt(formLowStock) || 5,
      stockHistory: [
        {
          id: `init-${Math.random().toString(36).substr(2, 9)}`,
          type: "INITIAL" as const,
          quantity: parseInt(formStock) || 0,
          notes: `Baseline catalog sync (Operator: ${operatorName})`,
          date: new Date().toISOString().split("T")[0],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };

    setProducts(prev => [newProduct, ...prev]);
    resetForm();
    setCurrentView("Catalog");
  };

  const handleEditProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const editLog = {
      id: `edit-${Math.random().toString(36).substr(2, 9)}`,
      type: "RESTOCK" as const,
      quantity: 0,
      notes: `SKU Attributes Edited (Operator: ${operatorName})`,
      date: new Date().toISOString().split("T")[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const currentHistory = editingProduct.stockHistory || [];
    const updatedHistory = [editLog, ...currentHistory];

    const updatedProduct: Product = {
      ...editingProduct,
      name: formName,
      category: formCategory,
      sellingPrice: parseFloat(formSellingPrice) || 0,
      purchasePrice: parseFloat(formPurchasePrice) || 0,
      stockQuantity: parseInt(formStock) || 0,
      description: formDescription,
      supplierName: formSupplierName,
      supplierPhone: formSupplierPhone,
      lowStockLimit: parseInt(formLowStock) || 5,
      image: formImage || editingProduct.image,
      stockHistory: updatedHistory,
    };

    setProducts(prev => prev.map(p => p.id === editingProduct.id ? updatedProduct : p));
    resetForm();
    setCurrentView("Catalog");
  };

  const startEditProduct = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormSellingPrice(p.sellingPrice.toString());
    setFormPurchasePrice(p.purchasePrice.toString());
    setFormStock(p.stockQuantity.toString());
    setFormDescription(p.description);
    setFormSupplierName(p.supplierName);
    setFormSupplierPhone(p.supplierPhone);
    setFormLowStock(p.lowStockLimit.toString());
    setFormImage(p.image);
    setCurrentView("Edit Product");
  };

  const deleteProduct = (id: string) => {
    if (confirm("Are you sure you want to delete this product from the inventory ledger?")) {
      setProducts(prev => prev.filter(p => p.id !== id));
    }
  };

  const resetForm = () => {
    setEditingProduct(null);
    setFormName("");
    setFormCategory("Jewellery");
    setFormSellingPrice("");
    setFormPurchasePrice("");
    setFormStock("");
    setFormDescription("");
    setFormSupplierName("");
    setFormSupplierPhone("");
    setFormLowStock("10");
    setFormImage("");
  };

  const filteredCatalogProducts = products.filter(p => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.barcode.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const printMultipleBarcodeLabels = () => {
    if (!printTargetProduct) return;
    alert(`Triggered: Printing ${printLabelCount} barcode labels for ${printTargetProduct.name} in format ${printFormat}.`);
    setPrintTargetProduct(null);
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetailProduct) return;
    const added = parseInt(restockQty);
    if (isNaN(added) || added <= 0) {
      alert("Please enter a valid positive quantity to restock.");
      return;
    }

    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newHistoryItem = {
      id: `mvt-${Math.random().toString(36).substr(2, 9)}`,
      type: "RESTOCK" as const,
      quantity: added,
      notes: `${restockNotes.trim() || "Manual restocking batch"} (Operator: ${operatorName})`,
      date: restockDate,
      time: timeString
    };

    const currentHistory = selectedDetailProduct.stockHistory || [
      {
        id: "init-1",
        type: "INITIAL" as const,
        quantity: selectedDetailProduct.stockQuantity,
        notes: "Baseline catalog sync",
        date: "2026-06-21",
        time: "10:00 AM"
      }
    ];

    const updatedHistory = [newHistoryItem, ...currentHistory];

    const updatedProduct: Product = {
      ...selectedDetailProduct,
      stockQuantity: selectedDetailProduct.stockQuantity + added,
      stockHistory: updatedHistory
    };

    setProducts(prev => prev.map(p => p.id === selectedDetailProduct.id ? updatedProduct : p));
    setSelectedDetailProduct(updatedProduct);
    setRestockQty("");
    setRestockNotes("");
    alert(`Success: Automatically increased stock of "${selectedDetailProduct.name}" by +${added} pcs.`);
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Category selector strip */}
      <div className="flex justify-between items-center bg-white border border-neutral-100 p-3 rounded-2xl shadow-sm">
        <div className="flex space-x-1">
          <button
            onClick={() => { setCurrentView("Catalog"); resetForm(); }}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              currentView === "Catalog" ? "bg-charcoal text-white" : "text-neutral-500 hover:bg-neutral-50"
            }`}
          >
            Catalog Master
          </button>
          <button
            onClick={() => setCurrentView("Add Product")}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              currentView === "Add Product" ? "bg-charcoal text-white" : "text-neutral-500 hover:bg-neutral-50"
            }`}
          >
            + Add New Product
          </button>
        </div>

        <span className="text-[10px] font-mono tracking-wider text-neutral-400 bg-neutral-50 px-2.5 py-1 rounded border border-neutral-100 uppercase">
          Total SKUs: {products.length}
        </span>
      </div>

      {/* VIEW 1: CATALOG INDEX */}
      {currentView === "Catalog" && (
        <div className="space-y-5">
          
          {/* Print preview overlay sheet/popup panel */}
          {printTargetProduct && (
            <div className="bg-neutral-950 text-white rounded-2xl border border-neutral-800 p-5 space-y-4 premium-glow">
              <div className="flex justify-between items-center border-b border-neutral-900 pb-2">
                <span className="text-xs uppercase font-mono tracking-widest text-gold font-bold">Print Premium Barcode Labels</span>
                <button onClick={() => setPrintTargetProduct(null)} className="text-xs text-neutral-400 hover:text-white">Close</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                {/* Visual Label template demo */}
                <div className="bg-[#FFFFFF] text-charcoal border border-neutral-300 rounded p-3 text-center space-y-1.5 shadow-sm max-w-[200px] mx-auto select-none">
                  <span className="block text-[8px] font-bold tracking-widest text-[#B8960C] uppercase font-serif">Sri Lakshmi Sairam Fancy</span>
                  <span className="block text-[9px] font-bold line-clamp-1">{printTargetProduct.name}</span>
                  <span className="block text-xs font-bold font-sans">Price: ₹{printTargetProduct.sellingPrice}</span>
                  {/* Generated mathematically valid Code-128 Barcode */}
                  <div className="w-full flex flex-col items-center justify-center pt-1 bg-white">
                    <BarcodeImage 
                      value={printTargetProduct.barcode} 
                      width={1.2} 
                      height={32} 
                      displayValue={false} 
                    />
                    <span className="block text-[8px] font-mono tracking-[0.2em] mt-1 font-semibold">{printTargetProduct.barcode}</span>
                  </div>
                </div>

                <div className="space-y-3 md:col-span-2 text-xs">
                  <div className="space-y-1">
                    <span className="block text-[9px] text-neutral-500 font-mono uppercase">Label Count</span>
                    <input
                      type="number"
                      value={printLabelCount}
                      onChange={(e) => setPrintLabelCount(parseInt(e.target.value) || 1)}
                      className="w-full bg-neutral-900 border border-neutral-800 rounded p-2 text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[9px] text-neutral-500 font-mono uppercase">Output Format & Width</span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setPrintFormat("A4")}
                        className={`flex-1 py-1.5 px-3 rounded text-[11px] font-mono border ${
                          printFormat === "A4" ? "border-gold bg-gold/10 text-gold" : "border-neutral-800 hover:border-neutral-700"
                        }`}
                      >
                        A4 Sheet Layout (Multi Labels)
                      </button>
                      <button
                        onClick={() => setPrintFormat("Thermal")}
                        className={`flex-1 py-1.5 px-3 rounded text-[11px] font-mono border ${
                          printFormat === "Thermal" ? "border-gold bg-gold/10 text-gold" : "border-neutral-800 hover:border-neutral-700"
                        }`}
                      >
                        Thermal Tape Label (38x25mm)
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={printMultipleBarcodeLabels}
                    className="w-full bg-gold hover:bg-gold-dark text-black font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer"
                  >
                    <Printer size={13} />
                    <span>Print barcode labels sheet now</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedDetailProduct && (
            <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-6 shadow-md relative overflow-hidden">
              <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
                    <Layers size={14} />
                  </div>
                  <div>
                    <h3 className="font-serif text-sm font-bold text-charcoal uppercase leading-none">Product Detailed Analytics</h3>
                    <span className="text-[9px] text-neutral-400 font-mono">Real-Time SKU tracking: {selectedDetailProduct.barcode}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedDetailProduct(null)} 
                  className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center text-neutral-400 hover:text-charcoal transition-all cursor-pointer border border-neutral-100"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-4">
                  <div className="relative aspect-video lg:aspect-square w-full rounded-xl overflow-hidden border border-neutral-100 bg-neutral-50 shadow-inner">
                    <img
                      src={selectedDetailProduct.image}
                      alt={selectedDetailProduct.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute bottom-2.5 left-2.5 bg-neutral-950/80 backdrop-blur-xs text-white text-[9px] font-mono py-1 px-2.5 rounded-full border border-neutral-800">
                      ₹{selectedDetailProduct.sellingPrice}
                    </div>
                  </div>

                  <div className="bg-neutral-50 rounded-xl p-3 border border-neutral-100 space-y-2">
                    <p className="text-[10px] text-neutral-400 font-mono uppercase">Master SKU properties</p>
                    <div className="space-y-1.5 text-xs text-neutral-600">
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Name:</span>
                        <span className="font-bold text-neutral-800 text-right">{selectedDetailProduct.name}</span>
                      </div>
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Category:</span>
                        <span className="font-bold text-neutral-800">{selectedDetailProduct.category}</span>
                      </div>
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Retail Price:</span>
                        <span className="font-bold text-neutral-800">₹{selectedDetailProduct.sellingPrice}</span>
                      </div>
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Purchase cost:</span>
                        <span className="font-medium">₹{selectedDetailProduct.purchasePrice}</span>
                      </div>
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Profit Spread:</span>
                        <span className="font-bold text-emerald-600">₹{selectedDetailProduct.sellingPrice - selectedDetailProduct.purchasePrice}</span>
                      </div>
                      <div className="flex justify-between border-b border-neutral-200/50 pb-1">
                        <span>Supplied By:</span>
                        <span className="text-[11px] font-semibold text-charcoal">{selectedDetailProduct.supplierName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Shelved Stock:</span>
                        <span className={`font-mono font-black ${selectedDetailProduct.stockQuantity <= selectedDetailProduct.lowStockLimit ? "text-amber-600" : "text-emerald-700"}`}>
                          {selectedDetailProduct.stockQuantity} Pcs
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => { setPrintTargetProduct(selectedDetailProduct); setSelectedDetailProduct(null); }}
                    className="w-full py-2 bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 rounded-xl text-white font-mono text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Printer size={12} className="text-gold" />
                    <span>Open Label Spooler</span>
                  </button>
                </div>

                <form onSubmit={handleRestockSubmit} className="lg:col-span-4 space-y-4 bg-amber-50/25 border border-amber-100 rounded-xl p-4">
                  <div className="flex items-center gap-1.5">
                    <Plus size={14} className="text-amber-700 animate-spin-slow" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 font-sans">
                      Dial-In Restock
                    </h3>
                  </div>

                  <p className="text-[10px] text-neutral-400 mt-0.5 font-sans leading-relaxed">Instantly increase inventory on-shelf limits and save the movement audit trace.</p>

                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <span className="text-[9px] text-neutral-500 font-mono uppercase block">Quantity to Add (Pcs)</span>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 50"
                        value={restockQty}
                        onChange={(e) => setRestockQty(e.target.value)} // reuses local numeric helpers
                        className="w-full bg-white border border-neutral-200 text-xs text-charcoal rounded-xl p-3 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] text-neutral-500 font-mono uppercase block">Batch Logs Note / Comments</span>
                      <input
                        type="text"
                        placeholder="e.g. Received Holiday Sale stock"
                        value={restockNotes}
                        onChange={(e) => setRestockNotes(e.target.value)}
                        className="w-full bg-white border border-neutral-200 text-xs text-charcoal rounded-xl p-3 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="text-[9px] text-neutral-500 font-mono uppercase block">Arrival Date</span>
                      <input
                        type="date"
                        value={restockDate}
                        onChange={(e) => setRestockDate(e.target.value)}
                        className="w-full bg-white border border-neutral-200 text-xs text-charcoal font-mono rounded-xl p-3 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-gold hover:bg-gold-dark text-black font-semibold py-3.5 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                      <CheckCircle2 size={13} />
                      <span>Execute Receipt Sync</span>
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-4 space-y-3">
                  <div className="flex items-center gap-1 text-xs text-neutral-500 font-semibold uppercase font-mono border-b border-neutral-100 pb-1.5">
                    <History size={11} className="text-gold" />
                    <span>Auditable Stock Movement logs</span>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto premium-scrollbar pr-1 space-y-2">
                    {(selectedDetailProduct.stockHistory || [
                      {
                        id: "init-1",
                        type: "INITIAL" as const,
                        quantity: selectedDetailProduct.stockQuantity,
                        notes: "Baseline catalog sync",
                        date: "2026-06-21",
                        time: "10:00 AM"
                      }
                    ]).map((historyItem) => {
                      const isAddition = historyItem.type === "INITIAL" || historyItem.type === "RESTOCK" || historyItem.type === "CANCEL";
                      return (
                        <div key={historyItem.id} className="pt-2 text-[11px] leading-tight flex flex-col space-y-1 border-b border-neutral-100 pb-2">
                          <div className="flex justify-between items-center text-[10px] font-mono">
                            <span className={`font-semibold ${
                              historyItem.type === "INITIAL" ? "text-blue-500" :
                              historyItem.type === "RESTOCK" ? "text-emerald-600" :
                              historyItem.type === "CANCEL" ? "text-indigo-600" : "text-amber-600"
                            }`}>
                              [{historyItem.type}]
                            </span>
                            <span className="text-neutral-400">{historyItem.date} {historyItem.time && `• ${historyItem.time}`}</span>
                          </div>
                          
                          <div className="flex justify-between items-center">
                            <span className="text-neutral-500 line-clamp-1">{historyItem.notes}</span>
                            <span className={`font-mono font-bold ${isAddition ? "text-emerald-600" : "text-red-500"}`}>
                              {isAddition ? "+" : ""}{historyItem.quantity} pcs
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Search filters */}
          <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={14} />
              <input
                type="text"
                placeholder="Product quick search: Name, barcode SLSFxxxxx or category name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl py-3 pl-10 pr-4 text-charcoal focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            {/* Category horizontal selector filter chips */}
            <div className="flex space-x-1.5 overflow-x-auto pb-1 premium-scrollbar">
              {["All", ...categories].map((cat, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-[10px] font-mono px-3.5 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? "bg-gold border-gold text-charcoal font-semibold"
                      : "bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Master SKUs Table list panel */}
          <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl shadow-sm overflow-hidden select-none">
            <div className="max-h-[500px] overflow-y-auto premium-scrollbar">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="bg-neutral-50/80 border-b border-neutral-100 text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                    <th className="p-4">SKU Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4 text-right">Selling Price</th>
                    <th className="p-4 text-right">Stock Status</th>
                    <th className="p-4 text-center">Barcode Label</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50">
                  {filteredCatalogProducts.map((p) => {
                    const isOutOfStock = p.stockQuantity === 0;
                    const isLowStock = p.stockQuantity <= p.lowStockLimit && p.stockQuantity > 0;
                    
                    return (
                      <tr key={p.id} className="hover:bg-neutral-50/50 transition-all">
                        {/* SKU Detail */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-10 h-10 object-cover rounded bg-neutral-100 border border-neutral-200"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-bold text-neutral-800 line-clamp-1">{p.name}</p>
                              <span className="text-[9px] font-mono text-neutral-400">Supplier: {p.supplierName}</span>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="p-4 font-medium text-neutral-500">{p.category}</td>

                        {/* Retail price */}
                        <td className="p-4 text-right font-bold text-charcoal font-serif">₹{p.sellingPrice}</td>

                        {/* Current Inventory stock count with warnings */}
                        <td className="p-4 text-right">
                          <div className="flex flex-col items-end">
                            <span className={`font-mono font-bold ${
                              isOutOfStock ? "text-red-600" : isLowStock ? "text-amber-600" : "text-neutral-700"
                            }`}>
                              {p.stockQuantity} pcs
                            </span>
                            
                            {isOutOfStock ? (
                              <span className="text-[8px] bg-red-100 text-red-600 px-1 py-0.5 rounded font-mono font-semibold uppercase mt-0.5">
                                NO STOCK
                              </span>
                            ) : isLowStock ? (
                              <span className="text-[8px] bg-amber-100 text-amber-700 px-1 py-0.5 rounded font-mono font-semibold uppercase mt-0.5 animate-pulse">
                                LOW LIMIT
                              </span>
                            ) : (
                              <span className="text-[8px] text-emerald-600 font-semibold font-mono uppercase mt-0.5">
                                HEALTHY
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Auto-barcode sequence display and single barcode print template matching */}
                        <td className="p-4 text-center">
                          <div className="flex flex-col items-center justify-center space-y-1">
                            <span className="font-mono text-[10px] text-charcoal bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded font-semibold tracking-wide">
                              {p.barcode}
                            </span>
                            <button
                              onClick={() => setPrintTargetProduct(p)}
                              className="text-[10px] font-mono text-gold-dark font-medium hover:underline flex items-center gap-1"
                            >
                              <Printer size={10} />
                              <span>Print label</span>
                            </button>
                          </div>
                        </td>

                        {/* Basic management tools */}
                        <td className="p-4 text-center">
                          <div className="flex justify-center space-x-1.5">
                            <button
                              onClick={() => setSelectedDetailProduct(p)}
                              title="View details, stock history & Restock"
                              className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center justify-center transition-all cursor-pointer font-bold"
                            >
                              <Eye size={11} />
                            </button>
                            <button
                              onClick={() => startEditProduct(p)}
                              title="Edit item information"
                              className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-600 hover:bg-gold hover:text-charcoal flex items-center justify-center transition-all cursor-pointer"
                            >
                              <Edit2 size={11} />
                            </button>
                            <button
                              onClick={() => deleteProduct(p.id)}
                              title="Delete SKU permanently"
                              className="w-7 h-7 rounded-lg bg-neutral-100 text-neutral-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center transition-all cursor-pointer"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredCatalogProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-neutral-400">
                        No catalog matching SKUs. Click "+ Add New Product" to expand catalog.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* VIEW 2: ADD PRODUCT & VIEW 3: EDIT PRODUCT DETAILS */}
      {(currentView === "Add Product" || currentView === "Edit Product") && (
        <form onSubmit={currentView === "Add Product" ? handleCreateProduct : handleEditProductSubmit} className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="border-b border-neutral-100 pb-3 flex justify-between items-center">
            <h3 className="font-serif text-lg font-bold text-charcoal">
              {currentView === "Add Product" ? "Register New SKU Product" : "Modifying SKU Database Code"}
            </h3>
            <button
              type="button"
              onClick={() => { setCurrentView("Catalog"); resetForm(); }}
              className="text-xs text-neutral-400 hover:text-neutral-600"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Stock details */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Product Name</span>
              <input
                type="text"
                required
                placeholder="e.g. Silk Thread Bridal Bangles"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Category Segment</span>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              >
                {categories.map((c, idx) => (
                  <option key={idx} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Selling Price (₹ Customer Rate)</span>
              <input
                type="number"
                required
                placeholder="₹ Retail Rate"
                value={formSellingPrice}
                onChange={(e) => setFormSellingPrice(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Purchase Price (₹ Wholesale Cost)</span>
              <input
                type="number"
                required
                placeholder="₹ Your Cost Price"
                value={formPurchasePrice}
                onChange={(e) => setFormPurchasePrice(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Stock Quantity (Received pcs)</span>
              <input
                type="number"
                required
                placeholder="Initial pcs on-shelf"
                value={formStock}
                onChange={(e) => setFormStock(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Low Stock Limit (Triggers Alert)</span>
              <input
                type="number"
                required
                placeholder="e.g. 5"
                value={formLowStock}
                onChange={(e) => setFormLowStock(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Product Image URL (Optional)</span>
              <input
                type="text"
                placeholder="Leave blank for standard placeholder visual"
                value={formImage}
                onChange={(e) => setFormImage(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Description</span>
              <textarea
                placeholder="Details of material quality, color parameters or length metric..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none h-20"
              />
            </div>

            {/* Supplier inputs removed for V0/V1 (to be added in future versions if required) */}

          </div>

          <div className="bg-neutral-50 p-4 rounded-xl text-[11px] text-neutral-500 font-mono flex items-center gap-2">
            <Barcode size={13} className="text-gold" />
            <span>
              {currentView === "Add Product" 
                ? "Barcode Sequence SLSFXXXXXX will be automatically computed upon submitting this form." 
                : `Currently preserving unique barcode allocation: ${editingProduct?.barcode}`}
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-gold hover:bg-gold-dark text-black font-semibold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 size={14} />
            <span>{currentView === "Add Product" ? "Submit To Stock DB" : "Update Profile Records"}</span>
          </button>
        </form>
      )}

    </div>
  );
}
