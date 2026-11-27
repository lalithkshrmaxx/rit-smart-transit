# 🚌 RIT Smart Transit Network
### Next-Gen Campus Fleet Telemetry & Transit Hub
**Rajalakshmi Institute of Technology (RIT), Poonamallee, Chennai**

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.3.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-RTDB%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-Interactive%20Maps-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Capacitor](https://img.shields.io/badge/Capacitor-Mobile%20Ready-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)

---

## 📌 Problem Statement

Rajalakshmi Institute of Technology operates dozens of bus routes spanning the Chennai metropolitan area (from Ennore and Kasimedu to Tambaram and Avadi). Daily commuters face significant challenges:
- **High Wait-Time Uncertainty**: Lack of live tracking leads to long, anxious waiting times at bus stops during early morning pickups.
- **Stranded Commuters & Missed Buses**: When delays or breakdowns happen, students are unaware of alternative RIT buses traversing the exact same stop.
- **High Hardware GPS Cost**: Outfitting dozens of institutional or contracted buses with dedicated OBD/GPS hardware units is cost-prohibitive.
- **Administrative Blind Spots**: Campus transport supervisors lack real-time visibility into vehicle locations, overspeeding alerts, and lost property reports.

**RIT Smart Transit** eliminates these pain points with a **zero-hardware-cost Progressive Web App (PWA)** that leverages standard mobile browser GPS to deliver real-time fleet radar, proactive proximity alarms, and corridor alternative matching.

---

## ✨ Key Features & Portals

### 1. 🎓 Student Transit Hub
- **📡 Live GPS Radar**: Interactive map rendered with Leaflet displaying real-time bus locations and stops.
- **⏱️ Dynamic ETAs & Distance**: Computes real-time distance and estimated arrival times using high-precision Haversine algorithms.
- **🔔 Proximity Geofencing & Chimes**: Triggers audible audio alerts and browser/PWA notifications when your assigned bus is within **1.5 km** of your stop.
- **🔄 Smart Corridor Alternate Bus Matcher**: If your primary bus is delayed, broken down, or far away, dynamically identifies and displays other RIT buses serving the same stop.
- **📞 Direct Driver Dial**: One-tap phone dialer to contact the active driver or bus in-charge directly.
- **🎒 Campus Lost Property Desk**: Report lost items left on buses directly to campus dispatchers, backed by Firestore.

### 2. 🚦 Driver & Bus In-Charge Portal
- **🛰️ Zero-Hardware GPS Telemetry**: Streams live latitude, longitude, and calculated velocity to Firebase Realtime Database every **4 seconds** using device GPS.
- **📟 Digital Live Speedometer**: Displays real-time speed with visual warnings for overspeeding ($\ge 55\text{ km/h}$).
- **📢 Trip Status Broadcasting**: One-touch broadcast controls for `RUNNING`, `DELAYED`, `BREAKDOWN`, and `ENDED`.

### 3. 🛡️ Command & Dispatch Center (Admin Dashboard)
- **🗺️ Campus Fleet Overview**: Live bird's-eye map of Chennai tracking all active buses simultaneously relative to the RIT Poonamallee campus.
- **📊 Telemetry Health**: Monitor live bus speeds, driver names, phone numbers, and telemetry freshness.
- **🛑 Remote Journey Termination**: Force-end inactive or completed journeys from the command console.
- **📋 Lost Property Management Desk**: Review, update statuses (`OPEN`, `RESOLVED`), and manage student lost property tickets in real time.

---

## 🏗️ Architecture & Tech Stack

```mermaid
flowchart TD
    Driver[Driver Smartphone] -->|GPS Telemetry every 4s| RTDB[(Firebase Realtime Database)]
    RTDB -->|Real-time Sync| Student[Student Portal PWA]
    RTDB -->|Fleet Sync| Admin[Admin Dashboard]
    Student -->|Report Lost Property| Firestore[(Cloud Firestore)]
    Firestore -->|Tickets Stream| Admin
```

- **Frontend**: React 18, Vite, Tailwind CSS, Leaflet, React-Leaflet
- **Backend & Cloud**: Firebase Realtime Database (low-latency GPS coordinates) & Cloud Firestore (persistent incident tickets)
- **Mobile Support**: Progressive Web App (PWA) with Service Workers, manifest, and Capacitor 6 configuration for Android / iOS bundling.

---

## 📂 Project Structure

```
rit-smart-transit/
├── public/                  # Static assets, PWA manifest, service worker
├── src/
│   ├── components/
│   │   ├── AdminDashboard.jsx       # Dispatch center fleet command & lost items
│   │   ├── AlternateBusAlert.jsx    # Smart corridor alternate bus finder
│   │   ├── BusApproachingAlert.jsx  # Proximity alarms, chimes & notifications
│   │   ├── DriverPortal.jsx         # GPS telemetry broadcaster & speedometer
│   │   ├── LiveMap.jsx              # Leaflet route & live marker map
│   │   ├── RoleSelector.jsx         # Portal selector (Student, Driver, Admin)
│   │   ├── StudentPortal.jsx        # Student tracking, ETA & stop switcher
│   │   └── SupportLostItems.jsx     # Driver phone dial & lost item submission
│   ├── data/
│   │   └── ritRoutes.json           # All official RIT routes, stops, coordinates & schedules
│   ├── utils/
│   │   └── notifications.js         # Browser notification APIs & audio chime synthesis
│   ├── App.jsx                      # Root navigation & layout
│   ├── firebase.js                  # Firebase RTDB & Firestore initialization
│   └── main.jsx                     # Application entry point
├── .env.example                     # Environment template for Firebase configuration
├── capacitor.config.json            # Capacitor mobile packaging configuration
├── tailwind.config.js               # Tailwind CSS theme configuration
└── vite.config.js                   # Vite bundler configuration
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A free [Firebase](https://firebase.google.com/) account (Realtime Database + Cloud Firestore)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/lalithkshrmaxx/rit-smart-transit.git
   cd rit-smart-transit
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and insert your Firebase configuration values:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:5173`.

5. **Build for production**:
   ```bash
   npm run build
   ```

---

## 📱 Mobile App (Capacitor)
To build an Android or iOS application:
```bash
npm run build
npx cap sync
npx cap open android   # (or npx cap open ios)
```

---

## 📄 License
This project was developed for **Rajalakshmi Institute of Technology (RIT)** transit operations. All rights reserved.
