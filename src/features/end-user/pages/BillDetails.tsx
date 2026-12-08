import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";

import { getBillDetails } from "../services/billService";

import StatCard from "../../../shared/components/StatCard";
import PageHeader from "../../../shared/components/PageHeader";
import DataTable from "../../../shared/components/DataTable";
import Loader from "../../../shared/components/Loader";

import generatePdf from "../../../shared/utils/generatePdf";
import apiError from "../../../shared/utils/apiError";
import useApi from "../../../shared/hooks/useApi";

export default function BillDetails() {
  const { billId } = useParams();
  const id = Number(billId);

  const [downloadError, setDownloadError] = useState("");

  // Fetch bill details using shared API hook

  const { data, loading, error } = useApi(
    useCallback(() => {
      if (!Number.isInteger(id) || id <= 0) {
        return Promise.reject(new Error("Invalid bill ID."));
      }

      return getBillDetails(id);
    }, [id]),
  );

  // Loading and error handling

  if (loading) return <Loader />;

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!data?.bill) {
    return <p>Bill not found.</p>;
  }

  const bill = data.bill;
  const days = data.days ?? [];

  // Download bill as PDF

  function downloadBill() {
    setDownloadError("");

    try {
      generatePdf(
        "Electricity Bill",

        ["Date", "Reading", "Consumption (kWh)", "Cost (INR)"],

        days.map((day) => [
          day.date.slice(0, 10),
          day.reading,
          day.consumption,
          day.cost.toFixed(2),
        ]),

        `bill-${bill.id}.pdf`,

        [
          `Bill Month: ${bill.month.slice(0, 7)}`,
          `Amount: INR ${bill.amount.toFixed(2)}`,
          `Due Date: ${bill.dueDate.slice(0, 10)}`,
          `Status: ${bill.status}`,
        ],
      );
    } catch (err) {
      setDownloadError(apiError(err));
    }
  }

  // Print bill

  function printBill() {
    window.print();
  }

  return (
    <section className="bill-details">
      <PageHeader title="Bill details" />

      {/* Bill summary */}

      <div className="stats-grid">
        <StatCard label="Billing month" value={bill.month.slice(0, 7)} />

        <StatCard label="Total amount" value={`₹${bill.amount.toFixed(2)}`} />

        <StatCard label="Due date" value={bill.dueDate.slice(0, 10)} />

        <StatCard label="Status" value={bill.status} />
      </div>

      {/* Daily bill breakdown */}

      <h3>Daily consumption breakdown</h3>

      <DataTable
        rows={days}
        rowKey={(day) => day.id}
        columns={[
          {
            header: "Date",
            render: (d) => d.date.slice(0, 10),
          },
          {
            header: "Reading",
            render: (d) => d.reading,
          },
          {
            header: "Consumption (kWh)",
            render: (d) => d.consumption,
          },
          {
            header: "Cost",
            render: (d) => `₹${d.cost.toFixed(2)}`,
          },
        ]}
      />

      {/* PDF generation errors */}

      {downloadError && (
        <p className="no-print" role="alert">
          {downloadError}
        </p>
      )}

      {/* Bill actions */}

      <div className="tabs no-print">
        <button type="button" onClick={downloadBill}>
          Download PDF
        </button>

        <button type="button" onClick={printBill}>
          Print
        </button>

        <button type="button" disabled>
          Pay now
        </button>
      </div>
    </section>
  );
}
