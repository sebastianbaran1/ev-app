import { type SubmitEvent, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReservation } from "../../api/evApi";
import type { Charger } from "../../types/api";
import { getDefaultStartInput } from "../../utils/dateFormat";
import { DurationPicker } from "../DurationPicker";
import styles from "./ReservationForm.module.css";

interface ReservationFormProps {
  chargers: Charger[];
}

export function ReservationForm({ chargers }: ReservationFormProps) {
  const queryClient = useQueryClient();
  const [selectedChargerId, setSelectedChargerId] = useState("");
  const [startTimeInput, setStartTimeInput] = useState(getDefaultStartInput);
  const [durationHours, setDurationHours] = useState(2);

  const activeChargerId =
    chargers.find((c) => c.id === selectedChargerId)?.id ??
    chargers[0]?.id ??
    "";

  const createMutation = useMutation({
    mutationFn: createReservation,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reservations"] });
    },
  });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedDate = new Date(startTimeInput);
    if (!activeChargerId || Number.isNaN(parsedDate.getTime())) return;

    createMutation.mutate({
      chargerId: activeChargerId,
      startTime: parsedDate.toISOString(),
      durationHours,
    });
  }

  return (
    <div className={styles.panel}>
      <h3 className={styles.title}>Nowa rezerwacja</h3>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="charger-select">
            Ładowarka
          </label>
          <select
            id="charger-select"
            className={styles.control}
            value={activeChargerId}
            disabled={chargers.length === 0}
            onChange={(e) => {
              setSelectedChargerId(e.target.value);
              createMutation.reset();
            }}
          >
            {chargers.map((charger) => (
              <option key={charger.id} value={charger.id}>
                {charger.code} — {charger.name} ({charger.powerKw} kW)
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="start-time">
            Początek ładowania
          </label>
          <input
            id="start-time"
            type="datetime-local"
            className={styles.control}
            value={startTimeInput}
            required
            onChange={(e) => {
              setStartTimeInput(e.target.value);
              createMutation.reset();
            }}
          />
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Czas trwania</span>
          <DurationPicker
            value={durationHours}
            fullWidth
            onChange={(h) => {
              setDurationHours(h);
              createMutation.reset();
            }}
          />
        </div>

        {createMutation.error && (
          <div className={`banner banner-error ${styles.inlineBanner}`}>
            <span>{createMutation.error.message}</span>
          </div>
        )}

        {createMutation.isSuccess && (
          <div className={`banner banner-success ${styles.inlineBanner}`}>
            Rezerwacja została zapisana.
          </div>
        )}

        <button
          type="submit"
          className={`btn btn-primary ${styles.btn}`}
          disabled={createMutation.isPending || !activeChargerId}
        >
          {createMutation.isPending ? "Zapisywanie..." : "Zarezerwuj termin"}
        </button>
      </form>
    </div>
  );
}
