import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
}

export default function StatCard({ label, value, hint, icon }: StatCardProps) {
  const { t } = useTranslation();
  return (
    <div className="stat-card">
      <p className="stat-card-label">{icon}{t(label)}</p>
      <h2>{value}</h2>
      {hint && <small>{hint}</small>}
    </div>
  );
}
