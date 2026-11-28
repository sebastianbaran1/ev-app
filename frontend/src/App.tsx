import { useEffect, useState } from "react";
import styles from "./App.module.css";
import { EnergyMixSection } from "./components/EnergyMixSection";
import { ChargingWindowSection } from "./components/ChargingWindowSection";
import { ReservationsSection } from "./components/reservations/ReservationsSection";

type Theme = "light" | "dark";

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.brand}>EV Planner</h1>
        <div className={styles.headerActions}>
          <span className={styles.meta}>UK Grid / Kraków Chargers</span>
          <button
            type="button"
            className={`btn ${styles.themeBtn}`}
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Przełącz na tryb jasny"
                : "Przełącz na tryb ciemny"
            }
          >
            {theme === "dark" ? "Tryb jasny" : "Tryb ciemny"}
          </button>
        </div>
      </header>

      <main>
        <EnergyMixSection />
        <ChargingWindowSection />
        <ReservationsSection />
      </main>
    </div>
  );
}

export default App;
