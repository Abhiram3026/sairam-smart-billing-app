import { BillItem, PaymentMethod } from "../types";

export interface WhatsAppBillData {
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

export function formatWhatsAppMessage(
  billData: WhatsAppBillData,
  billNumber: string,
  date: string,
  time: string
): string {
  const storeName = "SRI LAKSHMI SAIRAM FANCY STORE";
  const customerName = billData.customerName || "Walk-in Customer";
  const finalPaid = Math.round(billData.grandTotal);
  const totalSavings = Math.round(billData.subtotal - billData.grandTotal);
  const paymentMode = billData.paymentMethod || "Cash";

  // Limit items display to 5
  const maxItems = 5;
  const itemsToShow = billData.items.slice(0, maxItems);
  const remainingCount = billData.items.length - maxItems;

  let itemsText = "";
  itemsToShow.forEach((item) => {
    const netPrice = item.price * (1 - item.discountPercent / 100);
    const itemTotal = netPrice * item.quantity;
    
    itemsText += `• *${item.name}*\n  Qty: ${item.quantity} | Price: ₹${item.price.toFixed(0)}`;
    if (item.discountPercent > 0) {
      itemsText += ` (${item.discountPercent}% Off)`;
    }
    itemsText += `\n  Total: *₹${itemTotal.toFixed(0)}*\n`;
  });

  if (remainingCount > 0) {
    itemsText += `• _+ ${remainingCount} more item(s)_\n`;
  }

  const message = `🛍️ *${storeName}*
----------------------------------------
✨ *INVOICE RECEIVED* ✨

👤 *Customer:* ${customerName}
📄 *Invoice No:* ${billNumber}
📅 *Date:* ${date} | ⏰ *Time:* ${time}
💳 *Payment Mode:* ${paymentMode}

----------------------------------------
📦 *ITEM DETAILS:*
${itemsText}
----------------------------------------
💰 *TOTALS SUMMARY:*
• Subtotal: ₹${billData.subtotal.toFixed(0)}
• Discount Saved: *₹${totalSavings.toFixed(0)}*
• *Final Amount Paid: ₹${finalPaid.toFixed(0)}*

🎉 *You Saved ₹${totalSavings.toFixed(0)} on this bill!*
----------------------------------------
📞 *Contact Support:* +91 8143102456
📍 *Find us on Google Maps:*
https://maps.google.com/?q=Thotavari+St+JD+Nagar+Patamata+Benz+Circle+Vijayawada
📸 *Follow us on Instagram:*
https://instagram.com/srilakshmi_sairam_fancy_store

🙏 *Thank you for your visit! Visit Again.*`;

  return message;
}
