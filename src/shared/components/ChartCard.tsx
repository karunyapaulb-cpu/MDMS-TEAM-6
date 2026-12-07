import type { ReactNode } from "react";

interface Props {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  icon?: ReactNode;
}

export default function ChartCard({ title, children, actions, icon }: Props) {
  return (
    <section className="chart-card">
      <div className="page-header">
        <h3>{icon}{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}
