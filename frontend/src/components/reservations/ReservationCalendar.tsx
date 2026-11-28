import { useMemo } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import classicTheme from "@fullcalendar/react/themes/classic";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import plLocale from "@fullcalendar/react/locales/pl";
import type { Charger, Reservation } from "../../types/api";
import styles from "./ReservationCalendar.module.css";

const PLUGINS = [classicTheme, dayGridPlugin, timeGridPlugin];

const HEADER_TOOLBAR = {
  left: "prev,next today",
  center: "title",
  right: "timeGridWeek,timeGridDay",
};

interface ReservationCalendarProps {
  chargers: Charger[];
  reservations: Reservation[];
  chargerColors: Record<string, string>;
  filterChargerId: string;
  onFilterChange: (chargerId: string) => void;
}

export function ReservationCalendar({
  chargers,
  reservations,
  chargerColors,
  filterChargerId,
  onFilterChange,
}: ReservationCalendarProps) {
  const events = useMemo(
    () =>
      reservations.map((res) => ({
        id: res.id,
        title: `${res.charger.code} · ${res.charger.name}`,
        start: res.startTime,
        end: res.endTime,
        extendedProps: {
          color: chargerColors[res.chargerId] ?? "#18181b",
        },
      })),
    [reservations, chargerColors],
  );

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Kalendarz dostępności</h3>

        <select
          aria-label="Filtruj ładowarkę"
          className={styles.filterSelect}
          value={filterChargerId}
          onChange={(e) => onFilterChange(e.target.value)}
        >
          <option value="">Wszystkie ładowarki</option>
          {chargers.map((charger) => (
            <option key={charger.id} value={charger.id}>
              {charger.code} — {charger.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.calendarTheme}>
        <FullCalendar
          plugins={PLUGINS}
          initialView="timeGridWeek"
          headerToolbar={HEADER_TOOLBAR}
          locale={plLocale}
          firstDay={1}
          allDaySlot={false}
          height={460}
          events={events}
          eventDidMount={(info) => {
            const color = info.event.extendedProps.color as string | undefined;
            if (color) {
              info.el.style.setProperty("--fc-event-color", color);
              info.el.style.setProperty("--fc-event-contrast-color", "#ffffff");
            }
          }}
        />
      </div>
    </div>
  );
}
