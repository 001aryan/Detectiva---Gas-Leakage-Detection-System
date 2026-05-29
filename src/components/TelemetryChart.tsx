/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Telemetry, ThreatLevel } from "../types";

interface TelemetryChartProps {
  history: Telemetry[];
}

export default function TelemetryChart({ history }: TelemetryChartProps) {
  // Sort history ascending for drawing from left to right
  const sorted = [...history].sort((a, b) => a.timestamp - b.timestamp);
  
  // Keep last 15 points for readability
  const points = sorted.slice(-15);
  
  const width = 500;
  const height = 180;
  const padding = 25;

  const maxGas = 1024;
  const minGas = 0;

  // Compute SVG Points coordinates
  const getCoordinates = () => {
    if (points.length === 0) return "";
    return points
      .map((p, index) => {
        const x = padding + (index / Math.max(1, points.length - 1)) * (width - padding * 2);
        const y = height - padding - ((p.gasValue - minGas) / (maxGas - minGas)) * (height - padding * 2);
        return `${x},${y}`;
      })
      .join(" ");
  };

  const coordinateStr = getCoordinates();

  // Pick glowing grid and border colors based on the latest threat level
  const latest = points[points.length - 1];
  const isCritical = latest?.threatLevel === ThreatLevel.CRITICAL;
  const isWarning = latest?.threatLevel === ThreatLevel.WARNING;

  let neonColor = "#00f3ff"; // Neon Cyan Theme Color
  let glowId = "glow-safe";
  let boxClass = "cyber-panel";

  if (isCritical) {
    neonColor = "#ff003c"; // Neon Red Theme Color
    glowId = "glow-critical";
    boxClass = "cyber-panel-red shadow-[0_0_10px_rgba(255,0,60,0.04)]";
  } else if (isWarning) {
    neonColor = "#ff9d00"; // Neon Amber Theme Color
    glowId = "glow-warning";
    boxClass = "cyber-panel-amber shadow-[0_0_10px_rgba(255,157,0,0.03)]";
  }

  return (
    <div className={`${boxClass} p-4 font-mono select-none h-full relative overflow-hidden backdrop-blur-md bg-black/40`}>
      {/* Background Grid Line details */}
      <div className="absolute top-0 right-0 p-2 text-[10px] text-slate-600 font-bold tracking-widest uppercase">
        GRID SCANNER // V.1.09
      </div>

      <div className="flex justify-between items-center mb-3">
        <h4 className="text-xs uppercase text-white font-display font-bold tracking-wider flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full animate-ping" style={{ backgroundColor: neonColor }} />
          Gas Concentration Dynamics (PPM)
        </h4>
        <span className="text-[10px] text-slate-500 whitespace-nowrap font-bold">
          {points.length} FRAMES
        </span>
      </div>

      <div className="w-full h-[150px] relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          {/* Neon Glow definitions */}
          <defs>
            <linearGradient id={`${glowId}-grad`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={neonColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={neonColor} stopOpacity="0.0" />
            </linearGradient>
            <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = padding + ratio * (height - padding * 2);
            const value = Math.round(maxGas - ratio * (maxGas - minGas));
            return (
              <g key={i}>
                <line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="#162e3d"
                  strokeWidth="1"
                  strokeDasharray="2,5"
                  strokeOpacity="0.4"
                />
                <text
                  x={padding - 5}
                  y={y + 3}
                  fill="#475569"
                  fontSize="8"
                  textAnchor="end"
                  className="font-mono font-bold"
                >
                  {value}
                </text>
              </g>
            );
          })}

          {/* Alert post-indicators (Horizontal thresholds) */}
          {/* Critical limit line */}
          <line
            x1={padding}
            y1={height - padding - (550 / maxGas) * (height - padding * 2)}
            x2={width - padding}
            y2={height - padding - (550 / maxGas) * (height - padding * 2)}
            stroke="#ff003c"
            strokeWidth="1.2"
            strokeOpacity="0.4"
            strokeDasharray="4,4"
          />
          {/* Warning limit line */}
          <line
            x1={padding}
            y1={height - padding - (300 / maxGas) * (height - padding * 2)}
            x2={width - padding}
            y2={height - padding - (300 / maxGas) * (height - padding * 2)}
            stroke="#ff9d00"
            strokeWidth="1"
            strokeOpacity="0.35"
            strokeDasharray="4,4"
          />

          {/* Connected Data Line */}
          {coordinateStr && (
            <>
              {/* Fill area beneath graph */}
              <polygon
                points={`${padding},${height - padding} ${coordinateStr} ${width - padding},${height - padding}`}
                fill={`url(#${glowId}-grad)`}
              />
              {/* Stroke path */}
              <polyline
                fill="none"
                stroke={neonColor}
                strokeWidth="2.5"
                points={coordinateStr}
                filter={`url(#${glowId})`}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Hot Point Indicator for Latest Data Frame */}
          {points.length > 0 && coordinateStr && (() => {
            const lastIdx = points.length - 1;
            const x = padding + (lastIdx / Math.max(1, points.length - 1)) * (width - padding * 2);
            const y = height - padding - ((points[lastIdx].gasValue - minGas) / (maxGas - minGas)) * (height - padding * 2);
            return (
              <g>
                <circle cx={x} cy={y} r="6" fill={neonColor} opacity="0.35" className="animate-ping" />
                <circle cx={x} cy={y} r="3.5" fill={neonColor} stroke="#ffffff" strokeWidth="1" />
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="flex justify-between items-center text-[9px] text-slate-500 mt-2 px-6 font-bold uppercase tracking-wider">
        <span>[SAFE: &lt;300ppm]</span>
        <span className="text-[#ff9d00]">[ALERT: 300-550ppm]</span>
        <span className="text-[#ff003c]">[HAZARD: &gt;550ppm]</span>
      </div>
    </div>
  );
}
