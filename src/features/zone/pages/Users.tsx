import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";

import useAuth from "../../auth/hooks/useAuth";
import type { MeterRequest } from "../../../services/mdmsService";

export default function Users() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialAdd = searchParams.get("add") === "true";
  const meterDraft = initialAdd
    ? (location.state as { meterDraft?: MeterRequest } | null)?.meterDraft
    : undefined;

  function returnToMeter(draft: MeterRequest, customerNotice?: string) {
    navigate("/zone/meters?add=true", {
      replace: true,
      state: { meterDraft: draft, customerNotice },
    });
  }

  if (!user?.zoneId) {
    return <p>{t("No zone assigned.")}</p>;
  }

  return (
    <>
      <PageHeader
        title="Customer Management"
        subtitle="Manage customers in your zone"
      />

      <CustomerTable
        key={location.key}
        zoneId={user.zoneId}
        initialAdd={initialAdd}
        onCreated={meterDraft ? (userId, message) => returnToMeter({ ...meterDraft, userId }, message) : undefined}
        onCancelAdd={meterDraft ? () => returnToMeter(meterDraft) : undefined}
      />
    </>
  );
}
