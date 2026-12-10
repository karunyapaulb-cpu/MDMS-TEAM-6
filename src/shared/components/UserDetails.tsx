import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { getUserWithAssignments } from "../../services/mdmsService";
import useApi from "../hooks/useApi";
import ErrorState from "./ErrorState";
import StatusBadge from "./StatusBadge";

export default function UserDetails({ userId, enterprise }: { userId: number; enterprise: boolean }) {
  const { t } = useTranslation();
  const details = useApi(useCallback(() => getUserWithAssignments(userId), [userId]));

  if (details.loading) return <p role="status">{t("Loading user details…")}</p>;
  if (!details.data) return <ErrorState message={details.error || undefined} onRetry={details.refetch} />;

  const { user, zone, meters } = details.data;
  const workspace = enterprise ? "enterprise" : "zone";

  return (
    <>
      <dl className="user-details-fields">
        <div><dt>{t("Role")}</dt><dd>{t(user.role)}</dd></div>
        <div><dt>{t("Status")}</dt><dd><StatusBadge status={user.status} /></dd></div>
        <div><dt>{t("Email")}</dt><dd>{user.email}</dd></div>
        <div><dt>{t("Phone")}</dt><dd>{user.phone || "—"}</dd></div>
        <div>
          <dt>{t("Zone")}</dt>
          <dd>{zone && enterprise ? <Link to={`/enterprise/zones/${zone.id}`}>{zone.name}</Link> : zone?.name ?? t("No zone assigned")}</dd>
        </div>
      </dl>

      <h3>{t("Assigned meters")}</h3>
      {meters.length ? (
        <ul className="user-details-meters">
          {meters.map((meter) => (
            <li key={meter.id}>
              <Link to={`/${workspace}/meters/${meter.id}`}>{meter.meterNumber}</Link>
              <StatusBadge status={meter.status} />
            </li>
          ))}
        </ul>
      ) : <p>{t("No meters assigned.")}</p>}
    </>
  );
}
