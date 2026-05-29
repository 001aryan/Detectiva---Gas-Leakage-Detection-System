# 🛡️ Detectiva

**Real-Time Industrial Safety Monitoring & Incident Intelligence Platform**

Detectiva is a modern industrial safety dashboard that combines real-time telemetry monitoring, threat detection, digital twin visualization, and AI-powered incident analysis. Built with React, TypeScript, Express, and WebSockets, it provides operators with live situational awareness of industrial environments through simulated IoT data streams and intelligent alerting.

---

## 🚀 Overview

Industrial facilities generate massive amounts of operational data that must be monitored continuously to ensure worker safety and equipment reliability.

Detectiva transforms live telemetry into actionable insights by:

* Streaming real-time sensor data
* Detecting hazardous conditions
* Visualizing facility status through a digital twin
* Generating intelligent incident assessments using Gemini AI
* Providing a centralized safety operations dashboard

---

## ✨ Features

### 📡 Live Telemetry Streaming

* Real-time sensor monitoring
* WebSocket-powered data updates
* Simulated and IoT-compatible telemetry feeds
* Low-latency event processing

### 🚨 Smart Threat Detection

* Automated threat-level classification
* Safety event monitoring
* Instant alert generation
* Incident logging and tracking

### 📊 Interactive Analytics Dashboard

* Live telemetry charts
* Historical trend visualization
* Operational status indicators
* System health monitoring

### 🏭 Digital Twin Visualization

* 3D facility representation powered by Three.js
* Real-time equipment state updates
* Sensor status visualization
* Interactive environment monitoring

### 🤖 AI Incident Analysis

* Gemini-powered incident assessment
* Root-cause insights
* Safety recommendations
* Automated incident summaries

> **Note:** AI analysis is optional and requires a Gemini API key.

---

## 📸 Screenshots

### Hardware Setup

![Detectiva Hardware](images/hardware/detectiva.jpeg)

### Safety Dashboard

![Dashboard View](images/software/Screenshot%202026-05-30%20034802.png)

### Telemetry & Event Logs

![Telemetry and Logs](images/software/Screenshot%202026-05-30%20034817.png)

### Digital Twin Interface

![Digital Twin](images/software/Screenshot%202026-05-30%20034843.png)

### AI Incident Analysis

![Incident Analysis](images/software/Screenshot%202026-05-30%20034852.png)

---

## 🏗️ Tech Stack

### Frontend

* React
* Vite
* TypeScript
* Three.js

### Backend

* Express.js
* WebSocket Server
* Node.js

### AI Integration

* Google Gemini API *(optional)*

---

## 📂 Project Structure

```text
Detectiva/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   └── utils/
│
├── images/
│   ├── hardware/
│   └── software/
│
├── server.ts
├── vite.config.ts
├── package.json
└── README.md
```

---

## ⚙️ Installation

### Prerequisites

* Node.js 18+
* npm or yarn

### Clone the Repository

```bash
git clone https://github.com/your-username/detectiva.git
cd detectiva
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

### Start Development Server

```bash
npm run dev
```

Application will be available at:

```text
http://localhost:3000
```

---

## 🔑 Environment Variables

| Variable         | Required | Description                              |
| ---------------- | -------- | ---------------------------------------- |
| `GEMINI_API_KEY` | No       | Enables Gemini-powered incident analysis |
| `APP_URL`        | No       | Base application URL for deployment      |

---

## 📜 Available Scripts

### Development

```bash
npm run dev
```

Runs the Express server with Vite middleware.

### Build

```bash
npm run build
```

Builds the frontend and bundles the server for production.

### Production

```bash
npm run start
```

Starts the compiled application from the `dist` directory.

### Lint & Type Check

```bash
npm run lint
```

Runs TypeScript validation and project checks.

---

## 🔄 System Architecture

```text
IoT Sensors / Simulation
           │
           ▼
     WebSocket Stream
           │
           ▼
      Express Server
           │
 ┌─────────┴─────────┐
 │                   │
 ▼                   ▼
Threat Engine     Gemini AI
 │                   │
 └─────────┬─────────┘
           ▼
     React Dashboard
           │
           ▼
     Digital Twin UI
```

---

## 🎯 Use Cases

* Industrial plant monitoring
* Worker safety management
* Hazard detection systems
* Manufacturing operations centers
* Smart factory demonstrations
* IoT telemetry visualization
* Safety analytics and reporting

---

## 🔒 Security Notes

* Never commit `.env` files to version control.
* Store API keys securely using environment variables.
* Restrict Gemini API access in production environments.
* Review telemetry sources before deployment.

---

## 🛣️ Future Enhancements

* Multi-facility monitoring
* Predictive maintenance analytics
* Real IoT hardware integrations
* Role-based access control
* Incident reporting exports
* Mobile dashboard support
* Advanced AI recommendations

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch

```bash
git checkout -b feature/amazing-feature
```

3. Commit your changes

```bash
git commit -m "Add amazing feature"
```

4. Push to your branch

```bash
git push origin feature/amazing-feature
```

5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

Built to demonstrate the future of industrial safety monitoring through real-time data visualization, intelligent alerting, and AI-assisted incident analysis.

**Detectiva — Detect. Analyze. Protect.**
