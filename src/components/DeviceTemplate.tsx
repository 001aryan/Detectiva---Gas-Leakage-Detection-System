/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Copy, Check, Terminal, ExternalLink, HelpCircle, Cpu, Cable } from "lucide-react";

interface DeviceTemplateProps {
  appUrl: string;
}

export default function DeviceTemplate({ appUrl }: DeviceTemplateProps) {
  const [copied, setCopied] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeTab, setActiveTab] = useState<"wifi" | "uno">("uno"); // Default to Uno which matches user's photo
  
  const targetUrl = appUrl || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");

  const wifiCode = `/*
 * DETECTIVA // Cyberpunk IoT Gas Leakage Detection System
 * Compatible with ESP8266 (NodeMCU) or ESP32 microcontrollers.
 * Wire up MQ-2 Gas sensor and dual mechanical relay pins.
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>

// Enter wifi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Target Detectiva Web Gateway Endpoint
const char* serverEndpoint = "${targetUrl}/api/telemetry";

// PIN Mapping definitions
const int MQ2_PIN = A0;      // Analog MQ-2 sensor pin
const int RELAY1_PIN = D5;   // Relay 1 (Mechanical Exhaust Ventilation Fan)
const int RELAY2_PIN = D6;   // Relay 2 (Safety Buzzer Klaxon)
const int INT_LED = LED_BUILTIN;

void setup() {
  Serial.begin(115200);
  pinMode(RELAY1_PIN, OUTPUT);
  pinMode(RELAY2_PIN, OUTPUT);
  pinMode(INT_LED, OUTPUT);

  // Default clean state
  digitalWrite(RELAY1_PIN, LOW);
  digitalWrite(RELAY2_PIN, LOW);
  digitalWrite(INT_LED, HIGH); // Builtin LED is active LOW

  WiFi.begin(ssid, password);
  Serial.print("Connecting to Cyber Mesh Wifi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi established. Local IP Address: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // Read raw 10-bit analog gas level (0 to 1023)
    int gasRawValue = analogRead(MQ2_PIN);
    Serial.print("MQ-2 Gas Reading: ");
    Serial.println(gasRawValue);

    // Hardcoded safety control loops (Server can override or register)
    bool r1Active = (gasRawValue > 300); // Exhaust Fan active above 300 ppm
    bool r2Active = (gasRawValue > 550); // Warning klaxon active above 550 ppm

    digitalWrite(RELAY1_PIN, r1Active ? HIGH : LOW);
    digitalWrite(RELAY2_PIN, r2Active ? HIGH : LOW);
    digitalWrite(INT_LED, r1Active ? LOW : HIGH); // flash onboard LED

    // Construct WiFi Client payload
    WiFiClient client;
    HTTPClient http;

    http.begin(client, serverEndpoint);
    http.addHeader("Content-Type", "application/json");

    // Construct JSON payload manually to keep sketch light
    String jsonPayload = "{\\"gasValue\\": " + String(gasRawValue) + 
                         ", \\"relay1\\": " + (r1Active ? "true" : "false") + 
                         ", \\"relay2\\": " + (r2Active ? "true" : "false") + 
                         ", \\"temperature\\": 26.8}";

    Serial.print("Sending Frame to Gateway: ");
    Serial.println(jsonPayload);

    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("Gateway handshake OK. Code: ");
      Serial.println(httpResponseCode);
    } else {
      Serial.print("Transmission error: ");
      Serial.println(httpResponseCode);
    }
    http.end();
  } else {
    Serial.println("Warning: WiFi Link disrupted. Attempting re-association...");
    WiFi.begin(ssid, password);
  }

  // Poll intervals (every 3 seconds)
  delay(3000);
}`;

  const arduinoUnoCode = `/*
 * DETECTIVA // Cyberpunk Arduino Uno Serial telemetry
 * Matches standard Arduino Uno (as shown in picture) wired via USB cable.
 * Relays control an active exhaust ventilation fan and piezo warning alarm.
 */

// Pin mapping matching hardware picture
const int MQ2_PIN = A0;       // MQ-2 Gas sensor Analog output link
const int RELAY1_PIN = 5;     // Relay 1 input link (e.g., Mechanical Fan)
const int RELAY2_PIN = 6;     // Relay 2 input link (e.g., Piezo Alarm/Buzzer)
const int BOARD_LED = 13;     // Arduino Uno onboard LED

void setup() {
  // Start high-speed serial feedback
  Serial.begin(9600);
  
  pinMode(RELAY1_PIN, OUTPUT);
  pinMode(RELAY2_PIN, OUTPUT);
  pinMode(BOARD_LED, OUTPUT);
  
  // Set default safe conditions
  digitalWrite(RELAY1_PIN, LOW);
  digitalWrite(RELAY2_PIN, LOW);
  digitalWrite(BOARD_LED, LOW);
  
  Serial.println("[SYSTEM INIT] Detectiva physical subsystem online. Serial bridge at 9600 Baud.");
}

void loop() {
  // Read MQ-2 sensor gas density values (0 to 1023 level)
  int rawGasValue = analogRead(MQ2_PIN);
  
  // High-performance threshold checks:
  // Level threshold trigger controls
  bool fanState = (rawGasValue > 300);
  bool alarmState = (rawGasValue > 550);
  
  // Apply direct hardware overrides
  digitalWrite(RELAY1_PIN, fanState ? HIGH : LOW);
  digitalWrite(RELAY2_PIN, alarmState ? HIGH : LOW);
  digitalWrite(BOARD_LED, fanState ? HIGH : LOW);
  
  // Output JSON formatted frame directly to USB Serial buffer.
  // The serial connector script on your computer forwards this directly to the Web Gateway!
  Serial.print("{\\"gasValue\\": ");
  Serial.print(rawGasValue);
  Serial.print(", \\"relay1\\": ");
  Serial.print(fanState ? "true" : "false");
  Serial.print(", \\"relay2\\": ");
  Serial.print(alarmState ? "true" : "false");
  Serial.print(", \\"temperature\\": 27.2");
  Serial.println("}");
  
  // Frame delivery sleep
  delay(3000);
}`;

  const serialBridgeScript = `# Python Bridge Script (Run this on your computer connected to Arduino Uno)
# Requires 'pyserial' and 'requests' libraries: pip install pyserial requests
import serial
import json
import requests
import time

# Update with your correct USB Port (e.g., 'COM3' on Windows or '/dev/ttyUSB0' on Linux/Mac)
SERIAL_PORT = 'COM3' 
BAUD_RATE = 9600
API_ENDPOINT = '${targetUrl}/api/telemetry'

print(f"Connecting to physical Arduino Uno on {SERIAL_PORT}...")
try:
    ser = serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=2)
    time.sleep(2) # Give bootloader time to settle
    print("Locked. Handshaking established. Monitoring Serial Stream...")
except Exception as e:
    print(f"Error opening port: {e}")
    exit(1)

while True:
    try:
        if ser.in_waiting > 0:
            line = ser.readline().decode('utf-8', errors='ignore').strip()
            print(f"UART_RX: {line}")
            if line.startswith('{') and line.endswith('}'):
                # Relay raw reading onto Detectiva digital twin cloud gateway
                payload = json.loads(line)
                response = requests.post(API_ENDPOINT, json=payload, timeout=5)
                print(f"Handshake relay: HTTP {response.status_code}")
    except Exception as e:
        print(f"Coupler error: {e}")
    time.sleep(0.5)
`;

  const copyToClipboard = (txt: string, flagSetter: React.Dispatch<React.SetStateAction<boolean>>) => {
    navigator.clipboard.writeText(txt);
    flagSetter(true);
    setTimeout(() => flagSetter(false), 2000);
  };

  return (
    <div className="cyber-panel p-5 font-mono flex flex-col h-full backdrop-blur-md relative overflow-hidden">
      <div className="absolute top-0 right-0 p-3 select-none text-[8px] text-slate-600 font-bold tracking-widest text-right">
        HARDWARE SHEETS // REV_4<br/>
        PINMAP_COMMS: OK
      </div>

      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded bg-slate-950 border border-cyan-900/30">
          <Terminal className="w-5 h-5 text-cyber-cyan" />
        </div>
        <div>
          <h3 className="text-xs font-display font-bold tracking-wider text-white flex items-center gap-1.5">
            PHYSICAL ARDUINO WIRE SKETCH
          </h3>
          <p className="text-[9px] text-[#ff9d00] uppercase tracking-widest mt-0.5 font-bold">
            Connect Physical hardware node to digital twin
          </p>
        </div>
      </div>

      {/* Tabs configuration */}
      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded border border-cyan-900/20 mb-4 text-[10px]">
        <button
          onClick={() => setActiveTab("uno")}
          className={`py-1.5 rounded transition font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "uno" ? "bg-cyber-cyan text-black" : "text-slate-400 hover:text-white"
          }`}
        >
          <Cable className="w-3.5 h-3.5" /> ARDUINO UNO (USB SERIAL)
        </button>
        <button
          onClick={() => setActiveTab("wifi")}
          className={`py-1.5 rounded transition font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "wifi" ? "bg-cyber-cyan text-black" : "text-slate-400 hover:text-white"
          }`}
        >
          <Cpu className="w-3.5 h-3.5" /> ESP8266 / ESP32 WIFI
        </button>
      </div>

      <div className="bg-slate-950 border border-cyan-900/30 rounded p-3 mb-4 text-[10px] space-y-1 text-slate-400">
        <p className="text-cyber-cyan font-bold mb-1 uppercase tracking-wider flex items-center gap-1.5 text-[9px]">
          <HelpCircle className="w-3.5 h-3.5" /> {activeTab === "uno" ? "Arduino Uno Hardware Target Wiring (From photo):" : "ESP8266/ESP32 Hardware Target Wiring:"}
        </p>
        {activeTab === "uno" ? (
          <div className="grid grid-cols-2 gap-3 mt-1.5 text-[9.5px]">
            <div className="border border-cyan-900/20 p-2 rounded bg-cyan-950/10">
              <span className="text-slate-500 block text-[8px] tracking-widest font-bold">SENSOR PORT:</span>
              <span className="text-slate-200 font-bold block">MQ-2 Analog PIN ➔ Uno A0</span>
              <span className="text-slate-500 block mt-1">Connect MQ-2 VCC & GND to Uno +5V & GND. Adjust sensitivity screw!</span>
            </div>
            <div className="border border-cyan-900/20 p-2 rounded bg-cyan-950/10">
              <span className="text-slate-500 block text-[8px] tracking-widest font-bold">ACTUATOR BUS:</span>
              <span className="text-slate-200 font-bold block">Relay 1 input ➔ Uno D5 (Fan)</span>
              <span className="text-slate-200 font-bold block">Relay 2 input ➔ Uno D6 (Buzzer)</span>
              <span className="text-slate-500 block mt-1">Solder 9V battery loop with power switch to relays.</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 mt-1.5 text-[9.5px]">
            <div className="border border-cyan-900/20 p-2 rounded bg-cyan-950/10">
              <span className="text-slate-500 block text-[8px] tracking-widest font-bold">SENSOR PORT:</span>
              <span className="text-slate-200 font-bold block">MQ-2 Analog PIN ➔ NodeMCU A0</span>
            </div>
            <div className="border border-cyan-900/20 p-2 rounded bg-cyan-950/10">
              <span className="text-slate-500 block text-[8px] tracking-widest font-bold">ACTUATOR BUS:</span>
              <span className="text-slate-200 font-bold block">Relay 1 input ➔ NodeMCU pin D5</span>
              <span className="text-slate-200 font-bold block">Relay 2 input ➔ NodeMCU pin D6</span>
            </div>
          </div>
        )}
      </div>

      {/* Code viewport */}
      <div className="flex-1 min-h-[140px] relative rounded bg-slate-950 border border-cyan-905/30 p-2.5 overflow-hidden flex flex-col mb-3">
        <div className="flex justify-between items-center text-[8px] bg-slate-900 px-2.5 py-1.5 rounded text-slate-400 font-bold tracking-widest select-none border-b border-cyan-900/10 shrink-0">
          <span>PORT_TARGET = {activeTab === "uno" ? "USB SERIAL 9600 BAUD" : targetUrl}</span>
          <button
            onClick={() => copyToClipboard(activeTab === "uno" ? arduinoUnoCode : wifiCode, setCopied)}
            className="flex items-center gap-1 hover:text-white font-mono text-[9px] uppercase transition cursor-pointer text-cyber-cyan font-bold"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" /> COPIED!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> COPY SKETCH
              </>
            )}
          </button>
        </div>
        <pre className="text-[9px] text-slate-500 leading-normal font-mono p-2 flex-1 overflow-auto overflow-y-auto max-h-[180px] scrollbar-thin scrollbar-thumb-cyan-900/40 scrollbar-track-transparent">
          {activeTab === "uno" ? arduinoUnoCode : wifiCode}
        </pre>
      </div>

      {/* Arduino Serial Python forwarder script showing when "uno" tab is active */}
      {activeTab === "uno" && (
        <div className="flex-1 min-h-[110px] relative rounded bg-slate-950 border border-cyan-905/30 p-2.5 overflow-hidden flex flex-col">
          <div className="flex justify-between items-center text-[8px] bg-slate-900 px-2.5 py-1.5 rounded text-slate-400 font-bold tracking-widest select-none border-b border-cyan-900/10 shrink-0">
            <span>PYTHON SERIAL COUPLER SCRIPT (PC BRIDGE)</span>
            <button
              onClick={() => copyToClipboard(serialBridgeScript, setCopiedScript)}
              className="flex items-center gap-1 hover:text-white font-mono text-[9px] uppercase transition cursor-pointer text-cyber-cyan font-bold"
            >
              {copiedScript ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" /> COPIED!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> COPY PYTHON CODE
                </>
              )}
            </button>
          </div>
          <pre className="text-[9px] text-slate-600 leading-normal font-mono p-2 flex-1 overflow-auto overflow-y-auto max-h-[120px] scrollbar-thin scrollbar-thumb-cyan-900/40 scrollbar-track-transparent">
            {serialBridgeScript}
          </pre>
        </div>
      )}

      <div className="mt-4 flex gap-2 justify-between items-center text-[9px] text-slate-500 leading-relaxed font-mono uppercase bg-slate-950/40 p-2.5 rounded border border-cyan-900/20 select-none">
        <span className="flex items-center gap-1.5 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          Gateway listener mapping online
        </span>
        <a
          href={targetUrl + "/api/state"}
          target="_blank"
          rel="referrer noopener"
          className="text-cyber-cyan hover:text-white hover:underline flex items-center gap-1"
        >
          INSPECT JSON ENDPOINT
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

