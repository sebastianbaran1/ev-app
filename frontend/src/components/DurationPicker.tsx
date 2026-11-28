import styles from "./DurationPicker.module.css";

const DEFAULT_OPTIONS = [1, 2, 3, 4, 5, 6];

interface DurationPickerProps {
  value: number;
  onChange: (hours: number) => void;
  options?: number[];
  fullWidth?: boolean;
}

export function DurationPicker({
  value,
  onChange,
  options = DEFAULT_OPTIONS,
  fullWidth = false,
}: DurationPickerProps) {
  return (
    <div className={`${styles.group} ${fullWidth ? styles.fullWidth : ""}`}>
      {options.map((h) => (
        <button
          key={h}
          type="button"
          aria-pressed={value === h}
          className={`${styles.btn} ${value === h ? styles.btnActive : ""}`}
          onClick={() => onChange(h)}
        >
          {h}h
        </button>
      ))}
    </div>
  );
}
