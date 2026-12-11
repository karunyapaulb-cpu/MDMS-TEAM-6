import { useTranslation } from "react-i18next";
import ErrorState from "../../../shared/components/ErrorState";
import { POLLING_INTERVAL } from "../../../shared/constants/appConstants";
import useFormatters from "../../../shared/hooks/useFormatters";
import { useCallback, useEffect, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import Tabs from "../../../shared/components/Tabs";
import EmptyState from "../../../shared/components/EmptyState";
import Skeleton from "../../../shared/components/Skeleton";
import StatusBadge from "../../../shared/components/StatusBadge";

import usePolling from "../../../shared/hooks/usePolling";
import useAuth from "../../auth/hooks/useAuth";
import useApi from "../../../shared/hooks/useApi";

import { getNotifications } from "../services/userService";

export default function Alerts() {
  const { t } = useTranslation();
  const { dateTime } = useFormatters();
  const { user } = useAuth();

  const userId = user?.id;

  const [tab, setTab] = useState("All");

  const {
    data,
    loading,
    error,
    refetch,
    refreshing,
  } = useApi(
    useCallback(() => {
      if (!userId) {
        return Promise.reject(
          new Error("User session is unavailable."),
        );
      }

      return getNotifications(
        userId,
        tab === "Unread",
      );
    }, [userId, tab]),
  );

  // Automatically retrieve new notifications.

  usePolling(
    refetch,
    POLLING_INTERVAL.LIVE,
    !!userId && !refreshing,
  );

  // Refresh when notifications are marked as read
  // through the notification bell.

  useEffect(() => {
    window.addEventListener(
      "mdms-notifications-changed",
      refetch,
    );

    return () => {
      window.removeEventListener(
        "mdms-notifications-changed",
        refetch,
      );
    };
  }, [refetch]);

  return (
    <>
      <PageHeader
        title="Alerts & Notifications"
        subtitle="Stay updated with your electricity account"
      />

      <div className="live-chart-header">
        <span className="live-indicator">
          <span className="live-dot" />

          {refreshing
            ? t("Updating...")
            : t("Live updates")}
        </span>
      </div>

      <Tabs
        tabs={["All", "Unread"]}
        active={tab}
        onChange={setTab}
      />

      <br />

      {error && <ErrorState message={error} onRetry={refetch} stale={Boolean(data)} />}

      {loading && !data ? (
        <Skeleton />
      ) : !data && error ? null : !data?.length ? (
        <EmptyState
          message="No notifications available"
        />
      ) : (
        data.map((notification) => (
          <article
            key={notification.id}
            className={`notification ${
              notification.isRead ? "" : "unread"
            }`}
          >
            <div className="page-header">
              <strong>
                {t(notification.type)}
              </strong>

              {!notification.isRead && (
                <StatusBadge status="Unread" />
              )}
            </div>

            <p>{t(notification.message)}</p>

            <small>
              {dateTime(notification.timestamp)}
            </small>
          </article>
        ))
      )}
    </>
  );
}
