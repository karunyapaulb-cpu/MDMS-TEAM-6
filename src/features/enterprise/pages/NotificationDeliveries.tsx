import useFormatters from "../../../shared/hooks/useFormatters";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import DataTable from "../../../shared/components/DataTable";
import type { Column } from "../../../shared/components/DataTable";
import PageHeader from "../../../shared/components/PageHeader";
import Select from "../../../shared/components/Select";
import StatusBadge from "../../../shared/components/StatusBadge";
import useApi from "../../../shared/hooks/useApi";
import usePolling from "../../../shared/hooks/usePolling";
import {
  getNotificationDeliveries,
  type NotificationDelivery,
} from "../../../services/notificationDeliveryService";

const pageSize = 20;
const channelOptions = [
  { value: "", label: "All channels" },
  { value: "Email", label: "Email" },
  { value: "SMS", label: "SMS" },
];
const statusOptions = [
  { value: "", label: "All statuses" },
  ...["Sent", "Failed", "Skipped", "Pending", "Processing"].map((status) => ({
    value: status,
    label: status,
  })),
];

export default function NotificationDeliveries() {
  const { dateTime } = useFormatters();
  const { t } = useTranslation();
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const request = useCallback(
    () => getNotificationDeliveries({ channel, status, page, pageSize }),
    [channel, status, page],
  );
  const { data, loading, error, refetch, refreshing } = useApi(request);
  usePolling(refetch, 10000, !refreshing);

  const columns: Column<NotificationDelivery>[] = [
    { header: "ID", render: (delivery) => delivery.id },
    {
      header: "Recipient",
      render: (delivery) => (
        <>
          {delivery.userName}
          {delivery.recipient && <div>{delivery.recipient}</div>}
        </>
      ),
    },
    { header: "Type", render: (delivery) => t(delivery.type) },
    { header: "Channel", render: (delivery) => t(delivery.channel) },
    { header: "Message", render: (delivery) => delivery.message },
    {
      header: "Status",
      render: (delivery) => <StatusBadge status={delivery.status} />,
    },
    {
      header: "Sent at",
      render: (delivery) =>
        delivery.sentAt
          ? dateTime(delivery.sentAt)
          : "—",
    },
    {
      header: "Details",
      render: (delivery) =>
        delivery.errorMessage ? t(delivery.errorMessage) : "—",
    },
  ];

  return (
    <>
      <PageHeader
        title="Notification deliveries"
        subtitle="Monitor email and simulated SMS delivery"
      />

      <div className="live-chart-header">
        <span className="live-indicator">
          <span className="live-dot" />
          {t(refreshing ? "Updating..." : "Live updates")}
        </span>
      </div>

      <div className="filter-bar responsive-toolbar">
        <Select
          label="Channel"
          value={channel}
          options={channelOptions}
          onChange={(event) => {
            setChannel(event.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Status"
          value={status}
          options={statusOptions}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        />
      </div>


      <DataTable
        rows={data?.items ?? []}
        columns={columns}
        rowKey={(delivery) => delivery.id}
        loading={loading}
        error={error}
        onRetry={refetch}
        total={data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </>
  );
}
