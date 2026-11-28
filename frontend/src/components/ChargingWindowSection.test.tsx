import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchChargingWindow } from "../api/evApi";
import { ChargingWindowSection } from "./ChargingWindowSection";

vi.mock("../api/evApi", () => ({
  fetchChargingWindow: vi.fn(),
}));

const mockedFetchChargingWindow = vi.mocked(fetchChargingWindow);

function formatExpectedDate(isoString: string): string {
  return new Date(isoString).toLocaleString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderSection() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ChargingWindowSection />
    </QueryClientProvider>,
  );
}

describe("ChargingWindowSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("loading and fetching windows", () => {
    it("renders loading placeholders initially and fetches default 3h window", () => {
      mockedFetchChargingWindow.mockReturnValue(new Promise(() => {}));

      renderSection();

      expect(mockedFetchChargingWindow).toHaveBeenCalledWith(3);
      expect(screen.getAllByText("...")).toHaveLength(3);
    });

    it("displays formatted window times and refetches when duration changes", async () => {
      const user = userEvent.setup();

      const window3h = {
        from: "2026-11-29T01:00Z",
        to: "2026-11-29T04:00Z",
        cleanEnergyPerc: 82.45,
        isStale: false,
      };
      const window5h = {
        from: "2026-11-29T00:00Z",
        to: "2026-11-29T05:00Z",
        cleanEnergyPerc: 76.1,
        isStale: false,
      };

      mockedFetchChargingWindow.mockImplementation(async (hours) =>
        hours === 5 ? window5h : window3h,
      );

      renderSection();

      expect(await screen.findByText("82.5%")).toBeInTheDocument();
      expect(
        screen.getByText(formatExpectedDate(window3h.from)),
      ).toBeInTheDocument();
      expect(
        screen.getByText(formatExpectedDate(window3h.to)),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "5h" }));

      expect(await screen.findByText("76.1%")).toBeInTheDocument();
      expect(mockedFetchChargingWindow).toHaveBeenCalledWith(5);
    });
  });

  describe("fallback and error states", () => {
    it("shows stale-data warning banner when API returns cached fallback", async () => {
      mockedFetchChargingWindow.mockResolvedValue({
        from: "2026-11-29T02:00Z",
        to: "2026-11-29T05:00Z",
        cleanEnergyPerc: 64,
        isStale: true,
      });

      renderSection();

      expect(
        await screen.findByText(/Zewnętrzne API jest chwilowo niedostępne/i),
      ).toBeInTheDocument();
      expect(screen.getByText("64.0%")).toBeInTheDocument();
    });

    it("shows error banner and recovers after clicking retry", async () => {
      const user = userEvent.setup();

      mockedFetchChargingWindow
        .mockRejectedValueOnce(new Error("Nie udało się pobrać prognozy"))
        .mockResolvedValueOnce({
          from: "2026-11-29T03:00Z",
          to: "2026-11-29T06:00Z",
          cleanEnergyPerc: 91.2,
          isStale: false,
        });

      renderSection();

      expect(
        await screen.findByText("Nie udało się pobrać prognozy"),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Ponów" }));

      await waitFor(() => {
        expect(screen.getByText("91.2%")).toBeInTheDocument();
      });
      expect(
        screen.queryByText("Nie udało się pobrać prognozy"),
      ).not.toBeInTheDocument();
    });
  });
});
