import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchGenerationData,
  type GenerationSlot,
} from "../clients/carbonIntensityClient.js";
import { getEnergyMix, getThreeDayRange, round } from "./energyService.js";

vi.mock("../clients/carbonIntensityClient.js", () => ({
  fetchGenerationData: vi.fn(),
}));

const mockedFetchGenerationData = vi.mocked(fetchGenerationData);

describe("energyService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("rounds numbers to 2 decimal places", () => {
    expect(round(12.346)).toBe(12.35);
    expect(round(12.344)).toBe(12.34);
    expect(round(40 / 3)).toBe(13.33);
    expect(round(10)).toBe(10);
  });

  it("builds a 3-day UTC range starting from today 00:30Z", () => {
    expect(getThreeDayRange()).toEqual({
      from: "2026-11-28T00:30Z",
      to: "2026-12-01T00:00Z",
      dates: ["2026-11-28", "2026-11-29", "2026-11-30"],
    });
  });

  it("aggregates daily fuel averages and clean energy share while ignoring out-of-range dates", async () => {
    const slots: GenerationSlot[] = [
      {
        from: "2026-11-28T00:30Z",
        to: "2026-11-28T01:00Z",
        generationmix: [
          { fuel: "wind", perc: 40 },
          { fuel: "solar", perc: 20 },
          { fuel: "gas", perc: 40 },
        ],
      },
      {
        from: "2026-11-28T01:00Z",
        to: "2026-11-28T01:30Z",
        generationmix: [
          { fuel: "wind", perc: 60 },
          { fuel: "solar", perc: 10 },
          { fuel: "gas", perc: 30 },
        ],
      },
      {
        from: "2026-11-29T00:00Z",
        to: "2026-11-29T00:30Z",
        generationmix: [
          { fuel: "biomass", perc: 5 },
          { fuel: "nuclear", perc: 15 },
          { fuel: "hydro", perc: 5 },
          { fuel: "wind", perc: 20 },
          { fuel: "solar", perc: 10 },
          { fuel: "gas", perc: 35 },
          { fuel: "imports", perc: 10 },
        ],
      },
      {
        from: "2026-12-01T00:00Z",
        to: "2026-12-01T00:30Z",
        generationmix: [{ fuel: "wind", perc: 100 }],
      },
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

    const result = await getEnergyMix();

    expect(mockedFetchGenerationData).toHaveBeenCalledWith(
      "2026-11-28T00:30Z",
      "2026-12-01T00:00Z",
    );
    expect(result.isStale).toBe(false);
    expect(result.days).toHaveLength(2);

    expect(result.days[0]).toEqual({
      date: "2026-11-28",
      cleanEnergyPerc: 65,
      avgDayData: [
        { fuel: "wind", value: 50 },
        { fuel: "solar", value: 15 },
        { fuel: "gas", value: 35 },
      ],
    });

    expect(result.days[1].date).toBe("2026-11-29");
    expect(result.days[1].cleanEnergyPerc).toBe(55);
  });

  it("rounds repeating decimals and propagates the isStale flag", async () => {
    const slots: GenerationSlot[] = [
      {
        from: "2026-11-28T00:30Z",
        to: "2026-11-28T01:00Z",
        generationmix: [
          { fuel: "wind", perc: 10 },
          { fuel: "gas", perc: 90 },
        ],
      },
      {
        from: "2026-11-28T01:00Z",
        to: "2026-11-28T01:30Z",
        generationmix: [
          { fuel: "wind", perc: 10 },
          { fuel: "gas", perc: 90 },
        ],
      },
      {
        from: "2026-11-28T01:30Z",
        to: "2026-11-28T02:00Z",
        generationmix: [
          { fuel: "wind", perc: 20 },
          { fuel: "gas", perc: 80 },
        ],
      },
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: true });

    const result = await getEnergyMix();

    expect(result.isStale).toBe(true);
    expect(result.days).toEqual([
      {
        date: "2026-11-28",
        cleanEnergyPerc: 13.33,
        avgDayData: [
          { fuel: "wind", value: 13.33 },
          { fuel: "gas", value: 86.67 },
        ],
      },
    ]);
  });

  it("returns an empty days array when no slots match the 3-day range", async () => {
    mockedFetchGenerationData.mockResolvedValue({ slots: [], isStale: false });

    const result = await getEnergyMix();

    expect(result).toEqual({ days: [], isStale: false });
  });

  it("handles 0% total energy without producing NaN", async () => {
    const slots: GenerationSlot[] = [
      {
        from: "2026-11-28T00:30Z",
        to: "2026-11-28T01:00Z",
        generationmix: [
          { fuel: "wind", perc: 0 },
          { fuel: "gas", perc: 0 },
        ],
      },
    ];

    mockedFetchGenerationData.mockResolvedValue({ slots, isStale: false });

    const result = await getEnergyMix();

    expect(result.days[0].cleanEnergyPerc).toBe(0);
  });
});
