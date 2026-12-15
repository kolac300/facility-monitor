// This is the LAMBDA: a function AWS runs for every request.
// Input: event (describes the HTTP request). Output: { statusCode, body }.
// This file is bundled into api/dist/index.mjs and deployed to AWS as is.

import { getReadings, type Reading } from './db.ts';

const MAX_POINTS = 300; // more points than this are not visible on the chart anyway

type Event = { queryStringParameters?: Record<string, string> };

export async function handler(event: Event) {
  const facility = event.queryStringParameters?.facility ?? 'WAW1';
  const days = Number(event.queryStringParameters?.days ?? 1);

  if (![1, 7, 30].includes(days)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'days must be 1, 7 or 30' }) };
  }

  const raw = getReadings(facility, days);
  const points = downsample(raw);

  return {
    statusCode: 200,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ facility, rawCount: raw.length, points }),
  };
}

// Key idea: downsample the data ON THE SERVER.
// Split raw readings into chunks and keep two real readings from each: the lowest and
// the highest. Nothing is averaged, so a 10-minute spike is still visible on 30 days.
function downsample(raw: Reading[]): Reading[] {
  if (raw.length <= MAX_POINTS) return raw;

  const size = Math.ceil(raw.length / (MAX_POINTS / 2));
  const points: Reading[] = [];

  for (let i = 0; i < raw.length; i += size) {
    const keep = new Set<Reading>();
    let min: Reading | undefined;
    let max: Reading | undefined;
    let gap: Reading | undefined;

    for (const r of raw.slice(i, i + size)) {
      if (r.temp === null) gap ??= r;
      else {
        if (!min || r.temp < min.temp!) min = r;
        if (!max || r.temp > max.temp!) max = r;
      }
    }

    // A missing reading is kept too: it breaks the line where the sensor was silent.
    for (const r of [min, max, gap]) if (r) keep.add(r);
    points.push(...[...keep].sort((a, b) => a.time - b.time));
  }
  return points;
}
