import { useTranslation } from "react-i18next";
import useDebouncedValue from "../../../shared/hooks/useDebouncedValue";
import useFormatters from "../../../shared/hooks/useFormatters";
import { useCallback, useState } from "react";

import PageHeader from "../../../shared/components/PageHeader";
import DataTable from "../../../shared/components/DataTable";
import StatusBadge from "../../../shared/components/StatusBadge";
import Input from "../../../shared/components/Input";
import Select from "../../../shared/components/Select";

import useApi from "../../../shared/hooks/useApi";
import { getAuditLogs } from "../services/enterpriseService";

export default function AuditLogs() {
  const { t } = useTranslation();
  const { dateTime } = useFormatters();
  const [user, setUser] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");

  const queryUser = useDebouncedValue(user);
  const { data, loading, error, refetch } = useApi(
    useCallback(() => getAuditLogs(queryUser, status, date), [queryUser, status, date]),
  );

  return (
    <>
      <PageHeader
        title="Audit logs"
        subtitle="Track system activities and administrative actions"
      />

      <div className="filter-bar responsive-toolbar">
        <Input
          label="User"
          value={user}
          placeholder="Search user"
          onChange={(e) => setUser(e.target.value)}
        />

        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: "", label: "All statuses" },
            { value: "Success", label: "Success" },
            { value: "Failed", label: "Failed" },
          ]}
        />

        <Input
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />

        <button
          onClick={() => {
            setUser("");
            setStatus("");
            setDate("");
          }}
        >
          {t("Clear filters")}
        </button>
      </div>


      <DataTable
        rows={data ?? []}
        rowKey={(log) => log.id}
        loading={loading}
        error={error}
        onRetry={refetch}
        columns={[
          { header: "Log ID", render: (l) => l.id },
          {
            header: "Timestamp",
            render: (l) => dateTime(l.timestamp),
            sortValue: (l) => l.timestamp,
          },
          { header: "User", render: (l) => l.user },
          { header: "Action", render: (l) => l.action },
          { header: "Resource", render: (l) => l.resource },
          {
            header: "Status",
            render: (l) => <StatusBadge status={l.status} />,
          },
        ]}
      />
    </>
  );
}
