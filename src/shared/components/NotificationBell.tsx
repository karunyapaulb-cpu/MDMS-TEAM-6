import useFormatters from "../hooks/useFormatters";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";

import "./notification-bell.css";

import usePolling from "../hooks/usePolling";
import useApi from "../hooks/useApi";

import {
  getInbox,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/notificationService";

import apiError from "../utils/apiError";

export default function NotificationBell() {
  const { dateTime } = useFormatters();
  const { t } = useTranslation();

  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const panelId = useId();

  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // RETRIEVE NOTIFICATIONS

  const inbox = useApi(useCallback(() => getInbox({ pageSize: 5 }), []));

  const { refetch, refreshing } = inbox;

  // LIVE NOTIFICATION UPDATES

  usePolling(refetch, 10000, !refreshing && !saving);

  // REFRESH WHEN NOTIFICATIONS CHANGE

  useEffect(() => {
    window.addEventListener("mdms-notifications-changed", refetch);

    return () => {
      window.removeEventListener("mdms-notifications-changed", refetch);
    };
  }, [refetch]);

  // CLOSE DROPDOWN ON OUTSIDE CLICK OR ESCAPE

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }

    document.addEventListener("pointerdown", dismissOutside);

    document.addEventListener("keydown", dismissOnEscape);

    return () => {
      document.removeEventListener("pointerdown", dismissOutside);

      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  // MARK ONE NOTIFICATION AS READ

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

  // MARK ALL NOTIFICATIONS AS READ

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

  const unreadCount = inbox.data?.unreadCount ?? 0;

  return (
    <div ref={root} className="notification-bell">
      <button
        ref={trigger}
        type="button"
        className="notification-trigger"
        aria-label={
          unreadCount
            ? t("Notifications ({{count}} unread)", {
                count: unreadCount,
              })
            : t("Notifications")
        }
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) {
            setError("");

            if (!refreshing) {
              refetch();
            }
          }

          setOpen(!open);
        }}
      >
        <Bell aria-hidden="true" />

        {unreadCount > 0 && (
          <span className="notification-count" aria-hidden="true">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section
          id={panelId}
          className="notification-dropdown"
          aria-labelledby={`${panelId}-title`}
        >
          <div className="notification-heading">
            <h3 id={`${panelId}-title`}>{t("Notifications")}</h3>

            <button
              type="button"
              disabled={saving || !unreadCount}
              onClick={markAll}
            >
              {t("Mark all as read")}
            </button>
          </div>

          <div className="notification-feed">
            {(error || inbox.error) && (
              <p className="notification-error" role="alert">
                {t(error || inbox.error || "")}
              </p>
            )}

            {inbox.loading && !inbox.data && (
              <p role="status">{t("Loading...")}</p>
            )}

            {inbox.data?.items.length === 0 && <p>{t("No notifications.")}</p>}

            {!!inbox.data?.items.length && (
              <ul className="notification-list">
                {inbox.data.items.map((item) => (
                  <li
                    key={item.id}
                    className={
                      item.isRead
                        ? "notification-item"
                        : "notification-item unread"
                    }
                  >
                    <strong>{t(item.type)}</strong>

                    <p>{t(item.message)}</p>

                    <div className="notification-meta">
                      <time dateTime={item.timestamp}>
                        {dateTime(item.timestamp)}
                      </time>

                      {!item.isRead && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => markRead(item.id)}
                        >
                          {t("Mark as read")}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
