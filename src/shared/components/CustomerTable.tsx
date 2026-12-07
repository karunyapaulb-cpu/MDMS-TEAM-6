import { useCallback, useState } from "react";

import Modal from "./Modal";
import StatusBadge from "./StatusBadge";
import DataTable from "./DataTable";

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
}

const emptyForm: CustomerRequest = {
  name: "",
  email: "",
  phone: "",
};

const pageSize = 10;

export default function CustomerTable({ zoneId, enterprise = false }: Props) {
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

  const [open, setOpen] = useState(false);

  const [editing, setEditing] = useState<User | null>(null);

  const [form, setForm] = useState<CustomerRequest>(emptyForm);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  // Fetch paginated users from backend

  const users = useApi(
    useCallback(
      () =>
        getPagedUsers({
          zoneId,
          role: enterprise ? undefined : "Consumer",
          search,
          status,
          page,
          pageSize,
          sortBy,
          sortDirection,
        }),
      [zoneId, enterprise, search, status, page, sortBy, sortDirection],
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

        setMessage(response.data.message ?? "Customer created successfully.");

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
      render: (user) => <strong className="customer-table-text" title={user.name}>{user.name}</strong>,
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
                Edit
              </button>

              <button
                type="button"
                className={user.status === "Active" ? "customer-deactivate" : undefined}
                disabled={saving || users.loading}
                onClick={() => changeStatus(user)}
              >
                {user.status === "Active" ? "Deactivate" : "Activate"}
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const statusFilter = (
    <select
      aria-label="User status"
      value={status}
      onChange={(event) => setStatus(event.target.value)}
    >
      <option value="">All statuses</option>
      <option value="Active">Active</option>
      <option value="Deactivated">Deactivated</option>
    </select>
  );

  return (
    <section>
      {/* Success and error messages */}

      {message && <p role="status">{message}</p>}

      {error && !open && <p role="alert">{error}</p>}

      {users.error && <p role="alert">{users.error}</p>}

      {/* Filters and Add Customer button */}

      {!enterprise && (
        <div className="toolbar">
          {statusFilter}
          <button type="button" disabled={saving} onClick={openAdd}>
            Add Customer
          </button>
        </div>
      )}

      {/* Server-side DataTable */}

      <DataTable
        toolbar={enterprise ? statusFilter : undefined}
        searchPlaceholder={enterprise ? "Search name, email or phone" : undefined}
        rowCountLabel={enterprise ? "users" : undefined}
        rows={rows}
        columns={columns}
        rowKey={(user) => user.id}
        loading={users.loading}
        total={users.data?.total ?? 0}
        page={users.data?.page ?? page}
        pageSize={pageSize}
        onPageChange={setPage}
        search={search}
        onSearch={setSearch}
        onSort={setSort}
      />

      {/* Add Customer / Edit User Modal */}

      <Modal
        open={open}
        title={editing ? "Edit User" : "Add Customer"}
        onClose={() => {
          if (!saving) {
            setOpen(false);
            setError("");
          }
        }}
      >
        <form onSubmit={save}>
          {error && <p role="alert">{error}</p>}

          <label>Name</label>

          <input
            required
            maxLength={100}
            disabled={saving}
            value={form.name}
            onChange={(event) =>
              setForm({
                ...form,
                name: event.target.value,
              })
            }
          />

          <label>Email</label>

          <input
            required
            type="email"
            maxLength={254}
            disabled={saving}
            value={form.email}
            onChange={(event) =>
              setForm({
                ...form,
                email: event.target.value,
              })
            }
          />

          <label>Phone</label>

          <input
            required
            type="tel"
            maxLength={20}
            disabled={saving}
            value={form.phone}
            onChange={(event) =>
              setForm({
                ...form,
                phone: event.target.value,
              })
            }
          />

          {!editing && (
            <p>Login credentials will be sent to the customer's email.</p>
          )}

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </Modal>
    </section>
  );
}
