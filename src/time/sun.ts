// NOAA general solar position equations (accurate to a fraction of a degree)
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF

const RAD = Math.PI / 180;

const dayOfYear = (date: Date) =>
  (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) -
    Date.UTC(date.getUTCFullYear(), 0, 1)) / 86_400_000 + 1;

const solarTerms = (date: Date) => {
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const g = (2 * Math.PI / 365) * (dayOfYear(date) - 1 + (hours - 12) / 24);

  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const declination = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);

  return { hours, eqTime, declination };
};

// Degrees from local solar noon, normalized to [-180, 180): negative before noon
const hourAngle = (lon: number, hours: number, eqTime: number) => {
  const degrees = (hours * 60 + eqTime + 4 * lon) / 4 - 180;
  return ((degrees % 360) + 540) % 360 - 180;
};

/** Sun elevation above the horizon in degrees (longitude is east-positive). */
export const sunElevation = (date: Date, lat: number, lon: number): number => {
  const { hours, eqTime, declination } = solarTerms(date);
  const angle = hourAngle(lon, hours, eqTime) * RAD;
  const phi = lat * RAD;

  const cosZenith = Math.sin(phi) * Math.sin(declination)
    + Math.cos(phi) * Math.cos(declination) * Math.cos(angle);

  return 90 - Math.acos(Math.min(1, Math.max(-1, cosZenith))) / RAD;
};

/** UTC instant of the highest sun position on the UTC day of `date`. */
export const solarNoon = (date: Date, lon: number): Date => {
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const { eqTime } = solarTerms(new Date(midnight + 12 * 3_600_000));
  return new Date(midnight + (720 - 4 * lon - eqTime) * 60_000);
};

/** Whether the local solar noon has passed (works across the UTC date line). */
export const isAfterSolarNoon = (date: Date, lon: number): boolean => {
  const { hours, eqTime } = solarTerms(date);
  return hourAngle(lon, hours, eqTime) >= 0;
};
