import styles from "./App.module.css";
import { EnergyMixSection } from "./components/EnergyMixSection";

export function App() {
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.brand}>EV Planner</h1>
        <span className={styles.meta}>UK Grid / Kraków Chargers</span>
      </header>

      <main>
        <EnergyMixSection />
      </main>
    </div>
  );
}

export default App;
