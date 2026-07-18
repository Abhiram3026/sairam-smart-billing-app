import React, { useState } from "react";
import { 
  Search, 
  Trash2, 
  Eye, 
  Share2, 
  Copy, 
  Download, 
  RotateCcw, 
  FileText, 
  Clock, 
  Calendar, 
  UserCheck,
  MessageSquare
} from "lucide-react";
import { Bill, Product } from "../types";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { buildInvoicePdf } from "../lib/pdfHelper";
import { formatWhatsAppMessage } from "../lib/whatsappHelper";

interface HistoryScreenProps {
  bills: Bill[];
  setBills: React.Dispatch<React.SetStateAction<Bill[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  onDuplicateBill: (bill: Bill) => void;
  onViewBillDetails: (bill: Bill) => void;
}

export default function HistoryScreen({
  bills,
  setBills,
  products,
  setProducts,
  onDuplicateBill,
  onViewBillDetails
}: HistoryScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"All" | "Today" | "This Week" | "This Month" | "Custom">("All");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const handleCancelBill = (billId: string) => {
    const targetBill = bills.find(b => b.id === billId);
    if (!targetBill) return;

    if (targetBill.status === "CANCELLED") {
      alert("This bill is already cancelled.");
      return;
    }

    if (confirm(`Are you sure you want to cancel ${targetBill.billNumber}? This will automatically RESTOCK all items back into your active inventory.`)) {
      // 1. Mark bill as CANCELLED
      setBills(prev => prev.map(b => b.id === billId ? { ...b, status: "CANCELLED" } : b));

      // 2. Return items back to stock
      setProducts(prevProducts => {
        return prevProducts.map(p => {
          const billedItem = targetBill.items.find(item => item.productId === p.id);
          if (billedItem) {
            const recoveryLog = {
              id: `cancel-${Math.random().toString(36).substr(2, 9)}`,
              type: "CANCEL" as const,
              quantity: billedItem.quantity,
              notes: `Refund recovery from cancelled Bill: ${targetBill.billNumber}`,
              date: "2026-06-21",
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            const updatedHistory = [recoveryLog, ...(p.stockHistory || [
              {
                id: "init-1",
                type: "INITIAL" as const,
                quantity: p.stockQuantity,
                notes: "Baseline catalog sync",
                date: "2026-06-21",
                time: "10:00 AM"
              }
            ])];
            return {
              ...p,
              stockQuantity: p.stockQuantity + billedItem.quantity,
              stockHistory: updatedHistory
            };
          }
          return p;
        });
      });

      alert(`Bill ${targetBill.billNumber} successfully cancelled. Stock recovered.`);
    }
  };

  const handlePdfShare = async (bill: Bill) => {
    try {
      const cleanBillNumber = bill.billNumber.includes("-") ? bill.billNumber.replace("-", "_") : `SLSF_${bill.billNumber}`;
      const fileNameForShare = `Invoice_${cleanBillNumber}.pdf`;
      const doc = await buildInvoicePdf(bill, bill.billNumber, bill.date, bill.time);
      const pdfBlob = doc.output("blob");

      const shortText = formatWhatsAppMessage(bill, bill.billNumber, bill.date, bill.time);

      const isNative = Capacitor.isNativePlatform();

      if (isNative) {
        const reader = new FileReader();
        reader.readAsDataURL(pdfBlob);
        reader.onloadend = async () => {
          try {
            const base64data = reader.result as string;
            const base64Content = base64data.split(",")[1];
            
            // Write real PDF file to cache directory safely
            const writeResult = await Filesystem.writeFile({
              path: fileNameForShare,
              data: base64Content,
              directory: Directory.Cache,
            });

            // Share real attachment directly!
            await Share.share({
              title: `Invoice SLSF ${bill.billNumber}`,
              text: shortText,
              url: writeResult.uri,
              dialogTitle: `Share Invoice ${bill.billNumber}`
            });

            // Clean up cached PDF
            try {
              await Filesystem.deleteFile({
                path: fileNameForShare,
                directory: Directory.Cache
              });
            } catch (delErr) {
              console.error("Cleanup of temporary Cached PDF failed:", delErr);
            }
          } catch (err) {
            console.error("Capacitor Filesystem/Share Plugin failed:", err);
          }
        };
      } else {
        // Browser: Automatically download the PDF
        doc.save(fileNameForShare);
      }
    } catch (err) {
      console.error("PDF generation or sharing failed:", err);
      alert("Error sharing invoice PDF. Please try again.");
    }
  };

  const handleQuickWhatsApp = (bill: Bill) => {
    const customerPhoneClean = bill.customerPhone ? bill.customerPhone.replace(/\D/g, "") : "";
    const hasValidPhone = customerPhoneClean.length >= 10;

    const shortText = formatWhatsAppMessage(bill, bill.billNumber, bill.date, bill.time);

    const encodedText = encodeURIComponent(shortText);
    const cleanPhone = customerPhoneClean.length === 10 ? `91${customerPhoneClean}` : customerPhoneClean;
    const waDirectUrl = hasValidPhone 
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://api.whatsapp.com/send?text=${encodedText}`;

    window.open(waDirectUrl, "_blank");
  };

  const handleExportPDF = (bill: Bill) => {
    const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(bill, null, 2))}`;
    const dlAnchorElem = document.createElement("a");
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `SLSF_Ledger_${bill.billNumber}.json`);
    dlAnchorElem.click();
  };

  // Filter bills based on date and queries
  const filteredBills = bills.filter(b => {
    // Search query matching
    const matchesQuery = b.billNumber.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         b.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         b.customerPhone.includes(searchQuery) ||
                         b.createdBy.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesQuery) return false;

    // Date calculations
    const today = "2026-06-21"; // Anchored target system time
    if (dateFilter === "All") return true;

    if (dateFilter === "Today") {
      return b.date === today;
    }

    if (dateFilter === "This Week") {
      // In this realistic POS mock, simulate matching current month prefix
      return b.date.startsWith("2026-06");
    }

    if (dateFilter === "This Month") {
      return b.date.startsWith("2026-06") || b.date.startsWith("2026-05");
    }

    if (dateFilter === "Custom" && customStartDate && customEndDate) {
      return b.date >= customStartDate && b.date <= customEndDate;
    }

    return true;
  });

  return (
    <div className="space-y-5 font-sans select-none">
      
      {/* Search and interactive filter triggers */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={14} />
          <input
            type="text"
            placeholder="Search transactions by Bill No, Customer Name, Staff, or Phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl py-3 pl-10 pr-4 text-charcoal focus:outline-none focus:ring-1 focus:ring-gold"
          />
        </div>

        {/* Date chips selector */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider mr-2">Filter Period:</span>
          {(["All", "Today", "This Week", "This Month", "Custom"] as const).map((filterOpt, idx) => (
            <button
              key={idx}
              onClick={() => setDateFilter(filterOpt)}
              className={`text-[10px] font-mono px-3.5 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap ${
                dateFilter === filterOpt
                  ? "bg-gold border-gold text-charcoal font-semibold"
                  : "bg-white border-neutral-200 text-neutral-500 hover:border-neutral-300"
              }`}
            >
              {filterOpt}
            </button>
          ))}
        </div>

        {/* Custom date range controls */}
        {dateFilter === "Custom" && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-dotted border-neutral-150">
            <div className="space-y-1">
              <span className="text-[9px] text-neutral-400 font-mono uppercase">Start Date</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-2.5 text-xs text-charcoal font-mono"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[9px] text-neutral-400 font-mono uppercase">End Date</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl p-2.5 text-xs text-charcoal font-mono"
              />
            </div>
          </div>
        )}
      </div>

      {/* Transaction Logs display */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="max-h-[500px] overflow-y-auto premium-scrollbar divide-y divide-neutral-50 p-1">
          {filteredBills.map((b) => {
            const isCancelled = b.status === "CANCELLED";
            const itemsCount = b.items.reduce((sum, item) => sum + item.quantity, 0);

            return (
              <div 
                key={b.id} 
                className={`p-4 hover:bg-neutral-50/40 rounded-xl border border-transparent hover:border-neutral-100 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isCancelled ? "opacity-60 bg-red-50/10" : ""
                }`}
              >
                {/* Invoice primary details */}
                <div className="space-y-1.5 flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-charcoal">{b.billNumber}</span>
                    
                    <span className={`text-[8px] font-semibold font-mono tracking-wider px-2 py-0.5 rounded uppercase ${
                      isCancelled
                        ? "bg-red-100 text-red-600"
                        : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {b.status}
                    </span>

                    <span className="text-[9px] text-neutral-400 px-1 bg-neutral-100 rounded font-mono">
                      {b.paymentMethod}
                    </span>
                  </div>

                  <h4 className="font-sans text-sm font-bold text-neutral-800 tracking-tight">
                    {b.customerName}
                    <span className="text-[10px] text-neutral-400 font-mono font-medium block md:inline md:ml-2">
                      ({b.customerPhone})
                    </span>
                  </h4>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-400 font-mono">
                    <span className="flex items-center gap-1">
                      <Clock size={10} />
                      <span>{b.date} • {b.time}</span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <UserCheck size={10} />
                      <span>By: {b.createdBy}</span>
                    </span>
                    <span>•</span>
                    <span>{itemsCount} items sold</span>
                  </div>
                </div>

                {/* Pricing aggregate and action control hubs */}
                <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2.5">
                  <div className="text-left md:text-right">
                    <span className="block text-[8px] text-neutral-400 font-mono uppercase">Grand Total billing</span>
                    <span className={`text-base font-bold font-sans ${isCancelled ? "line-through text-neutral-400" : "text-charcoal"}`}>
                      ₹{b.grandTotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Actions bar */}
                  <div className="flex space-x-1.5">
                    <button
                      onClick={() => onViewBillDetails(b)}
                      title="View bill invoice in recipient dark frame"
                      className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-gold hover:text-charcoal text-neutral-600 flex items-center justify-center transition-all cursor-pointer"
                    >
                      <Eye size={12} />
                    </button>
                    {!isCancelled && (
                      <>
                        <button
                          onClick={() => handlePdfShare(b)}
                          title="Send PDF (Android Share)"
                          className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-emerald-500 hover:text-white text-neutral-600 flex items-center justify-center transition-all cursor-pointer"
                        >
                          <FileText size={12} />
                        </button>
                        <button
                          onClick={() => handleQuickWhatsApp(b)}
                          title="Quick WhatsApp (Direct Chat)"
                          className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-teal-500 hover:text-white text-neutral-600 flex items-center justify-center transition-all cursor-pointer"
                        >
                          <MessageSquare size={12} />
                        </button>
                        <button
                          onClick={() => onDuplicateBill(b)}
                          title="Duplicate bill structure for fast editing"
                          className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-pink-100 hover:text-pink-600 text-neutral-500 flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Copy size={12} />
                        </button>
                        <button
                          onClick={() => handleCancelBill(b.id)}
                          title="Cancel transaction ledger entirely"
                          className="w-8 h-8 rounded-lg bg-neutral-100 hover:bg-red-50 hover:text-red-500 text-neutral-400 flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                    {isCancelled && (
                      <span className="text-[9px] font-mono font-medium text-red-500 bg-red-50 border border-red-100/50 px-2.5 py-1 rounded">
                        RELOADED TO SHELVES
                      </span>
                    )}
                  </div>
                </div>

              </div>
            );
          })}

          {filteredBills.length === 0 && (
            <p className="text-center py-12 text-neutral-400 text-xs">
              No sales transactions listed matching the filters. Draw some bills first.
            </p>
          )}
        </div>
      </div>

    </div>
  );
}
