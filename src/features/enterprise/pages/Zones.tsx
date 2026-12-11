import { useTranslation } from "react-i18next";
import useDebouncedValue from "../../../shared/hooks/useDebouncedValue";
import { useMemo, useCallback, useState } from "react";
import { Link } from "react-router-dom";

import PageHeader from "../../../shared/components/PageHeader";
import DataTable from "../../../shared/components/DataTable";
import type { Column } from "../../../shared/components/DataTable";

import StatusBadge from "../../../shared/components/StatusBadge";
import Modal from "../../../shared/components/Modal";

import useApi from "../../../shared/hooks/useApi";
import useTableParams from "../../../shared/hooks/useTableParams";
import apiError from "../../../shared/utils/apiError";

import ZoneForm from "../components/ZoneForm";

import { getPagedZones } from "../../../services/tableService";

import {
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

const pageSize = 10;

export default function Zones() {
  const { t } = useTranslation();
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

  // Form states

  const [formOpen, setFormOpen] = useState(false);

  const [editing, setEditing] = useState<Zone | null>(null);

  const [form, setForm] = useState<CreateZoneRequest>(emptyForm);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [impactLoading, setImpactLoading] = useState(false);

  // Status confirmation state

  const [confirmation, setConfirmation] = useState<{
    zone: Zone;
    nextStatus: "Active" | "Deactivated";
    impact?: ZoneImpact;
  } | null>(null);

  // Fetch paginated zones from backend

  const searchPage = useMemo(() => ({ search, page }), [search, page]);
  const { search: requestSearch, page: requestPage } = useDebouncedValue(searchPage);
  const zones = useApi(
    useCallback(
      () =>
        getPagedZones({
          search: requestSearch,
          status,
          page: requestPage,
          pageSize,
          sortBy,
          sortDirection,
        }),
      [requestSearch, status, requestPage, sortBy, sortDirection],
    ),
  );

  const rows = zones.data?.items ?? [];

  // Open Add Zone form

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setFormOpen(true);
  }

  // Open Edit Zone form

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

  // Create or update zone

  async function saveZone(form: CreateZoneRequest) {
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

        setPage(1);
      }

      setFormOpen(false);
      setEditing(null);

      zones.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  // Check impact before changing zone status

  async function changeStatus(zone: Zone) {
    if (saving || impactLoading) return;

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

  // Confirm activation or deactivation

  async function confirmStatus() {
    if (!confirmation || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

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

  // Table columns

  const columns: Column<Zone>[] = [
    {
      header: "Zone Name",
      sortKey: "name",
      render: (zone) => (
        <Link to={`/enterprise/zones/${zone.id}`}>{zone.name}</Link>
      ),
    },

    {
      header: "Location",
      sortKey: "location",
      render: (zone) => zone.location,
    },

    {
      header: "Pincode",
      sortKey: "pincode",
      render: (zone) => zone.pincode,
    },

    {
      header: "Administrator",
      sortKey: "admin",
      render: (zone) => zone.admin,
    },

    {
      header: "Total Meters",
      sortKey: "totalMeters",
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
      sortKey: "status",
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
            {t("Edit")}
          </button>

          <button
            type="button"
            disabled={zones.loading || saving || impactLoading}
            onClick={() => changeStatus(zone)}
          >
            {zone.status === "Active" ? t("Deactivate") : t("Activate")}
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

      {/* Success and error messages */}

      {message && <p role="status">{t(message)}</p>}

      {error && <p role="alert">{t(error)}</p>}


      {impactLoading && <p>{t("Checking affected meters and users...")}</p>}

      {/* Filters and Add Zone button */}

      <div className="toolbar responsive-toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t("All statuses")}</option>

          <option value="Active">{t("Active")}</option>

          <option value="Deactivated">{t("Deactivated")}</option>
        </select>

        <button
          type="button"
          disabled={saving || impactLoading}
          onClick={openAdd}
        >
          {t("Add Zone")}
        </button>
      </div>

      {/* Server-side DataTable */}

      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(zone) => zone.id}
        loading={zones.loading}
        error={zones.error}
        onRetry={zones.refetch}
        sortKey={sortBy}
        sortDirection={sortDirection}
        total={zones.data?.total ?? 0}
        page={zones.data?.page ?? page}
        pageSize={pageSize}
        onPageChange={setPage}
        search={search}
        onSearch={setSearch}
        onSort={setSort}
      />

      {/* Add / Edit Zone Modal */}

      <Modal
        open={formOpen}
        title={editing ? t("Edit Zone") : t("Add Zone")}
        onClose={() => {
          if (!saving) {
            setFormOpen(false);
            setError("");
          }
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

      {/* Status Confirmation Modal */}

      <Modal
        open={confirmation !== null}
        title="Confirm Zone Status"
        onClose={() => {
          if (!saving) {
            setConfirmation(null);
            setError("");
          }
        }}
      >
        <p>
          {t(confirmation?.nextStatus === "Deactivated"
            ? "Deactivate zone {{name}}?"
            : "Activate zone {{name}}?", { name: confirmation?.zone.name })}
        </p>

        {confirmation?.impact && (
          <div>
            <p>
              {t("Affected active meters:")}{" "}
              <strong>{confirmation.impact.affectedMeters}</strong>
            </p>

            <p>
              {t("Affected active users:")}{" "}
              <strong>{confirmation.impact.affectedUsers}</strong>
            </p>

            <p>{t("These meters and users will be deactivated.")}</p>
          </div>
        )}

        {confirmation?.nextStatus === "Active" && (
          <p>
            {t("This restores users and meters that were deactivated by the zone.")}
          </p>
        )}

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

        <button type="button" disabled={saving} onClick={confirmStatus}>
          {saving ? t("Saving...") : t("Confirm")}
        </button>
      </Modal>
    </section>
  );
}
