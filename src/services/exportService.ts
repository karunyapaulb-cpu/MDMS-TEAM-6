import API from "./http";
import type { AuditLog } from "../shared/types/models";
import { formatDateTime } from "../shared/utils/formatters";
import { getPolicies } from "./policyService";

import type { TableQuery } from "./tableService";

import generatePdf from "../shared/utils/generatePdf";

export async function exportAuditPdf(filters: TableQuery) {
  const policy = await getPolicies();
  const { data: rows } = await API.get<AuditLog[]>("/exports/audit-logs", {
    params: { ...filters, pdfData: true },
  });

  generatePdf(
    "Audit Logs",
    ["User", "Action", "Resource", "Status", "Timestamp"],
    rows.map((row) => [
      row.user,
      row.action,
      row.resource,
      row.status,
      formatDateTime(row.timestamp, policy),
    ]),
    "audit-logs.pdf",
  );
}
import downloadFile from "../shared/utils/downloadFile";

export async function exportMeters(search: string, status: string) {
  const response = await API.get<Blob>("/exports/meters", {
    params: { search, status },
    responseType: "blob",
  });

  downloadFile(response.data, "meters.csv");
}

export async function exportAuditLogs(params: {
  search?: string;
  status?: string;
  user?: string;
  action?: string;
  date?: string;
}) {
  const response = await API.get<Blob>("/exports/audit-logs", {
    params,
    responseType: "blob",
  });

  downloadFile(response.data, "audit-logs.csv");
}
