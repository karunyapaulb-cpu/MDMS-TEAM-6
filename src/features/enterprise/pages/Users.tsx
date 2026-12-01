import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";

export default function Users() {
  return (
    <>
      <PageHeader
        title="User Management"
        subtitle="Manage users across all zones"
      />

      <CustomerTable enterprise />
    </>
  );
}