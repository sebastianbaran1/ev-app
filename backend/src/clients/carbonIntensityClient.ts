import { z } from "zod";

const GenerationMixItemSchema = z.object({
  fuel: z.string(),
  perc: z.number(),
});

const GenerationSlotSchema = z.object({
  from: z.string(),
  to: z.string(),
  generationmix: z.array(GenerationMixItemSchema),
});

const CarbonIntensityResponseSchema = z.object({
  data: z.array(GenerationSlotSchema),
});

export type GenerationSlot = z.infer<typeof GenerationSlotSchema>;

type Cache = {
  key: string;
  slots: GenerationSlot[];
  fetchedAt: number;
};

let cache: Cache | undefined;

const CACHE_TTL_MS = 10 * 60 * 1000;

export async function fetchGenerationData(
  from: string,
  to: string,
): Promise<{ slots: GenerationSlot[]; isStale: boolean }> {
  const key = `${from}_${to}`;
  const now = Date.now();
  const cached = cache;

  if (cached && cached.key === key && now - cached.fetchedAt < CACHE_TTL_MS) {
    return { slots: cached.slots, isStale: false };
  }

  const url = `https://api.carbonintensity.org.uk/generation/${from}/${to}`;

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Carbon Intensity API error: ${response.status}`);
    }

    const json = await response.json();
    const parsed = CarbonIntensityResponseSchema.parse(json);

    cache = { key, slots: parsed.data, fetchedAt: now };
    return { slots: parsed.data, isStale: false };
  } catch (error) {
    if (cached && cached.key === key) {
      return { slots: cached.slots, isStale: true };
    }
    throw error;
  }
}
