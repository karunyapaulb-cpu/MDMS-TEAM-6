import API from "./http";

export interface MeterImportRow {
  meterNumber: string;
  ownerEmail: string;
  address: string;
  tariffCategory: string;
}

export interface MeterImportResult {
  rowNumber: number;
  data: MeterImportRow;
  errors: string[];
}

export function previewMeterImport(
  rows: MeterImportRow[]
) {
  return API.post<MeterImportResult[]>(
    "/meters/import/preview",
    { rows }
  );
}

export function confirmMeterImport(
  rows: MeterImportRow[]
) {
  return API.post(
    "/meters/import/confirm",
    { rows }
  );
}