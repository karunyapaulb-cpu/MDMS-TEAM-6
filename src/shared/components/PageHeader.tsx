import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

interface Props {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export default function PageHeader({ title, subtitle, actions }: Props) {
  const { t } = useTranslation();
  return (
    <div className="page-header">
      <div>
        <h1>{t(title)}</h1>
        {subtitle && <p>{t(subtitle)}</p>}
      </div>
      <div>{actions}</div>
    </div>
  );
}
