import { PAGE_SIZE } from "../../../shared/constants/appConstants";
import API from "../../../services/http";
import type { BillCalculationDetails, PagedResult } from "../types/bill";
import type { Bill, BillDay } from "../../../shared/types/models";
export const getBills = (status: string, page: number) =>
  API.get<PagedResult<Bill>>("/bills", {
    params: {
      status,
      page,
      pageSize: PAGE_SIZE,
    },
  });

export const getBillDetails = (id: number) =>
  API.get<{ bill: Bill; days: BillDay[]; calculationDetails?: BillCalculationDetails | null }>(`/bills/${id}`);
