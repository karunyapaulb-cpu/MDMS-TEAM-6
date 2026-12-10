import API from "./http";
import Papa from "papaparse";

import generatePdf
  from "../shared/utils/generatePdf";

import downloadFile
  from "../shared/utils/downloadFile";

interface ReportReading {
  id: number;
  meterId: number;
  meterNumber: string;
  zoneId: number;
  date: string;
  units: number;
  value: number;
  notes: string;
}

export function getReadingReport(
  from: string,
  to: string,
  meterId?: number,
  zoneId?: number
) {
  return API.get<ReportReading[]>("/reports/readings", {
    params: { from, to, meterId, zoneId },
  });
}

export async function exportReadingReport(
  from: string,
  to: string,
  format: "csv" | "pdf",
  meterId?: number,
  zoneId?: number
) {
  const response = await API.get<ReportReading[]>("/reports/readings/export", {
    params: { from, to, meterId, zoneId },
  });
  const rows = response.data;

  if (format === "csv") {
    const csv = Papa.unparse(rows, {
      escapeFormulae: true,
    });

    downloadFile(
      new Blob([csv], {
        type: "text/csv;charset=utf-8",
      }),
      "consumption-report.csv"
    );

    return;
  }

  generatePdf(
    "Consumption Report",
    [
      "Meter",
      "Date",
      "Units",
      "Reading",
      "Notes",
    ],
    rows.map((row) => [
      row.meterNumber,
      new Date(row.date).toLocaleString(),
      row.units,
      row.value,
      row.notes ?? "",
    ]),
    "consumption-report.pdf",
    [
      `From: ${from}`,
      `To: ${to}`,
      `Total readings: ${rows.length}`,
    ]
  );
}
