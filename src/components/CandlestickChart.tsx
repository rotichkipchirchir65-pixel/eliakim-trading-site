/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useMemo } from 'react';
import { Asset, Candlestick } from '../types';
import { AreaChart, TrendingUp, HelpCircle, Eye, EyeOff } from 'lucide-react';

interface CandlestickChartProps {
  asset: Asset;
}

export default function CandlestickChart({ asset }: CandlestickChartProps) {
  const [showSMA, setShowSMA] = useState(true);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const history = asset.history || [];

  // Width and height constants for scalable SVG
  const width = 640;
  const height = 280;
  const paddingLeft = 10;
  const paddingRight = 65;
  const paddingTop = 25;
  const paddingBottom = 40;

  // Calculate 10-period SMA
  const smaData = useMemo(() => {
    const sma: (number | null)[] = [];
    const period = 8;
    for (let i = 0; i < history.length; i++) {
      if (i < period / 2) {
        sma.push(null);
      } else {
        const start = Math.max(0, i - Math.floor(period / 2));
        const end = Math.min(history.length - 1, i + Math.floor(period / 2));
        let sum = 0;
        let count = 0;
        for (let j = start; j <= end; j++) {
          sum += history[j].close;
          count++;
        }
        sma.push(sum / count);
      }
    }
    return sma;
  }, [history]);

  // Compute price bounds
  const bounds = useMemo(() => {
    if (history.length === 0) return { min: 0, max: 100 };
    let max = -Infinity;
    let min = Infinity;
    for (const c of history) {
      if (c.high > max) max = c.high;
      if (c.low < min) min = c.low;
    }
    const range = max - min;
    // Add 8% padding top and bottom
    return {
      min: Math.max(0, min - range * 0.08),
      max: max + range * 0.08,
    };
  }, [history]);

  const { min, max } = bounds;

  // Coordinate mapping functions
  const getX = (index: number) => {
    const chartWidth = width - paddingLeft - paddingRight;
    const step = history.length > 1 ? chartWidth / (history.length - 1) : chartWidth;
    return paddingLeft + index * step;
  };

  const getY = (price: number) => {
    const chartHeight = height - paddingTop - paddingBottom;
    return height - paddingBottom - ((price - min) / (max - min)) * chartHeight;
  };

  // Convert volume to a bar height
  const maxVolume = useMemo(() => {
    if (history.length === 0) return 1;
    return Math.max(...history.map((c) => c.volume));
  }, [history]);

  const getVolY = (volume: number) => {
    const maxBarHeight = 45; // Max height in pixels
    const bottom = height - paddingBottom;
    return bottom - (volume / maxVolume) * maxBarHeight;
  };

  // Active candle to display in header stats
  const activeCandle = hoverIndex !== null ? history[hoverIndex] : history[history.length - 1];

  // Mouse move handler over SVG to update crosshair
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!containerRef.current || history.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPos = e.clientX - rect.left - paddingLeft;
    const chartWidth = rect.width - paddingLeft - paddingRight;

    // Estimate index
    const pct = xPos / chartWidth;
    let index = Math.round(pct * (history.length - 1));
    index = Math.max(0, Math.min(history.length - 1, index));
    setHoverIndex(index);
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  // Draw SMA path line
  const smaPath = useMemo(() => {
    let path = '';
    smaData.forEach((val, i) => {
      if (val !== null) {
        const x = getX(i);
        const y = getY(val);
        if (path === '') {
          path = `M ${x} ${y}`;
        } else {
          path += ` L ${x} ${y}`;
        }
      }
    });
    return path;
  }, [smaData, min, max]);

  const formattingDecimals = asset.type === 'forex' ? 4 : 2;

  return (
    <div id="chart-container" ref={containerRef} className="bg-slate-950 border border-slate-900 rounded-lg p-4 flex flex-col justify-between h-full relative overflow-hidden">
      {/* Header pricing readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-900">
        <div className="flex items-center gap-2">
          <span className="font-sans font-bold text-lg text-slate-100">{asset.id}</span>
          <span className="font-mono text-xs text-slate-400 font-semibold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
            {asset.type === 'forex' ? 'FOREX LEVERAGE' : 'EQUITY OPTIONS CHAIN'}
          </span>
        </div>

        {/* OHLC metrics */}
        {activeCandle && (
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span className="text-slate-500">
              O: <span className="text-slate-300">{activeCandle.open.toFixed(formattingDecimals)}</span>
            </span>
            <span className="text-slate-500">
              H: <span className="text-emerald-500">{activeCandle.high.toFixed(formattingDecimals)}</span>
            </span>
            <span className="text-slate-500">
              L: <span className="text-rose-500">{activeCandle.low.toFixed(formattingDecimals)}</span>
            </span>
            <span className="text-slate-500">
              C: <span className="text-slate-300">{activeCandle.close.toFixed(formattingDecimals)}</span>
            </span>
            <span className="text-slate-500 hidden sm:inline">
              V: <span className="text-indigo-400">{activeCandle.volume.toLocaleString()}</span>
            </span>
          </div>
        )}

        {/* Indicators Overlay Toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSMA(!showSMA)}
            className={`flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded transition-colors ${
              showSMA
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'bg-slate-900 text-slate-500 border border-slate-800/80 hover:text-slate-300'
            }`}
          >
            {showSMA ? <Eye size={12} /> : <EyeOff size={12} />}
            MA (8)
          </button>
        </div>
      </div>

      {/* Main SVG drawing board */}
      <div className="flex-1 mt-3 flex items-center justify-center relative min-h-[220px]">
        {history.length === 0 ? (
          <div className="text-slate-500 font-mono text-xs flex items-center gap-2 animate-pulse">
            <AreaChart size={16} /> Loading Real-time Streams...
          </div>
        ) : (
          <svg
            className="w-full h-full select-none cursor-crosshair overflow-visible"
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* Grid Lines */}
            {Array.from({ length: 5 }).map((_, idx) => {
              const yVal = min + (idx * (max - min)) / 4;
              const yCoordinate = getY(yVal);
              return (
                <g key={`grid-${idx}`}>
                  <line
                    x1={paddingLeft}
                    y1={yCoordinate}
                    x2={width - paddingRight}
                    y2={yCoordinate}
                    stroke="#1e293b"
                    strokeWidth="0.8"
                    strokeDasharray="3,3"
                  />
                  {/* Price values on Right Y-Axis */}
                  <text
                    x={width - paddingRight + 5}
                    y={yCoordinate + 4}
                    fill="#64748b"
                    fontSize="9px"
                    fontFamily="Fira Code, JetBrains Mono, monospace"
                  >
                    {yVal.toFixed(formattingDecimals)}
                  </text>
                </g>
              );
            })}

            {/* Vertical Time Dash Grid (sparse grid lines) */}
            {history.map((candle, idx) => {
              if (idx % 7 !== 0) return null;
              const xCoordinate = getX(idx);
              return (
                <g key={`v-grid-${idx}`}>
                  <line
                    x1={xCoordinate}
                    y1={paddingTop}
                    x2={xCoordinate}
                    y2={height - paddingBottom}
                    stroke="#0f172a"
                    strokeWidth="0.8"
                  />
                  <text
                    x={xCoordinate}
                    y={height - paddingBottom + 16}
                    fill="#475569"
                    fontSize="9px"
                    fontFamily="Fira Code, JetBrains Mono, monospace"
                    textAnchor="middle"
                  >
                    {candle.timestamp}
                  </text>
                </g>
              );
            })}

            {/* Volume bars (rendered in background behind candles) */}
            {history.map((candle, idx) => {
              const x = getX(idx);
              const volY = getVolY(candle.volume);
              const bottom = height - paddingBottom;
              const isBull = candle.close >= candle.open;
              const stepWidth = (width - paddingLeft - paddingRight) / history.length;
              const barWidth = Math.max(1, stepWidth * 0.4);

              return (
                <rect
                  key={`vol-${idx}`}
                  x={x - barWidth / 2}
                  y={volY}
                  width={barWidth}
                  height={Math.max(1, bottom - volY)}
                  fill={isBull ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)'}
                />
              );
            })}

            {/* Candlesticks */}
            {history.map((candle, idx) => {
              const x = getX(idx);
              const yOpen = getY(candle.open);
              const yClose = getY(candle.close);
              const yHigh = getY(candle.high);
              const yLow = getY(candle.low);
              const isBull = candle.close >= candle.open;

              // Step width calculation to size the real-body bar properly
              const stepWidth = (width - paddingLeft - paddingRight) / history.length;
              const barWidth = Math.max(2, stepWidth * 0.7);

              const color = isBull ? '#10b981' : '#f43f5e';

              return (
                <g key={`candle-${idx}`}>
                  {/* Shadow Wick (thin line: High -> Low) */}
                  <line
                    x1={x}
                    y1={yHigh}
                    x2={x}
                    y2={yLow}
                    stroke={color}
                    strokeWidth="1.2"
                  />
                  {/* Real Body Rect (Open -> Close) */}
                  <rect
                    x={x - barWidth / 2}
                    y={Math.min(yOpen, yClose)}
                    width={barWidth}
                    height={Math.max(1.5, Math.abs(yOpen - yClose))}
                    fill={isBull ? 'transparent' : color}
                    stroke={color}
                    strokeWidth="1.5"
                    className="transition-all duration-300"
                  />
                </g>
              );
            })}

            {/* Moving Average Line Overlay */}
            {showSMA && smaPath && (
              <path
                d={smaPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="2,1"
              />
            )}

            {/* Hover Crosshair System */}
            {hoverIndex !== null && (
              <g>
                {/* Horizontal Price Tracker Tracker */}
                <line
                  x1={paddingLeft}
                  y1={getY(history[hoverIndex].close)}
                  x2={width - paddingRight}
                  y2={getY(history[hoverIndex].close)}
                  stroke="#475569"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />
                {/* Vertical Cursor Crosshair Line */}
                <line
                  x1={getX(hoverIndex)}
                  y1={paddingTop}
                  x2={getX(hoverIndex)}
                  y2={height - paddingBottom}
                  stroke="#475569"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />
                {/* Active hover crosshair point */}
                <circle
                  cx={getX(hoverIndex)}
                  cy={getY(history[hoverIndex].close)}
                  r="4"
                  fill="#f59e0b"
                  stroke="#020617"
                  strokeWidth="1.5"
                />
              </g>
            )}
          </svg>
        )}
      </div>

      <div className="text-[10px] text-slate-500 font-mono mt-1 flex justify-between items-center bg-slate-900/40 p-2 rounded border border-slate-900/80">
        <span>🕒 Auto Tickers Feeding: Updates every 1.5s</span>
        <span>📊 Annual Risk Yield: {(asset.riskFreeRate * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}
