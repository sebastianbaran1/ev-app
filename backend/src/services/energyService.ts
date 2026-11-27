import {
  fetchGenerationData,
  type GenerationSlot,
} from "../clients/carbonIntensityClient.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const CLEAN_SOURCES = ["biomass", "nuclear", "hydro", "wind", "solar"];

const utcDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "UTC",
});

export type FuelAverage = {
  fuel: string;
  value: number;
};

export type DayEnergyMix = {
  date: string;
  cleanEnergyPerc: number;
  avgDayData: FuelAverage[];
};

export type EnergyMixResponse = {
  days: DayEnergyMix[];
  isStale: boolean;
};

export function round(value: number): number {
  return Number(value.toFixed(2));
}

export function getThreeDayRange(): {
  from: string;
  to: string;
  dates: string[];
} {
  const now = Date.now();
  const dates: string[] = [];

  for (let i = 0; i <= 3; i++) {
    const targetTimestamp = now + i * ONE_DAY_MS;
    const formattedDate = utcDateFormatter.format(targetTimestamp);
    dates.push(formattedDate);
  }

  return {
    from: `${dates[0]}T00:30Z`,
    to: `${dates[3]}T00:00Z`,
    dates: dates.slice(0, 3),
  };
}

function calculateDayMix(
  date: string,
  daySlots: GenerationSlot[],
): DayEnergyMix {
  const fuelPercSums: Record<string, number> = {};
  for (const slot of daySlots) {
    for (const item of slot.generationmix) {
      const currentSum = fuelPercSums[item.fuel] ?? 0;
      fuelPercSums[item.fuel] = currentSum + item.perc;
    }
  }

  const avgDayData: FuelAverage[] = [];
  let totalEnergy = 0;
  let cleanEnergy = 0;

  for (const [fuel, fuelSum] of Object.entries(fuelPercSums)) {
    totalEnergy += fuelSum;

    if (CLEAN_SOURCES.includes(fuel)) {
      cleanEnergy += fuelSum;
    }

    avgDayData.push({
      fuel,
      value: round(fuelSum / daySlots.length),
    });
  }

  let cleanEnergyPerc = 0;

  if (totalEnergy > 0) {
    cleanEnergyPerc = round((cleanEnergy / totalEnergy) * 100);
  }

  return {
    date,
    cleanEnergyPerc,
    avgDayData,
  };
}

export async function getEnergyMix(): Promise<EnergyMixResponse> {
  const { from, to, dates } = getThreeDayRange();
  const { slots, isStale } = await fetchGenerationData(from, to);

  const avgThreeDaysData: DayEnergyMix[] = [];

  for (const date of dates) {
    const daySlots = slots.filter((slot) => slot.from.startsWith(date));

    if (daySlots.length === 0) continue;

    avgThreeDaysData.push(calculateDayMix(date, daySlots));
  }

  return {
    days: avgThreeDaysData,
    isStale: isStale,
  };
}
