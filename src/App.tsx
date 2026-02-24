import { useState, useCallback } from 'react';
import { Liveline } from 'liveline';
import { useCoinbase, WINDOWS } from './hooks/useBinance';
import { TrendingUpIcon } from './components/ui/trending-up';
import { TrendingDownIcon } from './components/ui/trending-down';
import './App.css';

const formatValue = (v: number) =>
  v.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatTime = (t: number) => {
  const d = new Date(t * 1000);
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
};

export default function App() {
  const [windowSecs, setWindowSecs] = useState(1800);
  const { data, value, loading, stats } = useCoinbase(windowSecs);

  const isPositive = (stats?.priceChangePercent ?? 0) >= 0;
  const color = isPositive ? '#22c55e' : '#ef4444';

  const handleWindowChange = useCallback((secs: number) => {
    setWindowSecs(secs);
  }, []);

  return (
    <div className="app">
      <div className="chart-container">
        <Liveline
          data={data}
          value={value}
          window={windowSecs}
          color={color}
          theme="dark"
          loading={loading}
          momentum
          showValue
          valueMomentumColor
          scrub
          grid
          fill
          pulse
          badge
          exaggerate
          windows={WINDOWS}
          windowStyle="rounded"
          onWindowChange={handleWindowChange}
          formatValue={formatValue}
          formatTime={formatTime}
        />
      </div>
      <div className="overlay">
        <div className="overlay-left">
          <svg width="22" height="22" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="16" cy="16" r="16" fill="#F7931A"/>
            <path d="M22.5 14.1c.3-2-1.2-3.1-3.3-3.8l.7-2.7-1.7-.4-.7 2.6c-.4-.1-.9-.2-1.4-.3l.7-2.7-1.7-.4-.7 2.7c-.3-.1-.7-.2-1-.3l-2.3-.6-.4 1.8s1.2.3 1.2.3c.7.2.8.6.8 1l-.8 3.3c0 0 .1 0 .2.1h-.2l-1.2 4.7c-.1.2-.3.6-.8.4 0 0-1.2-.3-1.2-.3l-.8 1.9 2.2.5c.4.1.8.2 1.2.3l-.7 2.8 1.7.4.7-2.7c.5.1.9.2 1.4.3l-.7 2.7 1.7.4.7-2.8c2.9.5 5.1.3 6-2.3.7-2.1 0-3.3-1.5-4.1 1.1-.3 1.9-1 2.1-2.5zm-3.8 5.3c-.5 2.1-4.1 1-5.3.7l.9-3.8c1.2.3 4.9.9 4.4 3.1zm.5-5.4c-.5 1.9-3.5.9-4.4.7l.8-3.4c1 .2 4.1.7 3.6 2.7z" fill="white"/>
          </svg>
          <h1 className="title">BTC / USD</h1>
        </div>
        {stats && (
          <div className="overlay-right">
            <div className={`stat change ${isPositive ? 'positive' : 'negative'}`}>
              {isPositive ? <TrendingUpIcon size={16} /> : <TrendingDownIcon size={16} />}
              <span>
                {isPositive ? '+' : ''}
                {stats.priceChangePercent.toFixed(2)}%
              </span>
            </div>
            <div className="stat">
              <span className="stat-label">24h High</span>
              <span className="stat-value">{formatValue(stats.highPrice)}</span>
            </div>
            <div className="stat">
              <span className="stat-label">24h Low</span>
              <span className="stat-value">{formatValue(stats.lowPrice)}</span>
            </div>
          </div>
        )}
      </div>
      <footer className="footer">
        <span>&copy; {new Date().getFullYear()} <a href="https://0xechan.xyz" target="_blank" rel="noopener noreferrer">echanxyz</a></span>
        <span className="footer-sep">&middot;</span>
        <a href="https://benji.org/liveline" target="_blank" rel="noopener noreferrer">
          Powered by Liveline
        </a>
        <span className="footer-sep">&middot;</span>
        <a href="https://github.com/therealechan/btc_live_charts" target="_blank" rel="noopener noreferrer">
          <svg className="github-icon" viewBox="0 0 16 16" fill="currentColor" width="14" height="14" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
          </svg>
          GitHub
        </a>
      </footer>
    </div>
  );
}