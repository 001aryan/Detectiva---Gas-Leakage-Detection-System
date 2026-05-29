/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { LogEntry } from "../types";

interface TerminalPanelProps {
  logs: LogEntry[];
  onClear: () => void;
  onRefreshMesh: () => void;
  onPostOverride: (gasValue: number) => void;
  isSimulatorActive: boolean;
  onToggleSimulator: () => void;
}

export default function TerminalPanel({
  logs,
  onClear,
  onRefreshMesh,
  onPostOverride,
  isSimulatorActive,
  onToggleSimulator,
}: TerminalPanelProps) {
  const [terminalInput, setTerminalInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new logs arrive
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!terminalInput.trim()) return;

    const cmd = terminalInput.trim().toLowerCase();
    setCommandHistory((prev) => [...prev, `operator@detectiva:~$ ${terminalInput}`]);
    
    // Command parser
    if (cmd === "clear") {
      onClear();
      setCommandHistory([]);
    } else if (cmd === "help") {
      setCommandHistory((prev) => [
        ...prev,
        "AVAILABLE TACTICAL DIRECTIVES:",
        "  help         - Display remote action protocols",
        "  clear        - Clear console storage and history",
        "  recalibrate  - Realign gas detection mesh metrics",
        "  leak-900     - Inject heavy simulated Propane concentration (900 ppm)",
        "  leak-450     - Inject warning concentration (450 ppm)",
        "  flush-safe   - Pull environmental values to Safe Level (150 ppm)",
        "  toggle-sim   - Engage/disengage virtual source feeds",
        "  status       - Inspect mainframe nodes and telemetry uptime",
      ]);
    } else if (cmd === "recalibrate") {
      onRefreshMesh();
      setCommandHistory((prev) => [...prev, ">> CALIBRATION SEQUENCE STARTED...", ">> OK. MQ-2 zero-point baseline set."]);
    } else if (cmd === "leak-900") {
      onPostOverride(900);
      setCommandHistory((prev) => [...prev, ">> WARNING: Simulated leakage of 900 ppm injected into containment room."]);
    } else if (cmd === "leak-450") {
      onPostOverride(450);
      setCommandHistory((prev) => [...prev, ">> ALERT: Simulated rising hazard of 450 ppm injected."]);
    } else if (cmd.startsWith("gas ")) {
      const parts = cmd.split(" ");
      const val = parseInt(parts[1]);
      if (!isNaN(val)) {
        onPostOverride(val);
        setCommandHistory((prev) => [...prev, `>> Injected manual concentration overrides = ${val} ppm.`]);
      } else {
        setCommandHistory((prev) => [...prev, ">> ERROR: Invalid numeric parameter."]);
      }
    } else if (cmd === "flush-safe") {
      onPostOverride(150);
      setCommandHistory((prev) => [...prev, ">> FLUSH ACTION INITIATED. Restoring ambient conditions (150 ppm)..."]);
    } else if (cmd === "toggle-sim") {
      onToggleSimulator();
      setCommandHistory((prev) => [
        ...prev,
        `>> SIMULATOR STATE MODIFIED. Now: ${!isSimulatorActive ? "ACTIVE" : "OFFLINE"}`,
      ]);
    } else if (cmd === "status") {
      setCommandHistory((prev) => [
        ...prev,
        `MAINBOARD STATUS:`,
        `  SYSTEM POST     : ONLINE (200)`,
        `  I/O PORT        : UART/TCP 3000`,
        `  SIMULATION CLK  : ${isSimulatorActive ? "ENGAGED" : "LISTENING_IOT"}`,
        `  MQ-2 GAS MESH   : OPERATIONAL [1024-step analog scale]`,
        `  DUAL RELAYS     : HARDWARE ARDUINO SHIELDS INTEGRATED`,
      ]);
    } else {
      setCommandHistory((prev) => [
        ...prev,
        `bash: command not found: ${cmd}. Type 'help' for tactical directives.`,
      ]);
    }

    setTerminalInput("");
  };

  const executeQuickDirective = (cmd: string) => {
    setTerminalInput(cmd);
    setTimeout(() => {
      // Execute command bypassing input element
      setTerminalInput("");
      setCommandHistory((prev) => [...prev, `operator@detectiva:~$ ${cmd}`]);
      
      if (cmd === "recalibrate") {
        onRefreshMesh();
        setCommandHistory((prev) => [...prev, ">> RE-CALIBRATING MQ-2 VOLTAGE REFERENCE...", ">> OK. Baseline drift stabilized."]);
      } else if (cmd === "leak-900") {
        onPostOverride(900);
        setCommandHistory((prev) => [...prev, ">> EMERGENCY ALERT GENERATED: Injected simulated heavy fume cloud (900 ppm)."]);
      } else if (cmd === "flush-safe") {
        onPostOverride(150);
        setCommandHistory((prev) => [...prev, ">> CLEANSING SHIELD DYNAMICS... Gaseous particles flushed. Set to 150ppm."]);
      } else if (cmd === "toggle-sim") {
        onToggleSimulator();
        setCommandHistory((prev) => [...prev, `>> Simulator altered. Active state: ${!isSimulatorActive}`]);
      } else if (cmd === "status") {
        setCommandHistory((prev) => [
          ...prev,
          `DETECTIVA SYSTEM DIAGNOSTICS:`,
          `  VIRTUAL LINK : OK`,
          `  GATEWAY ADDR : http://0.0.0.0:3000`,
          `  I/O SENSORS  : MQ-2 Gas Volatile Organic Smoker`,
          `  CONTROLS     : Relay 1 (Shield), Relay 2 (Klaxon)`,
        ]);
      }
    }, 50);
  };

  return (
    <div className="cyber-panel overflow-hidden flex flex-col h-[280px] font-mono text-xs select-text shadow-inner shadow-black relative bg-black/40">
      <div className="flex justify-between items-center bg-cyan-950/10 border-b border-cyan-900/30 px-3 py-1.5 text-slate-400 select-none">
        <span className="text-[10px] uppercase font-bold tracking-wider text-cyber-cyan font-display">
          ☣️ TACTICAL ARDUINO SHELL // REAL-TIME NETWORK GATEWAY
        </span>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyber-cyan animate-pulse" />
          <span className="text-[9px] text-slate-500 uppercase font-bold">LOG: LISTEN</span>
        </div>
      </div>

      {/* Terminal Viewports */}
      <div
        ref={containerRef}
        className="flex-1 p-3 overflow-y-auto space-y-1.5 text-slate-300 leading-relaxed scrollbar-thin scrollbar-thumb-cyan-950 scrollbar-track-transparent bg-black/20"
      >
        <span className="text-slate-600 block border-b border-cyan-900/20 pb-1 mb-2 text-[9px] font-bold tracking-wider">
          INITIALIZING HANDSHAKE COUPLERS... Log history synchronized with server buffer.
        </span>

        {/* Command executions */}
        {commandHistory.map((h, i) => (
          <div key={`hist-${i}`} className="text-cyber-cyan whitespace-pre-wrap">
            {h}
          </div>
        ))}

        {/* Live Websocket logs */}
        {logs.map((log, index) => {
          let typeColor = "text-cyber-cyan";
          let prefix = "⚙️";

          if (log.type === "warning") {
            typeColor = "text-cyber-amber font-medium";
            prefix = "⚠️ WARNING:";
          } else if (log.type === "error") {
            typeColor = "text-cyber-red font-bold animate-pulse";
            prefix = "🚨 CRITICAL:";
          } else if (log.type === "success") {
            typeColor = "text-emerald-400 font-semibold";
            prefix = "✅ SUCCESS:";
          } else if (log.type === "incoming") {
            typeColor = "text-blue-400";
            prefix = "📡 IoT_RX:";
          }

          return (
            <div key={`${log.id}-${index}`} className="text-xs break-all leading-normal flex items-start gap-1.5 font-mono">
              <span className="text-slate-600 text-[10px] shrink-0 select-none">
                [{log.timestamp}]
              </span>
              <span className={`${typeColor}`}>
                {prefix} {log.message}
              </span>
            </div>
          );
        })}
      </div>

      {/* Quick Action Panels */}
      <div className="bg-cyan-950/20 border-t border-cyan-900/20 p-2 flex flex-wrap gap-2 text-[9px] select-none shrink-0 font-bold">
        <span className="text-slate-500 self-center mr-1">QUICK ACTIONS:</span>
        <button
          onClick={() => executeQuickDirective("status")}
          className="px-2 py-0.5 bg-cyan-950/20 border border-cyan-900/40 hover:bg-cyber-cyan hover:text-black text-cyber-cyan transition duration-200 cursor-pointer"
        >
          SYSINFO
        </button>
        <button
          onClick={() => executeQuickDirective("recalibrate")}
          className="px-2 py-0.5 bg-cyan-950/20 border border-cyan-900/40 hover:bg-emerald-500/30 hover:border-emerald-400 text-emerald-400 transition duration-200 cursor-pointer"
        >
          RE-CALIBRATE
        </button>
        <button
          onClick={() => executeQuickDirective("leak-900")}
          className="px-2 py-0.5 bg-red-950/20 border border-cyber-red/40 hover:bg-cyber-red hover:text-black text-cyber-red font-semibold transition duration-200 cursor-pointer"
        >
          SPIKE LEAK (900ppm)
        </button>
        <button
          onClick={() => executeQuickDirective("flush-safe")}
          className="px-2 py-0.5 bg-cyan-950/20 border border-cyan-900/40 hover:bg-cyber-cyan hover:text-black text-cyber-cyan transition duration-200 cursor-pointer"
        >
          FLUSH AIR
        </button>
        <button
          onClick={() => {
            onClear();
            setCommandHistory([]);
          }}
          className="px-2 py-0.5 bg-slate-900/80 border border-slate-800 hover:bg-slate-700 hover:text-white text-slate-400 transition ml-auto cursor-pointer"
        >
          CLEAR
        </button>
      </div>

      {/* Terminal Input Bar */}
      <form
        onSubmit={handleCommandSubmit}
        className="flex items-center bg-slate-950 border-t border-cyan-900/20 px-3 shrink-0 py-1"
      >
        <span className="text-cyber-cyan mr-2 select-none font-bold">operator@detectiva:~$</span>
        <input
          type="text"
          value={terminalInput}
          onChange={(e) => setTerminalInput(e.target.value)}
          placeholder="Enter command (type 'help' for tactical directives)..."
          className="bg-transparent text-slate-100 outline-none flex-1 py-1 font-mono text-xs placeholder:text-slate-800 focus:placeholder:text-slate-700"
        />
        <button type="submit" className="hidden">Submit</button>
      </form>
    </div>
  );
}
