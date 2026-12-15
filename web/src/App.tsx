// This is the FRONTEND: the build (npm run build) turns it into the dist folder,
// which is stored in S3 and served through CloudFront.

import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';

type Data = {
  facility: string;
  rawCount: number;
  points: { time: number; temp: number | null }[];
};

export default function App() {
  const [days, setDays] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const chartEl = useRef<HTMLDivElement>(null);

  // 1. Fetch data from the API. The token is attached to the request.
  useEffect(() => {
    setData(null);
    setError('');
    fetch(`/api/readings?facility=WAW1&days=${days}`, {
      headers: { Authorization: 'Bearer demo-token' },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [days]);

  // 2. Draw the chart. Points with temp = null break the line: there was no data.
  useEffect(() => {
    if (!data || !chartEl.current) return;
    const chart = echarts.init(chartEl.current);
    chart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'time' },
      yAxis: { type: 'value', name: '°C', scale: true },
      series: [
        { type: 'line', showSymbol: false, data: data.points.map((p) => [p.time, p.temp]) },
      ],
    });
    return () => chart.dispose();
  }, [data]);

  return (
    <main style={{ fontFamily: 'sans-serif', maxWidth: 900, margin: '40px auto' }}>
      <h1>Температура на складе WAW1</h1>

      {[1, 7, 30].map((d) => (
        <button key={d} onClick={() => setDays(d)} disabled={d === days} style={{ marginRight: 8 }}>
          {d} дн.
        </button>
      ))}

      {error && <p role="alert">Ошибка: {error}</p>}
      {!data && !error && <p>Загрузка…</p>}
      {data && (
        <p>
          В базе {data.rawCount} показаний, в браузер пришло {data.points.length} точек.
        </p>
      )}

      <div ref={chartEl} style={{ height: 400 }} />
    </main>
  );
}
