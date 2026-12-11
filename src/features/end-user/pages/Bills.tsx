import { useTranslation } from "react-i18next";
import useFormatters from "../../../shared/hooks/useFormatters";
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import DataTable from "../../../shared/components/DataTable";
import PageHeader from "../../../shared/components/PageHeader";
import StatusBadge from "../../../shared/components/StatusBadge";

import useApi from "../../../shared/hooks/useApi";
import { getBills } from "../services/billService";

import type { Bill } from "../types/bill";

export default function Bills() {
  const { t } = useTranslation();
  const { money, calendarDate, month } = useFormatters();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const request = useCallback(() => getBills(status, page), [status, page]);

  const { data, loading, error, refetch } = useApi(request);

  const bills: Bill[] = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <PageHeader
        title="My bills"
        subtitle="View your electricity billing history"
        actions={
          <select
            aria-label={t("Bill status")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("All statuses")}</option>
            <option value="Paid">{t("Paid")}</option>
            <option value="Pending">{t("Pending")}</option>
            <option value="Overdue">{t("Overdue")}</option>
          </select>
        }
      />
      <div className="payment-history-link">
        <Link to="/user/payment-history">{t("View payment history")}</Link>
      </div>
      <DataTable
          rows={bills}
          rowKey={(bill) => bill.id}
          loading={loading}
          error={error}
          onRetry={refetch}
          total={total}
          page={page}
          onPageChange={setPage}
          columns={[
            {
              header: "Month",
              render: (b) =>
                month(b.month),
            },
            {
              header: "Amount",
              render: (b) => money(b.amount),
              sortValue: (b) => b.amount,
            },
            {
              header: "Due date",
              render: (b) => calendarDate(b.dueDate),
            },
            {
              header: "Status",
              render: (b) => <StatusBadge status={b.status} />,
            },
          ]}
          actions={(bill) => (
            <Link to={`/user/bills/${bill.id}`}>
              {bill.status === "Paid" ? t("View") : t("View / Pay")}
            </Link>
          )}
      />

      <p>{t("All bills are generated on the 1st of every month.")}</p>
    </>
  );
}
