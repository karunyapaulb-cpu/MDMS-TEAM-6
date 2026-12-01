import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import PageHeader from "../../../shared/components/PageHeader";

import DataTable from "../../../shared/components/DataTable";

import type { Column } from "../../../shared/components/DataTable";

import StatusBadge from "../../../shared/components/StatusBadge";
import Modal from "../../../shared/components/Modal";

import useApi from "../../../shared/hooks/useApi";
import apiError from "../../../shared/utils/apiError";

import ZoneForm from "../components/ZoneForm";

import {
  getZones,
  createZone,
  updateZone,
  getZoneImpact,
  updateZoneStatus,
} from "../../../services/mdmsService";

import type {
  CreateZoneRequest,
  ZoneImpact,
} from "../../../services/mdmsService";

import type { Zone } from "../../../shared/types/models";

const emptyForm: CreateZoneRequest = {
  name: "",
  location: "",
  pincode: "",
  description: "",
  latitude: 0,
  longitude: 0,
  adminName: "",
  adminEmail: "",
  adminPhone: "",
};

export default function Zones() {
  const [search, setSearch] = useState("");

  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);

  const [editing, setEditing] = useState<Zone | null>(null);

  const [form, setForm] = useState<CreateZoneRequest>(emptyForm);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [impactLoading, setImpactLoading] = useState(false);

  const [confirmation, setConfirmation] = useState<{
    zone: Zone;
    nextStatus: "Active" | "Deactivated";
    impact?: ZoneImpact;
  } | null>(null);

  const zones = useApi(useCallback(() => getZones(), []));

  const pageSize = 10;

  const filteredZones = (zones.data ?? []).filter((zone) => {
    const value = search.trim().toLowerCase();

    const matchesSearch =
      zone.name.toLowerCase().includes(value) ||
      zone.location.toLowerCase().includes(value) ||
      zone.pincode.includes(value);

    const matchesStatus = !status || zone.status === status;

    return matchesSearch && matchesStatus;
  });

  const rows = filteredZones.slice((page - 1) * pageSize, page * pageSize);

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  function openEdit(zone: Zone) {
    setEditing(zone);

    setForm({
      ...emptyForm,
      name: zone.name,
      location: zone.location,
      pincode: zone.pincode,
      description: zone.description ?? "",
      latitude: zone.latitude ?? 0,
      longitude: zone.longitude ?? 0,
    });

    setError("");
    setMessage("");
    setFormOpen(true);
  }

  async function saveZone() {
    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editing) {
        await updateZone(editing.id, {
          name: form.name,
          location: form.location,
          pincode: form.pincode,
          description: form.description,
          latitude: form.latitude,
          longitude: form.longitude,
        });

        setMessage("Zone updated successfully.");
      } else {
        const response = await createZone(form);

        setMessage(response.data.message ?? "Zone created successfully.");
      }

      setFormOpen(false);
      setEditing(null);
      setPage(1);

      zones.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(zone: Zone) {
    setError("");
    setMessage("");

    const nextStatus = zone.status === "Active" ? "Deactivated" : "Active";

    if (nextStatus === "Deactivated") {
      setImpactLoading(true);

      try {
        const response = await getZoneImpact(zone.id);

        setConfirmation({
          zone,
          nextStatus,
          impact: response.data,
        });
      } catch (err) {
        setError(apiError(err));
      } finally {
        setImpactLoading(false);
      }
    } else {
      setConfirmation({
        zone,
        nextStatus,
      });
    }
  }

  async function confirmStatus() {
    if (!confirmation || saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await updateZoneStatus(
        confirmation.zone.id,
        confirmation.nextStatus,
      );

      setMessage(response.data.message ?? "Zone status updated.");

      setConfirmation(null);

      zones.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  const columns: Column<Zone>[] = [
    {
      header: "Zone Name",
      sortValue: (zone) => zone.name,

      render: (zone) => (
        <Link to={`/enterprise/zones/${zone.id}`}>{zone.name}</Link>
      ),
    },

    {
      header: "Location",
      sortValue: (zone) => zone.location,
      render: (zone) => zone.location,
    },

    {
      header: "Pincode",
      render: (zone) => zone.pincode,
    },

    {
      header: "Administrator",
      sortValue: (zone) => zone.admin,
      render: (zone) => zone.admin,
    },

    {
      header: "Total Meters",
      sortValue: (zone) => zone.totalMeters,
      render: (zone) => zone.totalMeters,
    },

    {
      header: "Active Meters",
      render: (zone) => zone.activeMeters ?? 0,
    },

    {
      header: "Customers",
      render: (zone) => zone.totalUsers ?? 0,
    },

    {
      header: "Status",
      render: (zone) => <StatusBadge status={zone.status} />,
    },

    {
      header: "Actions",
      render: (zone) => (
        <div className="table-actions">
          <button
            type="button"
            disabled={zones.loading || saving || impactLoading}
            onClick={() => openEdit(zone)}
          >
            Edit
          </button>

          <button
            type="button"
            disabled={zones.loading || saving || impactLoading}
            onClick={() => changeStatus(zone)}
          >
            {zone.status === "Active" ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <section>
      <PageHeader
        title="Zone Management"
        subtitle="Manage zones and administrators"
      />

      {message && <p role="status">{message}</p>}

      {error && <p role="alert">{error}</p>}

      {zones.error && <p role="alert">{zones.error}</p>}

      <div className="toolbar">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>

          <option value="Active">Active</option>

          <option value="Deactivated">Deactivated</option>
        </select>

        <button type="button" onClick={openAdd}>
          Add Zone
        </button>
      </div>

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(zone) => zone.id}
        loading={zones.loading}
        total={filteredZones.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setPage(1);
        }}
      />

      <Modal
        open={formOpen}
        title={editing ? "Edit Zone" : "Add Zone"}
        onClose={() => {
          if (!saving) setFormOpen(false);
        }}
      >
        <ZoneForm
          form={form}
          onChange={setForm}
          onSubmit={saveZone}
          editing={editing !== null}
          saving={saving}
          error={error}
        />
      </Modal>

      <Modal
        open={confirmation !== null}
        title="Confirm Zone Status"
        onClose={() => {
          if (!saving) setConfirmation(null);
        }}
      >
        <p>
          Are you sure you want to{" "}
          {confirmation?.nextStatus === "Deactivated"
            ? "deactivate"
            : "activate"}{" "}
          {confirmation?.zone.name}?
        </p>

        {confirmation?.impact && (
          <div>
            <p>
              Affected active meters:{" "}
              <strong>{confirmation.impact.affectedMeters}</strong>
            </p>

            <p>
              Affected active users:{" "}
              <strong>{confirmation.impact.affectedUsers}</strong>
            </p>

            <p>These meters and users will be deactivated.</p>
          </div>
        )}

        {confirmation?.nextStatus === "Active" && (
          <p>
            Existing deactivated users and meters must be activated separately.
          </p>
        )}

        {error && <p role="alert">{error}</p>}

        <button
          type="button"
          disabled={saving}
          onClick={() => setConfirmation(null)}
        >
          Cancel
        </button>

        <button type="button" disabled={saving} onClick={confirmStatus}>
          {saving ? "Saving..." : "Confirm"}
        </button>
      </Modal>
    </section>
  );
}
