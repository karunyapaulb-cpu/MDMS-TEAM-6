import { useTranslation } from "react-i18next";
import { useRef, useState } from "react";

import Modal from
  "../../../shared/components/Modal";

import apiError from
  "../../../shared/utils/apiError";

import {
  makePayment,
  getPayment,
} from "../services/paymentService";

import downloadReceipt from
  "../utils/downloadReceipt";

import type {
  Bill,
  Payment,
  PaymentMethod,
} from "../../../shared/types/models";

interface Props {
  bill: Bill;
  onClose: () => void;
  onPaid: () => void;
}

export default function PaymentModal({
  bill,
  onClose,
  onPaid,
}: Props) {
  const { t } = useTranslation();
  const [method, setMethod] =
    useState<PaymentMethod>("UPI");

  const [processing, setProcessing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [receiptError, setReceiptError] =
    useState("");

  const [payment, setPayment] =
    useState<Payment | null>(null);

  const [completed, setCompleted] =
    useState(false);

  const [transactionId, setTransactionId] =
    useState("");

  const busy = useRef(false);

  async function handlePayment() {
    if (busy.current || completed)
      return;

    busy.current = true;

    setProcessing(true);
    setError("");

    try {
      const { data } = await makePayment({
        billId: bill.id,
        method,
      });

      if (!data.success) {
        setError(data.message);
        return;
      }

      setCompleted(true);

      setTransactionId(
        data.transactionId ?? "",
      );

      // Retrieve the saved payment receipt.
      if (data.paymentId !== null) {
        try {
          const response = await getPayment(
            data.paymentId,
          );

          setPayment(response.data);
        } catch {
          setReceiptError(
            "Payment succeeded. Download your receipt from Payment History.",
          );
        }
      }

      window.dispatchEvent(
        new Event(
          "mdms-notifications-changed",
        ),
      );
    } catch (err) {
      setError(apiError(err));
    } finally {
      busy.current = false;
      setProcessing(false);
    }
  }

  function handleClose() {
    if (processing)
      return;

    if (completed) {
      onPaid();
    }

    onClose();
  }

  function handleReceipt() {
    if (!payment)
      return;

    try {
      setReceiptError("");
      downloadReceipt(payment);
    } catch (err) {
      setReceiptError(apiError(err));
    }
  }

  return (
    <Modal
      open={true}
      title={
        completed
          ? t("Payment successful")
          : "Pay electricity bill"
      }
      onClose={handleClose}
      canClose={!processing}
    >
      {completed ? (
        <div className="payment-success">
          <div className="payment-success-icon">
            ✓
          </div>

          <h2>{t("Payment successful")}</h2>

          <p>
            {t("Your electricity bill has been paid.")}
          </p>

          <h2>
            ₹{bill.amount.toFixed(2)}
          </h2>

          <p>
            <strong>{t("Transaction ID")}</strong>
          </p>

          <p className="transaction-reference">
            {transactionId}
          </p>

          {receiptError && (
            <p role="alert">
              {receiptError}
            </p>
          )}

          <div className="payment-actions">
            <button
              type="button"
              disabled={!payment}
              onClick={handleReceipt}
            >
              {t("Download receipt")}
            </button>

            <button
              type="button"
              onClick={handleClose}
            >
              {t("Done")}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="payment-summary">
            <span>{t("Amount payable")}</span>

            <h2>
              ₹{bill.amount.toFixed(2)}
            </h2>

            <p>
              {t("Billing month:")}{" "}
              {bill.month.slice(0, 7)}
            </p>

            {(bill.lateFee ?? 0) > 0 && (
              <small>
                {t("Includes late fee of ₹")}
                {bill.lateFee?.toFixed(2)}
              </small>
            )}
          </div>

          <h3>{t("Select payment method")}</h3>

          <div className="payment-methods">
            {(
              [
                "UPI",
                "Card",
                "Net Banking",
              ] as PaymentMethod[]
            ).map((option) => (
              <label
                key={option}
                className={
                  `payment-method ${
                    method === option
                      ? "selected"
                      : ""
                  }`
                }
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={option}
                  checked={method === option}
                  disabled={processing}
                  onChange={() =>
                    setMethod(option)
                  }
                />

                <span>{t(option)}</span>
              </label>
            ))}
          </div>

          <div className="payment-demo-notice">
            {t("This is a simulated payment. No real money will be deducted.")}
          </div>

          {error && (
            <p
              className="payment-error"
              role="alert"
            >
              {t(error)}
            </p>
          )}

          <div className="payment-actions">
            <button
              type="button"
              disabled={processing}
              onClick={handleClose}
            >
              {t("Cancel")}
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={handlePayment}
            >
              {processing
                ? t("Processing payment...")
                : t("Pay {{amount}}", { amount: `₹${bill.amount.toFixed(2)}` })}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
