# EV Planner

Aplikacja webowa do planowania ładowania samochodów elektrycznych na podstawie prognozy miksu energetycznego Wielkiej Brytanii (Carbon Intensity API) oraz rezerwacji stanowisk ładowania w Krakowie.

## Live Demo

- **Frontend:** https://ev-app-lyart.vercel.app
- **Backend API (health check):** https://ev-app-un28.onrender.com/api/health

---

## Funkcjonalności

- **Miks energetyczny (dziś / jutro / pojutrze)** — wykres udziału źródeł energii wraz z podsumowaniem łącznego udziału czystej energii (`biomass`, `nuclear`, `hydro`, `wind`, `solar`) oraz obsługą niepełnych danych z zewnętrznego API.
- **Optymalne okno ładowania (1–6 h)** — wyznaczanie najczystszego ciągłego przedziału czasowego na podstawie prognozy na jutro i pojutrze (również z przejściem między dniami), po interwałach półgodzinnych.
- **Rezerwacje ładowarek** — 5 stanowisk w Krakowie (EVH-01–EVH-05, moce 22–150 kW), tworzenie, przeglądanie listy i anulowanie rezerwacji (1–6 h, bez terminów w przeszłości), blokada nakładania się terminów dla tej samej ładowarki oraz interaktywny kalendarz dostępności z filtrowaniem po ładowarce.

---

## Stack technologiczny

- **Frontend:** React, TypeScript, Vite, TanStack Query, Recharts, FullCalendar v7, CSS Modules, Vitest
- **Backend:** Node.js, Express 5, TypeScript, Prisma 7, PostgreSQL (Neon), Zod, Vitest

---

## Uruchomienie lokalne

### 1. Klonowanie repozytorium

```bash
git clone https://github.com/sebastianbaran1/ev-app.git
cd ev-app
```

### 2. Konfiguracja i start backendu

```bash
cd backend
cp .env.example .env
```

Uzupełnij `DATABASE_URL` w pliku `backend/.env`, a następnie zainstaluj zależności, wygeneruj klienta Prismy, wypchnij schemat bazy, zasiej dane ładowarek i uruchom serwer:

```bash
npm install
npx prisma generate
npm run db:push
npm run db:seed
npm run dev
```

Backend wystartuje domyślnie pod adresem `http://localhost:3000`.

### 3. Konfiguracja i start frontendu

W drugim terminalu:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Aplikacja będzie dostępna pod adresem `http://localhost:5173`.

### 4. Testy i build

```bash
# backend
cd backend
npm test
npm run build

# frontend
cd frontend
npm test
npm run lint
npm run build
```

---

## Testy i uzasadnienie zakresu

W testach skupiłem się na elementach, których błąd najmocniej psuje logikę aplikacji lub doświadczenie użytkownika:

- **Backend (Vitest)** — testy jednostkowe i integracyjne dla logiki energetycznej (liczenie czystej energii po interwałach 30-minutowych, wyszukiwanie najlepszego ciągłego okna po interwałach 30-minutowych w zakresie 1–6 h z przejściem między dniami, obsługa brakujących/niepełnych slotów) oraz reguł rezerwacji (walidacja danych przez `zod`, zakaz rezerwacji w przeszłości i poza zakresem 1–6 h, wykrywanie kolizji terminów na tej samej ładowarce). To rdzeń biznesowy, gdzie pomyłka oznacza błędną rekomendację ładowania albo podwójną rezerwację.
- **Frontend (Vitest)** — testy kluczowych interakcji i stanów interfejsu (formularz rezerwacji, kalendarz, obsługa błędów i komunikatów przy zajętym terminie lub problemach z danymi).

---

## Najważniejsze decyzje projektowe

- **Logika energetyczna po stronie backendu** — agregacja prognoz, obliczanie udziału czystej energii oraz wyszukiwanie najlepszego ciągłego okna po interwałach 30-minutowych (dla czasu ładowania 1–6 h) działają na serwerze, dzięki czemu frontend otrzymuje gotowe, policzone dane w stałym formacie JSON.
- **Odporność na awarie zewnętrznego API (`isStale`)** — dane z Carbon Intensity API są cachowane w bazie; w razie chwilowej niedostępności zewnętrznego źródła aplikacja zwraca ostatnie zapisane dane wraz z czytelnym komunikatem zamiast ekranu błędu.
- **Walidacja i spójność danych** — dane wejściowe API są walidowane przez `zod`, a konflikty czasowe rezerwacji oraz dozwolony zakres godzin (1–6 h) są weryfikowane po stronie serwera.
- **Stylizacja bez frameworków UI** — CSS Modules i zmienne CSS zapewniają pełną spójność wizualną, w tym dopasowanie bibliotek zewnętrznych (Recharts, FullCalendar v7).
- **Dobór bibliotek pod konkretne zadania** — `zod` zapewnia walidację danych wejściowych na backendzie, TanStack Query zarządza cachem i stanem zapytań (w tym `keepPreviousData`) na frontendzie, Recharts obsługuje wykresy miksu energetycznego, a FullCalendar v7 dostarcza widok kalendarza rezerwacji; użycie gotowych narzędzi pozwoliło uniknąć pisania od zera złożonych mechanizmów, ułatwia utrzymanie projektu w przyszłości i pomaga zachować spójność całej aplikacji.

---

## Dodatki od siebie

- **Tryb jasny / ciemny** — przełącznik motywu z wykrywaniem preferencji systemowych, zapisem w `localStorage` oraz skryptem w `index.html` ustawiającym motyw przed pierwszym renderem.
- **Responsywność mobilna** — układ dostosowany do różnych szerokości ekranów, w tym poprawki pod formularze w mobilnym Safari.
