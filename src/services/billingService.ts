import API from "./http";

export interface Tariff {
  slab1Limit: number;
  slab2Limit: number;
  slab1Rate: number;
  slab2Rate: number;
  slab3Rate: number;
  fixedCharge: number;
  taxRate: number;
  lateFee: number;
  dueDay: number;
}

export interface BillCalculation {
  units: number;
  energyCharge: number;
  fixedCharge: number;
  tax: number;
  lateFee: number;
  total: number;
}

export interface BillGenerationResult {
  message: string;
  month: string;
  generated: number;
  skipped: number;
  totalAmount: number;
}

export const getTariff = () =>
  API.get<Tariff>("/billing/tariff");

export const calculateBill = (
  units: number,
  overdue = false,
) =>
  API.get<BillCalculation>(
    "/billing/calculate",
    {
      params: {
        units,
        overdue,
      },
    },
  );

export const generateBills = (month: string) =>
  API.post<BillGenerationResult>(
    "/billing/generate",
    { month },
  );

export const processOverdueBills = () =>
  API.post<{
    message: string;
    updated: number;
  }>("/billing/process-overdue");