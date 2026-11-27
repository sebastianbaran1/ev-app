import type {
  Charger,
  ChargingWindowResponse,
  CreateReservationInput,
  EnergyMixResponse,
  Reservation,
} from "../types/api";

const API_URL = import.meta.env.VITE_API_URL;

export async function fetchEnergyMix(): Promise<EnergyMixResponse> {
  const response = await fetch(`${API_URL}/energy-mix`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to fetch energy mix");
  }

  return data;
}

export async function fetchChargingWindow(
  hours: number,
): Promise<ChargingWindowResponse> {
  const response = await fetch(`${API_URL}/charging-window?hours=${hours}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to fetch charging window");
  }

  return data;
}

export async function fetchChargers(): Promise<Charger[]> {
  const response = await fetch(`${API_URL}/chargers`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to fetch chargers");
  }

  return data.chargers;
}

export async function fetchReservations(
  chargerId?: string,
): Promise<Reservation[]> {
  const query = chargerId ? `?chargerId=${encodeURIComponent(chargerId)}` : "";
  const response = await fetch(`${API_URL}/reservations${query}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to fetch reservations");
  }

  return data.reservations;
}

export async function createReservation(
  input: CreateReservationInput,
): Promise<Reservation> {
  const response = await fetch(`${API_URL}/reservations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to create reservation");
  }

  return data.reservation;
}

export async function cancelReservation(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/reservations/${id}`, {
    method: "DELETE",
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Failed to cancel reservation");
  }
}
