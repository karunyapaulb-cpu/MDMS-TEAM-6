import API from "../../../services/http";

import type {
  Payment,
  PaymentRequest,
  PaymentResult,
  PagedResult,
} from "../../../shared/types/models";

export const makePayment = (
  request: PaymentRequest,
) =>
  API.post<PaymentResult>(
    "/payments",
    request,
  );

export const getPaymentHistory = (
  page = 1,
  status?: string,
) =>
  API.get<PagedResult<Payment>>(
    "/payments",
    {
      params: {
        page,
        pageSize: 10,
        status,
      },
    },
  );

export const getPayment = (
  id: number,
) =>
  API.get<Payment>(
    `/payments/${id}`,
  );

export const getBillPayment = (
  billId: number,
) =>
  API.get<Payment>(
    `/payments/bill/${billId}`,
  );