/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { Telemetry, ThreatLevel, LogEntry, GeminiMitigationReport } from "./src/types";

dotenv.config();

const PORT = 3000;
const app = express();
app.use(express.json());

// Initialize Google GenAI
const aiApiKey = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({
  apiKey: aiApiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// App State
let telemetryHistory: Telemetry[] = [];
let systemLogs: LogEntry[] = [];
let isSimulatorActive = true;
let simulatorIntervalId: NodeJS.Timeout | null = null;
let lastReportTimestamp = Date.now();
let activeGeminiReport: GeminiMitigationReport | null = null;

// Helper to push logs
function addLog(message: string, type: "info" | "warning" | "error" | "success" | "incoming" = "info") {
  const timestamp = new Date().toLocaleTimeString();
  const log: LogEntry = {
    id: `${Date.now()}-${Math.random()}`,
    timestamp,
    type,
    message,
  };
  systemLogs.unshift(log);
  if (systemLogs.length > 80) {
    systemLogs.pop();
  }
  // Broadcast log to all WS clients
  broadcastToAll({ event: "log", data: log });
}

// Generate base record
function createTelemetryRecord(gasValue: number, relay1: boolean, relay2: boolean, tempInput?: number, humInput?: number): Telemetry {
  const finalGas = Math.max(0, Math.min(1024, gasValue));
  let threatLevel = ThreatLevel.SAFE;
  if (finalGas > 550) {
    threatLevel = ThreatLevel.CRITICAL;
  } else if (finalGas > 300) {
    threatLevel = ThreatLevel.WARNING;
  }

  const temperature = tempInput ?? (24 + Math.sin(Date.now() / 100000) * 4 + Math.random() * 0.5);
  const humidity = humInput ?? (55 + Math.cos(Date.now() / 80000) * 8 + Math.random() * 0.8);

  const telemetry: Telemetry = {
    id: `${Date.now()}`,
    timestamp: Date.now(),
    gasValue: finalGas,
    relay1,
    relay2,
    temperature: parseFloat(temperature.toFixed(2)),
    humidity: parseFloat(humidity.toFixed(2)),
    threatLevel,
  };

  return telemetry;
}

// Push to history
function updateTelemetry(record: Telemetry, source: "simulation" | "iot") {
  telemetryHistory.unshift(record);
  if (telemetryHistory.length > 50) {
    telemetryHistory.pop();
  }
  lastReportTimestamp = Date.now();

  // Log incoming telemetry
  if (source === "iot") {
    addLog(`IoT Frame Rx: Active MQ-2 Reading = ${record.gasValue} ppm | R1: ${record.relay1 ? "ON" : "OFF"} | R2: ${record.relay2 ? "ON" : "OFF"}. STATUS: ${record.threatLevel}`, "incoming");
  }

  // Check state transitions to trigger warnings
  const currentLevel = record.threatLevel;
  const previousLevel = telemetryHistory[1]?.threatLevel || ThreatLevel.SAFE;

  if (currentLevel !== previousLevel) {
    if (currentLevel === ThreatLevel.CRITICAL) {
      addLog(`🚨 HAZARD LEVEL ESCALATED: Toxic gas concentration limit exceeded (${record.gasValue} ppm)! Emergency ventilation activated.`, "error");
    } else if (currentLevel === ThreatLevel.WARNING) {
      addLog(`⚠️ WARNING: Rising gas levels detected (${record.gasValue} ppm). System in heightened alert posture.`, "warning");
    } else if (currentLevel === ThreatLevel.SAFE && previousLevel !== ThreatLevel.SAFE) {
      addLog(`✅ SAFETY RESTORED: Environmental levels stabilized. Gaseous volume below tactical threshold.`, "success");
    }
  }

  broadcastToAll({ event: "telemetry", data: record });
}

// Websocket Clients
const wssClients = new Set<WebSocket>();

function broadcastToAll(payload: any) {
  const serialized = JSON.stringify(payload);
  wssClients.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  });
}

// Seed initial history
function seedInitialData() {
  let gas = 150;
  for (let i = 20; i >= 0; i--) {
    gas += Math.floor(Math.random() * 15) - 7;
    if (gas < 120) gas = 120;
    const timeOffset = Date.now() - i * 3000;
    const record = createTelemetryRecord(gas, false, false, 25.5, 52);
    record.timestamp = timeOffset;
    record.id = `${timeOffset}`;
    telemetryHistory.push(record);
  }
  telemetryHistory.reverse(); // Newest is at index 0 after reverse? Wait, we want telemetryHistory [0] to be newest, so unshift was used above. Unshifted makes telemetryHistory[0] the newest.
  // Let's ensure telemetryHistory is sorted by timestamp descending
  telemetryHistory.sort((a, b) => b.timestamp - a.timestamp);

  addLog("Detectiva System Core Online. Terminal Ready.", "success");
  addLog("IoT Gateway loaded. Port 3000 mapped.", "info");
  addLog("Digital Twin Room telemetry mesh calibrated.", "info");
}
seedInitialData();

// Start Simulation loop
let simTrend = "stable";
let simGasBase = 180;
function runSimulationLoop() {
  if (simulatorIntervalId) clearInterval(simulatorIntervalId);
  simulatorIntervalId = setInterval(() => {
    if (!isSimulatorActive) return;

    // Simulate real behavior and trends
    // Occasionally trigger a leak event or recover to make the dashboard exciting!
    const roll = Math.random();
    if (roll < 0.03) {
      simTrend = simTrend === "leak" ? "recovery" : "leak";
      addLog(`Simulation Vector Altered: Trend is now ${simTrend.toUpperCase()}`, "info");
    } else if (roll < 0.08 && simTrend === "stable") {
      simTrend = Math.random() > 0.5 ? "spike" : "downward";
    }

    if (simTrend === "leak") {
      simGasBase += Math.floor(Math.random() * 45) + 5;
      if (simGasBase > 820) simTrend = "recovery"; // Auto-recovery at severe levels
    } else if (simTrend === "spike") {
      simGasBase += Math.floor(Math.random() * 90) + 10;
      if (simGasBase > 650) simTrend = "recovery";
    } else if (simTrend === "recovery") {
      simGasBase -= Math.floor(Math.random() * 35) + 5;
      if (simGasBase <= 160) {
        simGasBase = 160;
        simTrend = "stable";
      }
    } else if (simTrend === "downward") {
      simGasBase -= Math.floor(Math.random() * 12) + 2;
      if (simGasBase <= 150) {
        simGasBase = 150;
        simTrend = "stable";
      }
    } else {
      // Stable
      simGasBase += Math.floor(Math.random() * 11) - 5;
      if (simGasBase < 140) simGasBase = 140;
      if (simGasBase > 240) simGasBase = 240;
    }

    // Auto trigger simulated relays based on Danger level
    const isCrisis = simGasBase > 550;
    const isWarning = simGasBase > 300;
    const relay1 = isWarning; // Relay 1 turns on exhaust fan at WARNING/CRITICAL
    const relay2 = isCrisis;  // Relay 2 fires auxiliary emergency alarms/valves at CRITICAL

    const record = createTelemetryRecord(simGasBase, relay1, relay2);
    updateTelemetry(record, "simulation");
  }, 3000);
}
runSimulationLoop();

// Create HTTP server
const server = http.createServer(app);

// Create WebSocket server attached to same HTTP port
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (request, socket, head) => {
  const { pathname } = new URL(request.url || "", `http://${request.headers.host}`);
  if (pathname === "/api/ws") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on("connection", (ws) => {
  wssClients.add(ws);
  addLog("Cybernetic mesh remote display connected.", "success");

  // Send initial load content
  ws.send(JSON.stringify({
    event: "init",
    data: {
      telemetry: telemetryHistory[0] || createTelemetryRecord(150, false, false),
      history: telemetryHistory,
      logs: systemLogs,
      isSimulatorActive,
      activeGeminiReport
    }
  }));

  ws.on("close", () => {
    wssClients.delete(ws);
    addLog("Terminal feed console terminated.", "info");
  });
});

// Express API Routes
app.get("/api/state", (req, res) => {
  res.json({
    telemetry: telemetryHistory[0] || createTelemetryRecord(150, false, false),
    history: telemetryHistory,
    logs: systemLogs,
    isSimulatorActive,
    lastReportTimestamp,
    activeGeminiReport
  });
});

// IoT endpoint for physical Hardware
app.post("/api/telemetry", (req, res) => {
  try {
    const { gasValue, relay1, relay2, temperature, humidity } = req.body;

    if (gasValue === undefined) {
      return res.status(400).json({ error: "Missing required 'gasValue' field" });
    }

    // Auto deactivate simulator when real IoT packet comes in
    if (isSimulatorActive) {
      isSimulatorActive = false;
      addLog("📡 Physical Hardware stream detected. Auto-disabling simulator channel.", "success");
      broadcastToAll({ event: "simulator_state", data: false });
    }

    const rec = createTelemetryRecord(
      parseFloat(gasValue),
      relay1 === true || relay1 === 1 || relay1 === "1" || relay1 === "true",
      relay2 === true || relay2 === 1 || relay2 === "1" || relay2 === "true",
      temperature ? parseFloat(temperature) : undefined,
      humidity ? parseFloat(humidity) : undefined
    );

    updateTelemetry(rec, "iot");
    res.json({ success: true, received: rec });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/simulator/toggle", (req, res) => {
  isSimulatorActive = !isSimulatorActive;
  addLog(isSimulatorActive ? "Simulator engaged. Projecting virtual Gas source." : "Simulator disengaged. Awaiting raw hardware telemetry logs.", isSimulatorActive ? "success" : "warning");
  broadcastToAll({ event: "simulator_state", data: isSimulatorActive });
  res.json({ success: true, isSimulatorActive });
});

// Manual telemetry trigger from dashboard knob for interactive prototyping
app.post("/api/telemetry/override", (req, res) => {
  const { gasValue, relay1, relay2, temperature, humidity } = req.body;
  
  // Pause simulator temporary if they adjust values manually, to let them inspect
  if (isSimulatorActive) {
    isSimulatorActive = false;
    addLog("Simulator auto-paused due to manual UI hazard override.", "warning");
    broadcastToAll({ event: "simulator_state", data: false });
  }

  const rec = createTelemetryRecord(
    gasValue !== undefined ? parseInt(gasValue) : 200,
    relay1 === true,
    relay2 === true,
    temperature ? parseFloat(temperature) : undefined,
    humidity ? parseFloat(humidity) : undefined
  );

  updateTelemetry(rec, "simulation");
  res.json({ success: true, telemetry: rec });
});

// Custom system telemetry logging endpoint for interactive panels
app.post("/api/logs/custom", (req, res) => {
  const { message, type } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Missing required 'message' field" });
  }
  addLog(message, type || "info");
  res.json({ success: true });
});

// AI analysis using Gemini: Tactical incident responder
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    if (!aiApiKey) {
      return res.status(403).json({
        error: "GEMINI_API_KEY is not defined in Secrets. Please configure in Settings > Secrets."
      });
    }

    const current = telemetryHistory[0] || createTelemetryRecord(150, false, false);
    const gas = current.gasValue;
    const temp = current.temperature;
    const rel1 = current.relay1;
    const rel2 = current.relay2;
    const threat = current.threatLevel;

    // Build prompt for cyberpunk hazard command advisor
    const systemPrompt = `You are ARIA-9, the Cybersecurity Industrial Tactical Operations Officer inside a high-tech cyberpunk refinery.
Speak in an immersive, highly technical, authoritative, cyber-security sci-fi agent voice (deep cyberpunk terminology).
The operator is viewing a 3D digital twin room of a physical gas leak detector hardware (MQ-2 gas sensor, dual relavs, Arduino Uno).

Based on the live IoT payload metrics, you must provide:
1. Threat Posture Level: SAFE/WARNING/CRITICAL.
2. Gas Analysis: MQ-2 screens LPG, Propane, Hydrogen, Methane, Butane, Carbon Monoxide, and Smoke. Identify highly probable culprit or hazard scenario based on the danger level.
3. Relay Action Status: Explain exactly why Relay 1 (Exhaust Ventilation Fan) or Relay 2 (Safety Klaxon / High-Pressure Shutoff Valve) are engaged/disengaged.
4. Strategic Tactical Mitigation Directives: A list of 3 bulleted direct steps the crew or local machine must immediately perform.

You must respond in a valid clean JSON array or object as requested.
Provide a JSON object conforming exactly to this structure:
{
  "threatLevel": "${threat}",
  "probableSource": "e.g. Propane line micro-fracture / Smoke accumulation",
  "analysis": "Markdown string containing a immersive, professional tactical readout (approx 120 words). Keep it highly detailed with tech jargon.",
  "recommendedActions": [
    "Action step 1 representing immediate physical/tactical response",
    "Action step 2 representing sensor calibration check or room clearance",
    "Action step 3 representing cyber security grid lockdown if necessary"
  ]
}
Do NOT include markdown block markers like \`\`\`json outside of your body. Return raw JSON parsing ready text.`;

    const promptText = `Live IoT Telemetry Scan payload:
- Gas Concentration Value: ${gas}/1024 (MQ-2 ppm analogue index)
- Active Relays: Relay 1 (Exhaust Fan) = ${rel1 ? "ENGAGED" : "OFFLINE"}, Relay 2 (Alarm Buzzer) = ${rel2 ? "ENGAGED" : "OFFLINE"}
- Environmental metrics: Temp = ${temp}°C, Humidity = ${current.humidity}%
Analyze current threat dynamics immediately.`;

    addLog("Initiating high-priority link with ARIA-9 Gemini Combat AI...", "info");

    const geminiResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        temperature: 0.85
      }
    });

    const textResult = geminiResponse.text || "{}";
    const parsed = JSON.parse(textResult.trim());

    activeGeminiReport = {
      id: `${Date.now()}`,
      timestamp: Date.now(),
      threatLevel: threat,
      analysis: parsed.analysis || `Sensor readings steady at ${gas} ppm. Physical relays functioning correctly.`,
      recommendedActions: parsed.recommendedActions || [
        "Monitor digital twin ventilation streams.",
        "Maintain periodic sensor self-test routine.",
        "Secure containment hatches in Zone 3."
      ]
    };

    addLog(`AI Cyber Threat Assessment compiled successfully: Culprit identified as [${parsed.probableSource || "Unknown"}].`, "success");
    broadcastToAll({ event: "gemini_report", data: activeGeminiReport });

    res.json(activeGeminiReport);
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    addLog(`AI Core Link Fault: ${error.message}`, "error");
    res.status(500).json({ error: error.message });
  }
});

// Setup Vite & static serving
async function initializeViteMiddleware() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[DETECTIVA BACKEND URL] http://localhost:${PORT}`);
  });
}

initializeViteMiddleware();
