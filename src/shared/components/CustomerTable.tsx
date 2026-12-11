import useDebouncedValue from "../hooks/useDebouncedValue";
import useFormatters from "../hooks/useFormatters";
import { useMemo, useCallback, useState } from "react";

import { useTranslation } from "react-i18next";
import { emailHint, emailPattern, phoneHint, phonePattern } from "../constants/contactValidation";
import Modal from "./Modal";
import Input from "./Input";
import StatusBadge from "./StatusBadge";
import DataTable from "./DataTable";
import UserDetails from "./UserDetails";

import type { Column } from "./DataTable";

import useApi from "../hooks/useApi";
import useTableParams from "../hooks/useTableParams";
import apiError from "../utils/apiError";

import { getPagedUsers } from "../../services/tableService";

import {
  createCustomer,
  updateUser,
  updateUserStatus,
} from "../../services/mdmsService";

import type { CustomerRequest } from "../../services/mdmsService";

import type { User } from "../types/models";

interface Props {
  zoneId?: number;
  enterprise?: boolean;
  initialAdd?: boolean;
  onCreated?: (customerId: number, message: string) => void;
  onCancelAdd?: () => void;
}

const emptyForm: CustomerRequest = {
  name: "",
  email: "",
  phone: "",
};

const pageSize = 10;

export default function CustomerTable({ zoneId, enterprise = false, initialAdd = false, onCreated, onCancelAdd }: Props) {
  const { dateTime } = useFormatters();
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

  const [open, setOpen] = useState(initialAdd && !enterprise);

  const [editing, setEditing] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [form, setForm] = useState<CustomerRequest>(emptyForm);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");
  const duplicateEmail = /email.*already exists/i.test(error);

  // Fetch paginated users from backend

  const searchPage = useMemo(() => ({ search, page }), [search, page]);
  const { search: requestSearch, page: requestPage } = useDebouncedValue(searchPage);
  const users = useApi(
    useCallback(
      () =>
        getPagedUsers({
          zoneId,
          role: enterprise ? undefined : "Consumer",
          search: requestSearch,
          status,
          page: requestPage,
          pageSize,
          sortBy,
          sortDirection,
        }),
      [zoneId, enterprise, requestSearch, status, requestPage, sortBy, sortDirection],
    ),
  );

  const rows = users.data?.items ?? [];

  // Open Add Customer form

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setOpen(true);
  }

  // Open Edit User form

  function openEdit(user: User) {
    setEditing(user);

    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
    });

    setError("");
    setMessage("");
    setOpen(true);
  }

  // Create or update customer

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editing) {
        await updateUser(editing.id, form);

        setMessage("User updated successfully.");
      } else {
        const response = await createCustomer(form);
        const message = response.data.message ?? "Customer created successfully.";
        if (onCreated) {
          onCreated(response.data.id, message);
          return;
        }
        setMessage(message);

        setPage(1);
      }

      setOpen(false);
      setEditing(null);

      users.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  // Activate or deactivate user

  async function changeStatus(user: User) {
    if (saving || users.loading) return;

    const next = user.status === "Active" ? "Deactivated" : "Active";

    const confirmed = window.confirm(
      `Change ${user.name} to ${next}?` +
        (next === "Deactivated"
          ? " Associated meters will also be deactivated."
          : " Associated deactivated meters must be activated separately."),
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await updateUserStatus(user.id, next);

      setMessage("User status updated successfully.");

      users.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  // DataTable column definitions

  const columns: Column<User>[] = [
    {
      header: "Name",
      sortKey: "name",
      render: (user) => (
        <button type="button" className="customer-table-text customer-details-link"
          title={user.name} onClick={() => setSelectedUser(user)} aria-haspopup="dialog">
          {user.name}
        </button>
      ),
    },

    {
      header: "Email",
      sortKey: "email",
      render: (user) => <span className="customer-table-text" title={user.email}>{user.email}</span>,
    },

    {
      header: "Phone",
      sortKey: "phone",
      render: (user) => user.phone ?? "",
    },

    {
      header: "Role",
      sortKey: "role",
      render: (user) => user.role,
    },

    {
      header: "Status",
      sortKey: "status",
      render: (user) => <StatusBadge status={user.status} />,
    },

    {
      header: "Created at",
      render: (user) => user.createdAt ? dateTime(user.createdAt) : "—",
    },
    {
      header: "Deactivated at",
      render: (user) => user.deactivatedAt ? dateTime(user.deactivatedAt) : "—",
    },
    {
      header: "Actions",
      render: (user) => (
        <div className="table-actions">
          {user.role !== "Enterprise" && (
            <>
              <button
                type="button"
                disabled={saving || users.loading}
                onClick={() => openEdit(user)}
              >
                {t("Edit")}
              </button>

              <button
                type="button"
                className={user.status === "Active" ? "customer-deactivate" : undefined}
                disabled={saving || users.loading}
                onClick={() => changeStatus(user)}
              >
                {t(user.status === "Active" ? "Deactivate" : "Activate")}
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const statusFilter = (
    <select
      aria-label={t("User status")}
      value={status}
      onChange={(event) => setStatus(event.target.value)}
    >
      <option value="">{t("All statuses")}</option>
      <option value="Active">{t("Active")}</option>
      <option value="Deactivated">{t("Deactivated")}</option>
    </select>
  );

  return (
    <section className="customer-table-section">
      {/* Success and error messages */}

      {message && <p role="status">{t(message)}</p>}

      {error && !open && <p className="record-form-error" role="alert">{t(error)}</p>}


      {/* Filters and Add Customer button */}

      {!enterprise && (
        <div className="toolbar responsive-toolbar">
          {statusFilter}
          <button type="button" disabled={saving} onClick={openAdd}>
            {t("Add Customer")}
          </button>
        </div>
      )}

      {/* Server-side DataTable */}

      <DataTable
        toolbar={enterprise ? statusFilter : undefined}
        searchPlaceholder={enterprise ? t("Search name, email or phone") : undefined}
        rowCountLabel={enterprise ? t("users") : undefined}
        rows={rows}
        columns={columns}
        rowKey={(user) => user.id}
        loading={users.loading}
        error={users.error}
        onRetry={users.refetch}
        sortKey={sortBy}
        sortDirection={sortDirection}
        total={users.data?.total ?? 0}
        page={users.data?.page ?? page}
        pageSize={pageSize}
        onPageChange={setPage}
        search={search}
        onSearch={setSearch}
        onSort={setSort}
      />

      {selectedUser && (
        <Modal open title={selectedUser.name} onClose={() => setSelectedUser(null)}>
          <UserDetails userId={selectedUser.id} enterprise={enterprise} />
        </Modal>
      )}

      {/* Add Customer / Edit User Modal */}

      <Modal
        open={open}
        title={editing ? t("Edit User") : t("Add Customer")}
        onClose={() => {
          if (!saving) {
            if (!editing && onCancelAdd) {
              onCancelAdd();
              return;
            }
            setOpen(false);
            setError("");
          }
        }}
      >
        <form className="record-form" onSubmit={save}>
          <div className="record-form-fields record-form-fields--lead">
            <Input
              label="Name"
              autoComplete="name"
              maxLength={100}
              required
              disabled={saving}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              pattern={emailPattern}
              title={t(emailHint)}
              maxLength={254}
              required
              disabled={saving}
              value={form.email}
              aria-invalid={duplicateEmail}
              aria-describedby={duplicateEmail ? "record-form-error" : undefined}
              onChange={(event) => {
                setForm({ ...form, email: event.target.value });
                if (duplicateEmail) setError("");
              }}
            />
            <Input
              label="Phone"
              type="tel"
              autoComplete="tel"
              pattern={phonePattern}
              title={t(phoneHint)}
              maxLength={20}
              required
              disabled={saving}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </div>

          {!editing && (
            <p className="record-form-hint">{t("The customer will receive an email with a link to set their password.")}</p>
          )}

          {error && (
            <p id="record-form-error" className="record-form-error" role="alert">{t(error)}</p>
          )}

          <div className="record-form-actions">
            <button type="submit" disabled={saving}>
              {t(saving ? "Saving..." : "Save")}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
