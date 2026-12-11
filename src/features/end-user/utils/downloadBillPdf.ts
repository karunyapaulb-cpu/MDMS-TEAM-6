import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import i18n from "../../../i18n";
import kannadaFont from "../assets/bill-fonts/NotoSansKannada.woff2?url";
import hindiFont from "../assets/bill-fonts/NotoSansDevanagari.woff2?url";
import type { Bill, BillDay } from "../types/bill";

const fonts = {
  kn: { name: "Bill Kannada", url: kannadaFont },
  hi: { name: "Bill Hindi", url: hindiFont },
};

let fontsReady: Promise<unknown> | undefined;

function loadFonts() {
  fontsReady ??= Promise.all(Object.values(fonts).map(async ({ name, url }) => {
    const font = await new FontFace(name, `url("${url}")`).load();
    document.fonts.add(font);
  })).catch((error: unknown) => {
    fontsReady = undefined;
    throw error;
  });
  return fontsReady;
}

export default async function downloadBillPdf(bill: Bill, days: BillDay[]) {
  await loadFonts();

  const doc = new jsPDF({ orientation: "landscape" });
  const kn = i18n.getFixedT("kn");
  const hi = i18n.getFixedT("hi");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to render the multilingual bill.");

  // Canvas shapes Kannada and Devanagari. Latin values remain selectable PDF text.
  const drawText = (text: string, language: keyof typeof fonts, x: number, y: number, width: number, size = 3.4, color = "#152239") => {
    const font = `48px "${fonts[language].name}", sans-serif`;
    ctx.font = font;
    const metrics = ctx.measureText(text);
    const ascent = Math.ceil(metrics.actualBoundingBoxAscent) + 4;
    const descent = Math.ceil(metrics.actualBoundingBoxDescent) + 4;
    const left = Math.ceil(Math.max(0, metrics.actualBoundingBoxLeft)) + 4;
    canvas.width = Math.ceil(Math.max(metrics.width, metrics.actualBoundingBoxRight)) + left + 4;
    canvas.height = ascent + descent;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, left, ascent);
    const scale = Math.min(size / 48, width / canvas.width);
    doc.addImage(canvas.toDataURL("image/png"), "PNG", x, y, canvas.width * scale, canvas.height * scale);
  };

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = width - margin * 2;
  const labelWidth = contentWidth * 0.25;
  const headers = ["Date", "Reading", "Consumption (kWh)", "Cost (INR)"];
  const rows = days.map((day) => [
    day.date.slice(0, 10),
    day.reading.toFixed(2),
    day.consumption.toFixed(2),
    day.cost.toFixed(2),
  ]);
  const totalUnits = days.reduce((sum, day) => sum + day.consumption, 0);
  const totalCost = days.reduce((sum, day) => sum + day.cost, 0);

  doc.setTextColor("#152239");
  doc.setFontSize(19);
  doc.text("Electricity bill", margin, 18);
  drawText(kn("Electricity bill"), "kn", margin + labelWidth, 12, labelWidth - 5, 6);
  drawText(hi("Electricity bill"), "hi", margin + labelWidth * 2, 12, labelWidth - 5, 6);
  doc.setFontSize(10);
  doc.text("Meter Data Management System", margin, 25);
  drawText(kn("Meter Data Management System"), "kn", margin + labelWidth, 21, labelWidth - 5);
  drawText(hi("Meter Data Management System"), "hi", margin + labelWidth * 2, 21, labelWidth - 5);

  const details = [
    ["Bill ID", String(bill.id)],
    ["Billing month", bill.month.slice(0, 7)],
    ["Due date", bill.dueDate.slice(0, 10)],
    ["Status", bill.status],
  ];

  if (bill.generatedAt) {
    details.push(
      ["Meter ID", String(bill.meterId ?? "-")],
      ["Total consumption", `${(bill.units ?? 0).toFixed(2)} kWh`],
      ["Energy charge", `INR ${(bill.energyCharge ?? 0).toFixed(2)}`],
      ["Fixed charge", `INR ${(bill.fixedCharge ?? 0).toFixed(2)}`],
      ["Electricity tax", `INR ${(bill.tax ?? 0).toFixed(2)}`],
      ["Late fee", `INR ${(bill.lateFee ?? 0).toFixed(2)}`],
    );
  }
  details.push(["Total amount", `INR ${bill.amount.toFixed(2)}`]);

  let y = 32;
  for (const [label, value] of details) {
    const status = label === "Status";
    const rowHeight = status ? 14 : 6;
    if (label === "Total amount") {
      doc.setFillColor("#eef2fa");
      doc.rect(margin - 1, y, contentWidth + 2, rowHeight, "F");
    }
    doc.text(label, margin, y + 4);
    drawText(kn(label), "kn", margin + labelWidth, y + 0.5, labelWidth - 5);
    drawText(hi(label), "hi", margin + labelWidth * 2, y + 0.5, labelWidth - 5);
    const valueX = margin + labelWidth * 3;
    doc.text(value, valueX, y + 4);
    if (status) {
      drawText(kn(value), "kn", valueX, y + 4.5, labelWidth - 5);
      drawText(hi(value), "hi", valueX, y + 8.5, labelWidth - 5);
    }
    y += rowHeight;
  }

  autoTable(doc, {
    startY: y + 5,
    margin: { top: 14, right: margin, bottom: 16, left: margin },
    head: [headers],
    body: rows,
    foot: [["Total", "", totalUnits.toFixed(2), totalCost.toFixed(2)]],
    showFoot: "lastPage",
    styles: { fontSize: 9, valign: "top", cellPadding: { top: 1.3, bottom: 1.3, left: 2, right: 2 } },
    headStyles: { fillColor: [30, 64, 175], minCellHeight: 15, cellPadding: 2 },
    footStyles: { fillColor: [235, 240, 251], textColor: [21, 34, 57], minCellHeight: 15, cellPadding: 2 },
    didDrawCell: ({ cell, column, section }) => {
      const label = section === "head" ? headers[column.index]
        : section === "foot" && column.index === 0 ? "Total" : undefined;
      if (!label) return;
      const color = section === "head" ? "#ffffff" : "#152239";
      drawText(kn(label), "kn", cell.x + 2, cell.y + 5.5, cell.width - 4, 3.2, color);
      drawText(hi(label), "hi", cell.x + 2, cell.y + 9.5, cell.width - 4, 3.2, color);
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.text(`Page ${page} of ${totalPages}`, margin, height - 7);
    const numbers = { page, total: totalPages };
    drawText(kn("Page {{page}} of {{total}}", numbers), "kn", margin + 55, height - 10, 50, 2.8);
    drawText(hi("Page {{page}} of {{total}}", numbers), "hi", margin + 110, height - 10, 50, 2.8);
  }

  doc.save(`bill-${bill.id}.pdf`);
}
