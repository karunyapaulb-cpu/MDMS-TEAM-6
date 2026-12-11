import { useTranslation } from "react-i18next";
import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";

import useAuth from "../../auth/hooks/useAuth";

export default function Users() {
  const { t } = useTranslation();
  const { user } = useAuth();

  if (!user?.zoneId) {
    return <p>{t("No zone assigned.")}</p>;
  }

  return (
    <>
      <PageHeader
        title="Customer Management"
        subtitle="Manage customers in your zone"
      />

      <CustomerTable zoneId={user.zoneId} />
    </>
  );
}