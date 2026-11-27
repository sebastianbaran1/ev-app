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

export type ChargingWindowResponse = {
  from: string;
  to: string;
  cleanEnergyPerc: number;
  isStale: boolean;
};

export type Charger = {
  id: string;
  code: string;
  name: string;
  location: string;
  powerKw: number;
};

export type Reservation = {
  id: string;
  chargerId: string;
  startTime: string;
  endTime: string;
  createdAt: string;
  charger: Charger;
};

export type CreateReservationInput = {
  chargerId: string;
  startTime: string;
  durationHours: number;
};
