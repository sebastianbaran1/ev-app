import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchChargers, fetchReservations } from "../../api/evApi";
import type { Charger } from "../../types/api";
import { ReservationCalendar } from "./ReservationCalendar";
import { ReservationForm } from "./ReservationForm";
import { ReservationList } from "./ReservationList";
import styles from "./ReservationsSection.module.css";

const CHARGER_COLORS = ["#18181b", "#15803d", "#0369a1", "#b45309", "#6d28d9"];

function buildChargerColors(chargers: Charger[]): Record<string, string> {
  const map: Record<string, string> = {};
  chargers.forEach((charger, index) => {
    map[charger.id] = CHARGER_COLORS[index % CHARGER_COLORS.length];
  });
  return map;
}

export function ReservationsSection() {
  const [filterChargerId, setFilterChargerId] = useState("");

  const chargersQuery = useQuery({
    queryKey: ["chargers"],
    queryFn: fetchChargers,
    staleTime: 10 * 60 * 1000,
  });

  const reservationsQuery = useQuery({
    queryKey: ["reservations", filterChargerId],
    queryFn: () => fetchReservations(filterChargerId || undefined),
  });

  const chargerColors = useMemo(
    () => (chargersQuery.data ? buildChargerColors(chargersQuery.data) : {}),
    [chargersQuery.data],
  );

  return (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">Rezerwacje ładowarek</h2>
        <p className="section-desc">
          Wybierz stanowisko w Krakowie, sprawdź kalendarz i zarezerwuj termin
          (1–6h).
        </p>
      </div>

      {chargersQuery.isPending && (
        <div className="status-box">Ładowanie stanowisk...</div>
      )}

      {chargersQuery.error && (
        <div className="banner banner-error">
          <span>{chargersQuery.error.message}</span>
          <button
            type="button"
            className="btn"
            onClick={() => void chargersQuery.refetch()}
          >
            Ponów
          </button>
        </div>
      )}

      {!chargersQuery.isPending &&
        !chargersQuery.error &&
        chargersQuery.data && (
          <>
            <div className={styles.grid}>
              <ReservationForm chargers={chargersQuery.data} />

              <ReservationCalendar
                chargers={chargersQuery.data}
                reservations={reservationsQuery.data ?? []}
                chargerColors={chargerColors}
                filterChargerId={filterChargerId}
                onFilterChange={setFilterChargerId}
              />
            </div>

            <ReservationList
              reservations={reservationsQuery.data ?? []}
              chargerColors={chargerColors}
              isPending={reservationsQuery.isPending}
              error={reservationsQuery.error}
              onRetry={() => void reservationsQuery.refetch()}
            />
          </>
        )}
    </section>
  );
}
