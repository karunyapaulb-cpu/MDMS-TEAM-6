import { useTranslation } from "react-i18next";
import useFormatters from "../../../shared/hooks/useFormatters";
import type { Bill, BillCalculationDetails } from "../types/bill";

interface Props {
  bill: Bill;
  calculation?: BillCalculationDetails | null;
}

export default function BillChargeBreakdown({
  bill,
  calculation,
}: Props) {
  const { t } = useTranslation();
  const { money: formatMoney, calendarDate } = useFormatters();

  if (!bill.generatedAt) {
    return (
      <details className="bill-charge-breakdown">
        <summary>{t("How this bill was calculated")}</summary>

        <p>
          {t("This historical bill was created before tariff-based billing was introduced.")}
        </p>

        <strong>
          Total: {formatMoney(bill.amount)}
        </strong>
      </details>
    );
  }

  const charges = [
    {
      label: "Energy charge",
      value: bill.energyCharge ?? 0,
    },
    {
      label: "Fixed charge",
      value: bill.fixedCharge ?? 0,
    },
    {
      label: "Electricity tax",
      value: bill.tax ?? 0,
    },
    {
      label: "Late fee",
      value: bill.lateFee ?? 0,
    },
  ];

  return (
    <details className="bill-charge-breakdown">
      <summary>{t("How this bill was calculated")}</summary>

      <div className="bill-charge-row">
        <span>{t("Meter ID")}</span>

        <strong>
          {bill.meterId ?? "—"}
        </strong>
      </div>

      <div className="bill-charge-row">
        <span>{t("Total consumption")}</span>

        <strong>
          {(bill.units ?? 0).toFixed(2)}
          {" kWh"}
        </strong>
      </div>

      {calculation && calculation.slabs.length > 0 && (
        <ul className="bill-slab-list" aria-label={t("Energy charge by slab")}>
          {calculation.slabs.map((slab, index) => (
            <li key={index}>
              {t("Slab")} {index + 1} · {slab.units} kWh × {formatMoney(slab.rate)} = {formatMoney(slab.charge)}
            </li>
          ))}
        </ul>
      )}

      {charges.map((charge) => (
        <div
          key={charge.label}
          className="bill-charge-row"
        >
          <span>{t(charge.label)}</span>

          <strong>
            {formatMoney(charge.value)}
          </strong>
        </div>
      ))}

      <div className="bill-charge-row bill-total">

        <strong>{t("Total bill amount")}</strong>

        <strong>
          {formatMoney(bill.amount)}
        </strong>

      </div>

      <p className="bill-calculation-note">
        {calculation && <>{t("Electricity tax applies to the energy and fixed charges")} ({calculation.taxRate * 100}%).{" "}</>}
        {t("Due date")} {calendarDate(bill.dueDate)}.
      </p>
    </details>
  );
}
