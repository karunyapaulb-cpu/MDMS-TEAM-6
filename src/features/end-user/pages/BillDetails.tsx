import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import useFormatters from "../../../shared/hooks/useFormatters";
import { lazy, Suspense, useCallback, useState } from "react";
import { useParams } from "react-router-dom";

import { getBillDetails } from "../services/billService";

import BillChargeBreakdown from "../components/BillChargeBreakdown";

import StatCard from "../../../shared/components/StatCard";
import DataTable from "../../../shared/components/DataTable";
import PageHeader from "../../../shared/components/PageHeader";
import Loader from "../../../shared/components/Loader";

import { getBillPayment } from "../services/paymentService";

import downloadReceipt from "../utils/downloadReceipt";
import useApi from "../../../shared/hooks/useApi";
import apiError from "../../../shared/utils/apiError";

const PaymentModal = lazy(() => import("../components/PaymentModal"));

export default function BillDetails() {
  const { t } = useTranslation();
  const { money, calendarDate, month } = useFormatters();
  const { billId } = useParams();

  const id = Number(billId);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const [receiptLoading, setReceiptLoading] = useState(false);
  const [billDownloading, setBillDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const { data, loading, error, refetch } = useApi(
    useCallback(() => {
      if (!Number.isInteger(id) || id <= 0) {
        return Promise.reject(new Error("Invalid bill ID."));
      }

      return getBillDetails(id);
    }, [id]),
  );

  if (loading) return <Loader />;

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  if (!data?.bill) {
    return <p>{t("Bill not found.")}</p>;
  }

  const bill = data.bill;
  const days = data.days ?? [];

  const dailyUnits = days.reduce((total, day) => total + day.consumption, 0);

  const dailyTotal = days.reduce((total, day) => total + day.cost, 0);

  // DOWNLOAD BILL PDF

  async function downloadBill() {
    setBillDownloading(true);
    setDownloadError("");

    try {
      const { default: downloadBillPdf } = await import("../utils/downloadBillPdf");
      await downloadBillPdf(bill, days);
    } catch (err) {
      setDownloadError(apiError(err));
    } finally {
      setBillDownloading(false);
    }
  }
  async function downloadPaymentReceipt() {
    if (receiptLoading) return;

    setReceiptLoading(true);
    setDownloadError("");

    try {
      const { data } = await getBillPayment(bill.id);

      downloadReceipt(data);
    } catch (err) {
      setDownloadError(apiError(err));
    } finally {
      setReceiptLoading(false);
    }
  }
  return (
    <section className="bill-details">
      <PageHeader
        title="Bill details"
        subtitle="View your electricity bill and daily consumption"
      />

      {/* BILL SUMMARY */}

      <div className="stats-grid">
        <StatCard label="Billing month" value={month(bill.month)} />

        <StatCard label="Total amount" value={money(bill.amount)} />

        <StatCard label="Due date" value={calendarDate(bill.dueDate)} />

        <StatCard label="Status" value={t(bill.status)} />
      </div>

      {/* PHASE 3 CHARGE BREAKDOWN */}

      <BillChargeBreakdown bill={bill} calculation={data.calculationDetails} />

      {/* DAILY CONSUMPTION TABLE */}

      <h3>{t("Daily consumption breakdown")}</h3>

      <DataTable
        rows={days}
        rowKey={(day) => day.id}
        columns={[
          {
            header: "Date",
            render: (day) => calendarDate(day.date),
          },
          {
            header: "Reading",
            render: (day) => day.reading.toFixed(2),
          },
          {
            header: "Consumption (kWh)",
            render: (day) => day.consumption.toFixed(2),
          },
          {
            header: "Cost",
            render: (day) => money(day.cost),
          },
        ]}
      />

      {/* DAILY TOTALS */}

      <div className="bill-daily-total">
        <strong>{t("Total consumption:")}{" "}{dailyUnits.toFixed(2)} kWh</strong>

        <strong>{t("Total daily cost:")}{" "}{money(dailyTotal)}</strong>
      </div>

      {/* ERROR MESSAGE */}

      {downloadError && (
        <p className="no-print" role="alert">
          {t(downloadError)}
        </p>
      )}

      {/* BILL ACTIONS */}

      <div className="tabs no-print">
        <button type="button" disabled={billDownloading} onClick={downloadBill}>
          {billDownloading ? t("Downloading...") : t("Download PDF")}
        </button>

        <button type="button" onClick={() => window.print()}>
          {t("Print")}
        </button>

        {bill.status === "Paid" ? (
          <>
            <button type="button" disabled>
              {t("Already paid")}
            </button>

            <button
              type="button"
              disabled={receiptLoading}
              onClick={downloadPaymentReceipt}
            >
              {receiptLoading ? t("Downloading...") : t("Download receipt")}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={bill.status !== "Pending" && bill.status !== "Overdue"}
            onClick={() => setPaymentOpen(true)}
          >
            {t("Pay now")}
          </button>
        )}
      </div>
      {paymentOpen && (
        <Suspense fallback={<Loader />}>
        <PaymentModal
          bill={bill}
          onClose={() => setPaymentOpen(false)}
          onPaid={() => {
            refetch();
          }}
        />
        </Suspense>
      )}
    </section>
  );
}
