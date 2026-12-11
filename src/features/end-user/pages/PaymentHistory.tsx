import { useTranslation } from "react-i18next";
import useFormatters from "../../../shared/hooks/useFormatters";
import {
  useCallback,
  useState,
} from "react";

import { Link } from "react-router-dom";

import PageHeader from
  "../../../shared/components/PageHeader";

import DataTable from
  "../../../shared/components/DataTable";

import StatusBadge from
  "../../../shared/components/StatusBadge";

import useApi from
  "../../../shared/hooks/useApi";

import apiError from
  "../../../shared/utils/apiError";

import {
  getPaymentHistory,
} from "../services/paymentService";

import downloadReceipt from
  "../utils/downloadReceipt";

import type {
  Payment,
} from "../../../shared/types/models";

export default function PaymentHistory() {
  const { t } = useTranslation();
  const { dateTime } = useFormatters();
  const [page, setPage] =
    useState(1);

  const [status, setStatus] =
    useState("");

  const [receiptError, setReceiptError] =
    useState("");

  const history = useApi(
    useCallback(
      () => getPaymentHistory(
        page,
        status || undefined,
      ),
      [page, status],
    ),
  );

  function handleReceipt(
    payment: Payment,
  ) {
    setReceiptError("");

    try {
      downloadReceipt(payment);
    } catch (err) {
      setReceiptError(apiError(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Payment History"
        subtitle="View your electricity bill transactions and receipts"
      />

      <div className="filter-bar responsive-toolbar">
        <label>
          {t("Payment status")}

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">
              {t("All transactions")}
            </option>

            <option value="Success">
              {t("Successful")}
            </option>

            <option value="Failed">
              {t("Failed")}
            </option>
          </select>
        </label>
      </div>


      {receiptError && (
        <p role="alert">
          {receiptError}
        </p>
      )}

      <DataTable<Payment>
        rows={history.data?.items ?? []}

        rowKey={(payment) =>
          payment.id
        }

        loading={history.loading}
        error={history.error}
        onRetry={history.refetch}

        total={history.data?.total ?? 0}

        page={history.data?.page ?? page}

        pageSize={10}

        onPageChange={setPage}

        columns={[
          {
            header: "Transaction ID",

            render: (payment) => (
              <span className="transaction-reference">
                {payment.transactionId}
              </span>
            ),
          },
          {
            header: "Bill",

            render: (payment) => (
              <Link
                to={`/user/bills/${payment.billId}`}
              >
                {t("Bill #")}{payment.billId}
              </Link>
            ),
          },
          {
            header: "Amount",

            render: (payment) =>
              `₹${payment.amount.toFixed(2)}`,
          },
          {
            header: "Method",

            render: (payment) =>
              payment.method,
          },
          {
            header: "Date",

            render: (payment) =>
              dateTime(payment.timestamp),
          },
          {
            header: "Status",

            render: (payment) => (
              <StatusBadge
                status={payment.status}
              />
            ),
          },
          {
            header: "Receipt",

            render: (payment) => (
              <button
                type="button"
                disabled={
                  payment.status !== "Success"
                }
                onClick={() =>
                  handleReceipt(payment)
                }
              >
                {t("Download")}
              </button>
            ),
          },
        ]}
      />
    </>
  );
}
