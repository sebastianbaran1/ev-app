import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createReservation } from "../../api/evApi";
import type { Charger } from "../../types/api";
import { ReservationForm } from "./ReservationForm";

vi.mock("../../api/evApi", () => ({
  createReservation: vi.fn(),
}));

const mockedCreateReservation = vi.mocked(createReservation);

const mockChargers: Charger[] = [
  {
    id: "charger-1",
    code: "EVH-01",
    name: "VoltPoint Kazimierz",
    location: "Kraków, ul. Starowiślna 42",
    powerKw: 150,
  },
  {
    id: "charger-2",
    code: "EVH-02",
    name: "GreenHub Zabłocie",
    location: "Kraków, ul. Zabłocie 43",
    powerKw: 22,
  },
];

function renderForm(chargers: Charger[] = mockChargers) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

  const view = render(
    <QueryClientProvider client={queryClient}>
      <ReservationForm chargers={chargers} />
    </QueryClientProvider>,
  );

  return { ...view, invalidateSpy };
}

describe("ReservationForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("submitting reservations", () => {
    it("submits selected charger, ISO startTime, and duration, then invalidates reservations cache", async () => {
      const user = userEvent.setup();
      mockedCreateReservation.mockResolvedValue(
        {} as Awaited<ReturnType<typeof createReservation>>,
      );

      const { invalidateSpy } = renderForm();

      await user.selectOptions(screen.getByLabelText("Ładowarka"), "charger-2");

      const startInput = screen.getByLabelText("Początek ładowania");
      fireEvent.change(startInput, { target: { value: "2026-11-29T10:00" } });

      await user.click(screen.getByRole("button", { name: /^4\s*h$/i }));
      await user.click(
        screen.getByRole("button", { name: "Zarezerwuj termin" }),
      );

      await waitFor(() => {
        expect(
          screen.getByText("Rezerwacja została zapisana."),
        ).toBeInTheDocument();
      });

      expect(mockedCreateReservation).toHaveBeenCalledTimes(1);
      expect(mockedCreateReservation.mock.calls[0][0]).toEqual({
        chargerId: "charger-2",
        startTime: new Date("2026-11-29T10:00").toISOString(),
        durationHours: 4,
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ["reservations"],
      });
    });

    it("disables submit button while saving is in progress", async () => {
      const user = userEvent.setup();
      mockedCreateReservation.mockReturnValue(new Promise(() => {}));

      renderForm();

      await user.click(
        screen.getByRole("button", { name: "Zarezerwuj termin" }),
      );

      const pendingBtn = await screen.findByRole("button", {
        name: "Zapisywanie...",
      });
      expect(pendingBtn).toBeDisabled();
    });
  });

  describe("error handling and edge cases", () => {
    it("displays API conflict error and clears it when user edits the form", async () => {
      const user = userEvent.setup();
      const conflictMessage =
        "Ta ładowarka jest już zarezerwowana w wybranym terminie";
      mockedCreateReservation.mockRejectedValue(new Error(conflictMessage));

      renderForm();

      await user.click(
        screen.getByRole("button", { name: "Zarezerwuj termin" }),
      );

      expect(await screen.findByText(conflictMessage)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /^3\s*h$/i }));

      expect(screen.queryByText(conflictMessage)).not.toBeInTheDocument();
    });

    it("disables charger selector and submit button when no chargers are available", () => {
      renderForm([]);

      expect(screen.getByLabelText("Ładowarka")).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Zarezerwuj termin" }),
      ).toBeDisabled();
    });
  });
});
