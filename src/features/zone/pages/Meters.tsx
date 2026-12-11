import { useTranslation } from "react-i18next";
import PageHeader from "../../../shared/components/PageHeader";
import MeterTable from "../../../shared/components/MeterTable";

import useAuth from "../../auth/hooks/useAuth";

export default function Meters() {
  const { t } = useTranslation();
  const { user } = useAuth();

  if (!user?.zoneId) {
    return <p>{t("No zone assigned.")}</p>;
  }

  return (
    <>
      <PageHeader
        title="Meter Management"
        subtitle="Manage meters in your zone"
      />

      <MeterTable
        zoneId={user.zoneId}
        allowAdd
      />
    </>
  );
}