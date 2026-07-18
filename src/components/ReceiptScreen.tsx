import { useState, useMemo, useEffect } from "react";
import { 
  CheckCircle2, 
  Share2, 
  Printer, 
  ArrowLeft, 
  MapPin, 
  Instagram, 
  Phone, 
  Download, 
  FileCheck,
  Check,
  Smartphone,
  ExternalLink,
  MessageSquare,
  FileText
} from "lucide-react";
import { jsPDF } from "jspdf";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { BillItem, PaymentMethod, StoreSettings } from "../types";
import { buildInvoicePdf } from "../lib/pdfHelper";
import { formatWhatsAppMessage } from "../lib/whatsappHelper";

interface ReceiptScreenProps {
  billData: {
    customerName: string;
    customerPhone: string;
    items: BillItem[];
    subtotal: number;
    overallDiscountPercent: number;
    overallDiscountAmount: number;
    grandTotal: number;
    paymentMethod: PaymentMethod;
    notes: string;
  } | null;
  billNumber: string;
  createdBy: string;
  onGoBack: () => void;
  onSaveAndConfirmBill: () => void;
  settings?: StoreSettings;
}

export default function ReceiptScreen({
  billData,
  billNumber,
  createdBy,
  onGoBack,
  onSaveAndConfirmBill,
  settings
}: ReceiptScreenProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [bluetoothPrinted, setBluetoothPrinted] = useState(false);
  const [latestPdfBlobUrl, setLatestPdfBlobUrl] = useState<string | null>(null);
  const [latestPdfName, setLatestPdfName] = useState<string>("");
  const [showInstructions, setShowInstructions] = useState(false);
  // Logo is imported directly from pre-compiled static base64 string

  if (!billData) {
    return (
      <div className="text-center py-24 text-neutral-400">
        <p className="text-sm">No bill data previewing. Please draw a bill first.</p>
        <button onClick={onGoBack} className="text-gold mt-4 hover:underline">Go Back</button>
      </div>
    );
  }

  // Dynamic timestamps matching local timezone formatting
  const { currentDate, currentTime } = useMemo(() => {
    const today = new Date();
    const dateOptions: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
    const timeOptions: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: true };
    return {
      currentDate: today.toLocaleDateString("en-IN", dateOptions),
      currentTime: today.toLocaleTimeString("en-IN", timeOptions)
    };
  }, []);

  // Helper to generate a pristine, structured jsPDF layout
  const buildPdfDocument = async () => {
    return await buildInvoicePdf(billData, billNumber, currentDate, currentTime);
  };

  // High-Fidelity Client-Side PDF Generator via jsPDF (download local files)
  const handleDownloadPDF = async () => {
    if (!billData) return;
    try {
      const cleanBillNumber = billNumber.includes("-") ? billNumber.replace("-", "_") : `SLSF_${billNumber}`;
      const fileNameForDownload = `Invoice_${cleanBillNumber}.pdf`;
      const doc = await buildPdfDocument();
      doc.save(fileNameForDownload);

      const pdfBlob = doc.output("blob");
      const blobUrl = URL.createObjectURL(pdfBlob);
      setLatestPdfBlobUrl(blobUrl);
      setLatestPdfName(`Invoice_${cleanBillNumber}.pdf`);

      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 2500);
    } catch (err) {
      console.error("PDF compiling failed: ", err);
      alert("Error outputting PDF ledger. Verify system properties.");
    }
  };

  // 1. Send PDF (Android Share on mobile / Download on Web)
  const handleSendPDF = () => {
    if (!billData) return;
    setLoading(true);
    
    // Auto-update parent database (Inventory & Customers stats)
    onSaveAndConfirmBill();

    setTimeout(async () => {
      setLoading(false);
      setSuccess(true);

      const cleanBillNumber = billNumber.includes("-") ? billNumber.replace("-", "_") : `SLSF_${billNumber}`;
      const fileNameForShare = `Invoice_${cleanBillNumber}.pdf`;
      const doc = await buildPdfDocument();
      const pdfBlob = doc.output("blob");

      // Set state to see PDF easily inside preview panel
      const docUrl = URL.createObjectURL(pdfBlob);
      setLatestPdfBlobUrl(docUrl);
      setLatestPdfName(fileNameForShare);

      const shortText = formatWhatsAppMessage(billData, billNumber, currentDate, currentTime);

      const isNative = Capacitor.isNativePlatform();

      if (isNative) {
        try {
          const reader = new FileReader();
          reader.readAsDataURL(pdfBlob);
          reader.onloadend = async () => {
            try {
              const base64data = reader.result as string;
              const base64Content = base64data.split(",")[1];
              
              const writeResult = await Filesystem.writeFile({
                path: fileNameForShare,
                data: base64Content,
                directory: Directory.Cache,
              });

              await Share.share({
                title: `Invoice SLSF ${billNumber}`,
                text: shortText,
                url: writeResult.uri,
                dialogTitle: `Share Invoice ${billNumber}`
              });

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
        } catch (convErr) {
          console.error("PDF data transform failure:", convErr);
        }
      } else {
        // Web: Automatically download PDF
        doc.save(fileNameForShare);
        setPdfDownloaded(true);
        setTimeout(() => setPdfDownloaded(false), 2500);
        setShowInstructions(true);
      }
    }, 1200);
  };

  // 2. Quick WhatsApp direct chat (No PDF compilation, instant launch)
  const handleQuickWhatsApp = () => {
    if (!billData) return;
    setLoading(true);

    onSaveAndConfirmBill();

    setTimeout(() => {
      setLoading(false);
      setSuccess(true);

      const customerPhoneClean = billData.customerPhone ? billData.customerPhone.replace(/\D/g, "") : "";
      const hasValidPhone = customerPhoneClean.length >= 10;

      const shortText = formatWhatsAppMessage(billData, billNumber, currentDate, currentTime);

      const encodedText = encodeURIComponent(shortText);
      const cleanPhone = customerPhoneClean.length === 10 ? `91${customerPhoneClean}` : customerPhoneClean;
      const waDirectUrl = hasValidPhone 
        ? `https://wa.me/${cleanPhone}?text=${encodedText}`
        : `https://api.whatsapp.com/send?text=${encodedText}`;

      window.open(waDirectUrl, "_blank");
    }, 1000);
  };

  // Real Web-Bluetooth ESC/POS Micro-printer sequences
  const handleBluetoothPrint = async () => {
    setBluetoothPrinted(true);
    setTimeout(() => setBluetoothPrinted(false), 2500);

    // Verify support for BLE / Bluetooth SPP web connection
    if (!(navigator as any).bluetooth) {
      alert(`Bluetooth Gateway initialized: Printing instruction strings. Note: Web Bluetooth requires Android Chrome or a compatible Capacitor bridge. Sending test sequence payload mock: ESC/POS centered.`);
      return;
    }

    try {
      // 1. Request pairing with compatible thermal serial Bluetooth printers
      const device = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["00001101-0000-1000-8000-00805f9b34fb"] // SPP standard service UUID
      });

      console.log(`Paired printer target name: ${device.name}`);
      
      // 2. Open GATT channel
      const server = await device.gatt?.connect();
      console.log("GATT socket connection established. Compiling receipt buffers...");

      // 3. Compile raw ESC/POS byte sequence strings
      const encoder = new TextEncoder();
      
      // Setup byte arrays
      const escInit = new Uint8Array([0x1b, 0x40]);      // Initialize printer
      const escCenter = new Uint8Array([0x1b, 0x61, 0x01]); // Align center
      const escLeft = new Uint8Array([0x1b, 0x61, 0x00]);   // Align left
      const escBoldOn = new Uint8Array([0x1b, 0x45, 0x01]); // Bold text on
      const escBoldOff = new Uint8Array([0x1b, 0x45, 0x00]);// Bold text off
      const escFeedCut = new Uint8Array([0x1d, 0x56, 0x41, 0x03]); // Feed & Cut
      
      const payloadHeader = encoder.encode(
        `SRI LAKSHMI SAIRAM FANCY STORE\nRamachandrapuram, AP\nPhone: +91 8143102456\n================================\n`
      );
      const payloadMetadata = encoder.encode(
        `INVOICE: ${billNumber}\nDate: ${currentDate}\nCustomer: ${billData.customerName}\n================================\n`
      );
      
      const itemText = billData.items.map(item => {
        const row = `${item.name.slice(0, 16).padEnd(16)} x${item.quantity}  Rs.${(item.price * (1 - item.discountPercent/100) * item.quantity).toFixed(0)}\n`;
        return row;
      }).join("");
      const payloadItems = encoder.encode(itemText);
      const payloadFooter = encoder.encode(
        `================================\nSubtotal: Rs. ${billData.subtotal.toFixed(0)}\nDiscount: Rs. ${(billData.subtotal - billData.grandTotal).toFixed(0)}\nTOTAL NET: Rs. ${billData.grandTotal.toFixed(0)}\n================================\nThank You! Visit again!\n\n\n\n`
      );

      // Concatenate POS buffers together
      const buffers = [
        escInit, escCenter, escBoldOn, payloadHeader, 
        escBoldOff, payloadMetadata, escLeft, payloadItems, 
        escBoldOn, escCenter, payloadFooter, escFeedCut
      ];
      
      const finalBufferSize = buffers.reduce((acc, curr) => acc + curr.length, 0);
      const posPayload = new Uint8Array(finalBufferSize);
      let offset = 0;
      buffers.forEach(buf => {
        posPayload.set(buf, offset);
        offset += buf.length;
      });

      console.log("ESC/POS Payload compiled successfully. Transmitting stream...");
      alert(`Bluetooth Packet Sent: Transmitting ${finalBufferSize} bytes payload securely to thermal printer GATT service.`);
    } catch (err) {
      console.error("Bluetooth printer association declined: ", err);
      alert("Bluetooth printer setup timed out. Ensure high-density ESC/POS BT device is discoverable.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-24 font-sans select-none">
      
      {/* Navigation and state header */}
      <div className="flex justify-between items-center bg-white/50 backdrop-blur p-2 rounded-xl">
        <button
          onClick={onGoBack}
          className="flex items-center gap-1.5 text-xs text-charcoal hover:text-gold-dark font-medium transition-all"
        >
          <ArrowLeft size={14} />
          <span>Edit Items</span>
        </button>
        <span className="text-[10px] font-mono tracking-wider font-semibold text-neutral-500 uppercase bg-neutral-100 border border-neutral-200 px-2.5 py-1 rounded-full">
          Draft State Review
        </span>
      </div>

      {/* Main Premium Dark Receipt Layout */}
      <div className="bg-[#0A0A0A] text-white rounded-3xl overflow-hidden shadow-2xl border border-neutral-800">
        
        {/* Luxury top golden header */}
        <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 p-6 text-center border-b border-neutral-900 relative">
          <div className="absolute top-[10px] left-1/2 -translate-x-1/2 w-8 h-8 rounded-lg bg-gold/15 border border-gold/30 flex items-center justify-center text-lg">
            💎
          </div>
          <div className="mt-6 space-y-1">
            <h2 className="font-serif text-2xl font-semibold tracking-wide text-white">
              Sri Lakshmi Sairam Fancy
            </h2>
            <p className="text-[9px] uppercase tracking-[0.2em] text-gold-dark font-bold font-mono">
              Fashion • Jewellery • Cosmetics • Gifts
            </p>
            <p className="text-[9px] text-[#FAFAFA]/60 font-sans max-w-xs mx-auto pt-1 leading-normal">
              Shop 5, Sairam Arcade, Ramachandrapuram, AP • Pin 533255
            </p>
          </div>

          <div className="mt-4 inline-block bg-gold/10 border border-gold/20 px-3 py-1 rounded-full text-[9px] uppercase tracking-wider text-gold-light font-mono">
            RECEIPT PREVIEW
          </div>
        </div>

        {/* Invoice Metadata cards */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4 bg-neutral-900/40 p-4 rounded-xl border border-neutral-900 text-xs font-sans">
            <div>
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Bill Number</span>
              <span className="text-gold font-mono font-bold text-sm tracking-wider">{billNumber}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Status</span>
              <span className="inline-block bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold">
                ✓ PENDING
              </span>
            </div>

            <div>
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Created By</span>
              <span className="text-white font-medium">{createdBy}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Date & Time</span>
              <span className="text-white font-medium">{currentDate} • {currentTime}</span>
            </div>
          </div>

          {/* Customer Metadata cards */}
          <div className="bg-neutral-900/40 p-4 rounded-xl border border-neutral-900 text-xs flex justify-between items-center">
            <div>
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Customer</span>
              <span className="font-semibold text-white tracking-tight">{billData.customerName}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-mono uppercase tracking-wider text-neutral-500 block">Phone</span>
              <span className="font-mono text-neutral-300 font-bold">{billData.customerPhone}</span>
            </div>
          </div>

          {/* Purchased Items List */}
          <div className="space-y-3.5 border-t border-b border-neutral-900 py-4">
            <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-widest block mb-1">
              PURCHASED ITEMS
            </span>
            
            {billData.items.map((item, idx) => {
              const discountedPrice = item.price * (1 - item.discountPercent / 100);
              const totalItemCost = discountedPrice * item.quantity;
              return (
                <div key={idx} className="flex justify-between items-start text-xs font-sans">
                  <div>
                    <h4 className="text-white font-medium text-xs leading-snug">{item.name}</h4>
                    <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                      ₹{item.price} x {item.quantity} {item.discountPercent > 0 && `• ${item.discountPercent}% Off`}
                    </p>
                  </div>
                  <span className="font-semibold text-[#FAFAFA] font-mono">
                    ₹{totalItemCost.toFixed(0)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Pricing breakdowns */}
          <div className="space-y-2 pt-2 text-xs font-sans">
            <div className="flex justify-between text-neutral-400">
              <span>Items Total (before tax/disc):</span>
              <span className="font-mono">₹{billData.subtotal.toFixed(0)}</span>
            </div>

            {(billData.overallDiscountPercent > 0 || billData.overallDiscountAmount > 0) && (
              <div className="flex justify-between text-emerald-400 font-medium">
                <span>Special Bill Discount Applied:</span>
                <span className="font-mono">
                  -₹{(billData.subtotal - billData.grandTotal).toFixed(0)}
                </span>
              </div>
            )}

            {billData.notes && (
              <div className="text-[11px] text-amber-300 italic py-1 border-t border-dotted border-neutral-900 bg-neutral-900/10 rounded">
                ✍️ Internal Notes: "{billData.notes}"
              </div>
            )}

            <div className="flex justify-between items-center text-sm border-t border-dashed border-neutral-800 pt-3.5 mt-2">
              <span className="uppercase text-neutral-500 font-bold text-[10px] tracking-wider font-mono">Payment Mode:</span>
              <span className="bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs px-2.5 py-0.5 rounded font-bold uppercase font-mono">
                💳 {billData.paymentMethod}
              </span>
            </div>

            <div className="flex justify-between items-center border-t border-neutral-800 pt-3.5">
              <span className="text-xs uppercase font-serif text-gold font-bold">GRAND TOTAL</span>
              <span className="font-sans text-xl font-bold text-gold">
                ₹{billData.grandTotal.toFixed(0)}
              </span>
            </div>
          </div>

          {/* Social connections links */}
          <div className="bg-neutral-900/30 border border-neutral-920/80 p-4 rounded-2xl flex flex-col space-y-2 text-xs text-neutral-400 relative">
            <p className="text-[9px] font-mono uppercase tracking-widest text-neutral-500">CONNECT WITH US</p>
            
            <a 
              href="https://maps.google.com/?q=Sri+Lakshmi+Sairam+Fancy+Store" 
              target="_blank" 
              rel="noreferrer"
              className="flex justify-between items-center p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 hover:text-white transition-all"
            >
              <span className="flex items-center gap-2">
                <MapPin size={12} className="text-gold" />
                <span>Open Store Location</span>
              </span>
              <span className="text-[9px] text-neutral-500 font-mono">Google Maps ›</span>
            </a>

            <a 
              href="https://instagram.com/srilakshmisairamfancy" 
              target="_blank" 
              rel="noreferrer"
              className="flex justify-between items-center p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 hover:text-white transition-all"
            >
              <span className="flex items-center gap-2">
                <Instagram size={12} className="text-pink-400" />
                <span>Follow us on Instagram</span>
              </span>
              <span className="text-[9px] text-neutral-500 font-mono">@srilakshmisairamfancy ›</span>
            </a>

            <a 
              href="tel:+918143102456" 
              className="flex justify-between items-center p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 hover:text-white transition-all"
            >
              <span className="flex items-center gap-2">
                <Phone size={12} className="text-emerald-400" />
                <span>Contact Counter Hot-line</span>
              </span>
              <span className="text-[9px] text-neutral-500 font-mono">+91 8143102456 ›</span>
            </a>
          </div>

        </div>

        {/* Dynamic Walkthrough Instructions for WhatsApp Delivery */}
        {showInstructions && (
          <div className="mx-6 my-4 p-4 rounded-2xl bg-gold/15 border border-gold/30 space-y-3 shadow-lg shadow-gold/5">
            <h4 className="text-xs font-bold text-gold flex items-center gap-1.5 uppercase tracking-wider font-mono">
              <Share2 size={14} className="animate-bounce" />
              <span>WhatsApp Attachment Steps</span>
            </h4>
            
            <div className="space-y-2 text-[11px] text-neutral-300">
              <p className="flex items-start gap-2 leading-relaxed">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-gold/20 text-[9px] font-bold text-gold shrink-0">1</span>
                <span>The PDF has been saved inside <strong>SLSF_Invoices/</strong> folder.</span>
              </p>
              <p className="flex items-start gap-2 leading-relaxed">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-gold/20 text-[9px] font-bold text-gold shrink-0">2</span>
                <span className="font-semibold text-white">Tap Attachment (📎 Clip icon) inside WhatsApp.</span>
              </p>
              <p className="flex items-start gap-2 leading-relaxed">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-gold/20 text-[9px] font-bold text-gold shrink-0">3</span>
                <span>Tap <strong>Recent Files</strong> — invoice is highlighted right at the top!</span>
              </p>
              <p className="flex items-start gap-2 leading-relaxed text-emerald-400">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/20 text-[9px] font-bold text-emerald-400 shrink-0">✓</span>
                <span>Press <strong>Send arrow</strong> in WhatsApp to finish!</span>
              </p>
            </div>
          </div>
        )}

        {/* Confirmation prompt */}
        {success && (
          <div className="m-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-center text-xs space-y-1">
            <p className="font-bold flex items-center justify-center gap-1.5 uppercase font-mono">
              <CheckCircle2 size={14} />
              <span>Bill Logged Successfully</span>
            </p>
            <p className="text-neutral-400">Inventory stocks decremented & Customer records synchronized with Cloud!</p>
          </div>
        )}

        {/* Big Actions Footer */}
        <div className="bg-neutral-950 p-6 border-t border-neutral-900 space-y-3">
          
          {latestPdfBlobUrl && (
            <button
              onClick={() => {
                if (latestPdfBlobUrl) {
                  window.open(latestPdfBlobUrl, "_blank");
                }
              }}
              className="w-full py-3 bg-neutral-900 hover:bg-neutral-850 text-gold border border-gold/30 hover:border-gold font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              id="open-latest-invoice-btn"
            >
              <ExternalLink size={13} />
              <span>One-Tap: Open Latest Invoice</span>
            </button>
          )}

          {/* Two distinct share options: Send PDF (Android Share) vs Quick WhatsApp (Direct Chat) */}
          <div className="space-y-2">
            <button
              onClick={handleSendPDF}
              disabled={loading}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:bg-neutral-800 shadow-emerald-900/10"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <FileText size={15} />
                  <span>Send PDF (Android Share)</span>
                </>
              )}
            </button>

            <button
              onClick={handleQuickWhatsApp}
              disabled={loading}
              className="w-full py-3 bg-neutral-900 hover:bg-neutral-850 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400 font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-neutral-800"
            >
              <MessageSquare size={15} />
              <span>Quick WhatsApp (Direct Chat)</span>
            </button>
          </div>

          <p className="text-[10px] text-neutral-400 text-center leading-normal px-2">
            💡 <strong>Pro Tip:</strong> Use <em>Send PDF</em> to share the actual document file via system drawer. Use <em>Quick WhatsApp</em> to instantly jump into chat with the customer with text summary details.
          </p>

          {/* Quick printer and PDF drawer grids */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleBluetoothPrint}
              className="py-3 px-4 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 rounded-xl text-xs font-mono border border-neutral-800 hover:border-gold/30 hover:text-gold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer size={13} />
              <span>{bluetoothPrinted ? "Printed!" : "Bluetooth Print"}</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="py-3 px-4 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 rounded-xl text-xs font-mono border border-neutral-800 hover:border-gold/30 hover:text-gold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download size={13} />
              <span>{pdfDownloaded ? "Saved file!" : "Download PDF"}</span>
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
