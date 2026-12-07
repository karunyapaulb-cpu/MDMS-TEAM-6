import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}

export default function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <div className="stat-card">
      <p className="stat-card-label">{icon}{label}</p>
      <h2>{value}</h2>
      {hint && <small>{hint}</small>}
    </div>
  );
}
