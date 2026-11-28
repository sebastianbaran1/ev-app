import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchGenerationData,
  type GenerationSlot,
} from "../clients/carbonIntensityClient.js";
import { getOptimalChargingWindow } from "./chargingWindowService.js";

vi.mock("../clients/carbonIntensityClient.js", () => ({
  fetchGenerationData: vi.fn(),
}));

const mockedFetchGenerationData = vi.mocked(fetchGenerationData);

function makeSlot(from: string, to: string, cleanPerc: number): GenerationSlot {
  return {
    from,
    to,
    generationmix: [
      { fuel: "wind", perc: cleanPerc },
      { fuel: "gas", perc: 100 - cleanPerc },
    ],
  };
}

describe("getOptimalChargingWindow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([0, 7, -1, 1.5, Number.NaN])(
    "rejects invalid charging duration (%s) before calling external API",
    async (hours) => {
      await expect(getOptimalChargingWindow(hours)).rejects.toThrow(
        "Charging duration must be an integer between 1 and 6 hours",
      );
      expect(mockedFetchGenerationData).not.toHaveBeenCalled();
    },
  );

  it("selects the highest clean-energy window and ignores today's slots", async () => {
    const slots: GenerationSlot[] = [
      // Today (2026-11-28) — 100% clean, must be excluded from forecast window
      makeSlot("2026-11-28T14:00Z", "2026-11-28T14:30Z", 100),
      makeSlot("2026-11-28T14:30Z", "2026-11-28T15:00Z", 100),
      // Tomorrow (2026-11-29)
      makeSlot("2026-11-29T00:00Z", "2026-11-29T00:30Z", 30),
      makeSlot("2026-11-29T00:30Z", "2026-11-29T01:00Z", 80),
      makeSlot("2026-11-29T01:00Z", "2026-11-29T01:30Z", 90),
      makeSlot("2026-11-29T01:30Z", "2026-11-29T02:00Z", 40),
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

    const result = await getOptimalChargingWindow(1);

    expect(result).toEqual({
      from: "2026-11-29T00:30Z",
      to: "2026-11-29T01:30Z",
      cleanEnergyPerc: 85,
      isStale: false,
    });
  });

  it("handles unsorted slots and windows crossing midnight between tomorrow and day after", async () => {
    const slots: GenerationSlot[] = [
      makeSlot("2026-11-30T00:30Z", "2026-11-30T01:00Z", 70),
      makeSlot("2026-11-29T23:00Z", "2026-11-29T23:30Z", 60),
      makeSlot("2026-11-30T00:00Z", "2026-11-30T00:30Z", 80),
      makeSlot("2026-11-29T23:30Z", "2026-11-30T00:00Z", 90),
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: true });

    const result = await getOptimalChargingWindow(2);

    expect(result).toEqual({
      from: "2026-11-29T23:00Z",
      to: "2026-11-30T01:00Z",
      cleanEnergyPerc: 75,
      isStale: true,
    });
  });

  it("skips non-continuous windows with gaps in forecast data", async () => {
    const slots: GenerationSlot[] = [
      makeSlot("2026-11-29T00:00Z", "2026-11-29T00:30Z", 95),
      // Missing 00:30Z–01:00Z slot
      makeSlot("2026-11-29T01:00Z", "2026-11-29T01:30Z", 95),
      makeSlot("2026-11-29T01:30Z", "2026-11-29T02:00Z", 50),
      makeSlot("2026-11-29T02:00Z", "2026-11-29T02:30Z", 60),
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

    const result = await getOptimalChargingWindow(1);

    expect(result).toEqual({
      from: "2026-11-29T01:00Z",
      to: "2026-11-29T02:00Z",
      cleanEnergyPerc: 72.5,
      isStale: false,
    });
  });

  it("throws when there are not enough continuous slots for the requested duration", async () => {
    const slots: GenerationSlot[] = [
      makeSlot("2026-11-29T00:00Z", "2026-11-29T00:30Z", 80),
      // Gap prevents forming a continuous 1-hour (2-slot) window
      makeSlot("2026-11-29T01:00Z", "2026-11-29T01:30Z", 90),
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

    await expect(getOptimalChargingWindow(1)).rejects.toThrow(
      "Not enough continuous forecast data to find a charging window",
    );
  });

  describe("edge cases", () => {
    it("handles windows with 0% clean energy", async () => {
      const slots: GenerationSlot[] = [
        makeSlot("2026-11-29T00:00Z", "2026-11-29T00:30Z", 0),
        makeSlot("2026-11-29T00:30Z", "2026-11-29T01:00Z", 0),
      ];

      mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

      const result = await getOptimalChargingWindow(1);

      expect(result.cleanEnergyPerc).toBe(0);
    });

    it("handles windows with 100% clean energy", async () => {
      const slots: GenerationSlot[] = [
        makeSlot("2026-11-29T00:00Z", "2026-11-29T00:30Z", 100),
        makeSlot("2026-11-29T00:30Z", "2026-11-29T01:00Z", 100),
      ];

      mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

      const result = await getOptimalChargingWindow(1);

      expect(result.cleanEnergyPerc).toBe(100);
    });
  });
});
