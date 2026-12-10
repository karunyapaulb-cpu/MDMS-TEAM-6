export type { Bill, BillDay } from "../../../shared/types/models";

export interface BillCalculationDetails {
  slabs: { units: number; rate: number; charge: number }[];
  taxRate: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
