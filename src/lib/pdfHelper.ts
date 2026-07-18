import { jsPDF } from "jspdf";
import storeLogo from "../assets/store-logo.png";
import { BillItem, PaymentMethod } from "../types";

export interface PdfBillData {
  customerName: string;
  customerPhone: string;
  items: BillItem[];
  subtotal: number;
  overallDiscountPercent: number;
  overallDiscountAmount: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

// Helper to convert the real storeLogo asset URL to a Base64 string at runtime
function getLogoBase64(): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = storeLogo;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        try {
          resolve(canvas.toDataURL("image/png"));
          return;
        } catch (e) {
          console.error("Canvas conversion failed, falling back to URL path:", e);
        }
      }
      resolve(storeLogo);
    };
    img.onerror = () => {
      resolve(storeLogo);
    };
  });
}

export async function buildInvoicePdf(
  billData: PdfBillData,
  billNumber: string,
  currentDate: string,
  currentTime: string
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const colorPrimary = [24, 43, 73];    // Deep Navy Blue
  const colorAccent = [197, 160, 89];   // Metallic Gold
  const colorCharcoal = [40, 44, 52];    // Solid Charcoal text
  const colorMuted = [110, 115, 125];    // Desaturated grey

  // 1. Drawing the Premium High-Resolution Brand Logo Image
  const logoData = await getLogoBase64();
  try {
    doc.addImage(logoData, "PNG", 16, 16, 25, 25);
  } catch (err) {
    console.error("Failed to add image to PDF, trying raw src fallback:", err);
    try {
      doc.addImage(storeLogo, "PNG", 16, 16, 25, 25);
    } catch (fallbackErr) {
      console.error("All image adding attempts failed:", fallbackErr);
    }
  }

  // 2. Main Store Title & Details
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("SRI LAKSHMI SAI RAM FANCY STORE", 44, 25);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text("Owner: Siva Kumar", 44, 29);
  doc.text("Thotavari St, JD Nagar, Patamata,", 44, 33);
  doc.text("Benz Circle, Vijayawada, Andhra Pradesh 520010", 44, 37);
  doc.text("Phone: +91 8143102456", 44, 41);

  // 3. Premium Right-Aligned Invoice Metadata Box with gold boundary
  doc.setFillColor(248, 249, 250);
  doc.rect(142, 16, 52, 28, "F");
  doc.setDrawColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  doc.setLineWidth(0.4);
  doc.rect(142, 16, 52, 28, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("INVOICE", 168, 22, { align: "center" });

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(60, 60, 60);
  doc.text(`No: ${billNumber}`, 146, 28);
  doc.text(`Date: ${currentDate}`, 146, 33);
  doc.text(`Time: ${currentTime}`, 146, 38);

  // 4. Solid Dividers or Rules
  doc.setDrawColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  doc.setLineWidth(0.5);
  doc.line(16, 49, 194, 49);

  // Bill Recipient Section
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("BILL TO (CUSTOMER):", 16, 55);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(colorCharcoal[0], colorCharcoal[1], colorCharcoal[2]);
  doc.text(billData.customerName || "Walk-in Customer", 16, 61);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
  doc.text(`Mobile: ${billData.customerPhone || "N/A"}`, 16, 66);
  doc.text(`Payment: ${billData.paymentMethod}`, 16, 71);

  // Payment Status Watermark or Stamp
  doc.setFillColor(243, 247, 243);
  doc.rect(142, 53, 52, 18, "F");
  doc.setDrawColor(186, 219, 186);
  doc.setLineWidth(0.3);
  doc.rect(142, 53, 52, 18, "S");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(40, 140, 40);
  doc.text("PAYMENT STATUS", 168, 58, { align: "center" });
  doc.setFontSize(10.5);
  doc.text("PAID IN FULL", 168, 64, { align: "center" });

  // 5. Grid Table Column Alignments
  const colSNo = 16;
  const colItem = 28;
  const colQty = 100;
  const colPrice = 114;
  const colDisc = 142;
  const colTotal = 166;

  const headerY = 78;

  // Solid Table Header back plate
  doc.setFillColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.rect(16, headerY, 178, 8, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255); // White Text On Primary Navy

  doc.text("S.No", colSNo + 2, headerY + 5.5);
  doc.text("ITEM DESCRIPTION", colItem, headerY + 5.5);
  doc.text("QTY", colQty, headerY + 5.5, { align: "center" });
  doc.text("UNIT PRICE", colPrice, headerY + 5.5);
  doc.text("DISCOUNT", colDisc, headerY + 5.5);
  doc.text("TOTAL AMOUNT", colTotal, headerY + 5.5);

  let currentY = headerY + 8;
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(colorCharcoal[0], colorCharcoal[1], colorCharcoal[2]);

  // 6. Write Items Row-By-Row with elegant horizontal rules & Zebra highlights
  billData.items.forEach((item, index) => {
    if (currentY > 230) {
      doc.addPage();
      currentY = 20;

      // Draw header again on overflow page
      doc.setFillColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
      doc.rect(16, currentY, 178, 8, "F");
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text("S.No", colSNo + 2, currentY + 5.5);
      doc.text("ITEM DESCRIPTION", colItem, currentY + 5.5);
      doc.text("QTY", colQty, currentY + 5.5, { align: "center" });
      doc.text("UNIT PRICE", colPrice, currentY + 5.5);
      doc.text("DISCOUNT", colDisc, currentY + 5.5);
      doc.text("TOTAL AMOUNT", colTotal, currentY + 5.5);

      currentY += 8;
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(colorCharcoal[0], colorCharcoal[1], colorCharcoal[2]);
    }

    const unitPrice = item.price;
    const discountVal = item.discountPercent;
    const netTotal = item.price * (1 - item.discountPercent / 100) * item.quantity;

    // Soft zebra stripe background
    if (index % 2 === 1) {
      doc.setFillColor(248, 249, 250);
      doc.rect(16, currentY, 178, 8, "F");
    }

    // Border separation line
    doc.setDrawColor(230, 232, 235);
    doc.setLineWidth(0.12);
    doc.line(16, currentY + 8, 194, currentY + 8);

    // Value placements
    doc.text(String(index + 1), colSNo + 2, currentY + 5.5);
    let displayName = item.name || "Fancy Article";
    if (displayName.length > 32) {
      displayName = displayName.substring(0, 29) + "...";
    }
    doc.text(displayName, colItem, currentY + 5.5);
    doc.text(String(item.quantity), colQty, currentY + 5.5, { align: "center" });
    doc.text(`Rs. ${unitPrice.toFixed(2)}`, colPrice, currentY + 5.5);
    doc.text(`${discountVal}%`, colDisc, currentY + 5.5);
    doc.text(`Rs. ${netTotal.toFixed(2)}`, colTotal, currentY + 5.5);

    currentY += 8;
  });

  currentY += 6;

  // 7. Summary Totals Segment Block
  const summaryX = 115;
  doc.setFontSize(9);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(100, 100, 100);

  doc.text("Subtotal:", summaryX, currentY);
  doc.setTextColor(colorCharcoal[0], colorCharcoal[1], colorCharcoal[2]);
  doc.text(`Rs. ${billData.subtotal.toFixed(2)}`, colTotal, currentY);

  currentY += 6;
  doc.setTextColor(100, 100, 100);
  doc.text("Discount Saved:", summaryX, currentY);
  doc.setTextColor(34, 139, 34); // Forest Green for savings
  doc.text(`- Rs. ${(billData.subtotal - billData.grandTotal).toFixed(2)}`, colTotal, currentY);

  currentY += 7;
  // Gold separation accent rule
  doc.setDrawColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  doc.setLineWidth(0.5);
  doc.line(summaryX, currentY - 2, 194, currentY - 2);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("GRAND TOTAL (INR):", summaryX, currentY + 2);
  doc.text(`Rs. ${billData.grandTotal.toFixed(2)}`, colTotal, currentY + 2);

  currentY += 8;

  // Optional Store Note Block
  if (billData.notes) {
    currentY += 4;
    doc.setFillColor(254, 252, 243);
    doc.rect(16, currentY, 178, 12, "F");
    doc.setDrawColor(245, 233, 201);
    doc.setLineWidth(0.3);
    doc.rect(16, currentY, 178, 12, "S");
    
    doc.setFont("Helvetica", "italic");
    doc.setFontSize(8.5);
    doc.setTextColor(120, 110, 80);
    doc.text(`Notes / Instructions: ${billData.notes}`, 20, currentY + 7.5);
    currentY += 14;
  }

  // 8. Elegant Footer section pinned to bottom of page (or next page if needed)
  if (currentY > 240) {
    doc.addPage();
  }

  const footerYStart = 248;

  // Split Line Divider
  doc.setDrawColor(220, 224, 230);
  doc.setLineWidth(0.4);
  doc.line(16, footerYStart, 194, footerYStart);

  // Business Footer Brand Label
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("SRI LAKSHMI SAI RAM FANCY STORE", 16, footerYStart + 5.5);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(colorMuted[0], colorMuted[1], colorMuted[2]);
  doc.text("Thank you for your business! Please stay connected using the clickable resource cards below.", 16, footerYStart + 10);

  // 3-Column Clickable Hyperlinks structure
  const footCol1 = 16;
  const footCol2 = 78;
  const footCol3 = 140;

  // A. Clickable Google Maps Location Card
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("FIND US ON GOOGLE MAPS", footCol1, footerYStart + 18);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(colorAccent[0], colorAccent[1], colorAccent[2]); // Gold URL highlight style
  const textMaps = "Open Directions Widget";
  doc.text(textMaps, footCol1, footerYStart + 22.5);
  doc.setDrawColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  doc.setLineWidth(0.12);
  doc.line(footCol1, footerYStart + 23, footCol1 + doc.getTextWidth(textMaps), footerYStart + 23);
  doc.link(footCol1, footerYStart + 19, doc.getTextWidth(textMaps), 5, {
    url: "https://maps.google.com/?q=Thotavari+St+JD+Nagar+Patamata+Benz+Circle+Vijayawada"
  });

  // B. Clickable Instagram Profile Channel Card
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("FOLLOW US ON INSTAGRAM", footCol2, footerYStart + 18);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  const textInsta = "@srilakshmi_sairam_fancy_store";
  doc.text(textInsta, footCol2, footerYStart + 22.5);
  doc.line(footCol2, footerYStart + 23, footCol2 + doc.getTextWidth(textInsta), footerYStart + 23);
  doc.link(footCol2, footerYStart + 19, doc.getTextWidth(textInsta), 5, {
    url: "https://instagram.com/srilakshmi_sairam_fancy_store"
  });

  // C. Clickable Mobile Support Card
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(colorPrimary[0], colorPrimary[1], colorPrimary[2]);
  doc.text("CONTACT HELPLINE", footCol3, footerYStart + 18);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(colorAccent[0], colorAccent[1], colorAccent[2]);
  const textPhone = "+91 8143102456";
  doc.text(textPhone, footCol3, footerYStart + 22.5);
  doc.line(footCol3, footerYStart + 23, footCol3 + doc.getTextWidth(textPhone), footerYStart + 23);
  doc.link(footCol3, footerYStart + 19, doc.getTextWidth(textPhone), 5, {
    url: "tel:+918143102456"
  });

  // Policy note
  doc.setFont("Helvetica", "italic");
  doc.setFontSize(6.5);
  doc.setTextColor(170, 175, 185);
  doc.text("This is an electronic commercial invoice generated on behalf of the merchant. Retain for warranty & exchange policies.", 16, footerYStart + 31);

  return doc;
}
