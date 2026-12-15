// Stand-in for the DATABASE (in a real project: DynamoDB / Athena / Redshift).
// Returns raw temperature sensor readings: one every 5 minutes.

export type Reading = { time: number; temp: number | null };

const STEP = 5 * 60 * 1000; // 5 minutes in milliseconds
const HOUR = 60 * 60 * 1000;

export function getReadings(facility: string, days: number): Reading[] {
  const now = Math.floor(Date.now() / STEP) * STEP;
  const count = days * 24 * 12; // 12 readings per hour
  const base = 18 + (facility.length % 5); // facilities have different base temperatures

  return Array.from({ length: count }, (_, i) => {
    const time = now - (count - 1 - i) * STEP;

    // The sensor was down from 20 to 14 hours ago: no data.
    const hoursAgo = (now - time) / HOUR;
    if (hoursAgo <= 20 && hoursAgo > 14) return { time, temp: null };

    // Two test incidents, 10 minutes each: a jump 5 hours ago and a drop 3 days ago.
    const minutesAgo = (now - time) / 60_000;
    if (minutesAgo === 300 || minutesAgo === 295) return { time, temp: 40 };
    if (minutesAgo === 4320 || minutesAgo === 4315) return { time, temp: 2 };

    const dayWave = 4 * Math.sin((time / (24 * HOUR)) * 2 * Math.PI); // warmer during the day
    const noise = Math.sin(time / 700_000) * 0.8;
    return { time, temp: Number((base + dayWave + noise).toFixed(2)) };
  });
}
