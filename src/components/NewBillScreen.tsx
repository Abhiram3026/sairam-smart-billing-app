import React, { useState, useEffect, useRef } from "react";
import { 
  Search, 
  Plus, 
  Smartphone, 
  Trash2, 
  AlertCircle, 
  UserCheck, 
  ShoppingBag, 
  Tag, 
  Notebook, 
  Check, 
  FileText,
  Scan,
  Camera,
  CameraOff,
  Loader2,
  Upload
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { Capacitor } from "@capacitor/core";
import { Camera as CapCamera } from "@capacitor/camera";
import { Product, Customer, BillItem, PaymentMethod } from "../types";

interface NewBillScreenProps {
  products: Product[];
  customers: Customer[];
  activeBillItems: BillItem[];
  setActiveBillItems: React.Dispatch<React.SetStateAction<BillItem[]>>;
  selectedCustomer: { name: string; phone: string } | null;
  setSelectedCustomer: React.Dispatch<React.SetStateAction<{ name: string; phone: string } | null>>;
  onProceedToReceipt: (billData: {
    customerName: string;
    customerPhone: string;
    items: BillItem[];
    subtotal: number;
    overallDiscountPercent: number;
    overallDiscountAmount: number;
    grandTotal: number;
    paymentMethod: PaymentMethod;
    notes: string;
  }) => void;
}

export default function NewBillScreen({
  products,
  customers,
  activeBillItems,
  setActiveBillItems,
  selectedCustomer,
  setSelectedCustomer,
  onProceedToReceipt
}: NewBillScreenProps) {
  // Barcode Scanning State
  const [barcodeInput, setBarcodeInput] = useState("");
  const [showScanAnimation, setShowScanAnimation] = useState(false);
  const [scannerError, setScannerError] = useState("");

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  // Scan Barcode From Image features
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string>("");
  const [decodedBarcode, setDecodedBarcode] = useState<string>("");
  const [isDecodingImage, setIsDecodingImage] = useState<boolean>(false);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileQrCodeRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(err => console.error("Unmount cleanup failed: ", err));
      }
      if (fileQrCodeRef.current) {
        fileQrCodeRef.current = null;
      }
    };
  }, []);

  const handleImageDecode = async (file: File) => {
    setIsDecodingImage(true);
    setScannerError("");
    setDecodedBarcode("");
    setUploadSuccess(false);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedImagePreview(e.target?.result as string || "");
    };
    reader.readAsDataURL(file);

    try {
      const anchorId = "file-qrcode-anchor";
      let scanner = fileQrCodeRef.current;
      if (!scanner) {
        scanner = new Html5Qrcode(anchorId);
        fileQrCodeRef.current = scanner;
      }

      // decode barcode
      const decodedText = await scanner.scanFile(file, true);
      setDecodedBarcode(decodedText);
      setUploadSuccess(true);
      setIsDecodingImage(false);

      // Add decoded barcode to active bill directly!
      executeBarcodeAdd(decodedText);

      // Reset success banner eventually
      setTimeout(() => {
        setUploadSuccess(false);
      }, 4000);
    } catch (err) {
      console.error("Zxing file image decoding failed:", err);
      setScannerError("No valid barcode found in uploaded image.");
      setIsDecodingImage(false);
      setUploadSuccess(false);
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageDecode(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleImageDecode(file);
    }
  };

  const handleToggleCamera = async () => {
    if (isCameraActive) {
      if (html5QrCodeRef.current) {
        try {
          if (html5QrCodeRef.current.isScanning) {
            await html5QrCodeRef.current.stop();
          }
          setIsCameraActive(false);
        } catch (err) {
          console.error("Failed to stop scanner: ", err);
          setIsCameraActive(false);
        }
      }
    } else {
      setIsCameraLoading(true);
      setScannerError("");

      // Native Camera Permission handling for Capacitor APK
      if (Capacitor.isNativePlatform()) {
        try {
          console.log("Capacitor Native Mode: Checking camera permissions");
          const permStatus = await CapCamera.checkPermissions();
          console.log("Capacitor Camera Permission status:", permStatus);
          
          if (permStatus.camera !== "granted") {
            console.log("Requesting camera permission natively...");
            const reqStatus = await CapCamera.requestPermissions({ permissions: ["camera"] });
            console.log("Capacitor Camera Request result:", reqStatus);
            
            if (reqStatus.camera !== "granted") {
              setScannerError("Camera permission was denied. Please allow camera access in Settings.");
              setIsCameraLoading(false);
              return;
            }
          }
        } catch (permError) {
          console.error("Error handling native Capacitor camera permissions:", permError);
        }
      }

      // Allow minor container mounting delay
      setTimeout(async () => {
        try {
          const scannerInstance = new Html5Qrcode("camera-barcode-sensor");
          html5QrCodeRef.current = scannerInstance;
          
          await scannerInstance.start(
            { facingMode: "environment" },
            {
              fps: 15,
              qrbox: (w, h) => ({
                width: Math.min(w * 0.85, 270),
                height: Math.min(h * 0.45, 120)
              })
            },
            (decodedText) => {
              executeBarcodeAdd(decodedText);
              // Haptic feedback
              if (navigator.vibrate) {
                navigator.vibrate(80);
              }
            },
            () => {
              // Suppress raw frame-decoding exception messages
            }
          );
          setIsCameraActive(true);
          setIsCameraLoading(false);
        } catch (err) {
          console.error("Could not mount camera feed: ", err);
          setScannerError("Camera access rejected or camera is occupied. Please assign permissions.");
          setIsCameraActive(false);
          setIsCameraLoading(false);
        }
      }, 150);
    }
  };

  // Product Manual Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  
  // Custom item state
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [customDiscount, setCustomDiscount] = useState("0");

  // Customer state
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [existingCustomerFound, setExistingCustomerFound] = useState<Customer | null>(null);

  // Overall Discount & Payment state
  const [overallDiscountPercent, setOverallDiscountPercent] = useState<number>(0);
  const [overallDiscountAmount, setOverallDiscountAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("UPI");
  const [notes, setNotes] = useState("");

  // Search filter
  const categories = ["All", "Jewellery", "Cosmetics", "Gift Items", "Decorations", "Fancy Items"];

  const filteredSearchProducts = products.filter(p => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.barcode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  // Handle phone lookup
  useEffect(() => {
    if (customerPhone.length >= 10) {
      const match = customers.find(c => c.phone.replace(/\D/g, "") === customerPhone.replace(/\D/g, ""));
      if (match) {
        setExistingCustomerFound(match);
        setCustomerName(match.name);
        setSelectedCustomer({ name: match.name, phone: match.phone });
      } else {
        setExistingCustomerFound(null);
        setSelectedCustomer({ name: customerName || "Walk-In Customer", phone: customerPhone });
      }
    } else {
      setExistingCustomerFound(null);
      if (customerPhone.length > 0) {
        setSelectedCustomer({ name: customerName || "Walk-In Customer", phone: customerPhone });
      } else {
        setSelectedCustomer(null);
      }
    }
  }, [customerPhone, customers]);

  // Sync parent customer name
  const updateCustomerNameLocally = (name: string) => {
    setCustomerName(name);
    setSelectedCustomer(prev => prev ? { ...prev, name } : { name, phone: customerPhone });
  };

  // Barcode trigger effect (METHOD 1: Instant barcode scanning)
  const executeBarcodeAdd = (barcode: string) => {
    const match = products.find(p => p.barcode.trim().toUpperCase() === barcode.trim().toUpperCase());
    if (match) {
      // Check stock
      if (match.stockQuantity === 0) {
        setScannerError(`Product "${match.name}" is OUT OF STOCK. Add stock first.`);
        setTimeout(() => setScannerError(""), 3000);
        setBarcodeInput("");
        return;
      }

      setScannerError("");
      setShowScanAnimation(true);
      setTimeout(() => setShowScanAnimation(false), 800);

      addItemToBill({
        productId: match.id,
        name: match.name,
        price: match.sellingPrice,
        quantity: 1,
        discountPercent: 0,
        barcode: match.barcode
      });
      setBarcodeInput("");
    } else {
      setScannerError("Unrecognized barcode. Try manual search or custom item.");
      setTimeout(() => setScannerError(""), 3000);
    }
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (barcodeInput.trim()) {
      executeBarcodeAdd(barcodeInput.trim());
    }
  };

  // Add Item callback
  const addItemToBill = (newItem: Omit<BillItem, "id">) => {
    setActiveBillItems(prev => {
      // Check if product standard code already in items list
      if (newItem.productId) {
        const idx = prev.findIndex(item => item.productId === newItem.productId);
        if (idx !== -1) {
          const updated = [...prev];
          const stockAvailable = products.find(p => p.id === newItem.productId)?.stockQuantity ?? 999;
          if (updated[idx].quantity < stockAvailable) {
            updated[idx] = {
              ...updated[idx],
              quantity: updated[idx].quantity + 1
            };
          } else {
            setScannerError(`Maximum stock limit reached for ${newItem.name}`);
            setTimeout(() => setScannerError(""), 3000);
          }
          return updated;
        }
      }
      return [...prev, { ...newItem, id: Math.random().toString(36).substr(2, 9) }];
    });
  };

  // Modify quantities
  const updateItemQty = (id: string, qty: number) => {
    if (qty <= 0) {
      deleteItem(id);
      return;
    }
    setActiveBillItems(prev => prev.map(item => {
      if (item.id === id) {
        if (item.productId) {
          const match = products.find(p => p.id === item.productId);
          if (match && qty > match.stockQuantity) {
            return item; // Block going higher than stock
          }
        }
        return { ...item, quantity: qty };
      }
      return item;
    }));
  };

  const updateItemDiscount = (id: string, disc: number) => {
    const valid = Math.max(0, Math.min(100, disc));
    setActiveBillItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, discountPercent: valid };
      }
      return item;
    }));
  };

  const deleteItem = (id: string) => {
    setActiveBillItems(prev => prev.filter(item => item.id !== id));
  };

  // Custom addition trigger (METHOD 3)
  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName || !customPrice) return;
    
    addItemToBill({
      name: customName,
      price: parseFloat(customPrice) || 0,
      quantity: parseInt(customQty) || 1,
      discountPercent: parseFloat(customDiscount) || 0,
    });

    // Clear custom form
    setCustomName("");
    setCustomPrice("");
    setCustomQty("1");
    setCustomDiscount("0");
    setIsAddingCustom(false);
  };

  // Computes subtotal before any overall discounts
  const subtotal = activeBillItems.reduce((acc, item) => {
    const discountedPrice = item.price * (1 - item.discountPercent / 100);
    return acc + discountedPrice * item.quantity;
  }, 0);

  // Computes grandTotal after applying overall discounts
  const overallDiscountValFromPercent = subtotal * (overallDiscountPercent / 100);
  const totalOverallDiscount = overallDiscountValFromPercent + overallDiscountAmount;
  const grandTotal = Math.max(0, subtotal - totalOverallDiscount);

  const canProceed = activeBillItems.length > 0;

  const handleSubmitBillPreview = () => {
    if (!canProceed) return;
    onProceedToReceipt({
      customerName: customerName || "Walk-In Customer",
      customerPhone: customerPhone || "N/A",
      items: activeBillItems,
      subtotal,
      overallDiscountPercent,
      overallDiscountAmount,
      grandTotal,
      paymentMethod,
      notes
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-20 font-sans">
      
      {/* LEFT SECTION (Col 7): Customer Lookup, Scanner, manual additions */}
      <div className="lg:col-span-7 space-y-5">
        
        {/* Customer Profile lookup container */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm relative overflow-hidden">
          <div className="absolute right-3 top-3 w-8 h-8 rounded-full bg-neutral-50 flex items-center justify-center text-neutral-400">
            <Smartphone size={15} />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono mb-3">
            👤 1. Customer Context
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-500 font-medium tracking-wide">Phone Number (10 digit)</span>
              <input
                type="text"
                placeholder="Lookup e.g. 9876543210"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="w-full bg-neutral-50 border border-neutral-200 text-xs text-charcoal font-mono rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold focus:border-gold"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-500 font-medium tracking-wide">Name</span>
              <input
                type="text"
                placeholder="Walk-In Customer"
                value={customerName}
                onChange={(e) => updateCustomerNameLocally(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 text-xs text-charcoal rounded-xl p-3 focus:outline-none"
              />
            </div>
          </div>

          {/* If recognized customer exists */}
          {existingCustomerFound && (
            <div className="mt-3.5 p-3 rounded-xl bg-gold/5 border border-gold/20 flex flex-col space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-[10px] uppercase font-mono font-bold text-gold-dark border-b border-gold/10 pb-1.5">
                <span>Loyal Customer Verified 💎</span>
                <span>Active profile index</span>
              </div>
              {(() => {
                let categoryLabel = "New";
                let categoryColor = "text-blue-700 bg-blue-50 border-blue-200/50";
                if (existingCustomerFound.totalSpending > 5000) {
                  categoryLabel = "Gold Member";
                  categoryColor = "text-amber-800 bg-amber-50 border-amber-200/50";
                } else if (existingCustomerFound.visitCount > 1) {
                  categoryLabel = "Returning";
                  categoryColor = "text-emerald-700 bg-emerald-50 border-emerald-200/50";
                }
                return (
                  <div className="grid grid-cols-3 gap-2 text-[11px] text-neutral-600">
                    <div>
                      <span className="block text-[8px] text-neutral-400 font-mono">TOTAL WALLET SPEND</span>
                      <span className="font-bold text-charcoal">₹{existingCustomerFound.totalSpending.toLocaleString("en-IN")}</span>
                    </div>
                    <div>
                      <span className="block text-[8px] text-neutral-400 font-mono">VISITS COUNT</span>
                      <span className="font-bold text-charcoal">{existingCustomerFound.visitCount} visits</span>
                    </div>
                    <div>
                      <span className="block text-[8px] text-neutral-400 font-mono">CUSTOMER CATEGORY</span>
                      <span className={`inline-block font-mono text-[9px] font-black uppercase px-2 py-0.5 rounded border ${categoryColor}`}>
                        {categoryLabel}
                      </span>
                    </div>
                  </div>
                );
              })()}
              {existingCustomerFound.notes && (
                <div className="text-[10px] text-neutral-400 italic font-sans font-medium mt-1">
                  💡 Note: {existingCustomerFound.notes}
                </div>
              )}
            </div>
          )}
        </div>

        {/* METHOD 1: REAL CAMERA & PHYSICAL BARCODE TERMINAL */}
        <div className="bg-neutral-950 text-white rounded-2xl p-5 shadow-lg border border-neutral-900 relative overflow-hidden">
          
          {/* Laser animated visual when barcode matched */}
          {showScanAnimation && (
            <div className="absolute inset-x-0 top-1/2 h-0.5 bg-red-500 shadow-[0_0_12px_#ef4444] z-15 animate-bounce" />
          )}

          <div className="flex justify-between items-center mb-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold font-mono flex items-center gap-1.5">
              <Scan size={14} className="animate-pulse text-gold" />
              <span>Real-Time Barcode Scanner</span>
            </h3>
            <span className="text-[8px] font-mono tracking-widest text-[#F3E5AB] bg-gold/10 border border-gold/25 px-2.5 py-0.5 rounded-full uppercase">
              Hybrid WebRTC POS
            </span>
          </div>

          {/* Camera & Image Scanners */}
          <div className="mb-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleToggleCamera}
                disabled={isCameraLoading}
                className={`py-2.5 px-3 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isCameraActive 
                    ? "bg-red-500 hover:bg-red-600 text-white" 
                    : "bg-gold hover:bg-gold-dark text-neutral-950"
                }`}
              >
                {isCameraLoading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Configuring...</span>
                  </>
                ) : isCameraActive ? (
                  <>
                    <CameraOff size={14} />
                    <span>Stop Camera</span>
                  </>
                ) : (
                  <>
                    <Camera size={14} />
                    <span>Start Live Camera</span>
                  </>
                )}
              </button>

              <div>
                <label 
                  htmlFor="barcode-image-upload" 
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all border text-center ${
                    isDragging 
                      ? "bg-gold border-gold text-neutral-950" 
                      : "bg-neutral-900 hover:bg-neutral-800 text-gold border-neutral-800"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {isDecodingImage ? (
                    <>
                      <Loader2 size={12} className="animate-spin text-gold" />
                      <span className="truncate">Decoding Image...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={12} />
                      <span className="truncate">{isDragging ? "Drop here!" : "Upload Barcode"}</span>
                    </>
                  )}
                </label>
                <input 
                  id="barcode-image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Hidden scanning anchor needed by html5-qrcode file reader */}
            <div id="file-qrcode-anchor" className="absolute opacity-0 pointer-events-none w-1 h-1" />

            {/* Image Scanner Preview Banner */}
            {uploadedImagePreview && (
              <div className="bg-neutral-900 border border-neutral-850 rounded-xl p-3 space-y-2.5 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono text-neutral-400 font-bold uppercase tracking-wider">Image Input Track</span>
                  {uploadSuccess && (
                    <span className="inline-flex items-center gap-1 text-[8px] font-mono font-black text-emerald-400 bg-emerald-950/50 border border-emerald-900/50 px-2 py-0.5 rounded uppercase">
                      <Check size={8} className="stroke-[3]" /> MATCHED ADDED
                    </span>
                  )}
                </div>
                
                <div className="flex gap-3 items-center min-w-0">
                  <div className="w-10 h-10 bg-black rounded border border-neutral-800 flex-shrink-0 relative overflow-hidden">
                    <img 
                      src={uploadedImagePreview} 
                      alt="Uploaded barcode preview" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    {isDecodingImage ? (
                      <div className="flex items-center gap-1.5 text-neutral-400 font-mono text-[9px]">
                        <Loader2 size={10} className="animate-spin text-gold" />
                        <span>Extracting code modules...</span>
                      </div>
                    ) : decodedBarcode ? (
                      <div className="space-y-0.5">
                        <span className="block text-[8px] font-mono text-neutral-500 uppercase">Decoded Barcode</span>
                        <code className="text-[10px] bg-black/40 border border-neutral-800 px-1.5 py-0.5 rounded font-mono text-gold font-bold line-clamp-1 break-all select-all">
                          {decodedBarcode}
                        </code>
                      </div>
                    ) : (
                      <span className="text-[9px] text-red-400 font-mono flex items-center gap-1">
                        <AlertCircle size={10} className="flex-shrink-0" />
                        <span className="truncate flex-1">No barcode found.</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Live Feed Container */}
            {(isCameraActive || isCameraLoading) && (
              <div className="mt-3 border border-neutral-800 rounded-xl overflow-hidden bg-black relative max-w-full">
                {/* Custom aiming grid overlay */}
                <div className="absolute inset-0 border-[3px] border-gold/10 pointer-events-none z-10 flex flex-col justify-between p-4">
                  <div className="flex justify-between">
                    <div className="w-4 h-4 border-t-2 border-l-2 border-gold" />
                    <div className="w-4 h-4 border-t-2 border-r-2 border-gold" />
                  </div>
                  {/* Aiming Reticle Line */}
                  <div className="relative w-full h-[1px] bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse" />
                  <div className="flex justify-between">
                    <div className="w-4 h-4 border-b-2 border-l-2 border-gold" />
                    <div className="w-4 h-4 border-b-2 border-r-2 border-gold" />
                  </div>
                </div>
                <div id="camera-barcode-sensor" className="w-[100%] h-48 md:h-52 bg-black" />
                <p className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-mono text-neutral-400 bg-neutral-950/80 px-2 py-0.5 rounded border border-neutral-800 z-10 text-center whitespace-nowrap">
                  Position barcode clearly inside the yellow border boxes
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleBarcodeSubmit} className="flex gap-2.5">
            <input
              type="text"
              placeholder="Laser scan barcode here... (e.g. SLSF000001)"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="flex-1 bg-neutral-900 border border-neutral-800 text-xs rounded-xl p-3 text-gold font-mono tracking-wider focus:outline-none focus:ring-1 focus:ring-gold focus:border-gold placeholder-neutral-600"
            />
            <button
              type="submit"
              className="bg-neutral-850 text-[#FAFAFA] border border-neutral-800 text-xs px-4 rounded-xl hover:bg-neutral-800 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Scan Match</span>
            </button>
          </form>

          {scannerError && (
            <p className="text-[11px] text-red-400 font-sans mt-2 font-medium flex items-center gap-1">
              <AlertCircle size={10} />
              <span>{scannerError}</span>
            </p>
          )}

          {/* Quick simulation pills for fancy store barcodes so non-tech user can tap to simulate barcode matching instantly */}
          <div className="mt-4 border-t border-neutral-900 pt-3">
            <p className="text-[9px] text-neutral-500 font-mono uppercase tracking-[0.05em] mb-1.5 flex items-center justify-between">
              <span>💡 Tap to simulate secondary laser scan:</span>
              <span className="text-[8px] bg-neutral-900 text-neutral-400 border border-neutral-850 px-1.5 rounded">Active Mocks</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {products.slice(0, 4).map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => executeBarcodeAdd(p.barcode)}
                  className="bg-neutral-900 hover:bg-neutral-855 hover:border-gold/25 text-[9px] font-mono text-neutral-300 py-1.5 px-2.5 rounded-lg border border-neutral-800 hover:text-gold transition-all cursor-pointer shadow-sm text-left truncate"
                >
                  <span className="font-bold text-gold">{p.barcode}:</span> {p.name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* METHOD 2 & 3: manual adding & filtering search list */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
              📦 2. Add via Search and Category Filter
            </h3>
            <button
              onClick={() => setIsAddingCustom(!isAddingCustom)}
              className="text-[10px] font-mono bg-neutral-100 text-charcoal font-semibold hover:bg-gold hover:text-charcoal px-2.5 py-1 rounded-full border border-neutral-200 flex items-center gap-1 transition-all cursor-pointer"
            >
              <Plus size={10} />
              <span>Add Custom Charge (Gift wrap etc)</span>
            </button>
          </div>

          {/* CUSTOM ITEM PANEL DRAW SHEET (METHOD 3) */}
          {isAddingCustom && (
            <form onSubmit={handleAddCustomSubmit} className="bg-neutral-950 text-white rounded-xl p-4 border border-neutral-900 mb-4 space-y-3">
              <div className="flex justify-between items-center border-b border-neutral-900 pb-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-gold-light">Add Custom Service / Order Item</span>
                <button
                  type="button"
                  onClick={() => setIsAddingCustom(false)}
                  className="text-[10px] text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[9px] text-neutral-500 font-mono uppercase">Item / Service Name</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Golden Gift Box Wrapper"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[9px] text-neutral-500 font-mono uppercase">Selling Price (₹)</span>
                  <input
                    type="number"
                    required
                    placeholder="250"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[9px] text-neutral-500 font-mono uppercase">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[9px] text-neutral-500 font-mono uppercase">Item Discount %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0"
                    value={customDiscount}
                    onChange={(e) => setCustomDiscount(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-gold text-charcoal font-semibold text-xs py-2.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer hover:bg-gold-dark"
              >
                <Plus size={12} />
                <span>Add Custom Item</span>
              </button>
            </form>
          )}

          {/* Search filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={14} />
              <input
                type="text"
                placeholder="Search catalog by product name, category, or barcode..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowProductDropdown(true);
                }}
                onFocus={() => setShowProductDropdown(true)}
                className="w-full bg-neutral-50 border border-neutral-200 text-xs rounded-xl py-3 pl-10 pr-4 text-charcoal focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            {/* Category horizontal scroll selection tab chips */}
            <div className="flex space-x-1.5 overflow-x-auto pb-1 premium-scrollbar select-none">
              {categories.map((cat, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setShowProductDropdown(true);
                  }}
                  className={`text-[10px] font-mono whitespace-nowrap px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-gold border-gold text-charcoal font-semibold"
                      : "bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Matching Products catalog display sheet */}
            {showProductDropdown && (
              <div className="border border-neutral-100 rounded-xl max-h-72 overflow-y-auto premium-scrollbar bg-[#FAFAFA] p-1 space-y-1">
                {filteredSearchProducts.map((p) => {
                  const isOutOfStock = p.stockQuantity === 0;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                        isOutOfStock 
                          ? "bg-red-50/40 border-red-100/50 opacity-60" 
                          : "bg-white border-neutral-100 hover:bg-neutral-50 hover:border-gold/20"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-10 object-cover rounded bg-neutral-100 border border-neutral-200"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="text-xs font-bold text-neutral-800 line-clamp-1">{p.name}</p>
                          <div className="flex items-center gap-2 text-[10px] text-neutral-500 font-mono">
                            <span className="text-gold-dark font-semibold">₹{p.sellingPrice}</span>
                            <span>•</span>
                            <span>{p.category}</span>
                            <span>•</span>
                            <span>Code: {p.barcode}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-right">
                        {isOutOfStock ? (
                          <span className="text-[8px] font-mono bg-red-600 text-white font-semibold px-2 py-1 rounded">
                            NO STOCK
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              addItemToBill({
                                productId: p.id,
                                name: p.name,
                                price: p.sellingPrice,
                                quantity: 1,
                                discountPercent: 0,
                                barcode: p.barcode
                              });
                            }}
                            className="bg-charcoal text-white hover:bg-gold hover:text-charcoal text-[10px] font-mono py-1.5 px-3 rounded-lg flex items-center gap-1 transition-all font-semibold cursor-pointer"
                          >
                            <Plus size={10} />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {filteredSearchProducts.length === 0 && (
                  <p className="text-center py-5 text-neutral-400 text-xs font-sans">
                    No matching products found. Try adding as a Custom Service item.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* RIGHT SECTION (Col 5): Active Sales Basket items and live payment checkout */}
      <div className="lg:col-span-5 flex flex-col space-y-5">
        
        {/* Sales ledger basket */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm flex-1 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono flex items-center gap-1.5">
                <ShoppingBag size={13} className="text-gold-dark" />
                <span>3. Active Invoice Ledger ({activeBillItems.length} items)</span>
              </h3>
              {activeBillItems.length > 0 && (
                <button
                  onClick={() => setActiveBillItems([])}
                  className="text-[10px] text-red-500 hover:underline flex items-center gap-1"
                >
                  <Trash2 size={10} />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {/* List active sales items */}
            <div className="space-y-3 max-h-96 overflow-y-auto premium-scrollbar pr-1 select-none">
              {activeBillItems.map((item) => {
                const discountedUnitPrice = item.price * (1 - item.discountPercent / 100);
                const subTotalItem = discountedUnitPrice * item.quantity;
                const productImg = products.find(p => p.id === item.productId)?.image || "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=150&q=80";
                return (
                  <div key={item.id} className="p-3 bg-neutral-50/50 rounded-xl border border-neutral-100 flex flex-col space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-2 min-w-0 pr-2">
                        <img
                          src={productImg}
                          alt={item.name}
                          className="w-10 h-10 object-cover rounded bg-white border border-neutral-150 flex-none"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-neutral-800 line-clamp-2">{item.name}</p>
                          {item.barcode && (
                            <p className="text-[9px] font-mono text-neutral-400">Barcode: {item.barcode}</p>
                          )}
                          <span className="text-[10px] font-serif text-gold-dark font-medium leading-none block mt-1">
                            ₹{item.price} {item.discountPercent > 0 && `(-${item.discountPercent}%)`} = ₹{discountedUnitPrice.toFixed(0)} /pc
                          </span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="text-neutral-300 hover:text-red-500 transition-all cursor-pointer p-1"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-center pt-1 border-t border-dashed border-neutral-200">
                      
                      {/* Quantity change buttons */}
                      <div className="col-span-6 flex items-center space-x-1.5">
                        <button
                          onClick={() => updateItemQty(item.id, item.quantity - 1)}
                          className="w-6 h-6 rounded bg-neutral-200 border border-neutral-300 flex items-center justify-center font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-mono font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateItemQty(item.id, item.quantity + 1)}
                          className="w-6 h-6 rounded bg-neutral-200 border border-neutral-300 flex items-center justify-center font-bold text-xs"
                        >
                          +
                        </button>
                      </div>

                      {/* Item discount percent */}
                      <div className="col-span-3">
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="Disc%"
                            value={item.discountPercent || ""}
                            onChange={(e) => updateItemDiscount(item.id, parseInt(e.target.value) || 0)}
                            className="w-full bg-white border border-neutral-200 text-center text-[10px] font-mono rounded py-1"
                          />
                        </div>
                      </div>

                      {/* Cumulative Price */}
                      <p className="col-span-3 text-right font-sans text-xs font-bold text-charcoal">
                        ₹{subTotalItem.toFixed(0)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {activeBillItems.length === 0 && (
                <div className="flex flex-col items-center justify-center text-center py-12 text-neutral-400">
                  <ShoppingBag size={32} className="text-neutral-200 mb-2" />
                  <p className="text-xs">No products added yet.</p>
                  <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Scan a barcode or search products above to start checkout.</p>
                </div>
              )}
            </div>
          </div>

          {/* Subtotals & Payment Mode Setup section */}
          <div className="mt-6 border-t border-dashed border-neutral-200 pt-4 space-y-4">
            
            {/* Overall Discount Input row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block flex items-center gap-1">
                  <Tag size={10} />
                  <span>Subtotal Disc%</span>
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="20% discount"
                  value={overallDiscountPercent || ""}
                  onChange={(e) => setOverallDiscountPercent(parseInt(e.target.value) || 0)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-xs font-sans rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block flex items-center gap-1">
                  <span>Additional Disc Amt (₹)</span>
                </span>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. ₹50 flat"
                  value={overallDiscountAmount || ""}
                  onChange={(e) => setOverallDiscountAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-neutral-50 border border-neutral-200 text-xs font-sans rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>
            </div>

            {/* Billing Internal Notes */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block flex items-center gap-1">
                <Notebook size={10} />
                <span>Internal Billing Notes (Optional)</span>
              </span>
              <input
                type="text"
                placeholder="e.g. Spl packaging request, home delivery"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">
                🔴 Payment Mode Select
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(["Cash", "UPI", "Card", "Split"] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`pyr-2 py-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                      paymentMethod === method
                        ? "bg-charcoal text-[#FFFFFF] border-charcoal font-bold shadow-md"
                        : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Checkout Pricing breakdown and grand total button */}
            <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 flex flex-col space-y-2">
              <div className="flex justify-between items-center text-xs text-neutral-500 font-sans">
                <span>Items Subtotal:</span>
                <span className="font-mono">₹{subtotal.toFixed(0)}</span>
              </div>
              
              {totalOverallDiscount > 0 && (
                <div className="flex justify-between items-center text-xs text-emerald-600 font-sans font-medium">
                  <span>Grand Total Bill Discounts:</span>
                  <span className="font-mono">-₹{totalOverallDiscount.toFixed(0)}</span>
                </div>
              )}

              <div className="flex justify-between items-center border-t border-neutral-200/65 pt-2.5">
                <span className="text-xs uppercase font-sans font-bold text-neutral-500">Live Grand Total:</span>
                <span className="font-sans text-2xl font-bold text-charcoal">
                  ₹{grandTotal.toFixed(0)}
                </span>
              </div>
            </div>

            <button
              onClick={handleSubmitBillPreview}
              disabled={!canProceed}
              className="w-full py-4 bg-gold hover:bg-gold-dark text-black font-semibold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:bg-neutral-100 disabled:text-neutral-400 disabled:shadow-none"
            >
              <FileText size={16} />
              <span>Proceed to Receipt Preview</span>
            </button>

          </div>
        </div>

      </div>

    </div>
  );
}
