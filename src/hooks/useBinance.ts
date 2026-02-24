import { useEffect, useRef, useState, useCallback } from 'react';

export interface LivelinePoint {
  time: number;
  value: number;
}

export interface TickerStats {
  priceChange: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  openPrice: number;
}

export interface BinanceData {
  data: LivelinePoint[];
  value: number;
  loading: boolean;
  connected: boolean;
  stats: TickerStats | null;
}

export const WINDOWS = [
  { label: '1m', secs: 60 },
  { label: '5m', secs: 300 },
  { label: '15m', secs: 900 },
  { label: '30m', secs: 1800 },
  { label: '1h', secs: 3600 },
];

const GRANULARITY_MAP: Record<number, number> = {
  60: 60,
  300: 60,
  900: 60,
  1800: 60,
  3600: 300,
};

const API_BASE = '/api/coinbase';

async function fetchCandles(secs: number): Promise<LivelinePoint[]> {
  const granularity = GRANULARITY_MAP[secs] ?? 60;
  const end = new Date().toISOString();
  const start = new Date(Date.now() - secs * 1000).toISOString();
  const url = `${API_BASE}/products/BTC-USD/candles?start=${start}&end=${end}&granularity=${granularity}`;
  const res = await fetch(url);
  const data: number[][] = await res.json();
  // Coinbase returns [time, low, high, open, close, volume] newest-first
  // time is already in seconds (unix epoch) which is what Liveline expects
  return data
    .map((c) => ({ time: c[0], value: c[4] }))
    .reverse();
}

async function fetchStats(): Promise<TickerStats> {
  const res = await fetch(`${API_BASE}/products/BTC-USD/stats`);
  const d = await res.json();
  const open = parseFloat(d.open);
  const last = parseFloat(d.last);
  const change = last - open;
  const pct = (change / open) * 100;
  return {
    priceChange: change,
    priceChangePercent: pct,
    highPrice: parseFloat(d.high),
    lowPrice: parseFloat(d.low),
    openPrice: open,
  };
}

export function useCoinbase(windowSecs: number): BinanceData {
  const [data, setData] = useState<LivelinePoint[]>([]);
  const [value, setValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<TickerStats | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastPointTimeRef = useRef(0);
  const windowSecsRef = useRef(windowSecs);
  useEffect(() => { windowSecsRef.current = windowSecs; }, [windowSecs]);

  // Fetch 24h stats on mount and every 30s
  useEffect(() => {
    fetchStats().then(setStats).catch(console.error);
    const id = setInterval(() => {
      fetchStats().then(setStats).catch(console.error);
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  // Fetch candles when window changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchCandles(windowSecs)
      .then((points) => {
        if (!cancelled) {
          setData(points);
          if (points.length > 0) {
            setValue(points[points.length - 1].value);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch candles:', err);
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [windowSecs]);

  // WebSocket for real-time trades
  const connect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket('wss://ws-feed.exchange.coinbase.com');
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(JSON.stringify({
        type: 'subscribe',
        product_ids: ['BTC-USD'],
        channels: ['matches'],
      }));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type !== 'match' && msg.type !== 'last_match') return;

      const price = parseFloat(msg.price);
      const time = new Date(msg.time).getTime() / 1000;

      // Always update value for 60fps lerp
      setValue(price);

      // Throttle data points to ~1/sec
      if (time - lastPointTimeRef.current >= 1) {
        lastPointTimeRef.current = time;
        setData((prev) => {
          const cutoff = Date.now() / 1000 - windowSecsRef.current;
          const filtered = prev.filter((p) => p.time >= cutoff);
          return [...filtered, { time, value: price }];
        });
      }
    };

    ws.onclose = () => {
      setConnected(false);
      reconnectRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  return { data, value, loading, connected, stats };
}
