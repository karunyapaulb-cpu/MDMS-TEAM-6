import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router-dom";
import PageHeader from "../../../shared/components/PageHeader";
import MeterTable from "../../../shared/components/MeterTable";

import useAuth from "../../auth/hooks/useAuth";
import type { MeterRequest } from "../../../services/mdmsService";

export default function Meters() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = location.state as { meterDraft?: MeterRequest; customerNotice?: string } | null;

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
        key={location.key}
        zoneId={user.zoneId}
        allowAdd
        initialAdd={searchParams.get("add") === "true"}
        initialDraft={state?.meterDraft}
        customerNotice={state?.customerNotice}
      />
    </>
  );
}
