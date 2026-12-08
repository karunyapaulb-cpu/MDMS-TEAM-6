import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";
import UserStatusChart from "../components/UserStatusChart";

import "./users.css";

export default function Users() {
  return (
    <>
      <PageHeader
        title="User management"
        subtitle="Manage users across all zones"
      />
      <div className="workspace-panels workspace-panels--wide-table enterprise-users">
        <UserStatusChart />
        <CustomerTable enterprise />
      </div>
    </>
  );
}
