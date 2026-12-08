import { useTranslation } from "react-i18next";
export type TimeRange = "Day" | "Week" | "Month" | "Year";

interface Props {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
  options?: TimeRange[];
}

export default function TimeRangeToggle({
  value,
  onChange,
  options = ["Day", "Week", "Month", "Year"],
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="tabs">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          className={value === option ? "selected" : ""}
          onClick={() => onChange(option)}
        >
          {t(option)}
        </button>
      ))}
    </div>
  );
}
