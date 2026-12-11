import { POLLING_INTERVAL } from "../constants/appConstants";
import useDebouncedValue from "../hooks/useDebouncedValue";
import useFormatters from "../hooks/useFormatters";
import { useMemo, useCallback, useId, useState } from "react";
import { Link } from "react-router-dom";

import useTableParams from "../hooks/useTableParams";
import useApi from "../hooks/useApi";
import apiError from "../utils/apiError";

import DataTable from "./DataTable";
import type { Column } from "./DataTable";
import { exportMeters } from "../../services/exportService";
import StatusBadge from "./StatusBadge";
import Modal from "./Modal";
import MeterImport from "./MeterImport";
import Input from "./Input";
import Select from "./Select";
import { useTranslation } from "react-i18next";
import usePolling from "../hooks/usePolling";
import {
  getMeters,
  getUsers,
  createMeter,
  updateMeter,
  updateMeterStatus,
  bulkDeactivateMeters,
} from "../../services/mdmsService";

import type { Meter } from "../types/models";
import type { MeterRequest } from "../../services/mdmsService";

interface Props {
  zoneId?: number;
  userId?: number;
  enterprise?: boolean;
  allowAdd?: boolean;
  initialAdd?: boolean;
  initialDraft?: MeterRequest;
  customerNotice?: string;
}

const emptyForm: MeterRequest = {
  meterNumber: "",
  userId: 0,
  address: "",
  tariffCategory: "Domestic",
};

const pageSize = 10;

export default function MeterTable({
  zoneId,
  userId,
  enterprise = false,
  allowAdd = false,
  initialAdd = false,
  initialDraft,
  customerNotice,
}: Props) {
  const { date } = useFormatters();
  // Server-side table parameters

  const {
    search,
    status,
    page,
    sortBy,
    sortDirection,
    setSearch,
    setStatus,
    setPage,
    setSort,
  } = useTableParams();

  // Modal and form states

  const [importOpen, setImportOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(
    initialAdd && allowAdd && !enterprise,
  );

  const [editing, setEditing] = useState<Meter | null>(null);

  const [form, setForm] = useState<MeterRequest>(initialDraft ?? emptyForm);
  const [addNotice, setAddNotice] = useState(customerNotice);
  const customerId = useId();

  const [selected, setSelected] = useState<number[]>([]);

  const [saving, setSaving] = useState(false);

  const [exporting, setExporting] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");
  const { t } = useTranslation();
  const duplicateNumber = /meter number.*already exists/i.test(error);

  const [confirmation, setConfirmation] = useState<{
    message: string;
    action: () => Promise<unknown>;
  } | null>(null);

  // Fetch meters

  const searchPage = useMemo(() => ({ search, page }), [search, page]);
  const { search: requestSearch, page: requestPage } = useDebouncedValue(searchPage);
  const meters = useApi(
    useCallback(
      () =>
        getMeters({
          zoneId,
          userId,
          status: status || undefined,
          search: requestSearch || undefined,
          page: requestPage,
          pageSize,
          sortBy,
          sortDirection,
        }),
      [zoneId, userId, status, requestSearch, requestPage, sortBy, sortDirection],
    ),
  );
  usePolling(
    meters.refetch,
    POLLING_INTERVAL.TABLE,
    search === requestSearch && page === requestPage && !meters.refreshing &&
      !formOpen &&
      !importOpen &&
      !saving &&
      !confirmation &&
      selected.length === 0,
  );
  // Fetch customers belonging to the meter's zone

  const ownerZone = editing?.zoneId ?? zoneId;

  const customers = useApi(
    useCallback(
      () =>
        getUsers({
          zoneId: ownerZone,
          role: "Consumer",
        }),
      [ownerZone],
    ),
  );

  const rows = meters.data?.items ?? [];

  const activeCustomers = customers.loading
    ? []
    : (customers.data ?? []).filter((customer) => customer.status === "Active");

  // Open Add Meter form

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setAddNotice(undefined);
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  // Open Edit Meter form

  function openEdit(meter: Meter) {
    setEditing(meter);

    setForm({
      meterNumber: meter.meterNumber,
      userId: meter.userId,
      address: meter.address,
      tariffCategory: meter.tariffCategory,
    });

    setError("");
    setMessage("");
    setFormOpen(true);
  }

  // Create or update meter

  async function saveMeter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || customers.loading) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editing) {
        await updateMeter(editing.id, form);

        setMessage("Meter updated successfully.");
      } else {
        await createMeter(form);

        setMessage("Meter created successfully.");

        setPage(1);
      }

      setFormOpen(false);
      setEditing(null);
      setSelected([]);

      meters.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  // Activate or deactivate individual meter

  function changeStatus(meter: Meter) {
    if (saving || meters.loading) return;

    const nextStatus = meter.status === "Active" ? "Deactivated" : "Active";

    setError("");
    setMessage("");

    setConfirmation({
      message: `Change ${meter.meterNumber} to ${nextStatus}? ` +
        (nextStatus === "Active"
          ? "This also restores sign-in if the customer was deactivated because all their meters were inactive."
          : "If this is the customer's last active meter, their account will also be deactivated."),

      action: () => updateMeterStatus(meter.id, nextStatus),
    });
  }

  // Bulk deactivate selected meters

  function bulkDeactivate() {
    if (selected.length === 0 || saving || meters.loading) {
      return;
    }

    setError("");
    setMessage("");

    setConfirmation({
      message: `Deactivate ${selected.length} selected meters? Customers who lose their last active meter will also be deactivated.`,

      action: () => bulkDeactivateMeters(selected),
    });
  }

  // Confirm meter status change

  async function confirmAction() {
    if (!confirmation || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await confirmation.action();

      setConfirmation(null);
      setSelected([]);

      setMessage("Meter status updated successfully.");

      meters.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  // Select or deselect a meter

  function toggleSelected(id: number) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  }

  // Open CSV import modal

  function openImport() {
    setError("");
    setMessage("");
    setImportOpen(true);
  }

  // Handle successful CSV import

  function handleImported(importMessage: string) {
    setMessage(importMessage);
    setError("");
    setSelected([]);
    setImportOpen(false);
    setPage(1);

    meters.refetch();
  }

  async function handleExport() {
    if (exporting) return;

    setExporting(true);
    setError("");
    setMessage("");

    try {
      await exportMeters(search, status);

      setMessage("Meters exported successfully.");
    } catch (err) {
      setError(apiError(err));
    } finally {
      setExporting(false);
    }
  }
  // DataTable columns

  const columns: Column<Meter>[] = [
    ...(!enterprise && allowAdd
      ? [
          {
            header: "Select",
            render: (meter: Meter) => (
              <input
                type="checkbox"
                aria-label={t("Select record {{id}}", { id: meter.meterNumber })}
                checked={selected.includes(meter.id)}
                disabled={meter.status !== "Active" || meters.loading || saving}
                onChange={() => toggleSelected(meter.id)}
              />
            ),
          },
        ]
      : []),

    {
      header: "Meter Number",
      sortKey: "meterNumber",

      render: (meter) => (
        <Link
          to={
            enterprise
              ? `/enterprise/meters/${meter.id}`
              : `/zone/meters/${meter.id}`
          }
        >
          {meter.meterNumber}
        </Link>
      ),
    },

    {
      header: "Owner",
      sortKey: "owner",
      render: (meter) => meter.owner,
    },

    {
      header: "Zone",
      render: (meter) => meter.zone,
    },

    {
      header: "Installed date",
      render: (meter) => meter.installedDate ? date(meter.installedDate) : "—",
    },
    {
      header: "Last Reading",
      sortKey: "lastReading",
      render: (meter) => meter.lastReading,
    },

    {
      header: "Status",
      render: (meter) => <StatusBadge status={meter.status} />,
    },

    {
      header: "Actions",

      render: (meter) => (
        <div className="table-actions">
          <button
            type="button"
            disabled={saving || meters.loading}
            onClick={() => openEdit(meter)}
          >
            {t("Edit")}
          </button>

          <button
            type="button"
            disabled={saving || meters.loading}
            onClick={() => changeStatus(meter)}
          >
            {meter.status === "Active" ? t("Deactivate") : t("Activate")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <section>
      {/* Success and error messages */}

      {message && <p role="status">{t(message)}</p>}

      {error && !formOpen && !confirmation && <p role="alert">{t(error)}</p>}


      {/* Toolbar */}

      <div className="toolbar responsive-toolbar">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setSelected([]);
          }}
        >
          <option value="">{t("All statuses")}</option>
          <option value="Active">{t("Active")}</option>
          <option value="Deactivated">{t("Deactivated")}</option>
        </select>

        {allowAdd && !enterprise && (
          <>
            <button type="button" disabled={saving} onClick={openAdd}>
              {t("Add Meter")}
            </button>

            <button type="button" disabled={saving} onClick={openImport}>
              {t("Import CSV")}
            </button>

            <button
              type="button"
              disabled={exporting || saving || meters.loading}
              onClick={handleExport}
            >
              {exporting ? t("Exporting...") : t("Export CSV")}
            </button>

            <button
              type="button"
              disabled={selected.length === 0 || saving || meters.loading}
              onClick={bulkDeactivate}
            >
              Deactivate Selected ({selected.length})
            </button>
          </>
        )}
      </div>

      {/* Server-side DataTable */}

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(meter) => meter.id}
        loading={meters.loading}
        error={meters.error}
        onRetry={meters.refetch}
        sortKey={sortBy}
        sortDirection={sortDirection}
        total={meters.data?.total ?? 0}
        page={meters.data?.page ?? page}
        pageSize={pageSize}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setSelected([]);
        }}
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setSelected([]);
        }}
        onSort={(key, direction) => {
          setSort(key, direction);
          setSelected([]);
        }}
      />

      {/* Add / Edit Meter Modal */}

      <Modal
        open={formOpen}
        title={editing ? t("Edit Meter") : t("Add Meter")}
        onClose={() => {
          if (!saving) {
            setFormOpen(false);
            setError("");
            setEditing(null);
          }
        }}
      >
        <form className="record-form" onSubmit={saveMeter}>
          {!editing && addNotice && <p className="record-form-hint" role="status">{t(addNotice)}</p>}
          <div className="record-form-fields">
            <Input
              label="Meter Number"
              required
              maxLength={100}
              disabled={saving}
              value={form.meterNumber}
              aria-invalid={duplicateNumber}
              aria-describedby={
                duplicateNumber ? "meter-form-error" : undefined
              }
              onChange={(event) => {
                setForm({ ...form, meterNumber: event.target.value });
                if (duplicateNumber) setError("");
              }}
            />

            <div className="form-field">
              <label htmlFor={customerId}>{t("Customer")}</label>
              <select
                id={customerId}
                required
                disabled={saving || customers.loading}
                value={form.userId || ""}
                onChange={(event) =>
                  setForm({ ...form, userId: Number(event.target.value) })
                }
              >
                <option value="">
                  {t(
                    customers.loading
                      ? "Loading customers..."
                      : "Select Customer",
                  )}
                </option>
                {activeCustomers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              {allowAdd && !enterprise && !editing && !saving && (
                <Link to="/zone/users?add=true" state={{ meterDraft: form }}>
                  {t("Add Customer")}
                </Link>
              )}
            </div>

            <Input
              label="Address"
              required
              maxLength={300}
              disabled={saving}
              value={form.address}
              onChange={(event) =>
                setForm({ ...form, address: event.target.value })
              }
            />

            <Select
              label="Tariff Category"
              disabled={saving}
              value={form.tariffCategory}
              options={["Domestic", "Commercial", "Industrial"].map(
                (category) => ({
                  value: category,
                  label: category,
                }),
              )}
              onChange={(event) =>
                setForm({ ...form, tariffCategory: event.target.value })
              }
            />
          </div>

          {(error || customers.error) && (
            <p id="meter-form-error" className="record-form-error" role="alert">
              {t(error || customers.error)}
            </p>
          )}

          <div className="record-form-actions">
            <button
              type="submit"
              disabled={
                saving ||
                customers.loading ||
                !!customers.error ||
                form.userId === 0
              }
            >
              {t(saving ? "Saving..." : "Save Meter")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Status Confirmation Modal */}

      <Modal
        open={confirmation !== null}
        title="Confirm Action"
        onClose={() => {
          if (!saving) {
            setConfirmation(null);
            setError("");
          }
        }}
      >
        <p>{confirmation?.message}</p>

        {error && <p role="alert">{t(error)}</p>}

        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setConfirmation(null);
            setError("");
          }}
        >
          {t("Cancel")}
        </button>

        <button type="button" disabled={saving} onClick={confirmAction}>
          {saving ? t("Saving...") : t("Confirm")}
        </button>
      </Modal>

      {/* CSV Import Modal */}

      {allowAdd && !enterprise && (
        <MeterImport
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={handleImported}
        />
      )}
    </section>
  );
}
