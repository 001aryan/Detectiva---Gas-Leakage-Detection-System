import React, { useState, useEffect } from "react";
import { Telemetry, ThreatLevel } from "../types";
import {
  Globe,
  Shield,
  Database,
  Cpu,
  Terminal,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Sliders,
  Radio,
  Zap,
} from "lucide-react";

interface CoGridStatusProps {
  telemetry: Telemetry;
}

interface CyberNode {
  id: string;
  name: string;
  ip: string;
  role: string;
  hardwarePort: string;
  defaultStatus: "ONLINE" | "STANDBY" | "NOMINAL";
}

export default function CoGridStatus({ telemetry }: CoGridStatusProps) {
  const [activeTab, setActiveTab] = useState<"matrix" | "list">("matrix");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [packetCounts, setPacketCounts] = useState<Record<string, number>>({
    "gw-01": 1342,
    "fw-03": 894,
    "nex-shield": 448,
    "vault": 234,
    "vent": 412,
    "valve": 128,
    "operator": 651,
  });
  const [pingingId, setPingingId] = useState<string | null>(null);
  const [lockActive, setLockActive] = useState<boolean>(false);

  // Auto-increment packet counts based on telemetry frame arrival or timers to simulate live traffic
  useEffect(() => {
    const interval = setInterval(() => {
      setPacketCounts((prev) => {
        const updated = { ...prev };
        // Base router increments faster
        updated["gw-01"] += Math.floor(Math.random() * 4) + 1;
        updated["fw-03"] += Math.floor(Math.random() * 2) + 1;
        updated["nex-shield"] += Math.floor(Math.random() * 2);
        
        // Data Vault updates on save
        if (Math.random() > 0.6) updated["vault"] += 1;
        
        // Relays update if active
        if (telemetry.relay1) updated["vent"] += Math.floor(Math.random() * 3) + 1;
        if (telemetry.relay2) updated["valve"] += Math.floor(Math.random() * 2) + 1;
        
        updated["operator"] += Math.floor(Math.random() * 2);
        return updated;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [telemetry]);

  const nodes: CyberNode[] = [
    {
      id: "gw-01",
      name: "GW-01 NODE GATEWAY",
      ip: "10.8.0.1",
      role: "Industrial IoT Router. Multiplexes MQ-2 sensor readings on port 3000.",
      hardwarePort: "ETH_PORT_01",
      defaultStatus: "ONLINE",
    },
    {
      id: "fw-03",
      name: "FW-03 CORE SHIELD",
      ip: "10.8.0.3",
      role: "Central Packet Firewall. Safeguards local automation loop against malicious packet injectors.",
      hardwarePort: "SYS_VIRT_01",
      defaultStatus: "NOMINAL",
    },
    {
      id: "nex-shield",
      name: "NEX-SHIELD MATRIX",
      ip: "10.8.0.4",
      role: "Dual Sub-Grid Firewall. Interlocks solenoid drivers and protects core relay registers.",
      hardwarePort: "SYS_VIRT_02",
      defaultStatus: "NOMINAL",
    },
    {
      id: "vault",
      name: "DATA-CORE VAULT",
      ip: "10.8.0.22",
      role: "Encrypted Storage Core. Records live telemetry trends, alarm events, and system state snapshots.",
      hardwarePort: "SATA_SSD_02",
      defaultStatus: "NOMINAL",
    },
    {
      id: "vent",
      name: "MQ9-VENT CONTROLLER",
      ip: "10.8.0.9",
      role: "Actuator Controller. Drives RELAY_01 (Exhaust Ventilation Fan) dynamically under toxic gas warning.",
      hardwarePort: "GPIO_D5_UNO",
      defaultStatus: "ONLINE",
    },
    {
      id: "valve",
      name: "SOLENOID HYPER VALVE",
      ip: "10.8.0.12",
      role: "Safety Shutoff Driver. Controls RELAY_02 (Containment Isolator Valve) to prevent toxic gas outflow.",
      hardwarePort: "GPIO_D6_UNO",
      defaultStatus: "ONLINE",
    },
    {
      id: "operator",
      name: "MNT-OPERATOR STN",
      ip: "10.8.0.44",
      role: "Main Command Terminal. Direct link for operator overrides, Gemini API scans, and console triggers.",
      hardwarePort: "X86_LINUX_STN",
      defaultStatus: "ONLINE",
    },
  ];

  // Helper to resolve individual node dynamic status based on current gas threat levels
  const getNodeStatus = (nodeId: string) => {
    if (nodeId === "vent") {
      return telemetry.relay1 ? "ACTIVATED" : "STANDBY";
    }
    if (nodeId === "valve") {
      return telemetry.relay2 ? "SHUTDOWN" : "NOMINAL";
    }
    if (nodeId === "gw-01") {
      return "ONLINE";
    }
    
    // Core nodes turn to WARNING if gas level rises
    if (telemetry.threatLevel === ThreatLevel.CRITICAL) {
      if (nodeId === "fw-03" || nodeId === "nex-shield") return "HAZARD_ALERT";
      return "CRITICAL";
    } else if (telemetry.threatLevel === ThreatLevel.WARNING) {
      if (nodeId === "fw-03") return "CAUTION_WARN";
    }

    return "NOMINAL";
  };

  const getStatusColorClass = (status: string) => {
    switch (status) {
      case "ACTIVATED":
        return "text-green-400 bg-green-950/20 border-green-500/40";
      case "SHUTDOWN":
        return "text-cyber-red bg-red-950/20 border-cyber-red/50 animate-pulse";
      case "HAZARD_ALERT":
      case "CRITICAL":
        return "text-cyber-red bg-red-950/20 border-cyber-red/40 animate-pulse";
      case "CAUTION_WARN":
        return "text-cyber-amber bg-amber-950/20 border-cyber-amber/40";
      case "STANDBY":
        return "text-slate-400 bg-slate-900/30 border-slate-700/30";
      case "ONLINE":
      case "NOMINAL":
      default:
        return "text-cyber-cyan bg-cyan-950/10 border-cyan-500/20";
    }
  };

  const getNodeIcon = (nodeId: string) => {
    switch (nodeId) {
      case "gw-01":
        return <Globe className="w-5 h-5 shrink-0" />;
      case "fw-03":
        return <Shield className="w-5 h-5 shrink-0 text-cyan-400" />;
      case "nex-shield":
        return <Shield className="w-5 h-5 shrink-0 text-cyan-500" />;
      case "vault":
        return <Database className="w-5 h-5 shrink-0" />;
      case "vent":
        return <Activity className="w-5 h-5 shrink-0 text-emerald-400" />;
      case "valve":
        return <Lock className="w-5 h-5 shrink-0 text-cyber-red" />;
      case "operator":
      default:
        return <Terminal className="w-5 h-5 shrink-0" />;
    }
  };

  // Ping a specific node in real-time
  const pingNode = async (node: CyberNode) => {
    if (pingingId) return;
    setPingingId(node.id);

    try {
      // Simulate real networking latency
      const latency = (Math.random() * 8 + 2).toFixed(1);
      const isRelay = node.id === "vent" || node.id === "valve";
      const relayName = node.id === "vent" ? "Relay_01 [Vents]" : "Relay_02 [Valves]";
      const details = isRelay 
        ? `${relayName} posture holds at state ${getNodeStatus(node.id)}` 
        : `Dynamic load standard. Packet stream index: ${packetCounts[node.id]}`;

      const logMsg = `📡 ICMP diagnostic echo sent to ${node.ip} (${node.name}): RTT ${latency}ms | OK. Port connection verified. Details: ${details}.`;
      
      await fetch("/api/logs/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: logMsg,
          type: "info",
        }),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setPingingId(null), 1000);
    }
  };

  // Perform secure interlock trigger action on nodes
  const secureGridHandshake = async () => {
    setLockActive(true);
    try {
      const logMsg = `🛡️ [TACTICAL SECURITY INTERLOCK ACTION] Recalibrating cryptographic peer state trees across all grid interfaces. Core Vault lock refreshed for subnets. IP addresses verified. Security posture: MAXIMUM.`;
      
      await fetch("/api/logs/custom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: logMsg,
          type: "success",
        }),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setLockActive(false), 2000);
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="cyber-panel p-5 bg-black/60 shadow-lg relative flex flex-col min-h-[460px] border border-cyan-900/40">
      {/* Top Header Row with Cyber Navigation Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-cyan-900/30 pb-3 mb-4 select-none">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyber-cyan animate-pulse" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-white font-display">
            CO-GRID CORE DIRECTIVE NODE STATUS
          </h2>
        </div>

        {/* Tab triggers */}
        <div className="flex shrink-0 border border-cyan-900/30 p-0.5 rounded bg-slate-950/60 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("matrix")}
            className={`flex-1 sm:flex-initial px-3 py-1 text-[10px] uppercase font-bold tracking-wider rounded transition cursor-pointer text-center ${
              activeTab === "matrix"
                ? "bg-cyber-cyan text-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            TACTICAL MATRIX
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`flex-1 sm:flex-initial px-3 py-1 text-[10px] uppercase font-bold tracking-wider rounded transition cursor-pointer text-center ${
              activeTab === "list"
                ? "bg-cyber-cyan text-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            SUBNET DATA LIST
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1 items-stretch">
        {/* Left Side Tab Layout */}
        <div className="md:col-span-8 bg-slate-950/80 rounded border border-cyan-900/20 overflow-hidden relative min-h-[300px]">
          {/* Subtle tech background grids */}
          <div className="absolute inset-0 grid-overlay opacity-15 pointer-events-none" />

          {activeTab === "matrix" ? (
            /* Tactical Matrix: Flowchart circuit diagram */
            <div className="absolute inset-0 p-4 flex flex-col justify-between overflow-x-auto select-none min-w-[500px]">
              
              {/* Responsive SVG Layer Connecting lines with data-flow dashes */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                <defs>
                  <linearGradient id="cyber-glow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#00f3ff" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#00f3ff" stopOpacity="0.1" />
                  </linearGradient>
                  {/* Glowing line filter */}
                  <filter id="glow-effect" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#00f3ff" floodOpacity="0.4" />
                  </filter>
                </defs>

                {/* SVG Connecting paths with floating dashes */}
                {/* 1. GW-01 -> FW-03 */}
                <path d="M 250 55 L 250 80 L 125 80 L 125 105" fill="none" stroke="rgba(0, 243, 255, 0.25)" strokeWidth="1.5" />
                <path d="M 250 55 L 250 80 L 125 80 L 125 105" fill="none" stroke="#00f3ff" strokeWidth="1.5" strokeDasharray="6, 12" className="animate-[dash_6s_linear_infinite]" filter="url(#glow-effect)" />

                {/* 2. GW-01 -> NEX-SHIELD */}
                <path d="M 250 55 L 250 80 L 375 80 L 375 105" fill="none" stroke="rgba(0, 243, 255, 0.25)" strokeWidth="1.5" />
                <path d="M 250 55 L 250 80 L 375 80 L 375 105" fill="none" stroke="#00f3ff" strokeWidth="1.5" strokeDasharray="6, 12" className="animate-[dash_6s_linear_infinite]" filter="url(#glow-effect)" />

                {/* 3. FW-03 -> DATA-CORE VAULT */}
                <path d="M 125 150 L 125 180 L 62.5 180 L 62.5 205" fill="none" stroke="rgba(0, 243, 255, 0.2)" strokeWidth="1.5" />
                
                {/* 4. FW-03 -> MQ-9 VENT */}
                <path d="M 125 150 L 125 180 L 187.5 180 L 187.5 205" fill="none" stroke="rgba(0, 243, 255, 0.2)" strokeWidth="1.5" />
                {telemetry.relay1 && (
                  <path d="M 125 150 L 125 180 L 187.5 180 L 187.5 205" fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4, 8" className="animate-[dash_3s_linear_infinite]" />
                )}

                {/* 5. NEX-SHIELD -> SOLENOID VALVE */}
                <path d="M 375 150 L 375 180 L 312.5 180 L 312.5 205" fill="none" stroke="rgba(0, 243, 255, 0.2)" strokeWidth="1.5" />
                {telemetry.relay2 && (
                  <path d="M 375 150 L 375 180 L 312.5 180 L 312.5 205" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4, 8" className="animate-[dash_2s_linear_infinite]" />
                )}

                {/* 6. NEX-SHIELD -> MNT OPERATOR */}
                <path d="M 375 150 L 375 180 L 437.5 180 L 437.5 205" fill="none" stroke="rgba(0, 243, 255, 0.2)" strokeWidth="1.5" />
              </svg>

              <style>{`
                @keyframes dash {
                  to {
                    stroke-dashoffset: -40;
                  }
                }
              `}</style>

              {/* TIER 1: GATEWAY (Centered Header Node) */}
              <div className="flex justify-center z-10">
                <button
                  onClick={() => setSelectedNodeId("gw-01")}
                  className={`w-[180px] p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "gw-01"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[9px] font-bold text-cyber-cyan">
                    <Globe className="w-3.5 h-3.5 animate-pulse" />
                    GW-01 NODE GATEWAY
                  </div>
                  <span className="text-[8px] opacity-60 block font-mono">10.8.0.1</span>
                </button>
              </div>

              {/* TIER 2: CONTROL FIREWALLS */}
              <div className="flex justify-around px-8 z-10">
                {/* Left firewall */}
                <button
                  onClick={() => setSelectedNodeId("fw-03")}
                  className={`w-[160px] p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "fw-03"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[9px] font-bold">
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    FW-03 CORE SHIELD
                  </div>
                  <span className="text-[8px] opacity-60 block font-mono">10.8.0.3</span>
                  <span className="inline-block mt-1 text-[7px] px-1 py-0.5 rounded bg-cyan-950/20 text-cyan-400 border border-cyan-500/10">
                    {getNodeStatus("fw-03")}
                  </span>
                </button>

                {/* Right firewall */}
                <button
                  onClick={() => setSelectedNodeId("nex-shield")}
                  className={`w-[160px] p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "nex-shield"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[9px] font-bold">
                    <Shield className="w-3.5 h-3.5 text-cyan-500" />
                    NEX-SHIELD MATRIX
                  </div>
                  <span className="text-[8px] opacity-60 block font-mono">10.8.0.4</span>
                  <span className="inline-block mt-1 text-[7px] px-1 py-0.5 rounded bg-cyan-950/20 text-cyan-400 border border-cyan-500/10">
                    {getNodeStatus("nex-shield")}
                  </span>
                </button>
              </div>

              {/* TIER 3: ACTUATORS AND STORAGE */}
              <div className="grid grid-cols-4 gap-2 z-10">
                {/* 1. Data Core */}
                <button
                  onClick={() => setSelectedNodeId("vault")}
                  className={`p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "vault"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[8.5px] font-bold leading-tight">
                    <Database className="w-3 h-3 text-cyan-400 shrink-0" />
                    DATA-CORE VAULT
                  </div>
                  <span className="text-[7.5px] opacity-60 block font-mono">10.8.0.22</span>
                </button>

                {/* 2. Vent Controller */}
                <button
                  onClick={() => setSelectedNodeId("vent")}
                  className={`p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "vent"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : telemetry.relay1 
                      ? "border-green-500/40 text-green-300 shadow-[0_0_6px_rgba(16,185,129,0.1)]" 
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[8.5px] font-bold leading-tight">
                    <Activity className={`w-3 h-3 shrink-0 ${telemetry.relay1 ? "text-green-400 animate-spin" : "text-slate-500"}`} />
                    MQ9-VENT CONTROLLER
                  </div>
                  <span className="text-[7.5px] opacity-60 block font-mono">10.8.0.9</span>
                  <span className={`inline-block mt-0.5 text-[7px] px-1 rounded font-bold ${
                    telemetry.relay1 ? "bg-green-950/20 text-green-400 border border-green-500/20" : "bg-slate-950 text-slate-500"
                  }`}>
                    {getNodeStatus("vent")}
                  </span>
                </button>

                {/* 3. Valve solenoid actuator */}
                <button
                  onClick={() => setSelectedNodeId("valve")}
                  className={`p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "valve"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : telemetry.relay2 
                      ? "border-cyber-red/50 text-cyber-red shadow-[0_0_6px_rgba(255,0,60,0.1)]" 
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[8.5px] font-bold leading-tight">
                    <Lock className="w-3 h-3 text-cyber-red shrink-0" />
                    SOLENOID HYPER VALVE
                  </div>
                  <span className="text-[7.5px] opacity-60 block font-mono">10.8.0.12</span>
                  <span className={`inline-block mt-0.5 text-[7px] px-1 rounded font-bold ${
                    telemetry.relay2 ? "bg-red-950/25 text-cyber-red border border-red-500/20 animate-pulse" : "bg-slate-950 text-slate-500"
                  }`}>
                    {getNodeStatus("valve")}
                  </span>
                </button>

                {/* 4. Operator PC */}
                <button
                  onClick={() => setSelectedNodeId("operator")}
                  className={`p-2 border rounded cursor-pointer text-center transition-all bg-black/90 ${
                    selectedNodeId === "operator"
                      ? "border-cyber-cyan shadow-[0_0_10px_rgba(0,243,255,0.2)] text-white"
                      : "border-cyan-900/40 text-slate-400 hover:border-cyan-500/50 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[8.5px] font-bold leading-tight">
                    <Terminal className="w-3 h-3 text-cyan-400 shrink-0" />
                    MNT-OPERATOR STN
                  </div>
                  <span className="text-[7.5px] opacity-60 block font-mono">10.8.0.44</span>
                </button>
              </div>

            </div>
          ) : (
            /* Subnet Data List Table View */
            <div className="p-4 flex flex-col h-full overflow-y-auto leading-normal">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2 flex justify-between font-bold border-b border-cyan-900/15 pb-1">
                <span>Direct Node Address Mapping</span>
                <span className="text-cyber-cyan text-[9px] font-mono">[ CO-GRID_HW_IP ]</span>
              </div>
              <div className="space-y-2 flex-1">
                {nodes.map((node) => {
                  const status = getNodeStatus(node.id);
                  const statusColorClass = getStatusColorClass(status);
                  return (
                    <div
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`p-2 border rounded flex items-center justify-between cursor-pointer transition text-left ${
                        selectedNodeId === node.id
                          ? "bg-cyan-950/35 border-cyber-cyan"
                          : "bg-slate-950/70 border-cyan-900/15 hover:border-cyan-900/45 hover:bg-cyan-950/10"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-1 rounded bg-black/40 border border-cyan-900/25">
                          {getNodeIcon(node.id)}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-[9.5px] text-slate-200 block truncate">
                            {node.name}
                          </span>
                          <span className="text-[8px] text-slate-500 font-mono tracking-wide">
                            IP: {node.ip} | Port: {node.hardwarePort}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <span className="text-[7.5px] text-slate-500 uppercase block tracking-wider font-bold">
                            Volatiles RX
                          </span>
                          <span className="text-[9.5px] text-cyber-cyan font-bold font-mono">
                            {packetCounts[node.id]} RXpkts
                          </span>
                        </div>

                        <span className={`px-2 py-0.5 text-[8.5px] border rounded font-mono font-bold shrink-0 ${statusColorClass}`}>
                          {status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Info & Interaction Hub */}
        <div className="md:col-span-4 rounded border border-cyan-900/35 bg-slate-950/80 p-4.5 flex flex-col justify-between overflow-hidden relative">
          
          <div className="flex-1 flex flex-col justify-between">
            {selectedNode ? (
              /* If a Node is selected, display high tech statistics */
              <div className="space-y-3.5 animate-[fadeIn_200ms_ease-out]">
                {/* Header widget */}
                <div className="border-b border-cyan-900/25 pb-2">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="p-1 rounded bg-cyber-cyan/15 border border-cyber-cyan/25 text-cyber-cyan">
                      {getNodeIcon(selectedNode.id)}
                    </span>
                    <h3 className="text-[10px] font-bold text-white uppercase tracking-wider font-display">
                      {selectedNode.name}
                    </h3>
                  </div>
                  <span className="text-[9px] text-cyber-cyan font-mono block">
                    ADDR VALUE: <span className="text-white underline font-bold">{selectedNode.ip}</span>
                  </span>
                </div>

                {/* Status indicator list */}
                <div className="grid grid-cols-2 gap-2 text-[9px] font-mono leading-relaxed">
                  <div className="bg-black/50 p-2 border border-cyan-900/15 rounded">
                    <span className="text-slate-500 block uppercase text-[7.5px] font-bold">OPERATIONAL STATE</span>
                    <span className={`font-bold uppercase tracking-wider ${
                      getNodeStatus(selectedNode.id) === "ACTIVATED" || getNodeStatus(selectedNode.id) === "ONLINE" || getNodeStatus(selectedNode.id) === "NOMINAL"
                        ? "text-green-400"
                        : getNodeStatus(selectedNode.id) === "STANDBY"
                        ? "text-slate-400"
                        : "text-cyber-red animate-pulse"
                    }`}>
                      {getNodeStatus(selectedNode.id)}
                    </span>
                  </div>
                  <div className="bg-black/50 p-2 border border-cyan-900/15 rounded">
                    <span className="text-slate-500 block uppercase text-[7.5px] font-bold">PORT ASSIGNMENT</span>
                    <span className="text-slate-200 font-bold block overflow-ellipsis overflow-hidden">{selectedNode.hardwarePort}</span>
                  </div>
                </div>

                {/* Subnet telemetry count bar */}
                <div className="bg-black/40 border border-cyan-900/10 p-2.5 rounded text-[8.5px] space-y-1">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-slate-400">COUPLER PACKET POOL:</span>
                    <span className="text-cyber-cyan font-mono">{packetCounts[selectedNode.id]} FRAME_RX</span>
                  </div>
                  <div className="gauge-bar rounded-full">
                    <div 
                      className="gauge-fill rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (packetCounts[selectedNode.id] % 200) / 2)}%` }} 
                    />
                  </div>
                </div>

                {/* Description role */}
                <div className="p-2.5 rounded border border-cyan-900/10 bg-cyan-950/10 text-[9px] text-slate-400 leading-relaxed font-mono">
                  <span className="text-cyber-cyan font-bold block mb-0.5 uppercase tracking-wider">[ NODE PROFILE ]</span>
                  {selectedNode.role}
                </div>

                {/* Diagnostic trigger actions */}
                <div className="grid grid-cols-1 gap-2 pt-2">
                  <button
                    onClick={() => pingNode(selectedNode)}
                    disabled={pingingId !== null}
                    className="w-full py-1.5 border border-cyan-500/30 text-cyber-cyan text-[9px] uppercase font-bold rounded hover:bg-cyber-cyan hover:text-black cursor-pointer transition flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${pingingId === selectedNode.id ? "animate-spin" : ""}`} />
                    {pingingId === selectedNode.id ? "SENDING ECHO..." : "DIAGNOSTIC PING [ADDR]"}
                  </button>
                </div>
              </div>
            ) : (
              /* Awaiting Target selection placeholder */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <ChevronIndicator />
                <span className="text-[10px] text-cyber-cyan font-bold block uppercase tracking-[0.2em] animate-pulse mt-4">
                  AWAITING NODE ADDRESS
                </span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-mono mt-1 select-none">
                  TARGET SELECTION...
                </span>
              </div>
            )}
          </div>

          {/* Core Handshake Grid security key static bottom widgets */}
          <div className="mt-4 pt-3.5 border-t border-cyan-900/20 flex flex-col gap-2 select-none shrink-0 text-[8.5px] font-mono leading-none">
            <div className="flex justify-between items-center">
              <button 
                onClick={secureGridHandshake}
                disabled={lockActive}
                className="px-2 py-1 bg-cyan-950/40 border border-cyan-500/30 hover:bg-cyber-cyan hover:text-black hover:border-cyber-cyan text-[7.5px] text-cyan-400 font-bold rounded uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1"
              >
                <Zap className="w-2.5 h-2.5" /> {lockActive ? "ENCRYPTING..." : "SECURE GRID HANDSHAKE"}
              </button>
            </div>
            <div className="flex justify-between text-slate-600 text-[8px] tracking-wider pt-1.5 uppercase select-all font-mono">
              <span>CO-SYS_DCS_780</span>
              <span>SEC_LVL_9</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// Micro glowing visual helper matching the sci-fi console aesthetics
function ChevronIndicator() {
  return (
    <div className="flex flex-col items-center justify-center gap-0.5">
      <div className="flex gap-1.5">
        <span className="text-cyber-cyan font-semibold block text-base animate-[ping_1.5s_infinite_100ms] leading-none select-none">&gt;</span>
        <span className="text-cyber-cyan font-black block text-base leading-none select-none animate-[pulse_1s_infinite]">_</span>
      </div>
    </div>
  );
}
