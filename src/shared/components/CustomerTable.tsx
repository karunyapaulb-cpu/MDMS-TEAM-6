import { useCallback, useState } from "react";

import Modal from "./Modal";
import StatusBadge from "./StatusBadge";

import useApi from "../hooks/useApi";
import apiError from "../utils/apiError";

import {
  getUsers,
  createCustomer,
  updateUser,
  updateUserStatus,
} from "../../services/mdmsService";

import type {
  CustomerRequest,
} from "../../services/mdmsService";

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

export default function CustomerTable({
  zoneId,
  enterprise = false,
}: Props) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const [editing, setEditing] =
    useState<User | null>(null);

  const [form, setForm] =
    useState<CustomerRequest>(emptyForm);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const users = useApi(
    useCallback(
      () =>
        getUsers({
          zoneId,
          role: enterprise ? undefined : "Consumer",
          search,
        }),
      [zoneId, enterprise, search]
    )
  );

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);

    setForm({
      name: user.name,
      email: user.email,
      phone: user.phone ?? "",
    });

    setError("");
    setOpen(true);
  }

  async function save(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editing) {
        await updateUser(editing.id, form);

        setMessage("User updated successfully.");
      } else {
        const response =
          await createCustomer(form);

        setMessage(response.data.message);
      }

      setOpen(false);
      users.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(user: User) {
    const next =
      user.status === "Active"
        ? "Deactivated"
        : "Active";

    const confirmed = window.confirm(
      `Change ${user.name} to ${next}?` +
        (next === "Deactivated"
          ? " Associated meters will also be deactivated."
          : "")
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await updateUserStatus(user.id, next);

      setMessage("User status updated.");
      users.refetch();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div className="toolbar">
        <input
          placeholder="Search users..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

        {!enterprise && (
          <button onClick={openAdd}>
            Add Customer
          </button>
        )}
      </div>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {users.loading && <p>Loading...</p>}
      {users.error && <p>{users.error}</p>}

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {(users.data ?? []).map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>{user.phone}</td>
              <td>{user.role}</td>

              <td>
                <StatusBadge status={user.status} />
              </td>

              <td>
                {user.role !== "Enterprise" && (
                  <>
                    <button
                      disabled={saving}
                      onClick={() => openEdit(user)}
                    >
                      Edit
                    </button>

                    <button
                      disabled={saving}
                      onClick={() =>
                        changeStatus(user)
                      }
                    >
                      {user.status === "Active"
                        ? "Deactivate"
                        : "Activate"}
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal
        open={open}
        title={
          editing ? "Edit User" : "Add Customer"
        }
        onClose={() => {
          if (!saving) setOpen(false);
        }}
      >
        <form onSubmit={save}>
          {error && <p role="alert">{error}</p>}

          <label>Name</label>

          <input
            required
            maxLength={100}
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
            value={form.phone}
            onChange={(event) =>
              setForm({
                ...form,
                phone: event.target.value,
              })
            }
          />

          {!editing && (
            <p>
              Login credentials will be sent
              to the customer's email.
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </Modal>
    </section>
  );
}