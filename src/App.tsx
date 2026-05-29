/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Telemetry, LogEntry, ThreatLevel, GeminiMitigationReport } from "./types";
import {
  Radio,
  Sliders,
  Sparkles,
  Link2,
  RefreshCw,
  Power,
  Thermometer,
  Droplets,
  AlertTriangle,
  Lock,
  Compass,
  Activity,
  Cpu,
} from "lucide-react";
import DigitalTwin from "./components/DigitalTwin";
import TelemetryChart from "./components/TelemetryChart";
import TerminalPanel from "./components/TerminalPanel";
import AIAssessor from "./components/AIAssessor";
import DeviceTemplate from "./components/DeviceTemplate";
import CoGridStatus from "./components/CoGridStatus";

export default function App() {
  const [telemetry, setTelemetry] = useState<Telemetry>({
    id: "0",
    timestamp: Date.now(),
    gasValue: 150,
    relay1: false,
    relay2: false,
    temperature: 24.5,
    humidity: 55,
    threatLevel: ThreatLevel.SAFE,
  });

  const [history, setHistory] = useState<Telemetry[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isSimulatorActive, setIsSimulatorActive] = useState(true);
  const [activeGeminiReport, setActiveGeminiReport] = useState<GeminiMitigationReport | null>(null);
  const [wsState, setWsState] = useState<"CONNECTING" | "ONLINE" | "OFFLINE">("CONNECTING");

  const wsRef = useRef<WebSocket | null>(null);

  // Custom connection URL for OAuth and websockets
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";

  // Connect to backend WebSocket for live event streaming
  useEffect(() => {
    let reconnectTimeout: NodeJS.Timeout;

    function connect() {
      setWsState("CONNECTING");
      const host = window.location.host;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${host}/api/ws`;

      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        setWsState("ONLINE");
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { event: evType, data } = payload;

          if (evType === "init") {
            setTelemetry(data.telemetry);
            
            const uniqueHistory: Telemetry[] = [];
            const historySeen = new Set<string>();
            (data.history || []).forEach((item: Telemetry) => {
              if (!historySeen.has(item.id)) {
                historySeen.add(item.id);
                uniqueHistory.push(item);
              }
            });
            setHistory(uniqueHistory);

            const uniqueLogs: LogEntry[] = [];
            const logsSeen = new Set<string>();
            (data.logs || []).forEach((item: LogEntry) => {
              if (!logsSeen.has(item.id)) {
                logsSeen.add(item.id);
                uniqueLogs.push(item);
              }
            });
            setLogs(uniqueLogs);

            setIsSimulatorActive(data.isSimulatorActive);
            setActiveGeminiReport(data.activeGeminiReport);
          } else if (evType === "telemetry") {
            // Update individual and graph
            setTelemetry(data);
            setHistory((prev) => {
              if (prev.some((h) => h.id === data.id)) return prev;
              const updated = [data, ...prev];
              if (updated.length > 50) updated.pop();
              return updated;
            });
          } else if (evType === "log") {
            setLogs((prev) => {
              if (prev.some((l) => l.id === data.id)) return prev;
              const updated = [data, ...prev];
              if (updated.length > 80) updated.pop();
              return updated;
            });
          } else if (evType === "simulator_state") {
            setIsSimulatorActive(data);
          } else if (evType === "gemini_report") {
            setActiveGeminiReport(data);
          }
        } catch (error) {
          console.error("Failed to parse websocket event frame:", error);
        }
      };

      socket.onclose = () => {
        setWsState("OFFLINE");
        // Attempt reconnection after 3 seconds
        reconnectTimeout = setTimeout(() => {
          connect();
        }, 3000);
      };

      socket.onerror = () => {
        socket.close();
      };
    }

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.onerror = null;
        wsRef.current.close();
      }
      clearTimeout(reconnectTimeout);
    };
  }, []);

  // API Call helper togglers
  const toggleSimulator = async () => {
    try {
      const res = await fetch("/api/simulator/toggle", { method: "POST" });
      const data = await res.json();
      setIsSimulatorActive(data.isSimulatorActive);
    } catch (err) {
      console.error(err);
    }
  };

  const handleManualOverride = async (value: number) => {
    try {
      const res = await fetch("/api/telemetry/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gasValue: value,
          relay1: value > 300,
          relay2: value > 550,
          temperature: telemetry.temperature,
          humidity: telemetry.humidity,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTelemetry(data.telemetry);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const triggerCalibration = async () => {
    try {
      const res = await fetch("/api/telemetry/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gasValue: 150,
          relay1: false,
          relay2: false,
          temperature: 24.0,
          humidity: 50.0,
        }),
      });
      await res.json();
    } catch (err) {
      console.error(err);
    }
  };

  const runGeminiAnalysis = async () => {
    try {
      const res = await fetch("/api/gemini/analyze", { method: "POST" });
      const report = await res.json();
      if (report && !report.error) {
        setActiveGeminiReport(report);
      } else if (report.error) {
        throw new Error(report.error);
      }
    } catch (err: any) {
      alert(`AI Assessment Link Error:\n\n${err.message}`);
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  // Helper theme descriptors based on gas threat level
  let threatGlow = "border-cyan-900/40 text-cyber-cyan shadow-[0_0_15px_rgba(0,243,255,0.1)]";
  let bannerText = "SAFE SYSTEM POSTURE - ENVIRONMENTAL CONCENTRATION NOMINAL";
  let statusBg = "bg-cyber-cyan";
  let bannerTextColor = "text-cyber-cyan";
  let indicatorLabel = "NOMINAL";
  let indicatorColor = "text-emerald-400";

  let cyberPanelClass = "cyber-panel";

  if (telemetry.threatLevel === ThreatLevel.CRITICAL) {
    threatGlow = "border-cyber-red/50 text-cyber-red shadow-[0_0_20px_rgba(255,0,60,0.25)] animate-pulse";
    bannerText = "🚨 TOXIC HAZARD DETECTED: EXHAUST SYSTEM ENGAGED - EVACUATE CONTAINMENT CHAMBER";
    statusBg = "bg-cyber-red";
    bannerTextColor = "text-cyber-red";
    indicatorLabel = "HAZARD DETECTED";
    indicatorColor = "text-cyber-red animate-pulse";
    cyberPanelClass = "cyber-panel-red shadow-[0_0_15px_rgba(255,0,60,0.06)]";
  } else if (telemetry.threatLevel === ThreatLevel.WARNING) {
    threatGlow = "border-cyber-amber/50 text-cyber-amber shadow-[0_0_15px_rgba(255,157,0,0.15)]";
    bannerText = "⚠️ WARNING: GAS BUILDUP DETECTED - ACTIVE VENT ROTATIONAL SPEED BOOSTED";
    statusBg = "bg-cyber-amber";
    bannerTextColor = "text-cyber-amber";
    indicatorLabel = "CAUTION COUPLING";
    indicatorColor = "text-cyber-amber";
    cyberPanelClass = "cyber-panel-amber shadow-[0_0_15px_rgba(255,157,0,0.05)]";
  }

  return (
    <div className="min-h-screen bg-cyber-bg text-cyber-cyan flex flex-col font-mono selection:bg-cyber-cyan selection:text-black relative overflow-hidden">
      {/* Immersive geometric grid-overlay */}
      <div className="absolute inset-0 grid-overlay pointer-events-none opacity-30 z-0"></div>

      {/* Decorative scanner line */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-cyber-cyan/15 pointer-events-none animate-bounce duration-[12000ms] z-0" />

      {/* Immersive Top Navigation Bar - Designed like DETECTIVA.OS Header */}
      <header className="border-b border-cyan-900/50 px-6 py-5 flex flex-col md:flex-row justify-between items-center gap-6 relative z-20 backdrop-blur-md bg-cyber-bg/85">
        <div className="flex items-center gap-4">
          {/* Logo container using display template colors */}
          <div className="w-10 h-10 bg-cyber-cyan flex items-center justify-center shadow-[0_0_15px_rgba(0,243,255,0.4)] relative">
            <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
            </svg>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold tracking-widest text-white leading-none">
              DETECTIVA<span className="text-cyber-cyan">.OS</span>
            </h1>
            <p className="text-[9px] opacity-60 tracking-[0.3em] uppercase mt-1">
              HAZARD MONITORING & DIGITAL TWIN // PORT_3000
            </p>
          </div>
        </div>

        {/* Network Gate Connection Statistics */}
        <div className="flex flex-wrap items-center gap-6 text-right">
          <div className="hidden sm:block">
            <div className="text-[9px] opacity-50 uppercase mb-0.5 tracking-wider">Uptime Clock</div>
            <div className="text-sm font-display text-white tracking-widest">
              {new Date().toLocaleTimeString()}
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="text-[9px] opacity-50 uppercase mb-0.5 tracking-wider">System Link</div>
            <div className={`text-sm font-display font-semibold ${indicatorColor}`}>
              99.85%
            </div>
          </div>
          
          <div className="bg-cyan-900/20 px-4 py-2 border-l-4 border-cyber-cyan flex flex-col justify-center text-left">
            <div className="text-[9px] opacity-55 uppercase tracking-wide">Sector Posture</div>
            <div className={`text-xs md:text-sm font-display font-bold ${bannerTextColor} tracking-widest`}>
              {indicatorLabel}
            </div>
          </div>
        </div>
      </header>

      {/* Dynamic Hazard Marquee Banner */}
      <div className={`py-2 px-4 text-center font-mono text-[10px] font-bold tracking-[0.14em] uppercase border-b transition-all duration-300 bg-black/60 flex items-center justify-center gap-2.5 relative z-10 ${threatGlow}`}>
        <span className={`w-2.5 h-2.5 rounded-full ${statusBg} ${telemetry.threatLevel === ThreatLevel.CRITICAL ? "animate-ping" : ""}`} />
        <span>{bannerText}</span>
        <span className={`w-2.5 h-2.5 rounded-full ${statusBg}`} />
      </div>

      {/* Main Core Dashboard Layout */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch relative z-10">
        
        {/* Left Side: 3D Visualization and Terminal logs (Gridspan 7) */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          
          {/* Section: 3D Digital Twin Viewer */}
          <div className="cyber-border flex flex-col h-[420px] bg-black/60 overflow-hidden relative shadow-lg">
            <div className="flex justify-between items-center p-3 border-b border-cyan-900/30 bg-cyan-950/10">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyber-cyan animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest text-cyber-cyan font-bold">
                  Live Digital Twin Visualization // Secure Chamber
                </span>
              </div>
              <div className="flex gap-4 text-[9px] text-slate-500 font-semibold">
                <span className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full bg-cyber-cyan animate-ping`} />
                  WS: {wsState}
                </span>
                <span className="text-slate-700">|</span>
                <span>MESH: CALIBRATED</span>
              </div>
            </div>

            <div className="flex-1 relative">
              <DigitalTwin telemetry={telemetry} />
            </div>
          </div>

          {/* Section: Telemetry Graph & Scrolling Console */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <TelemetryChart history={history} />
            <TerminalPanel
              logs={logs}
              onClear={handleClearLogs}
              onRefreshMesh={triggerCalibration}
              onPostOverride={handleManualOverride}
              isSimulatorActive={isSimulatorActive}
              onToggleSimulator={toggleSimulator}
            />
          </div>

          {/* Section: System Node Topology Matrix Monitor */}
          <CoGridStatus telemetry={telemetry} />
        </div>

        {/* Right Side: Actuators, Overrides, Gemini AI, Hardware Sheets (Gridspan 5) */}
        <div className="lg:col-span-5 flex flex-col space-y-6">
          
          {/* Dashboard Control Widget: Quick Overrides and Metrics */}
          <div className={`${cyberPanelClass} p-5 flex flex-col backdrop-blur-md shadow-lg transition-all duration-300`}>
            <div className="flex justify-between items-center mb-4 border-b border-cyan-900/30 pb-2.5">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyber-cyan" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-white font-display">
                  ATMOSPHERIC ADJUSTMENTS
                </h2>
              </div>
              <span className="text-[9px] text-[#ff9d00] uppercase font-bold tracking-widest">
                [ PROTOTYPE CHANNEL ]
              </span>
            </div>

            {/* Micro Sensors HUD telemetry values */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-slate-950/80 border border-cyan-900/30 p-3 rounded text-center relative overflow-hidden">
                <span className="text-[8px] text-slate-400 uppercase block tracking-wider mb-1 font-bold">
                  Gas Index
                </span>
                <span className={`text-base font-display font-bold tracking-widest ${
                  telemetry.threatLevel === ThreatLevel.CRITICAL
                    ? "text-cyber-red animate-pulse"
                    : telemetry.threatLevel === ThreatLevel.WARNING
                    ? "text-[#ff9d00]"
                    : "text-cyber-cyan"
                }`}>
                  {telemetry.gasValue} PPM
                </span>
                <span className="text-[7px] text-slate-600 block mt-1 tracking-wider uppercase">[MQ-2 VOLATILES]</span>
                {/* Visual side bars */}
                <div className={`absolute bottom-0 left-0 right-0 h-[3px] ${
                  telemetry.threatLevel === ThreatLevel.CRITICAL
                    ? "bg-cyber-red shadow-[0_0_10px_#ff003c]"
                    : telemetry.threatLevel === ThreatLevel.WARNING
                    ? "bg-cyber-amber shadow-[0_0_10px_#ff9d00]"
                    : "bg-cyber-cyan shadow-[0_0_10px_#00f3ff]"
                }`} />
              </div>

              <div className="bg-slate-950/80 border border-cyan-900/20 p-3 rounded text-center">
                <span className="text-[8px] text-slate-400 uppercase block tracking-wider mb-1 font-bold">
                  Temperature
                </span>
                <span className="text-base font-display font-bold tracking-wider text-white flex items-center justify-center gap-1">
                  <Thermometer className="w-4 h-4 text-cyber-amber shrink-0" />
                  {telemetry.temperature}°C
                </span>
                <span className="text-[7px] text-slate-600 block mt-1 uppercase tracking-wider">[THERMAL CORE]</span>
              </div>

              <div className="bg-slate-950/80 border border-cyan-900/20 p-3 rounded text-center">
                <span className="text-[8px] text-slate-400 uppercase block tracking-wider mb-1 font-bold">
                  Humidity
                </span>
                <span className="text-base font-display font-bold tracking-wider text-white flex items-center justify-center gap-1">
                  <Droplets className="w-4 h-4 text-cyber-cyan shrink-0" />
                  {telemetry.humidity}%
                </span>
                <span className="text-[7px] text-slate-600 block mt-1 uppercase tracking-wider">[CAPACITIVE]</span>
              </div>
            </div>

            {/* Custom Gas override slider */}
            <div className="space-y-3 bg-cyan-950/10 border border-cyan-900/30 p-4 rounded">
              <div className="flex justify-between items-center text-[10px]">
                <span className="font-bold flex items-center gap-1.5 text-slate-300">
                  <Radio className="w-4 h-4 text-cyber-cyan animate-pulse" />
                  Gaseous Fume Feed Rate Concentration:
                </span>
                <span className="font-bold px-2 py-0.5 bg-slate-950 text-cyber-cyan border border-cyber-cyan/30 rounded font-display">
                  {telemetry.gasValue} PPM
                </span>
              </div>

              <input
                type="range"
                min="50"
                max="1000"
                step="10"
                value={telemetry.gasValue}
                onChange={(e) => handleManualOverride(parseInt(e.target.value))}
                className="w-full accent-cyber-cyan h-1 bg-cyan-900/40 rounded cursor-pointer transition"
              />

              <div className="flex justify-between text-[8px] text-slate-500 font-bold leading-none uppercase tracking-widest">
                <span>[ 50ppm NOMINAL ]</span>
                <span className="text-cyber-amber">[ 300ppm CAUTION ]</span>
                <span className="text-cyber-red">[ 550ppm HAZARD ]</span>
                <span>[ 1000ppm CRISIS ]</span>
              </div>
            </div>

            {/* Simulated Relays Feedback Grid */}
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className={`p-4 border text-left flex items-center justify-between transition-all duration-300 ${
                telemetry.relay1
                  ? "bg-green-950/15 border-green-500/50 text-green-400"
                  : "bg-slate-950/60 border-cyan-900/20 text-slate-400"
              }`}>
                <div>
                  <span className="text-[8px] opacity-60 uppercase font-bold block tracking-wider mb-0.5">
                    VENTILATION PROTOCOL
                  </span>
                  <span className="text-xs font-display font-black tracking-widest text-[#00f3ff] uppercase">
                    RELAY_01 EXHAUST
                  </span>
                </div>
                <span className={`px-2 py-0.5 text-[8px] border font-bold ${
                  telemetry.relay1 ? "bg-green-900/30 border-green-500 text-green-400 animate-pulse" : "bg-black/40 border-slate-800 text-slate-500"
                }`}>
                  {telemetry.relay1 ? "ENGAGED" : "OFF"}
                </span>
              </div>

              <div className={`p-4 border text-left flex items-center justify-between transition-all duration-300 ${
                telemetry.relay2
                  ? "bg-red-950/15 border-cyber-red/50 text-cyber-red"
                  : "bg-slate-950/60 border-cyan-900/20 text-slate-400"
              }`}>
                <div>
                  <span className="text-[8px] opacity-60 uppercase font-bold block tracking-wider mb-0.5">
                    SOLENOID ISOLATOR
                  </span>
                  <span className="text-xs font-display font-black tracking-widest text-white uppercase">
                    RELAY_02 SHUTOFF
                  </span>
                </div>
                <span className={`px-2 py-0.5 text-[8px] border font-bold ${
                  telemetry.relay2 ? "bg-red-900/30 border-cyber-red text-cyber-red animate-pulse" : "bg-black/40 border-slate-800 text-slate-500"
                }`}>
                  {telemetry.relay2 ? "CLOSED" : "NORMAL"}
                </span>
              </div>
            </div>
          </div>

          {/* Section: Gemini Powered Core Assessor */}
          <AIAssessor
            report={activeGeminiReport}
            gasValue={telemetry.gasValue}
            onRunScan={runGeminiAnalysis}
          />

          {/* Section: Copyable Hardware Sketch for real automation */}
          <DeviceTemplate appUrl={appUrl} />
        </div>
      </main>

      {/* Cyber footer info */}
      <footer className="border-t border-cyan-900/50 py-5 px-6 text-center select-none shrink-0 relative bg-cyber-bg/90 mt-auto z-20">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex gap-6 items-center">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyber-cyan animate-pulse"></span>
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">FASTAPI_ENGINE: RUNNING</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyber-cyan"></span>
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">IO_GATEWAY_3000: STANDBY</span>
            </div>
          </div>
          <p className="text-[9px] text-slate-500 uppercase tracking-[0.2em] font-mono select-all">
            DETECTIVA // PROPRIETARY FIRMWARE V7 // ENCRYPTED_CHANNEL_AES256
          </p>
        </div>
      </footer>

      {/* Decorative corner indicator */}
      <div className="absolute bottom-0 right-0 p-2 opacity-10 pointer-events-none z-0">
        <div className="w-32 h-32 border-r-2 border-b-2 border-cyber-cyan"></div>
      </div>
    </div>
  );
}
