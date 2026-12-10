import generatePdf from
  "../../../shared/utils/generatePdf";

import type {
  Payment,
} from "../../../shared/types/models";

export default function downloadReceipt(
  payment: Payment,
) {
  if (payment.status !== "Success") {
    throw new Error(
      "Receipt is available only for successful payments.",
    );
  }

  generatePdf(
    "Payment Receipt",

    ["Description", "Details"],

    [
      [
        "Payment ID",
        payment.id,
      ],
      [
        "Bill ID",
        payment.billId,
      ],
      [
        "Transaction ID",
        payment.transactionId,
      ],
      [
        "Payment method",
        payment.method,
      ],
      [
        "Amount paid",
        `INR ${payment.amount.toFixed(2)}`,
      ],
      [
        "Payment status",
        payment.status,
      ],
      [
        "Payment date",
        new Date(
          payment.timestamp,
        ).toLocaleString("en-IN"),
      ],
    ],

    `receipt-${payment.id}.pdf`,

    [
      "Electricity bill payment receipt",
      "Payment mode: Simulated transaction",
      "No real money was transferred.",
    ],
  );
}