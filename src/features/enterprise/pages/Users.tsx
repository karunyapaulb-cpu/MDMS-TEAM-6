import PageHeader from "../../../shared/components/PageHeader";
import CustomerTable from "../../../shared/components/CustomerTable";
import UserStatusChart from "../components/UserStatusChart";
import CustomersByZoneChart from "../components/CustomersByZoneChart";

import "./users.css";

export default function Users() {
  return (
    <div className="enterprise-users">
      <PageHeader
        title="User management"
        subtitle="Manage users across all zones"
      />
      <div className="enterprise-user-charts">
        <UserStatusChart />
        <CustomersByZoneChart />
      </div>
      <CustomerTable enterprise />
    </div>
  );
}
