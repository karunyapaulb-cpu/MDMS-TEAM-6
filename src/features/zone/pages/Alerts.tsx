import PageHeader from "../../../shared/components/PageHeader";
import AlertTable from "../../../shared/components/AlertTable";

import useAuth from "../../auth/hooks/useAuth";

export default function Alerts() {
  const { user } = useAuth();

  const zoneId = user?.zoneId ?? undefined;

  return (
    <>
      <PageHeader
        title="Zone alerts"
        subtitle="Monitor meter alerts in your zone"
      />

      <AlertTable zoneId={zoneId} />
    </>
  );
}