/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { GeminiMitigationReport, ThreatLevel } from "../types";
import { ShieldCheck, ShieldAlert, Cpu, RefreshCw, Zap, AlertTriangle } from "lucide-react";

interface AIAssessorProps {
  report: GeminiMitigationReport | null;
  gasValue: number;
  onRunScan: () => Promise<void>;
}

export default function AIAssessor({ report, gasValue, onRunScan }: AIAssessorProps) {
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");

  const runScanWorkflow = async () => {
    try {
      setScanning(true);
      
      // Immersive cyberpunk AI messages
      const loadingPhases = [
        "Connecting telemetry couplers directly with ARIA-9 core...",
        "Analyzing MQ-2 organic volatile density patterns...",
        "Checking relay resistance values and warning klaxons...",
        "Querying Gemini 3.5 tactical industrial knowledge base...",
        "Formulating optimal physical hazard containment instructions..."
      ];

      let msgIndex = 0;
      setScanMessage(loadingPhases[0]);

      const intervalId = setInterval(() => {
        msgIndex++;
        if (msgIndex < loadingPhases.length) {
          setScanMessage(loadingPhases[msgIndex]);
        }
      }, 1000);

      await onRunScan();

      clearInterval(intervalId);
    } catch (err) {
      console.error(err);
    } finally {
      setScanning(false);
    }
  };

  // Setup thematic styles
  const currentThreat = report ? report.threatLevel : (gasValue > 550 ? ThreatLevel.CRITICAL : (gasValue > 300 ? ThreatLevel.WARNING : ThreatLevel.SAFE));

  let boxClass = "cyber-panel shadow-[0_0_15px_rgba(0,243,255,0.02)]";
  let badgeColor = "bg-cyber-cyan/15 text-cyber-cyan border-cyber-cyan/30";
  let statusLabel = "NOMINAL // GRID SAFE";

  if (currentThreat === ThreatLevel.CRITICAL) {
    boxClass = "cyber-panel-red shadow-[0_0_15px_rgba(255,0,60,0.06)]";
    badgeColor = "bg-cyber-red/20 text-cyber-red border-cyber-red/40 animate-pulse";
    statusLabel = "CRITICAL COGENT CRISIS FLAGGED";
  } else if (currentThreat === ThreatLevel.WARNING) {
    boxClass = "cyber-panel-amber shadow-[0_0_15px_rgba(255,157,0,0.05)]";
    badgeColor = "bg-cyber-amber/20 text-cyber-amber border-cyber-amber/30";
    statusLabel = "ELEVATED CONCENTRATION THRESHOLD";
  }

  return (
    <div className={`${boxClass} p-5 font-mono flex flex-col h-full backdrop-blur-md relative overflow-hidden transition-all duration-300`}>
      {/* Visual neon grid background detailing */}
      <div className="absolute top-0 right-0 p-3 select-none text-[8px] text-slate-600 tracking-widest leading-none text-right font-bold">
        TACTICAL ADVISORY // NO: 9028-A4<br/>
        NODE_SYS: LINKED
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded bg-slate-950 border border-cyan-900/30">
          <Cpu className={`w-5 h-5 ${scanning ? "animate-spin text-cyber-cyan" : "text-cyber-cyan"}`} id="cpu_icon" />
        </div>
        <div>
          <h3 className="text-xs font-display font-bold tracking-wider text-white">
            ARIA-9 COGNITIVE THREAT RESPONDER
          </h3>
          <p className="text-[9px] text-[#ff9d00] uppercase tracking-widest mt-0.5 font-bold">
            Gemini-Powered Smart Containment Assessor
          </p>
        </div>
      </div>

      {scanning ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-full border-2 border-dashed border-cyber-cyan animate-spin" />
            <Cpu className="w-6 h-6 text-cyber-cyan absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
          </div>
          <div className="text-center max-w-sm">
            <p className="text-xs text-cyber-cyan animate-pulse font-semibold tracking-wider font-mono">
              [ COMPILING AI REPORT ]
            </p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-relaxed mt-2 h-8">
              {scanMessage}
            </p>
          </div>
        </div>
      ) : report ? (
        <div className="flex-1 flex flex-col space-y-4">
          {/* Active threat capsule */}
          <div className="bg-slate-950/85 border border-cyan-900/20 p-3 rounded flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {report.threatLevel === ThreatLevel.CRITICAL ? (
                <ShieldAlert className="w-5 h-5 text-cyber-red animate-bounce" id="alert_icon" />
              ) : report.threatLevel === ThreatLevel.WARNING ? (
                <AlertTriangle className="w-5 h-5 text-cyber-amber" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
              )}
              <div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-display font-bold ${badgeColor}`}>
                  {report.threatLevel}
                </span>
                <span className="text-[9px] text-slate-500 uppercase block mt-1">
                  LAST COMPILED: {new Date(report.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-semibold tracking-widest uppercase block">
                {statusLabel}
              </span>
              <span className="text-[9px] text-slate-600 block">[SECURE ENCLAVE NODE-09]</span>
            </div>
          </div>

          {/* Detailed Diagnosis */}
          <div className="text-xs text-slate-300 leading-relaxed bg-black/60 border border-cyan-900/20 p-4 rounded flex-1 relative overflow-hidden max-h-[160px] overflow-y-auto">
            <div className="text-[10px] text-cyber-cyan uppercase font-bold border-b border-cyan-900/30 pb-1 mb-2 tracking-widest flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyber-cyan" /> AI SITUATION BRIEFING
            </div>
            <div className="text-slate-300 whitespace-pre-wrap leading-relaxed pr-1 text-[11px]">
              {report.analysis}
            </div>
          </div>

          {/* Direct Tactical Directives */}
          <div className="space-y-2 mt-2">
            <h4 className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">
              TACTICAL DIRECTIVES ENGAGED:
            </h4>
            <div className="grid grid-cols-1 gap-2">
              {report.recommendedActions.map((action, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 bg-black/40 border border-cyan-900/15 p-2.5 rounded hover:border-cyber-cyan/35 transition-all duration-200"
                >
                  <span className="w-5 h-5 shrink-0 rounded bg-slate-950 border border-cyan-900/30 text-[10px] font-bold text-cyber-cyan flex items-center justify-center">
                    0{idx + 1}
                  </span>
                  <p className="text-[10px] text-slate-300 leading-normal">{action}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Re-trigger Button */}
          <button
            onClick={runScanWorkflow}
            className="w-full mt-4 py-2 bg-gradient-to-r from-cyan-950 to-blue-950 hover:from-cyan-900 hover:to-blue-900 text-cyber-cyan text-xs font-bold uppercase rounded border border-cyber-cyan/30 hover:border-cyber-cyan/60 shadow-lg flex items-center justify-center gap-2 transition duration-200 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> RE-EVALUATE THREAT DYNAMICS
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between items-center text-center py-6">
          <div className="p-4 rounded-full bg-slate-950 border border-cyan-950 my-auto">
            <Cpu className="w-10 h-10 text-cyan-900/60 hover:text-cyber-cyan hover:scale-105 transition-all duration-300" />
          </div>
          <div className="max-w-xs mt-4 mb-6">
            <h4 className="text-xs text-white uppercase font-bold tracking-wider">
              No Cognitive Threat Assessment Registered
            </h4>
            <p className="text-[10px] text-slate-500 tracking-wide mt-2 leading-relaxed">
              Initiate a high-priority link with ARIA-9 Gemini AI to analyze environmental volatile density and check physical relay containment loops dynamically.
            </p>
          </div>
          <button
            onClick={runScanWorkflow}
            className="w-full py-2.5 bg-cyber-cyan hover:bg-white text-black font-black uppercase rounded text-xs tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,243,255,0.35)] hover:shadow-[0_0_20px_rgba(255,255,255,0.45)] transition duration-200 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-current animate-pulse" /> RUN COGNITIVE ANALYSIS SCAN
          </button>
        </div>
      )}
    </div>
  );
}
