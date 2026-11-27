import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchChargingWindow } from "../api/evApi";
import styles from "./ChargingWindowSection.module.css";

const HOURS_OPTIONS = [1, 2, 3, 4, 5, 6];

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface ResultItemProps {
  label: string;
  value?: string;
  highlight?: boolean;
}

function ResultItem({ label, value, highlight = false }: ResultItemProps) {
  const isLoading = value === undefined;

  return (
    <div className={styles.dataGroup}>
      <span className={styles.dataLabel}>{label}</span>
      <span
        className={`${styles.dataValue} ${!isLoading && highlight ? styles.dataValueClean : ""}`}
        style={isLoading ? { color: "var(--ink-muted)" } : undefined}
      >
        {isLoading ? "..." : value}
      </span>
    </div>
  );
}

export function ChargingWindowSection() {
  const [hours, setHours] = useState(3);

  const { data, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["charging-window", hours],
    queryFn: () => fetchChargingWindow(hours),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">Znajdź najlepsze okno ładowania</h2>
        <p className="section-desc">
          System znajdzie najczystszy przedział na podstawie prognozy na jutro i
          pojutrze.
        </p>
      </div>

      <div className={styles.controls}>
        <span className={styles.label}>Czas ładowania:</span>
        <div className={styles.buttonGroup}>
          {HOURS_OPTIONS.map((h) => (
            <button
              key={h}
              type="button"
              className={`${styles.hourBtn} ${hours === h ? styles.hourBtnActive : ""}`}
              onClick={() => setHours(h)}
            >
              {h}h
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="banner banner-error">
          <span>{error.message}</span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              void refetch();
            }}
          >
            Ponów
          </button>
        </div>
      )}

      {data?.isStale && (
        <div className="banner banner-warning">
          Zewnętrzne API jest chwilowo niedostępne — wyświetlane są ostatnie
          zapisane dane.
        </div>
      )}

      {!error && (
        <div
          className={styles.resultPanel}
          style={{
            opacity: isPlaceholderData ? 0.5 : 1,
            transition: "opacity 0.2s",
          }}
        >
          <div className={styles.resultGrid}>
            <ResultItem
              label="Początek"
              value={data ? formatDateTime(data.from) : undefined}
            />
            <ResultItem
              label="Koniec"
              value={data ? formatDateTime(data.to) : undefined}
            />
            <ResultItem
              label="Czysta energia"
              value={data ? `${data.cleanEnergyPerc.toFixed(1)}%` : undefined}
              highlight
            />
          </div>
        </div>
      )}
    </section>
  );
}
