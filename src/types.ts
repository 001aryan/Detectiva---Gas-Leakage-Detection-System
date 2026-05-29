/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ThreatLevel {
  SAFE = "SAFE",
  WARNING = "WARNING",
  CRITICAL = "CRITICAL",
}

export interface Telemetry {
  id: string;
  timestamp: number;
  gasValue: number;       // raw gas value (e.g. 0 to 1024)
  relay1: boolean;       // exhaust fan (on/off)
  relay2: boolean;       // safety shutoff/buzzer (on/off)
  temperature: number;   // environment temp
  humidity: number;      // environment humidity
  threatLevel: ThreatLevel;
}

export interface LogEntry {
  id: string;
  timestamp: string;     // HH:MM:SS format
  type: "info" | "warning" | "error" | "success" | "incoming";
  message: string;
}

export interface GeminiMitigationReport {
  id: string;
  timestamp: number;
  threatLevel: ThreatLevel;
  analysis: string;
  recommendedActions: string[];
}
