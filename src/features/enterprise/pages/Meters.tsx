import PageHeader from "../../../shared/components/PageHeader";
import MeterTable from "../../../shared/components/MeterTable";

export default function Meters() {
  return (
    <>
      <PageHeader
        title="Meter Management"
        subtitle="Manage meters across all zones"
      />

      <MeterTable enterprise />
    </>
  );
}