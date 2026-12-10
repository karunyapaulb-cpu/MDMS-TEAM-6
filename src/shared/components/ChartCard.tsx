import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface Props {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}

export default function ChartCard({ title, children, actions, icon }: Props) {
  const { t } = useTranslation();
  return (
    <section className="chart-card responsive-chart-card">
      <div className="page-header">
        <h3>{icon}{t(title)}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}
