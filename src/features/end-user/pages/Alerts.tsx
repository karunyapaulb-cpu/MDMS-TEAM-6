import { useCallback, useEffect } from "react";

import PageHeader from "../../../shared/components/PageHeader";

import DataTable from "../../../shared/components/DataTable";

import type { Column } from "../../../shared/components/DataTable";

import type { Notification } from "../../../shared/types/models";

import useApi from "../../../shared/hooks/useApi";

import useTableParams from "../../../shared/hooks/useTableParams";

import {
  getInbox,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../../services/notificationService";

export default function Alerts() {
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
  } = useTableParams("timestamp", "desc");

  const inbox = useApi(
    useCallback(
      () =>
        getInbox({
          search,
          status,
          page,
          pageSize: 10,
          sortBy,
          sortDirection,
        }),
      [search, status, page, sortBy, sortDirection],
    ),
  );

  const { refetch } = inbox;

  useEffect(() => {
    window.addEventListener("mdms-notifications-changed", refetch);

    return () => {
      window.removeEventListener("mdms-notifications-changed", refetch);
    };
  }, [refetch]);

  const columns: Column<Notification>[] = [
    {
      header: "Type",
      sortKey: "type",
      render: (item) => item.type,
    },
    {
      header: "Message",
      sortKey: "message",
      render: (item) => item.message,
    },
    {
      header: "Date",
      sortKey: "timestamp",
      render: (item) => new Date(item.timestamp).toLocaleString(),
    },
    {
      header: "Status",
      sortKey: "status",
      render: (item) => (item.isRead ? "Read" : "Unread"),
    },
    {
      header: "Actions",
      render: (item) =>
        !item.isRead && (
          <button
            onClick={async () => {
              try {
                await markNotificationRead(item.id);
              } catch {
                window.alert("Unable to mark notification as read.");
              }
            }}
          >
            Mark as read
          </button>
        ),
    },
  ];

  return (
    <section>
      <PageHeader title="Alerts & Notifications" />

      <div className="toolbar">
        <select aria-label="Notification status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="Read">Read</option>
          <option value="Unread">Unread</option>
        </select>

        <button
          type="button"
          onClick={async () => {
            try {
              await markAllNotificationsRead();
            } catch {
              window.alert("Unable to update notifications.");
            }
          }}
        >
          Mark all as read
        </button>
        <span className="toolbar-count">Unread: {inbox.data?.unreadCount ?? 0}</span>
      </div>

      <DataTable
        rows={inbox.data?.items ?? []}
        columns={columns}
        rowKey={(item) => item.id}
        loading={inbox.loading}
        total={inbox.data?.total ?? 0}
        page={inbox.data?.page ?? page}
        pageSize={10}
        onPageChange={setPage}
        search={search}
        onSearch={setSearch}
        onSort={setSort}
      />
    </section>
  );
}
