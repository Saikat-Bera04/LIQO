'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type UTCTimestamp,
} from 'lightweight-charts';
import { EmptyState } from '@/components/common/EmptyState';
import type { OhlcvCandle } from '@/types/market';

interface PriceChartProps {
  candles: OhlcvCandle[];
  intervalLabel: string;
}

const UP = '#15803d';
const DOWN = '#b91c1c';
const SURFACE = '#FFFFFF';
const INK = '#5c6573';

/** Shift UTC seconds so the chart (which renders UTC) shows the viewer's local time. */
const toLocal = (unixSeconds: number) =>
  (unixSeconds - new Date(unixSeconds * 1000).getTimezoneOffset() * 60) as UTCTimestamp;

/** Enough decimals to show movement for both $100 tokens and $0.00002 tokens. */
function priceDecimals(candles: OhlcvCandle[]): number {
  const closes = candles.map((c) => c.close).filter((v) => v > 0).sort((a, b) => a - b);
  const median = closes[Math.floor(closes.length / 2)] ?? 1;
  return Math.min(10, Math.max(2, Math.ceil(-Math.log10(median)) + 3));
}

const fmtTime = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toLocaleString('en-US', {
    hour12: false,
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Candlestick chart of real CoinGecko Onchain OHLCV candles with a volume pane.
 * Up candles are hollow and down candles filled, so direction does not rely
 * on red/green alone (they fail deuteranopia separation).
 */
export function PriceChart({ candles, intervalLabel }: PriceChartProps) {
  const container = useRef<HTMLDivElement>(null);
  // Ascending, one candle per timestamp: the chart library requires both.
  const series = useMemo(() => {
    const byTime = new Map<number, OhlcvCandle>();
    for (const c of candles) byTime.set(c.timestamp, c);
    return [...byTime.values()].sort((a, b) => a.timestamp - b.timestamp);
  }, [candles]);
  const decimals = useMemo(() => priceDecimals(series), [series]);
  const [hovered, setHovered] = useState<OhlcvCandle | null>(null);
  const shown = hovered ?? series[series.length - 1] ?? null;

  useEffect(() => {
    const el = container.current;
    if (!el || series.length === 0) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: SURFACE },
        textColor: INK,
        fontSize: 11,
        attributionLogo: false,
        panes: { separatorColor: 'rgba(13,13,12,0.10)' },
      },
      grid: {
        vertLines: { color: 'rgba(13,13,12,0.05)' },
        horzLines: { color: 'rgba(13,13,12,0.05)' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: 'rgba(13,13,12,0.14)' },
      timeScale: { borderColor: 'rgba(13,13,12,0.14)', timeVisible: true, secondsVisible: false },
    });

    const price = chart.addSeries(CandlestickSeries, {
      upColor: SURFACE, // hollow
      borderUpColor: UP,
      wickUpColor: UP,
      downColor: DOWN, // filled
      borderDownColor: DOWN,
      wickDownColor: DOWN,
      priceFormat: { type: 'price', precision: decimals, minMove: 10 ** -decimals },
    });
    price.setData(
      series.map((c) => ({ time: toLocal(c.timestamp), open: c.open, high: c.high, low: c.low, close: c.close }))
    );

    const volume = chart.addSeries(
      HistogramSeries,
      { priceFormat: { type: 'volume' }, priceLineVisible: false, lastValueVisible: false },
      1
    );
    volume.setData(
      series.map((c) => ({
        time: toLocal(c.timestamp),
        value: c.volume,
        color: c.close >= c.open ? 'rgba(21,128,61,0.35)' : 'rgba(185,28,28,0.35)',
      }))
    );
    chart.panes()[1]?.setStretchFactor(0.25);
    chart.timeScale().fitContent();
    // autoSize keeps bar spacing on resize, leaving empty space; refit to the new width instead.
    const resize = new ResizeObserver(() => chart.timeScale().fitContent());
    resize.observe(el);

    const byLocalTime = new Map(series.map((c) => [toLocal(c.timestamp), c]));
    chart.subscribeCrosshairMove((p) => {
      setHovered(p.time !== undefined ? byLocalTime.get(p.time as UTCTimestamp) ?? null : null);
    });

    return () => {
      resize.disconnect();
      chart.remove();
    };
  }, [series, decimals]);

  const fmt = (v: number) => v.toFixed(decimals);
  const change = shown ? ((shown.close - shown.open) / shown.open) * 100 : 0;

  return (
    <div className="liqo-box p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wider text-[#0D0D0C]/55">
          Price ({intervalLabel} candles)
        </h2>
        <span className="font-mono text-[11px] text-[#0D0D0C]/45">{series.length} candles</span>
      </div>

      {series.length === 0 ? (
        <EmptyState
          title="No historical OHLCV candles available"
          description="Historical price charts require live CoinGecko Onchain OHLCV data from the backend. Fake price movements are never generated."
        />
      ) : (
        <>
          {shown ? (
            <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-[#0D0D0C]/70" aria-live="polite">
              <span className="text-[#0D0D0C]/50">{fmtTime(shown.timestamp)}</span>
              <span>O {fmt(shown.open)}</span>
              <span>H {fmt(shown.high)}</span>
              <span>L {fmt(shown.low)}</span>
              <span>C {fmt(shown.close)}</span>
              <span className="text-[#0D0D0C]">
                {shown.close >= shown.open ? '▲' : '▼'} {change >= 0 ? '+' : ''}
                {change.toFixed(2)}%
              </span>
              <span className="text-[#0D0D0C]/50">Vol {Math.round(shown.volume).toLocaleString('en-US')}</span>
            </div>
          ) : null}
          <div ref={container} className="h-80 w-full" role="img" aria-label={`Candlestick price chart, ${series.length} ${intervalLabel} candles`} />
          <details className="mt-2 text-[11px] text-[#0D0D0C]/60">
            <summary className="cursor-pointer select-none">Data table</summary>
            <div className="mt-2 max-h-56 overflow-auto">
              <table className="w-full font-mono">
                <thead className="sticky top-0 bg-white text-left text-[#0D0D0C]/50">
                  <tr>
                    <th className="py-1 pr-3 font-normal">Time</th>
                    <th className="pr-3 text-right font-normal">Open</th>
                    <th className="pr-3 text-right font-normal">High</th>
                    <th className="pr-3 text-right font-normal">Low</th>
                    <th className="pr-3 text-right font-normal">Close</th>
                    <th className="text-right font-normal">Volume</th>
                  </tr>
                </thead>
                <tbody className="text-[#0D0D0C]/80">
                  {[...series].reverse().map((c) => (
                    <tr key={c.timestamp} className="border-t border-[#0D0D0C]/5">
                      <td className="py-0.5 pr-3">{fmtTime(c.timestamp)}</td>
                      <td className="pr-3 text-right">{fmt(c.open)}</td>
                      <td className="pr-3 text-right">{fmt(c.high)}</td>
                      <td className="pr-3 text-right">{fmt(c.low)}</td>
                      <td className="pr-3 text-right">{fmt(c.close)}</td>
                      <td className="text-right">{Math.round(c.volume).toLocaleString('en-US')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
