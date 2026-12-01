import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";

import useAuth from "../../auth/hooks/useAuth";

export default function Users() {
  const { user } = useAuth();

  if (!user?.zoneId) {
    return <p>No zone assigned.</p>;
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