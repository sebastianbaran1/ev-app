import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelReservation } from "../../api/evApi";
import type { Reservation } from "../../types/api";
import { formatReservationRange } from "../../utils/dateFormat";
import styles from "./ReservationList.module.css";
import { useEffect } from "react";

interface ReservationListProps {
  reservations: Reservation[];
  chargerColors: Record<string, string>;
  isPending: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function ReservationList({
  reservations,
  chargerColors,
  isPending,
  error,
  onRetry,
}: ReservationListProps) {
  const queryClient = useQueryClient();

  const cancelMutation = useMutation({
    mutationFn: cancelReservation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
    },
  });

  const { isSuccess, reset } = cancelMutation;

  useEffect(() => {
    if (!isSuccess) return;

    const timer = setTimeout(() => {
      reset();
    }, 4000);

    return () => clearTimeout(timer);
  }, [isSuccess, reset]);

  return (
    <div>
      <div className={styles.header}>
        <h3 className={styles.title}>Lista rezerwacji</h3>
        {!isPending && !error && (
          <span className={styles.count}>
            {reservations.length}
            {reservations.length === 1
              ? " pozycja"
              : reservations.length >= 2 && reservations.length <= 4
                ? " pozycje"
                : " pozycji"}
          </span>
        )}
      </div>

      {isPending && <div className="status-box">Ładowanie rezerwacji...</div>}

      {error && (
        <div className="banner banner-error">
          <span>{error.message}</span>
          <button type="button" className="btn" onClick={onRetry}>
            Ponów
          </button>
        </div>
      )}

      {cancelMutation.error && (
        <div className="banner banner-error">
          <span>{cancelMutation.error.message}</span>
        </div>
      )}

      {cancelMutation.isSuccess && (
        <div className="banner banner-success">
          Rezerwacja została anulowana.
        </div>
      )}

      {!isPending && !error && reservations.length === 0 && (
        <div className="status-box">
          Brak aktywnych rezerwacji dla wybranego filtra.
        </div>
      )}

      {!isPending && !error && reservations.length > 0 && (
        <ul className={styles.list}>
          {reservations.map((res) => (
            <li key={res.id} className={styles.item}>
              <div className={styles.main}>
                <div className={styles.itemTitle}>
                  <span
                    className={styles.dot}
                    style={{
                      backgroundColor:
                        chargerColors[res.chargerId] ?? "#18181b",
                    }}
                  />
                  <span className={styles.code}>{res.charger.code}</span>
                  {res.charger.name}
                </div>
                <div className={styles.meta}>
                  {res.charger.location} · {res.charger.powerKw} kW
                </div>
              </div>

              <div className={styles.right}>
                <span className={styles.time}>
                  {formatReservationRange(res.startTime, res.endTime)}
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate(res.id)}
                >
                  Anuluj
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
