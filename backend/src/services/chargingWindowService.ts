import {
  fetchGenerationData,
  type GenerationSlot,
} from "../clients/carbonIntensityClient.js";
import { CLEAN_SOURCES, getThreeDayRange, round } from "./energyService.js";

export type OptimalChargingWindow = {
  from: string;
  to: string;
  cleanEnergyPerc: number;
  isStale: boolean;
};

function getSlotCleanPerc(slot: GenerationSlot): number {
  let cleanPerc = 0;

  for (const item of slot.generationmix) {
    if (CLEAN_SOURCES.includes(item.fuel)) {
      cleanPerc += item.perc;
    }
  }

  return cleanPerc;
}

function isWindowContinuous(windowSlots: GenerationSlot[]): boolean {
  for (let i = 0; i < windowSlots.length - 1; i++) {
    const currentEnd = Date.parse(windowSlots[i].to);
    const nextStart = Date.parse(windowSlots[i + 1].from);

    if (currentEnd !== nextStart) {
      return false;
    }
  }

  return true;
}

function findOptimalWindow(
  forecastSlots: GenerationSlot[],
  hours: number,
): { from: string; to: string; cleanEnergyPerc: number } {
  if (!Number.isInteger(hours) || hours < 1 || hours > 6) {
    throw new Error(
      "Charging duration must be an integer between 1 and 6 hours",
    );
  }

  const windowSize = hours * 2;

  let bestStart: string | null = null;
  let bestEnd: string | null = null;
  let bestCleanPerc = -1;

  for (let i = 0; i <= forecastSlots.length - windowSize; i++) {
    const windowSlots = forecastSlots.slice(i, i + windowSize);

    if (!isWindowContinuous(windowSlots)) continue;

    let cleanSum = 0;
    for (const slot of windowSlots) {
      cleanSum += getSlotCleanPerc(slot);
    }

    const avgCleanPerc = cleanSum / windowSize;

    if (avgCleanPerc > bestCleanPerc) {
      bestCleanPerc = avgCleanPerc;
      bestStart = windowSlots[0].from;
      bestEnd = windowSlots[windowSlots.length - 1].to;
    }
  }

  if (bestStart === null || bestEnd === null) {
    throw new Error(
      "Not enough continuous forecast data to find a charging window",
    );
  }

  return {
    from: bestStart,
    to: bestEnd,
    cleanEnergyPerc: round(bestCleanPerc),
  };
}

export async function getOptimalChargingWindow(
  hours: number,
): Promise<OptimalChargingWindow> {
  if (!Number.isInteger(hours) || hours < 1 || hours > 6) {
    throw new Error(
      "Charging duration must be an integer between 1 and 6 hours",
    );
  }

  const { from, to, dates } = getThreeDayRange();
  const { slots, isStale } = await fetchGenerationData(from, to);

  const tomorrow = dates[1];
  const dayAfterTomorrow = dates[2];

  const forecastSlots = slots
    .filter(
      (slot) =>
        slot.from.startsWith(tomorrow) ||
        slot.from.startsWith(dayAfterTomorrow),
    )
    .sort((a, b) => a.from.localeCompare(b.from));
  const bestWindow = findOptimalWindow(forecastSlots, hours);

  return {
    ...bestWindow,
    isStale,
  };
}
