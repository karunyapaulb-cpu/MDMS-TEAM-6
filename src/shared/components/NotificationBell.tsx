import { useCallback, useEffect, useState } from "react";

import useApi from "../hooks/useApi";

import {
  getInbox,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/notificationService";

import apiError from "../utils/apiError";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);

  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);

  const inbox = useApi(useCallback(() => getInbox({ pageSize: 5 }), []));

  const { refetch } = inbox;

  useEffect(() => {
    window.addEventListener("mdms-notifications-changed", refetch);

    return () => {
      window.removeEventListener("mdms-notifications-changed", refetch);
    };
  }, [refetch]);

  async function markRead(id: number) {
    setSaving(true);
    setError("");

    try {
      await markNotificationRead(id);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function markAll() {
    setSaving(true);
    setError("");

    try {
      await markAllNotificationsRead();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="notification-bell">
      <button
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          if (!open) refetch();
          setOpen(!open);
        }}
      >
        🔔
        {(inbox.data?.unreadCount ?? 0) > 0 && (
          <span className="notification-count">{inbox.data?.unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-dropdown">
          <h3>Notifications</h3>

          <button disabled={saving} onClick={markAll}>
            Mark all as read
          </button>

          {error && <p>{error}</p>}

          {inbox.error && <p>{inbox.error}</p>}

          {inbox.loading && !inbox.data && <p>Loading...</p>}

          {inbox.data?.items.length === 0 && <p>No notifications.</p>}

          {inbox.data?.items.map((item) => (
            <div
              key={item.id}
              className={
                item.isRead ? "notification-item" : "notification-item unread"
              }
            >
              <strong>{item.type}</strong>

              <p>{item.message}</p>

              <small>{new Date(item.timestamp).toLocaleString()}</small>

              {!item.isRead && (
                <button disabled={saving} onClick={() => markRead(item.id)}>
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
