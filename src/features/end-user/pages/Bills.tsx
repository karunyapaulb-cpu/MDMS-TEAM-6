import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import DataTable from "../../../shared/components/DataTable";
import PageHeader from "../../../shared/components/PageHeader";
import StatusBadge from "../../../shared/components/StatusBadge";

import useApi from "../../../shared/hooks/useApi";
import { getBills } from "../services/billService";

import type { Bill } from "../types/bill";

export default function Bills() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const request = useCallback(() => getBills(3, status, page), [status, page]);

  const { data, loading, error } = useApi(request);

  const bills: Bill[] = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <PageHeader
        title="My bills"
        subtitle="View your electricity billing history"
        actions={
          <select
            aria-label="Bill status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option>Paid</option>
            <option>Pending</option>
            <option>Overdue</option>
          </select>
        }
      />

      {error ? (
        <p className="error">{error}</p>
      ) : (
        <DataTable
          rows={bills}
          rowKey={(bill) => bill.id}
          loading={loading}
          total={total}
          page={page}
          onPageChange={setPage}
          columns={[
            {
              header: "Month",
              render: (b) =>
                new Date(b.month).toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                }),
            },
            {
              header: "Amount",
              render: (b) => `₹${b.amount.toFixed(2)}`,
              sortValue: (b) => b.amount,
            },
            {
              header: "Due date",
              render: (b) => b.dueDate.slice(0, 10),
            },
            {
              header: "Status",
              render: (b) => <StatusBadge status={b.status} />,
            },
          ]}
          actions={(bill) => (
            <Link to={`/user/bills/${bill.id}`}>
              {bill.status === "Paid" ? "View" : "View / Pay"}
            </Link>
          )}
        />
      )}

      <p>All bills are generated on the 1st of every month.</p>
    </>
  );
}
