/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { HelpCircle, TrendingUp, AlertTriangle } from 'lucide-react';

interface PayoffChartProps {
  strike: number;
  type: 'CALL' | 'PUT';
  premium: number;
  spotPrice: number;
  assetId: string;
}

export default function PayoffChart({
  strike,
  type,
  premium,
  spotPrice,
  assetId,
}: PayoffChartProps) {
  const width = 500;
  const height = 160;
  const paddingX = 40;
  const paddingY = 20;

  // Compute boundaries for spot and PnL mapping
  const spotMin = strike * 0.8;
  const spotMax = strike * 1.2;
  const range = spotMax - spotMin;

  const getPayoff = (testSpot: number) => {
    const contractsMultiplier = 100; // 100 shares base representing standard contract
    if (type === 'CALL') {
      const valueAtExpiry = Math.max(0, testSpot - strike);
      return (valueAtExpiry - premium) * contractsMultiplier;
    } else {
      const valueAtExpiry = Math.max(0, strike - testSpot);
      return (valueAtExpiry - premium) * contractsMultiplier;
    }
  };

  // Generate 25 sample points to plot the curve
  const points = useMemo(() => {
    const arr = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const testSpot = spotMin + (i * range) / steps;
      const pnl = getPayoff(testSpot);
      arr.push({ spot: testSpot, pnl });
    }
    return arr;
  }, [strike, type, premium]);

  // Compute maximum positive/negative PnL boundaries for fitting on graph
  const pnlMin = -premium * 100 * 1.2;
  const pnlMax = Math.max(...points.map((pt) => pt.pnl)) || premium * 100;

  // Coordinate mapping
  const getX = (val: number) => {
    return paddingX + ((val - spotMin) / (spotMax - spotMin)) * (width - 2 * paddingX);
  };

  const getY = (val: number) => {
    // Zero line mapping relative to scale bounds
    const axisHeight = height - 2 * paddingY;
    const pct = (val - pnlMin) / (pnlMax - pnlMin);
    return height - paddingY - pct * axisHeight;
  };

  const svgPath = useMemo(() => {
    let path = '';
    points.forEach((pt, i) => {
      const x = getX(pt.spot);
      const y = getY(pt.pnl);
      if (i === 0) {
        path = `M ${x} ${y}`;
      } else {
        path += ` L ${x} ${y}`;
      }
    });
    return path;
  }, [points, pnlMin, pnlMax]);

  // Break-even threshold value
  const breakeven = type === 'CALL' ? strike + premium : strike - premium;

  return (
    <div id="payoff-curve" className="bg-slate-950 border border-slate-900 rounded-lg p-3.5 flex flex-col justify-between">
      <div className="flex justify-between items-center pb-2 border-b border-slate-900">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wide flex items-center gap-1">
          📊 Premium Risk Profile (1 option contract)
        </span>
        <span className="text-[10px] text-slate-500 font-mono">Spot at Break-Even</span>
      </div>

      <div className="flex-1 mt-2.5 flex items-center justify-center relative min-h-[110px]">
        <svg className="w-full h-full select-none overflow-visible" viewBox={`0 0 ${width} ${height}`}>
          {/* Horizontal dotted Zero PnL Reference Line */}
          <line
            x1={paddingX}
            y1={getY(0)}
            x2={width - paddingX}
            y2={getY(0)}
            stroke="#475569"
            strokeWidth="1"
            strokeDasharray="3,3"
          />

          {/* Vertical dotted Spot Price Reference Line */}
          <line
            x1={getX(spotPrice)}
            y1={paddingY}
            x2={getX(spotPrice)}
            y2={height - paddingY}
            stroke="#10b981"
            strokeWidth="0.8"
            strokeDasharray="2,2"
          />
          <text
            x={getX(spotPrice)}
            y={paddingY - 4}
            fill="#10b981"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="middle"
          >
            Spot
          </text>

          {/* Vertical dotted Break-even reference line */}
          <line
            x1={getX(breakeven)}
            y1={paddingY}
            x2={getX(breakeven)}
            y2={height - paddingY}
            stroke="#f59e0b"
            strokeWidth="0.8"
            strokeDasharray="2,2"
          />

          {/* Profit Profile Path line */}
          <path d={svgPath} fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />

          {/* Text labels on Y Axis */}
          <text
            x={paddingX - 5}
            y={getY(pnlMax)}
            fill="#64748b"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="end"
          >
            +${pnlMax.toFixed(0)}
          </text>
          <text
            x={paddingX - 5}
            y={getY(0) + 3}
            fill="#475569"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="end"
          >
            $0
          </text>
          <text
            x={paddingX - 5}
            y={getY(pnlMin)}
            fill="#64748b"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="end"
          >
            -${Math.abs(pnlMin).toFixed(0)}
          </text>

          {/* Strike marker below X axis */}
          <text
            x={getX(strike)}
            y={height - paddingY + 12}
            fill="#94a3b8"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="middle"
          >
            Strike: {strike}
          </text>

          {/* Break-even point marker */}
          <circle cx={getX(breakeven)} cy={getY(0)} r="4" fill="#f59e0b" />
          <text
            x={getX(breakeven)}
            y={height - paddingY + 12}
            fill="#f59e0b"
            fontSize="8px"
            fontFamily="monospace"
            textAnchor="middle"
          >
            B/E: {breakeven.toFixed(2)}
          </text>
        </svg>
      </div>

      {/* Analytics specs footer */}
      <div className="grid grid-cols-3 gap-2 mt-2 bg-slate-900/60 p-2 rounded text-[10px] text-center font-mono text-slate-500">
        <div>
          <span>Max Loss:</span>
          <span className="font-bold text-rose-500 block">-${(premium * 100).toFixed(0)}</span>
        </div>
        <div>
          <span>Max Profit:</span>
          <span className="font-bold text-emerald-500 block">
            {type === 'CALL' ? '∞' : `$${(strike * 100).toFixed(0)}`}
          </span>
        </div>
        <div>
          <span>Break-Even:</span>
          <span className="font-bold text-amber-500 block">${breakeven.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
