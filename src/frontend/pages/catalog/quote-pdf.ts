import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";

type Quote = {
  organization: string;
  header: string;
  customer: string;
  details: string;
  lines: { prod: { name: string; price: number }; qty: number; lineTotal: number }[];
  subtotal: number;
  gst: number;
  grandTotal: number;
  footer: string;
};

const amount = (value: number) => Number(value).toLocaleString("en-IN", {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export function buildQuotePdf(quote: Quote, logo: Uint8Array) {
  const pdf = new jsPDF();
  pdf.setProperties({ title: "CallSync quotation - " + quote.organization });
  pdf.addImage(logo, "PNG", 14, 12, 12, 12);
  pdf.setFont("helvetica", "bold").setFontSize(16).setTextColor("#3020CE");
  pdf.text("CallSync", 29, 20);
  pdf.setFontSize(10).setTextColor("#475569");
  pdf.text(new Date().toLocaleDateString("en-GB"), 196, 20, { align: "right" });
  autoTable(pdf, {
    startY: 30,
    theme: "plain",
    styles: { cellPadding: 1, textColor: "#172554" },
    body: [
      [{ content: quote.organization, styles: { fontSize: 18, fontStyle: "bold" } }],
      [quote.header],
      ["Prepared for " + quote.customer],
      [quote.details],
    ],
  });
  autoTable(pdf, {
    head: [["Item", "Qty", "Unit (INR)", "Total (INR)"]],
    body: quote.lines.map(line => [line.prod.name, line.qty, amount(line.prod.price), amount(line.lineTotal)]),
    headStyles: { fillColor: "#4338CA" },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    rowPageBreak: "avoid",
    showFoot: "lastPage",
    footStyles: { fillColor: "#EEF2FF", textColor: "#312E81", halign: "right" },
    foot: [
      ["", "", "Subtotal", amount(quote.subtotal)],
      ["", "", "GST (18%)", amount(quote.gst)],
      ["", "", "Total (INR)", amount(quote.grandTotal)],
    ],
  });
  autoTable(pdf, { theme: "plain", body: [[quote.footer]], styles: { textColor: "#475569" } });
  return pdf;
}
