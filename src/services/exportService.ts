import API from "./http";
import { getPagedAuditLogs } from "./tableService";

import type { TableQuery } from "./tableService";

import generatePdf from "../shared/utils/generatePdf";

export async function exportAuditPdf(filters: TableQuery) {
  const first = await getPagedAuditLogs({
    ...filters,
    page: 1,
    pageSize: 100,
  });

  const rows = [...first.data.items];

  const pages = Math.ceil(first.data.total / 100);

  for (let page = 2; page <= pages; page++) {
    const response = await getPagedAuditLogs({
      ...filters,
      page,
      pageSize: 100,
    });

    rows.push(...response.data.items);
  }

  generatePdf(
    "Audit Logs",
    ["User", "Action", "Resource", "Status", "Timestamp"],
    rows.map((row) => [
      row.user,
      row.action,
      row.resource,
      row.status,
      new Date(row.timestamp).toLocaleString(),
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
