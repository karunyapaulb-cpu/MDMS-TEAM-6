import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import DataTable from "./DataTable";
import type { Column } from "./DataTable";
import StatusBadge from "./StatusBadge";
import Modal from "./Modal";

import useApi from "../hooks/useApi";
import apiError from "../utils/apiError";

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
}

const emptyForm: MeterRequest = {
  meterNumber: "",
  userId: 0,
  address: "",
  tariffCategory: "Domestic",
};

export default function MeterTable({
  zoneId,
  userId,
  enterprise = false,
  allowAdd = false,
  initialAdd = false,
}: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [sortBy, setSortBy] = useState("id");

  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const [formOpen, setFormOpen] = useState(initialAdd && allowAdd);

  const [editing, setEditing] = useState<Meter | null>(null);

  const [form, setForm] = useState<MeterRequest>(emptyForm);

  const [selected, setSelected] = useState<number[]>([]);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [confirmation, setConfirmation] = useState<{
    message: string;
    action: () => Promise<unknown>;
  } | null>(null);

  const pageSize = 10;

  const meters = useApi(
    useCallback(
      () =>
        getMeters({
          zoneId,
          userId,
          status: status || undefined,
          search: search || undefined,
          page,
          pageSize,
          sortBy,
          sortDirection,
        }),
      [zoneId, userId, status, search, page, sortBy, sortDirection],
    ),
  );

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

  const activeCustomers = (customers.data ?? []).filter(
    (customer) => customer.status === "Active",
  );

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  }

  function openEdit(meter: Meter) {
    setEditing(meter);

    setForm({
      meterNumber: meter.meterNumber,
      userId: meter.userId,
      address: meter.address,
      tariffCategory: meter.tariffCategory,
    });

    setError("");
    setFormOpen(true);
  }

  async function saveMeter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

  function changeStatus(meter: Meter) {
    const nextStatus = meter.status === "Active" ? "Deactivated" : "Active";

    setError("");

    setConfirmation({
      message: `Change ${meter.meterNumber} ` + `to ${nextStatus}?`,

      action: () => updateMeterStatus(meter.id, nextStatus),
    });
  }

  function bulkDeactivate() {
    if (selected.length === 0) return;

    setConfirmation({
      message: `Deactivate ${selected.length} ` + "selected meters?",

      action: () => bulkDeactivateMeters(selected),
    });
  }

  async function confirmAction() {
    if (!confirmation) return;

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

  function toggleSelected(id: number) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );
  }

  const columns: Column<Meter>[] = [
    ...(!enterprise && allowAdd
      ? [
          {
            header: "Select",
            render: (meter: Meter) => (
              <input
                type="checkbox"
                checked={selected.includes(meter.id)}
                disabled={meter.status !== "Active"}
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
        <div>
          <button type="button" onClick={() => openEdit(meter)}>
            Edit
          </button>

          <button type="button" onClick={() => changeStatus(meter)}>
            {meter.status === "Active" ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <section>
      {message && <p role="status">{message}</p>}

      {error && <p role="alert">{error}</p>}

      <div className="toolbar">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
            setSelected([]);
          }}
        >
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Deactivated">Deactivated</option>
        </select>

        {allowAdd && !enterprise && (
          <>
            <button onClick={openAdd}>Add Meter</button>

            <button disabled={selected.length === 0} onClick={bulkDeactivate}>
              Deactivate Selected ({selected.length})
            </button>
          </>
        )}
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(meter) => meter.id}
        loading={meters.loading}
        total={meters.data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setSelected([]);
        }}
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
          setSelected([]);
        }}
        onSort={(key, direction) => {
          setSortBy(key);
          setSortDirection(direction);
          setPage(1);
        }}
      />

      {meters.error && <p>{meters.error}</p>}

      <Modal
        open={formOpen}
        title={editing ? "Edit Meter" : "Add Meter"}
        onClose={() => {
          if (!saving) setFormOpen(false);
        }}
      >
        <form onSubmit={saveMeter}>
          {error && <p role="alert">{error}</p>}

          <label>Meter Number</label>

          <input
            required
            maxLength={100}
            value={form.meterNumber}
            onChange={(event) =>
              setForm({
                ...form,
                meterNumber: event.target.value,
              })
            }
          />

          <label>Customer</label>

          <select
            required
            value={form.userId || ""}
            onChange={(event) =>
              setForm({
                ...form,
                userId: Number(event.target.value),
              })
            }
          >
            <option value="">Select Customer</option>

            {activeCustomers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>

          <label>Address</label>

          <input
            required
            maxLength={300}
            value={form.address}
            onChange={(event) =>
              setForm({
                ...form,
                address: event.target.value,
              })
            }
          />

          <label>Tariff Category</label>

          <select
            value={form.tariffCategory}
            onChange={(event) =>
              setForm({
                ...form,
                tariffCategory: event.target.value,
              })
            }
          >
            <option>Domestic</option>
            <option>Commercial</option>
            <option>Industrial</option>
          </select>

          <button type="submit" disabled={saving || customers.loading}>
            {saving ? "Saving..." : "Save Meter"}
          </button>
        </form>
      </Modal>

      <Modal
        open={confirmation !== null}
        title="Confirm Action"
        onClose={() => {
          if (!saving) setConfirmation(null);
        }}
      >
        <p>{confirmation?.message}</p>

        {error && <p role="alert">{error}</p>}

        <button disabled={saving} onClick={() => setConfirmation(null)}>
          Cancel
        </button>

        <button disabled={saving} onClick={confirmAction}>
          {saving ? "Saving..." : "Confirm"}
        </button>
      </Modal>
    </section>
  );
}
