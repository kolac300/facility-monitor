// This is the LAMBDA: a function AWS runs for every request.
// Input: event (describes the HTTP request). Output: { statusCode, body }.
// This file is bundled into api/dist/index.mjs and deployed to AWS as is.

import { getReadings } from './db.ts';

const MAX_POINTS = 300; // more points than this are not visible on the chart anyway

type Event = { queryStringParameters?: Record<string, string> };

export async function handler(event: Event) {
  const facility = event.queryStringParameters?.facility ?? 'WAW1';
  const days = Number(event.queryStringParameters?.days ?? 1);

  if (![1, 7, 30].includes(days)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'days must be 1, 7 or 30' }) };
  }

  const raw = getReadings(facility, days);

  // Key idea: downsample the data ON THE SERVER.
  // Split raw readings into chunks and return one average per chunk.
  // 30 days is 8640 raw readings, but the browser gets at most 300 points.
  const size = Math.ceil(raw.length / MAX_POINTS);
  const points = [];
  for (let i = 0; i < raw.length; i += size) {
    const temps = raw.slice(i, i + size).flatMap((r) => (r.temp === null ? [] : [r.temp]));
    const avg = temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null;
    points.push({ time: raw[i].time, temp: avg === null ? null : Number(avg.toFixed(2)) });
  }

  return {
    statusCode: 200,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ facility, rawCount: raw.length, points }),
  };
}
