import { useTranslation } from "react-i18next";
import { useState } from "react";
import Papa from "papaparse";

import Modal from "./Modal";
import apiError from "../utils/apiError";

import {
  previewMeterImport,
  confirmMeterImport,
} from "../../services/importService";

import type {
  MeterImportRow,
  MeterImportResult,
} from "../../services/importService";

interface Props {
  open: boolean;
  onClose: () => void;
  onImported: (message: string) => void;
}

export default function MeterImport({
  open,
  onClose,
  onImported,
}: Props) {
  const { t } = useTranslation();
  const [rows, setRows] =
    useState<MeterImportRow[]>([]);

  const [preview, setPreview] =
    useState<MeterImportResult[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  function close() {
    if (loading) return;

    setRows([]);
    setPreview([]);
    setError("");
    onClose();
  }

  function readFile(file: File) {
    setRows([]);
    setPreview([]);
    setError("");

    if (file.size > 2 * 1024 * 1024) {
      setError("CSV must be smaller than 2 MB.");
      return;
    }

    setLoading(true);

    Papa.parse<MeterImportRow>(file, {
      header: true,
      skipEmptyLines: "greedy",

      complete: async (result) => {
        try {
          if (result.errors.length > 0) {
            throw new Error(
              result.errors
                .map((e) => e.message)
                .join(", ")
            );
          }

          const required = [
            "meterNumber",
            "ownerEmail",
            "address",
            "tariffCategory",
          ];

          const fields =
            result.meta.fields ?? [];

          if (!required.every(
            (field) => fields.includes(field)
          )) {
            throw new Error(
              "CSV headers are incorrect."
            );
          }

          if (
            result.data.length === 0 ||
            result.data.length > 1000
          ) {
            throw new Error(
              "CSV must contain 1–1000 rows."
            );
          }

          const response =
            await previewMeterImport(
              result.data
            );

          setRows(result.data);
          setPreview(response.data);

        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : apiError(err)
          );
        } finally {
          setLoading(false);
        }
      },

      error: (err) => {
        setError(err.message);
        setLoading(false);
      },
    });
  }

  const invalidCount = preview.filter(
    (row) => row.errors.length > 0
  ).length;

  async function confirm() {
    if (
      loading ||
      invalidCount > 0 ||
      rows.length === 0
    ) return;

    setLoading(true);
    setError("");

    try {
      const response =
        await confirmMeterImport(rows);

      setRows([]);
      setPreview([]);

      onImported(response.data.message);
      onClose();

    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Import Meters from CSV"
      onClose={close}
    >
      <input
        type="file"
        accept=".csv,text/csv"
        disabled={loading}
        onChange={(e) => {
          const file = e.target.files?.[0];

          if (file) readFile(file);

          e.target.value = "";
        }}
      />

      <p>
        {t("Required headers: meterNumber, ownerEmail, address, tariffCategory")}
      </p>

      {error && (
        <p role="alert">{t(error)}</p>
      )}

      {loading && <p>{t("Processing...")}</p>}

      {preview.length > 0 && (
        <>
          <p>
            {t("Total: {{total}} · Valid: {{valid}} · Invalid: {{invalid}}", {
              total: preview.length,
              valid: preview.length - invalidCount,
              invalid: invalidCount,
            })}
          </p>

          <div className="table-scroll" role="region" aria-label={t("Meter import preview")} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{t("Row")}</th>
                  <th>{t("Meter")}</th>
                  <th>{t("Owner")}</th>
                  <th>{t("Address")}</th>
                  <th>{t("Validation")}</th>
                </tr>
              </thead>

              <tbody>
                {preview.map((row) => (
                  <tr key={row.rowNumber}>
                    <td>{row.rowNumber}</td>

                    <td>
                      {row.data.meterNumber}
                    </td>

                    <td>
                      {row.data.ownerEmail}
                    </td>

                    <td>
                      {row.data.address}
                    </td>

                    <td>
                      {row.errors.length === 0
                        ? t("Valid")
                        : row.errors.join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            disabled={
              loading ||
              invalidCount > 0
            }
            onClick={confirm}
          >
            {loading
              ? t("Importing...")
              : t("Confirm Import")}
          </button>
        </>
      )}
    </Modal>
  );
}
