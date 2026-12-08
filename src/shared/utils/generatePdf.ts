import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export default function generatePdf(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string,
  details: string[] = []
) {
  const doc = new jsPDF({
    orientation: "landscape",
  });

  doc.setFontSize(20);

  doc.text(
    "Meter Data Management System",
    14,
    18
  );

  doc.setFontSize(15);

  doc.text(title, 14, 29);

  doc.setFontSize(10);

  let y = 38;

  details.forEach((detail) => {
    doc.text(detail, 14, y);
    y += 6;
  });

  autoTable(doc, {
    startY: y + 5,
    head: [headers],
    body: rows,

    styles: {
      fontSize: 9,
      overflow: "linebreak",
    },

    headStyles: {
      fillColor: [30, 64, 175],
    },
  });

  const pages =
    doc.getNumberOfPages();

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);

    doc.setFontSize(9);

    doc.text(
      `Page ${i} of ${pages}`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(filename);
}