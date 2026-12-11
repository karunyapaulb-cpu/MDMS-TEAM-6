import { useTranslation } from "react-i18next";
import { useState } from "react";

import {
  generateBills,
  processOverdueBills,
} from "../../../services/billingService";

import type {
  BillGenerationResult,
} from "../../../services/billingService";

import apiError from
  "../../../shared/utils/apiError";

function getPreviousMonth() {
  const date = new Date();

  date.setDate(1);

  date.setMonth(date.getMonth() - 1);

  return (
    `${date.getFullYear()}-` +
    `${String(date.getMonth() + 1).padStart(2, "0")}`
  );
}

export default function BillGeneration() {
  const { t } = useTranslation();
  const [month, setMonth] = useState(
    getPreviousMonth,
  );

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [result, setResult] =
    useState<BillGenerationResult | null>(
      null,
    );

  async function handleGenerate() {
    if (loading) return;

    setError("");
    setMessage("");
    setResult(null);

    if (!month) {
      setError("Select a billing month.");
      return;
    }

    if (month > getPreviousMonth()) {
      setError(
        "Select a completed billing month.",
      );

      return;
    }

    const confirmed = window.confirm(
      `Generate bills for ${month}? ` +
      `Existing meter-level bills will be skipped.`,
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response =
        await generateBills(month);

      setResult(response.data);

      setMessage(response.data.message);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleOverdue() {
    if (loading) return;

    setError("");
    setMessage("");
    setResult(null);
    setLoading(true);

    try {
      const response =
        await processOverdueBills();

      setMessage(
        `${response.data.updated} bills ` +
        `updated to Overdue.`,
      );
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="billing-generation">

      <p className="billing-description">
        {t("Generate monthly electricity bills using recorded consumption and the official tariff.")}
      </p>

      <div className="billing-controls">

        <div className="billing-field">

          <label htmlFor="billing-month">
            {t("Billing month")}
          </label>

          <input
            id="billing-month"
            type="month"
            value={month}
            max={getPreviousMonth()}
            disabled={loading}
            onChange={(event) => {
              setMonth(event.target.value);
              setResult(null);
              setMessage("");
              setError("");
            }}
          />

        </div>

        <button
          type="button"
          disabled={loading || !month}
          onClick={handleGenerate}
        >
          {loading
            ? t("Processing...")
            : t("Generate bills")}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleOverdue}
        >
          {t("Process overdue bills")}
        </button>

      </div>

      {error && (
        <p
          className="billing-error"
          role="alert"
        >
          {t(error)}
        </p>
      )}

      {message && (
        <p
          className="billing-success"
          role="status"
        >
          {t(message)}
        </p>
      )}

      {result && (
        <div className="billing-result">

          <div>
            <span>{t("Generated bills")}</span>
            <strong>
              {result.generated}
            </strong>
          </div>

          <div>
            <span>{t("Already generated")}</span>
            <strong>
              {result.skipped}
            </strong>
          </div>

          <div>
            <span>{t("Total billed amount")}</span>
            <strong>
              {new Intl.NumberFormat(
                "en-IN",
                {
                  style: "currency",
                  currency: "INR",
                },
              ).format(result.totalAmount)}
            </strong>
          </div>

        </div>
      )}

    </section>
  );
}