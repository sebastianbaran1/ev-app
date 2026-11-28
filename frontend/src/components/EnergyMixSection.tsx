import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchEnergyMix } from "../api/evApi";
import type { DayEnergyMix } from "../types/api";
import styles from "./EnergyMixSection.module.css";

const CLEAN_SOURCES = ["biomass", "nuclear", "hydro", "wind", "solar"];

const FUEL_LABELS: Record<string, string> = {
  wind: "Wiatr",
  solar: "Słońce",
  nuclear: "Atom",
  hydro: "Woda",
  biomass: "Biomasa",
  gas: "Gaz",
  coal: "Węgiel",
  imports: "Import",
  other: "Inne",
};

const DAY_LABELS = ["Dziś", "Jutro", "Pojutrze"];

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  return `${day}.${month}.${year}`;
}

function findCleanestDate(days: DayEnergyMix[]): string | null {
  if (days.length === 0) return null;

  let cleanest = days[0];
  for (const day of days) {
    if (day.cleanEnergyPerc > cleanest.cleanEnergyPerc) {
      cleanest = day;
    }
  }
  return cleanest.date;
}

export function EnergyMixSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["energy-mix"],
    queryFn: fetchEnergyMix,
    staleTime: 5 * 60 * 1000,
  });

  const cleanestDate = data ? findCleanestDate(data.days) : null;
  const selectedDay = data?.days[selectedIndex] ?? data?.days[0] ?? null;

  const chartData = selectedDay
    ? [...selectedDay.avgDayData]
        .sort((a, b) => b.value - a.value)
        .map((item) => ({
          fuel: item.fuel,
          label: FUEL_LABELS[item.fuel] ?? item.fuel,
          value: Number(item.value.toFixed(1)),
          isClean: CLEAN_SOURCES.includes(item.fuel),
        }))
    : [];

  return (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">Miks energetyczny (UK)</h2>
        <p className="section-desc">
          Prognoza udziału czystej energii na 3 dni
        </p>
      </div>

      {isPending && (
        <div className="status-box">Ładowanie prognozy miksu...</div>
      )}

      {error && (
        <div className="banner banner-error">
          <span>{error.message}</span>
          <button
            type="button"
            className="btn"
            onClick={() => {
              refetch();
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

      {!isPending && !error && data && selectedDay && (
        <>
          <div
            className={styles.dayStrip}
            role="tablist"
            aria-label="Wybór dnia"
          >
            {data.days.map((day, index) => {
              const isCleanest = day.date === cleanestDate;
              const isSelected = day.date === selectedDay.date;

              return (
                <button
                  key={day.date}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`${styles.dayTab} ${isSelected ? styles.dayTabActive : ""}`}
                  onClick={() => setSelectedIndex(index)}
                >
                  <div className={styles.dayTabTop}>
                    <span className={styles.dayTabName}>
                      {DAY_LABELS[index]}
                    </span>
                    <span className={styles.dayTabDate}>
                      {formatDate(day.date)}
                    </span>
                  </div>

                  <div className={styles.dayTabMetric}>
                    <span className={styles.dayTabPerc}>
                      {day.cleanEnergyPerc.toFixed(1)}%
                    </span>
                    {isCleanest && (
                      <span className={styles.dayTabCleanest}>Najczystszy</span>
                    )}
                  </div>

                  <div className={styles.dayTabBarTrack}>
                    <div
                      className={styles.dayTabBarFill}
                      style={{
                        width: `${Math.min(100, Math.max(0, day.cleanEnergyPerc))}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className={styles.chartPanel}>
            <div className={styles.chartTop}>
              <h3 className={styles.chartHeading}>
                Rozkład źródeł — {DAY_LABELS[selectedIndex]} (
                {formatDate(selectedDay.date)})
              </h3>
              <div className={styles.legend}>
                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendSwatch} ${styles.legendSwatchClean}`}
                  />
                  Czyste źródła
                </span>
                <span className={styles.legendItem}>
                  <span
                    className={`${styles.legendSwatch} ${styles.legendSwatchFossil}`}
                  />
                  Pozostałe
                </span>
              </div>
            </div>

            <div className={styles.barChartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 48, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    vertical
                    horizontal={false}
                    stroke="var(--line)"
                  />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `${v}%`}
                    axisLine={{ stroke: "var(--line)" }}
                    tickLine={false}
                    tick={{ fill: "var(--ink-muted)", fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={72}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--ink-secondary)", fontSize: 13 }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--bg-hover)" }}
                    formatter={(value) => [`${value ?? 0}%`, "Średni udział"]}
                    contentStyle={{
                      backgroundColor: "var(--bg)",
                      color: "var(--ink)",
                      border: "1px solid var(--line)",
                      borderRadius: "3px",
                      fontSize: "0.85rem",
                      boxShadow: "none",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    barSize={18}
                    animationDuration={250}
                    fill="var(--ink-secondary)"
                    shape={(props) => (
                      <Rectangle
                        x={props.x}
                        y={props.y}
                        width={props.width}
                        height={props.height}
                        radius={[0, 2, 2, 0]}
                        fill={
                          props.payload?.isClean
                            ? "var(--clean)"
                            : "var(--fossil)"
                        }
                      />
                    )}
                  >
                    <LabelList
                      dataKey="value"
                      position="right"
                      formatter={(val) => `${val ?? 0}%`}
                      style={{
                        fill: "var(--ink-secondary)",
                        fontSize: 12,
                        fontFamily: "ui-monospace, SFMono-Regular, monospace",
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
