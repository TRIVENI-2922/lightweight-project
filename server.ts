import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry User-Agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy-key",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper for timing validation calculations
function getMicroseconds(): number {
  const hrTime = process.hrtime();
  return hrTime[0] * 1000000 + hrTime[1] / 1000;
}

// IN-MEMORY DATABASES (Reset on server reboot, supports instant client evaluation)
interface UserDb {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: 'admin' | 'user';
  createdAt: string;
}

interface DeviceDb {
  deviceId: string;
  name: string;
  locationName: string;
  status: 'active' | 'warning' | 'error' | 'offline';
  apiKey: string;
  sessionToken?: string;
  sessionExpiry?: number;
  lat: number;
  lng: number;
  lastSeen: number;
  registeredAt: number;
  ipAddress: string;
  hardwareType: 'ESP32' | 'RaspberryPi' | 'STM32' | 'Arduino';
}

interface TelemetryDb {
  deviceId: string;
  temperature: number;
  humidity: number;
  status: 'active' | 'warning' | 'error';
  lat: number;
  lng: number;
  timestamp: number;
  signature?: string;
  packetSizeOriginal: number;
  packetSizeLACP: number;
}

interface AlertDb {
  id: string;
  deviceId: string;
  deviceName: string;
  type: 'geofence' | 'temperature' | 'humidity' | 'security' | 'anomaly' | 'emergency';
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'emergency';
  timestamp: number;
  resolved: boolean;
  threatLevel?: 'low' | 'medium' | 'high' | 'critical';
  policeStationName?: string;
  policeStationDistance?: string;
  complaintGenerated?: boolean;
}

interface ComplaintDb {
  id: string;
  deviceId: string;
  alertId: string;
  alertType: string;
  timestamp: number;
  lat: number;
  lng: number;
  address: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  policeStation: {
    name: string;
    contact: string;
    distance: string;
    address: string;
  };
  sensorData: {
    temperature?: number;
    humidity?: number;
    customEvent?: string;
  };
  status: 'DISPATCHED' | 'INVESTIGATING' | 'RESOLVED';
  notificationDispatch: {
    smsSent: boolean;
    smsPhone?: string;
    emailSent: boolean;
    emailAddress?: string;
    whatsappSent: boolean;
  };
}

interface NotificationLogDb {
  id: string;
  timestamp: number;
  channel: 'SMS' | 'EMAIL' | 'WHATSAPP';
  recipient: string;
  message: string;
  status: 'DELIVERED' | 'FAILED' | 'PENDING';
  deviceId: string;
}

// Prepopulate baseline data
const users: UserDb[] = [
  {
    id: "usr_admin",
    email: "chilakatriveni0@gmail.com",
    passwordHash: crypto.createHash('sha256').update("admin123").digest('hex'),
    name: "Admin User",
    role: "admin",
    createdAt: new Date().toISOString()
  },
  {
    id: "usr_member",
    email: "member@example.com",
    passwordHash: crypto.createHash('sha256').update("user123").digest('hex'),
    name: "Standard IoT Operator",
    role: "user",
    createdAt: new Date().toISOString()
  }
];

const devices: DeviceDb[] = [
  {
    deviceId: "ESP32_CH_METRO_01",
    name: "Chennai Metro Transit GPS Tracker",
    locationName: "Chennai Port Ingress",
    status: "active",
    apiKey: "dev_sec_key_chennai_99a8x01",
    lat: 13.0827,
    lng: 80.2707,
    lastSeen: Date.now(),
    registeredAt: Date.now() - 14 * 24 * 3600 * 1000, // 14 days ago
    ipAddress: "192.168.1.144",
    hardwareType: "ESP32"
  },
  {
    deviceId: "ESP32_MUM_GRID_02",
    name: "Mumbai Grid Substation Thermometer",
    locationName: "Mumbai Substation B",
    status: "active",
    apiKey: "dev_sec_key_mumbai_332f91b",
    lat: 19.0760,
    lng: 72.8777,
    lastSeen: Date.now(),
    registeredAt: Date.now() - 8 * 24 * 3600 * 1000, // 8 days ago
    ipAddress: "192.168.1.150",
    hardwareType: "ESP32"
  },
  {
    deviceId: "ESP32_DEL_LOG_03",
    name: "Delhi Pharma Cold Storage",
    locationName: "Delhi Distribution hub",
    status: "active",
    apiKey: "dev_sec_key_delhi_ab772c9",
    lat: 28.6139,
    lng: 77.2090,
    lastSeen: Date.now(),
    registeredAt: Date.now() - 3 * 24 * 3600 * 1000, // 3 days ago
    ipAddress: "10.0.0.12",
    hardwareType: "RaspberryPi"
  }
];

const telemetryLogs: TelemetryDb[] = [
  {
    deviceId: "ESP32_CH_METRO_01",
    temperature: 28.5,
    humidity: 78.0,
    status: "active",
    lat: 13.0827,
    lng: 80.2707,
    timestamp: Date.now() - 60000,
    packetSizeOriginal: 245,
    packetSizeLACP: 84
  },
  {
    deviceId: "ESP32_MUM_GRID_02",
    temperature: 42.1,
    humidity: 55.4,
    status: "warning",
    lat: 19.0760,
    lng: 72.8777,
    timestamp: Date.now() - 50000,
    packetSizeOriginal: 245,
    packetSizeLACP: 84
  },
  {
    deviceId: "ESP32_DEL_LOG_03",
    temperature: 4.8,
    humidity: 40.2,
    status: "active",
    lat: 28.6139,
    lng: 77.2090,
    timestamp: Date.now() - 40000,
    packetSizeOriginal: 245,
    packetSizeLACP: 84
  }
];

const alerts: AlertDb[] = [
  {
    id: "alert_1",
    deviceId: "ESP32_MUM_GRID_02",
    deviceName: "Mumbai Grid Substation Thermometer",
    type: "temperature",
    message: "Substation B transformer core has exceeded standard operating threshold (42.1°C)",
    severity: "warning",
    timestamp: Date.now() - 50000,
    resolved: false
  }
];

const complaints: ComplaintDb[] = [];
const notificationsLog: NotificationLogDb[] = [];

// Helper to reverse geocode lat/lng to highly realistic Indian and global sector addresses
function generateAddress(lat: number, lng: number): string {
  if (Math.abs(lat - 13.0827) < 0.05 && Math.abs(lng - 80.2707) < 0.05) {
    return "Rajaji Salai, Chennai Port Area, George Town, Chennai, Tamil Nadu 600001";
  }
  if (Math.abs(lat - 19.0760) < 0.05 && Math.abs(lng - 72.8777) < 0.05) {
    return "Chhatrapati Shivaji Maharaj Marg, Apollo Bandar, Colaba, Mumbai, Maharashtra 400001";
  }
  if (Math.abs(lat - 28.6139) < 0.05 && Math.abs(lng - 77.2090) < 0.05) {
    return "Prithviraj Road, Sansad Marg area, New Delhi, Delhi 110011";
  }
  return `District Road Sector-12, Near Highway Junction, Coordinates: [${lat.toFixed(4)}, ${lng.toFixed(4)}]`;
}

// Helper to discover nearest police station based on grid proximity calculations
function findNearestPoliceStation(lat: number, lng: number) {
  if (Math.abs(lat - 13.0827) < 0.05 && Math.abs(lng - 80.2707) < 0.05) {
    return {
      name: "Chennai Harbour Police Station",
      contact: "+91 44 2345 2588",
      distance: "0.6 km",
      address: "Rajaji Salai, Chennai Port, Chennai, Tamil Nadu 600001"
    };
  }
  if (Math.abs(lat - 19.0760) < 0.05 && Math.abs(lng - 72.8777) < 0.05) {
    return {
      name: "Marine Drive Police Station",
      contact: "+91 22 2281 2022",
      distance: "1.1 km",
      address: "Netaji Subhash Chandra Bose Road, Marine Drive, Mumbai, Maharashtra 400021"
    };
  }
  if (Math.abs(lat - 28.6139) < 0.05 && Math.abs(lng - 77.2090) < 0.05) {
    return {
      name: "Parliament Street Police Station",
      contact: "+91 11 2336 1100",
      distance: "0.8 km",
      address: "Parliament St, Sansad Marg area, New Delhi, Delhi 110001"
    };
  }
  
  const names = [
    "Sector Security Control Central Police Station", 
    "National Highway Command G-6 Station", 
    "Industrial Area Command Wing Police Outpost",
    "City Central Border Patrol Division Station"
  ];
  const idx = Math.floor((Math.abs(lat) + Math.abs(lng)) * 100) % names.length;
  const dist = (0.4 + (Math.abs(lat + lng) % 2.5)).toFixed(1);
  return {
    name: names[idx],
    contact: `+91 ${90000 + Math.floor(Math.abs(Math.sin(lat)) * 89999)} ${10000 + Math.floor(Math.abs(Math.cos(lng)) * 89999)}`,
    distance: `${dist} km`,
    address: `Central Police Plaza, Gate No. ${Math.floor(Math.abs(lat) % 8) + 1}, Sector-4 Area`
  };
}

// Lightweight System Performance Metrics
const metrics = {
  uptimeSeconds: 0,
  handshakeCount: 12,
  totalPackets: 2542,
  compromisedPackets: 3,
  authSuccessCount: 2539,
  avgValidationTimeUs: 145 // 145 microseconds
};

// Simple server start timer
const startupTimestamp = Date.now();
setInterval(() => {
  metrics.uptimeSeconds = Math.floor((Date.now() - startupTimestamp) / 1000);
}, 1000);

// SSE Push Broadcast Clients
let sseListeners: express.Response[] = [];

function broadcastSSE(type: string, data: any) {
  const payload = `data: ${JSON.stringify({ type, data })}\n\n`;
  sseListeners.forEach(res => {
    try {
      res.write(payload);
    } catch (e) {
      // dead stream will be filtered
    }
  });
}

// Clean up disconnected SSE clients
setInterval(() => {
  sseListeners = sseListeners.filter(res => {
    try {
      res.write(':ping\n\n');
      return true;
    } catch (err) {
      return false;
    }
  });
}, 30000);

/*
────────────────────────────────────────────────────────────────
1. LIGHTWEIGHT AUTHENTICATION & SECURITY LAYER (LACP-IoT Endpoints)
────────────────────────────────────────────────────────────────
Academic validation for ESP32 resource constraints.
*/

// Handshake Request: Request dynamic short-lived session token
app.post("/api/iot/handshake", (req, res) => {
  const startTime = getMicroseconds();
  const { deviceId, nonce, signature } = req.body;

  if (!deviceId || !nonce || !signature) {
    metrics.compromisedPackets++;
    return res.status(400).json({ error: "Missing required parameters (deviceId, nonce, signature)" });
  }

  const device = devices.find(d => d.deviceId === deviceId);
  if (!device) {
    metrics.compromisedPackets++;
    return res.status(404).json({ error: "IoT Device is not registered in this SaaS node" });
  }

  // LACP Cryptographic Handshake Signature Verification:
  // Signature formula: sha256(deviceId + ":" + nonce + ":" + deviceApiKey)
  const expectedHash = crypto.createHash('sha256')
    .update(`${deviceId}:${nonce}:${device.apiKey}`)
    .digest('hex');

  if (signature !== expectedHash) {
    metrics.compromisedPackets++;
    // Raise a security alert
    const newAlert: AlertDb = {
      id: "sec_" + Math.random().toString(36).substring(2, 9),
      deviceId: deviceId,
      deviceName: device.name,
      type: "security",
      message: `Unauthorized handshake attempt with invalid cryptographic signature (Nonce: ${nonce})`,
      severity: "critical",
      timestamp: Date.now(),
      resolved: false
    };
    alerts.unshift(newAlert);
    broadcastSSE("alert", newAlert);

    return res.status(401).json({ error: "LACP Handshake security validation failed. Signature mismatch." });
  }

  // Generate dynamic dynamic short-lived token
  const sessionToken = crypto.randomBytes(16).toString('hex');
  const sessionExpiry = Date.now() + 3600 * 1000; // 1 Hour

  device.sessionToken = sessionToken;
  device.sessionExpiry = sessionExpiry;
  device.status = 'active';
  device.lastSeen = Date.now();

  metrics.handshakeCount++;
  metrics.authSuccessCount++;
  
  const endTime = getMicroseconds();
  const diff = endTime - startTime;
  metrics.avgValidationTimeUs = Math.floor((metrics.avgValidationTimeUs * 14 + diff) / 15);

  broadcastSSE("device_status", { deviceId, status: 'active', lastSeen: device.lastSeen });

  res.json({
    success: true,
    sessionToken,
    expiresInMs: 3600000,
    timestamp: Date.now()
  });
});

// Telemetry Report Endpoint: Cryptographically secured telemetry
app.post("/api/iot/report", (req, res) => {
  const startTime = getMicroseconds();
  const { deviceId, temperature, humidity, status, lat, lng, timestamp, sessionToken, signature } = req.body;

  if (!deviceId || temperature === undefined || humidity === undefined || lat === undefined || lng === undefined) {
    return res.status(400).json({ error: "Missing required telemetry values" });
  }

  const device = devices.find(d => d.deviceId === deviceId);
  if (!device) {
    metrics.compromisedPackets++;
    return res.status(404).json({ error: "IoT Device is not registered in this SaaS node" });
  }

  // Check if session token exists and is valid
  if (!sessionToken || device.sessionToken !== sessionToken || !device.sessionExpiry || Date.now() > device.sessionExpiry) {
    metrics.compromisedPackets++;
    // Trigger security alert
    const newAlert: AlertDb = {
      id: "sec_" + Math.random().toString(36).substring(2, 9),
      deviceId: deviceId,
      deviceName: device.name,
      type: "security",
      message: `Telemetry rejected. Missing, expired or mismatched dynamic LACP Session Token.`,
      severity: "critical",
      timestamp: Date.now(),
      resolved: false
    };
    alerts.unshift(newAlert);
    broadcastSSE("alert", newAlert);

    // Update status to warning on expired token
    device.status = 'warning';
    device.lastSeen = Date.now();
    broadcastSSE("device_status", { deviceId, status: 'warning', lastSeen: device.lastSeen });
    
    return res.status(401).json({ error: "Invalid dynamic LACP session configuration. Please run handshake." });
  }

  // Verify telemetry packet integrity signature
  // formula: sha256(deviceId + ":" + sessionToken + ":" + timestamp + ":" + temperature)
  const expectedSig = crypto.createHash('sha256')
    .update(`${deviceId}:${sessionToken}:${timestamp}:${temperature}`)
    .digest('hex');

  if (signature !== expectedSig) {
    metrics.compromisedPackets++;
    // Log telemetry tampering alert
    const newAlert: AlertDb = {
      id: "sec_" + Math.random().toString(36).substring(2, 9),
      deviceId: deviceId,
      deviceName: device.name,
      type: "security",
      message: `Telemetry packet integrity compromised! Signature mismatch. Internal trace detected packet tampering.`,
      severity: "critical",
      timestamp: Date.now(),
      resolved: false
    };
    alerts.unshift(newAlert);
    broadcastSSE("alert", newAlert);

    return res.status(401).json({ error: "LACP Telemetry checksum signature invalid" });
  }

  // Calculate packet bandwidth savings
  // Standard JSON strings vs compact packed hex structures
  const originalJsonString = JSON.stringify({
    deviceId,
    temperature,
    humidity,
    status,
    lat,
    lng,
    timestamp,
    sessionToken,
    signature
  });
  const lacpOptimizedString = JSON.stringify({
    d: deviceId.substring(0, 8),
    t: Math.round(temperature * 10),
    h: Math.round(humidity),
    s: status === 'active' ? 1 : 2,
    la: Math.round(lat * 10000),
    lo: Math.round(lng * 10000),
    ts: timestamp,
    sig: signature.substring(0, 16)
  });

  const packetSizeOriginal = originalJsonString.length;
  const packetSizeLACP = lacpOptimizedString.length;

  const newTelemetry: TelemetryDb = {
    deviceId,
    temperature: parseFloat(temperature),
    humidity: parseFloat(humidity),
    status: status || 'active',
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    timestamp: timestamp || Date.now(),
    signature,
    packetSizeOriginal,
    packetSizeLACP
  };

  telemetryLogs.push(newTelemetry);
  // Keep logs robust but limited to latest 100 entries to prevent memory bounds
  if (telemetryLogs.length > 200) {
    telemetryLogs.shift();
  }

  // Update device status and parameters
  device.lat = parseFloat(lat);
  device.lng = parseFloat(lng);
  device.lastSeen = Date.now();
  device.status = status || 'active';

  // Perform geofence checks (Chennai port center: lat 13.0827, lng 80.2707 - Radius approx 2km / 0.018 degrees)
  if (deviceId === "ESP32_CH_METRO_01") {
    const centerLat = 13.0827;
    const centerLng = 80.2707;
    const dist = Math.sqrt(Math.pow(lat - centerLat, 2) + Math.pow(lng - centerLng, 2));
    if (dist > 0.02) { // outside 2.2km radius
      const geofenceAlert = alerts.find(a => a.deviceId === deviceId && a.type === 'geofence' && !a.resolved);
      if (!geofenceAlert) {
        const alertObj: AlertDb = {
          id: "geof_" + Math.random().toString(36).substring(2, 9),
          deviceId,
          deviceName: device.name,
          type: "geofence",
          message: `Device departed secured Chennai Metro Port geofence territory! Instant tracker coordinates: Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`,
          severity: "critical",
          timestamp: Date.now(),
          resolved: false
        };
        alerts.unshift(alertObj);
        broadcastSSE("alert", alertObj);
        device.status = "error";
      }
    } else {
      // resolved geofence if back inside
      const activeGeo = alerts.find(a => a.deviceId === deviceId && a.type === 'geofence' && !a.resolved);
      if (activeGeo) {
        activeGeo.resolved = true;
        broadcastSSE("alert_resolved", activeGeo.id);
      }
    }
  }

  // Threshold alerts (Cold chain storage temp target < 10°C)
  if (deviceId === "ESP32_DEL_LOG_03" && temperature > 10.0) {
    const activeThreshold = alerts.find(a => a.deviceId === deviceId && a.type === 'temperature' && !a.resolved);
    if (!activeThreshold) {
      const alertObj: AlertDb = {
        id: "temp_" + Math.random().toString(36).substring(2, 9),
        deviceId,
        deviceName: device.name,
        type: "temperature",
        message: `Delhi pharma cooler warning: Storage temperature exceeded critical refrigeration threshold of 10.0°C (Current: ${temperature}°C)`,
        severity: "critical",
        timestamp: Date.now(),
        resolved: false
      };
      alerts.unshift(alertObj);
      broadcastSSE("alert", alertObj);
      device.status = "error";
    }
  } else if (deviceId === "ESP32_DEL_LOG_03" && temperature <= 10.0) {
    const activeThreshold = alerts.find(a => a.deviceId === deviceId && a.type === 'temperature' && !a.resolved);
    if (activeThreshold) {
      activeThreshold.resolved = true;
      broadcastSSE("alert_resolved", activeThreshold.id);
    }
  }

  // Station temperature threshold (Mumbai substation core > 45°C is extreme)
  if (deviceId === "ESP32_MUM_GRID_02" && temperature > 45.0) {
    const activeThreshold = alerts.find(a => a.deviceId === deviceId && a.type === 'temperature' && !a.resolved);
    if (!activeThreshold) {
      const alertObj: AlertDb = {
        id: "temp_" + Math.random().toString(36).substring(2, 9),
        deviceId,
        deviceName: device.name,
        type: "temperature",
        message: `Mumbai grid core transformer overheated: Core heat core temperature: ${temperature}°C (Limit: 45°C)`,
        severity: "critical",
        timestamp: Date.now(),
        resolved: false
      };
      alerts.unshift(alertObj);
      broadcastSSE("alert", alertObj);
      device.status = "error";
    }
  } else if (deviceId === "ESP32_MUM_GRID_02" && temperature <= 45.0) {
    // If we cooled down, remove any unresolved warning
    const activeTempAlert = alerts.find(a => a.deviceId === deviceId && a.type === 'temperature' && !a.resolved);
    if (activeTempAlert) {
      activeTempAlert.resolved = true;
      broadcastSSE("alert_resolved", activeTempAlert.id);
    }
  }

  metrics.totalPackets++;
  metrics.authSuccessCount++;

  const endTime = getMicroseconds();
  metrics.avgValidationTimeUs = Math.floor((metrics.avgValidationTimeUs * 14 + (endTime - startTime)) / 15);

  broadcastSSE("telemetry", newTelemetry);
  broadcastSSE("device_status", { deviceId, status: device.status, lat: device.lat, lng: device.lng, lastSeen: device.lastSeen });

  res.json({ success: true, processedBytesOriginal: packetSizeOriginal, processedBytesLACP: packetSizeLACP });
});


/*
────────────────────────────────────────────────────────────────
2. REST API ROUTES FOR FRONTEND CLIENTS
────────────────────────────────────────────────────────────────
Authentication, Device Registry, System Control Dashboard and Map
*/

// SSE Stream Endpoint
app.get("/api/data/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Push immediate database baseline on connect
  res.write(`data: ${JSON.stringify({ type: "connection_established", systemUptime: metrics.uptimeSeconds })}\n\n`);

  sseListeners.push(res);

  req.on("close", () => {
    sseListeners = sseListeners.filter(client => client !== res);
  });
});

// Auth Routes
app.post("/api/auth/register", (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: "Missing required core credentials parameters" });
  }

  const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "User is already registered with this email" });
  }

  const newUser: UserDb = {
    id: "usr_" + Math.random().toString(36).substring(2, 9),
    email: email.toLowerCase(),
    passwordHash: crypto.createHash('sha256').update(password).digest('hex'),
    name,
    role: 'user', // default registration
    createdAt: new Date().toISOString()
  };

  users.push(newUser);

  res.status(201).json({
    success: true,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role
    }
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Missing email/password login credentials" });
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: "Invalid email or authentication credential keys" });
  }

  const inputHash = crypto.createHash('sha256').update(password).digest('hex');
  if (inputHash !== user.passwordHash) {
    return res.status(401).json({ error: "Incorrect password verification keys" });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
});

// Device Manager REST APIs
app.get("/api/devices", (req, res) => {
  res.json(devices);
});

app.post("/api/devices", (req, res) => {
  const { deviceId, name, locationName, lat, lng, hardwareType } = req.body;

  if (!deviceId || !name || !locationName) {
    return res.status(400).json({ error: "Missing key parameters: deviceId, name, locationName" });
  }

  const pathFilter = /^[a-zA-Z0-9_-]+$/;
  if (!pathFilter.test(deviceId)) {
    return res.status(400).json({ error: "Device code must be alpha-numeric dashboard symbols" });
  }

  const exists = devices.find(d => d.deviceId === deviceId);
  if (exists) {
    return res.status(400).json({ error: "Device code ID is already registered in registry" });
  }

  const generatedApiKey = "dev_sec_key_" + crypto.randomBytes(8).toString('hex');
  
  const newDevice: DeviceDb = {
    deviceId,
    name,
    locationName,
    status: "offline",
    apiKey: generatedApiKey,
    lat: parseFloat(lat) || 12.9716, // Bangalore default
    lng: parseFloat(lng) || 77.5946,
    lastSeen: Date.now(),
    registeredAt: Date.now(),
    ipAddress: "192.168.1." + Math.floor(100 + Math.random() * 150),
    hardwareType: hardwareType || "ESP32"
  };

  devices.push(newDevice);
  broadcastSSE("device_added", newDevice);

  res.status(201).json({
    success: true,
    device: newDevice
  });
});

app.delete("/api/devices/:deviceId", (req, res) => {
  const { deviceId } = req.params;
  const index = devices.findIndex(d => d.deviceId === deviceId);
  if (index === -1) {
    return res.status(404).json({ error: "Target IoT Device not found in node registry" });
  }

  devices.splice(index, 1);
  broadcastSSE("device_removed", deviceId);
  res.json({ success: true, removedId: deviceId });
});

app.post("/api/devices/:deviceId/regen-key", (req, res) => {
  const { deviceId } = req.params;
  const device = devices.find(d => d.deviceId === deviceId);
  if (!device) {
    return res.status(404).json({ error: "Target IoT Device not found in registry" });
  }

  device.apiKey = "dev_sec_key_" + crypto.randomBytes(8).toString('hex');
  device.sessionToken = undefined; // force re-handshake
  device.status = "offline";

  res.json({ success: true, deviceId, newApiKey: device.apiKey });
});

// Telemetry & Metrics Stats APIs
app.get("/api/data/telemetry", (req, res) => {
  res.json(telemetryLogs);
});

app.get("/api/data/alerts", (req, res) => {
  res.json(alerts);
});

// Complaints routes
app.get("/api/data/complaints", (req, res) => {
  res.json(complaints);
});

app.post("/api/data/complaints/:id/resolve", (req, res) => {
  const { id } = req.params;
  const complaint = complaints.find(c => c.id === id);
  if (!complaint) {
    return res.status(404).json({ error: "Complaint not found" });
  }
  complaint.status = 'RESOLVED';
  
  // Resolve associated alert as well
  const alert = alerts.find(a => a.id === complaint.alertId);
  if (alert) {
    alert.resolved = true;
    broadcastSSE("alert_resolved", alert.id);
  }

  // Restore device state if clear
  const dev = devices.find(d => d.deviceId === complaint.deviceId);
  if (dev) {
    const activeAlerts = alerts.some(a => a.deviceId === dev.deviceId && !a.resolved);
    if (!activeAlerts) {
      dev.status = 'active';
      broadcastSSE("device_status", { deviceId: dev.deviceId, status: 'active', lastSeen: dev.lastSeen });
    }
  }

  broadcastSSE("complaint_resolved", id);
  res.json({ success: true, resolvedId: id });
});

// Notification outbox query
app.get("/api/data/notifications", (req, res) => {
  res.json(notificationsLog);
});

// Advanced Emergency Trigger System
app.post("/api/iot/trigger-emergency", async (req, res) => {
  const { deviceId, eventType, message, lat, lng, temperature, humidity } = req.body;

  if (!deviceId || !eventType) {
    return res.status(400).json({ error: "Missing required emergency fields: deviceId and eventType" });
  }

  const device = devices.find(d => d.deviceId === deviceId);
  if (!device) {
    return res.status(404).json({ error: "Device is not in database registry" });
  }

  // Set defaults or custom offsets
  const actualLat = lat !== undefined ? parseFloat(lat) : device.lat;
  const actualLng = lng !== undefined ? parseFloat(lng) : device.lng;
  const actualTemp = temperature !== undefined ? parseFloat(temperature) : 25 + Math.random() * 5;
  const actualHum = humidity !== undefined ? parseFloat(humidity) : 60 + Math.random() * 10;

  // Update physical coordinates in local device card
  device.lat = actualLat;
  device.lng = actualLng;
  device.status = 'error';
  device.lastSeen = Date.now();

  const generatedAlertId = "emg_" + Math.random().toString(36).substring(2, 9);
  const resolvedAddress = generateAddress(actualLat, actualLng);
  const nearestPolice = findNearestPoliceStation(actualLat, actualLng);

  // Phase A: Use Rule-Based Threat engine as immediate backup
  let resolvedThreatLevel: 'low' | 'medium' | 'high' | 'critical' = 'medium';
  let aiDiagnosticGuide = "Operational security protocol active.";

  if (eventType.toLowerCase().includes("tamper") || eventType.toLowerCase().includes("vandalism")) {
    resolvedThreatLevel = 'critical';
  } else if (eventType.toLowerCase().includes("smoke") || eventType.toLowerCase().includes("fire") || eventType.toLowerCase().includes("intrud")) {
    resolvedThreatLevel = 'high';
  } else if (eventType.toLowerCase().includes("motion")) {
    resolvedThreatLevel = 'medium';
  } else {
    resolvedThreatLevel = 'low';
  }

  // Phase B: Call Gemini AI Core to classify threat level & build official dispatch guidelines
  const aiPrompt = `Analyze high-risk IoT sensor breach data:
- Device ID: ${deviceId} (${device.name}) Situated at: ${resolvedAddress}
- Sensor Telemetry: Temperature: ${actualTemp}°C, Humidity: ${actualHum}%
- Suspicious Signal Detected: "${eventType}"
- Event details: "${message || "No custom message provided"}"
- Coordinates: Lat ${actualLat}, Lng ${actualLng}
- Nearest police unit: "${nearestPolice.name}" situated at "${nearestPolice.address}"

Perform a high-level industrial cybersecurity safety classification. You MUST reply in brief JSON format with ONLY this structure:
{
  "threatLevel": "low" | "medium" | "high" | "critical",
  "explanation": "Brief 1-sentence analysis of the danger profile",
  "responderGuideline": "Brief 1-sentence step-by-step action guide for emergency personnel"
}`;

  try {
    const aiResp = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: aiPrompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1
      }
    });

    if (aiResp.text) {
      const parsed = JSON.parse(aiResp.text);
      if (parsed.threatLevel) resolvedThreatLevel = parsed.threatLevel;
      if (parsed.explanation && parsed.responderGuideline) {
        aiDiagnosticGuide = `**AI Assessment:** ${parsed.explanation} \n**Responder Directive:** ${parsed.responderGuideline}`;
      }
    }
  } catch (err: any) {
    console.warn("AI Classification failed or key unassigned. Falling back of expert rule definitions", err.message);
    aiDiagnosticGuide = `Rule-based backup security profile triggered automatically. Sensor anomaly: ${eventType}. Target coordinates audited and dispatched to standard police responders.`;
  }

  // Phase C: Generate Alert Details
  const newAlert: AlertDb = {
    id: generatedAlertId,
    deviceId,
    deviceName: device.name,
    type: 'emergency',
    message: `[${eventType.toUpperCase()}] Emergency trigger: ${message || "Sensor threshold breach detected."}`,
    severity: resolvedThreatLevel === 'critical' ? 'emergency' : resolvedThreatLevel === 'high' ? 'critical' : 'warning',
    timestamp: Date.now(),
    resolved: false,
    threatLevel: resolvedThreatLevel,
    policeStationName: nearestPolice.name,
    policeStationDistance: nearestPolice.distance,
    complaintGenerated: true
  };

  alerts.unshift(newAlert);

  // Phase D: Generate automatic Emergency Complaint Log file
  const generatedComplaintId = "CMP_" + Math.floor(100000 + Math.random() * 899999);
  const newComplaint: ComplaintDb = {
    id: generatedComplaintId,
    deviceId,
    alertId: generatedAlertId,
    alertType: eventType,
    timestamp: Date.now(),
    lat: actualLat,
    lng: actualLng,
    address: resolvedAddress,
    threatLevel: resolvedThreatLevel,
    policeStation: nearestPolice,
    sensorData: {
      temperature: actualTemp,
      humidity: actualHum,
      customEvent: eventType
    },
    status: 'DISPATCHED',
    notificationDispatch: {
      smsSent: true,
      smsPhone: nearestPolice.contact,
      emailSent: true,
      emailAddress: "admin@lacpiot.gov.in",
      whatsappSent: true
    }
  };

  complaints.unshift(newComplaint);

  // Phase E: Emulated Secure Dispatch Channels with Logs
  const smsBody = `[LACP EMERGENCY ALARM - DISPATCHED] Device ID: ${deviceId}. Threat Level: ${resolvedThreatLevel.toUpperCase()}. Event: ${eventType} detected at ${resolvedAddress}. Auto-assigning Nearest District Officer at ${nearestPolice.name}. Coordinates: [${actualLat}, ${actualLng}]. Check console node registry.`;
  const emailBody = `Subject: URGENT: Secure IoT Threat Alert - ID: ${generatedComplaintId}\n\nLACP-IoT cryptographic firewall detected emergency trigger.\nDevice: ${device.name}\nThreat Level: ${resolvedThreatLevel.toUpperCase()}\nSecurity Brief: ${aiDiagnosticGuide}\nPolice Dispatch: Assigned to ${nearestPolice.name} (${nearestPolice.contact})`;
  const whatsappBody = `🚨 *LACP-IoT Smart Alert* 🚨\nDevice: *${deviceId}*\nLocation: *${resolvedAddress}*\nEvent: *${eventType}*\nNearest Police Unit notified with live GPS routing coordinates. Status: Dispatched!`;

  const smsId = "sms_" + Math.random().toString(36).substring(2, 9);
  const emailId = "eml_" + Math.random().toString(36).substring(2, 9);
  const waId = "wa_" + Math.random().toString(36).substring(2, 9);

  notificationsLog.unshift(
    {
      id: smsId,
      timestamp: Date.now(),
      channel: 'SMS',
      recipient: nearestPolice.contact,
      message: smsBody,
      status: 'DELIVERED',
      deviceId
    },
    {
      id: emailId,
      timestamp: Date.now(),
      channel: 'EMAIL',
      recipient: "admin@lacpiot.gov.in",
      message: emailBody,
      status: 'DELIVERED',
      deviceId
    },
    {
      id: waId,
      timestamp: Date.now(),
      channel: 'WHATSAPP',
      recipient: "+91 93452 35889",
      message: whatsappBody,
      status: 'DELIVERED',
      deviceId
    }
  );

  // Invalidate any active session to secure transmission
  device.sessionToken = undefined;

  // Broadcast to Live Web SSE Clients
  broadcastSSE("device_status", { deviceId, status: 'error', lat: actualLat, lng: actualLng, lastSeen: device.lastSeen });
  broadcastSSE("alert", newAlert);
  broadcastSSE("complaint", newComplaint);
  broadcastSSE("notification_dispatch", {
    sms: { id: smsId, text: smsBody, to: nearestPolice.contact },
    email: { id: emailId, text: emailBody, to: "admin@lacpiot.gov.in" },
    whatsapp: { id: waId, text: whatsappBody, to: "+91 93452 35889" }
  });

  // Increment security counters
  metrics.totalPackets++;

  res.json({
    success: true,
    alert: newAlert,
    complaint: newComplaint,
    aiAnalysis: aiDiagnosticGuide
  });
});

app.post("/api/data/alerts/:alertId/resolve", (req, res) => {
  const { alertId } = req.params;
  const alert = alerts.find(a => a.id === alertId);
  if (!alert) {
    return res.status(404).json({ error: "Target alert notification not tracked" });
  }

  alert.resolved = true;
  broadcastSSE("alert_resolved", alertId);

  // Check if associated complaint is resolved
  const associatedCmp = complaints.find(c => c.alertId === alertId);
  if (associatedCmp) {
    associatedCmp.status = 'RESOLVED';
    broadcastSSE("complaint_resolved", associatedCmp.id);
  }

  // If node doesn't have other active warnings, check if we can restore status to active
  const targetDevice = devices.find(d => d.deviceId === alert.deviceId);
  if (targetDevice) {
    const hasActiveWarnings = alerts.some(a => a.deviceId === alert.deviceId && !a.resolved);
    if (!hasActiveWarnings) {
      targetDevice.status = "active";
      broadcastSSE("device_status", { deviceId: targetDevice.deviceId, status: "active", lastSeen: targetDevice.lastSeen });
    }
  }

  res.json({ success: true, resolvedId: alertId });
});

app.get("/api/system/metrics", (req, res) => {
  res.json({
    ...metrics,
    activeSSEListenersCount: sseListeners.length,
    registeredDevicesCount: devices.length,
    activeAlertsCount: alerts.filter(a => !a.resolved).length,
    complaintsCount: complaints.length,
    notificationsCount: notificationsLog.length
  });
});

/*
────────────────────────────────────────────────────────────────
3. GEMINI AI: ANOMALY DETECTION ENGINE
────────────────────────────────────────────────────────────────
Inspect metrics array, evaluate sensor deviations, geofence violations, and LACP logs to predict maintenance schedules
*/
app.post("/api/gemini/analyze", async (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) {
    return res.status(400).json({ error: "Must specify deviceId to audit with AI Core" });
  }

  const device = devices.find(d => d.deviceId === deviceId);
  if (!device) {
    return res.status(404).json({ error: "Device is not in database registry" });
  }

  const logs = telemetryLogs.filter(t => t.deviceId === deviceId).slice(-20);
  const deviceAlerts = alerts.filter(a => a.deviceId === deviceId);

  const prompt = `Analyze this IoT telemetry data series and alert history for device "${device.name}" (${device.hardwareType}) situated at "${device.locationName}".
Device metadata: Status: ${device.status}, Last coordinate: [${device.lat}, ${device.lng}].
Is there any sign of sensor tampering, abnormal physical operation, dynamic battery drain, or authentication session hijacking risk based on the Lightweight Authentication principles?

Telemetry Sequence (lastest logs first):
${JSON.stringify(logs, null, 2)}

Active / Historic System Alerts:
${JSON.stringify(deviceAlerts, null, 2)}

Provide a structured response in Markdown detailing:
1. **IoT Node Risk Profile Assessment**: Low/Medium/High indicator with concrete reasons.
2. **Telemetry Signature Auditing**: Check if temperature, humidity, and location trace conforms with normal profiles or exhibits anomaies (e.g. sharp jumps, flat frozen values indicating sensor stall, erratic geofencing paths).
3. **LACP-IoT Security Diagnosis**: Status of secure session handshake integrity. Mention any potential security flags.
4. **Predictive Failure & Preventive Actions Plan**: Concrete actions for engineering field teams.
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are the central AI diagnostic core of a secure, lightweight micro-controller IoT platform. Analyze sensor values, coordinate trajectories and cryptographic metrics to yield highly professional and academically flawless reports with bulletpoints. Be precise, avoid filler words, and write elegant structured recommendations.",
        temperature: 0.2
      }
    });

    const analysisText = response.text || "AI Core analysis was inconclusive. Telemetry stream is within expected standard error margin.";
    res.json({ success: true, analysisText });
  } catch (error: any) {
    console.error("AI Anomaly Analysis failure: ", error);
    res.status(500).json({ error: "Gemini AI core rejected audit handshake or API key is absent: " + error.message });
  }
});


/*
────────────────────────────────────────────────────────────────
4. ACTIVE BACKGROUND SIMULATION LOOP (ESP32 DRIVER EMULATION)
────────────────────────────────────────────────────────────────
Injects real LACP protocol activity, handshakes, and GPS drifting on the server automatically.
*/

// Simulating ESP32 clients inside memory thread
// This demonstrates the actual cryptographic protocol over POST:
let SIMULATION_TICKER_COUNT = 0;
setInterval(async () => {
  SIMULATION_TICKER_COUNT++;

  for (const device of devices) {
    // If we've removed a device, or it's flagged as offline, simulate skip
    if (device.status === 'offline' && SIMULATION_TICKER_COUNT % 4 !== 0) {
      continue; // offline devices rarely transmit unless trying a handshake retry
    }

    // Generate telemetry based on specific hardware behaviors
    let temp = device.lat; // seed
    let hum = device.lng; // seed
    let status: 'active' | 'warning' | 'error' = "active";

    const now = Date.now();

    if (device.deviceId === "ESP32_CH_METRO_01") {
      // Dynamic GPS tracker (Chennai Port Transit Metro)
      // Simulates a truck or train moving along Chennai beach road and docking loop
      // Center lat: 13.0827, lng: 80.2707. Let it drift nicely!
      const driftRad = (SIMULATION_TICKER_COUNT * 0.05) % (2 * Math.PI);
      const radiusDrift = 0.015 + 0.008 * Math.sin(SIMULATION_TICKER_COUNT / 10); // Drift outside the geofence (0.02 threshold) sometimes!
      device.lat = 13.0827 + radiusDrift * Math.cos(driftRad);
      device.lng = 80.2707 + radiusDrift * Math.sin(driftRad);

      temp = 29.0 + 3.0 * Math.sin(SIMULATION_TICKER_COUNT / 20) + Math.random() * 0.5;
      hum = 75.0 + 8.0 * Math.cos(SIMULATION_TICKER_COUNT / 25) + Math.random() * 1.0;
    } 
    else if (device.deviceId === "ESP32_MUM_GRID_02") {
      // High-power Grid Transformer Thermometer (Mumbai Hub)
      // Stationary, temp is slowly rising or spikes on a regular pattern
      temp = 41.5 + 4.5 * Math.sin(SIMULATION_TICKER_COUNT / 8) + (Math.random() * 0.8);
      hum = 52.0 + 2.0 * Math.sin(SIMULATION_TICKER_COUNT / 15);
      
      // Spike anomaly every 15 ticks to mock transformer overloading alert
      if (SIMULATION_TICKER_COUNT % 18 >= 14) {
        temp += 6.5; // push temperature up above 45°C limit
        status = "warning";
      }
    } 
    else if (device.deviceId === "ESP32_DEL_LOG_03") {
      // Delhi Vaccine Storage Cooler (Target temperature < 10°C, typical 3°C - 6°C)
      // Stationary, cooler compressor cycle simulation
      temp = 4.2 + 2.0 * Math.sin(SIMULATION_TICKER_COUNT / 10) + Math.random() * 0.3;
      hum = 42.0 + 4.0 * Math.sin(SIMULATION_TICKER_COUNT / 22);

      // Fault cycle: Compressor off state every 30 ticks simulating cold leakage
      if (SIMULATION_TICKER_COUNT % 30 >= 24) {
        temp += 5.5; // rises temperature above 10.0°C!
        status = "warning";
      }
    } else {
      // Custom registered user device
      // Stationary, slow drift
      temp = 22.0 + Math.sin(SIMULATION_TICKER_COUNT / 30) * 1.5;
      hum = 60.0 + Math.cos(SIMULATION_TICKER_COUNT / 35) * 2.0;
    }

    // Handshake Check: If device doesn't have an active session token, or it's near to expire, ask for handshake!
    if (!device.sessionToken || !device.sessionExpiry || now > (device.sessionExpiry - 120 * 1000)) {
      const nonce = crypto.randomBytes(8).toString('hex');
      // Sign: sha256(deviceId + ":" + nonce + ":" + deviceApiKey)
      const handshakeSignature = crypto.createHash('sha256')
        .update(`${device.deviceId}:${nonce}:${device.apiKey}`)
        .digest('hex');

      // Emulate device socket post to server handshake endpoint:
      try {
        const hRes = await fetch(`http://localhost:${PORT}/api/iot/handshake`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId: device.deviceId, nonce, signature: handshakeSignature })
        });
        const hData = await hRes.json();
        if (hData.sessionToken) {
          device.sessionToken = hData.sessionToken;
          device.sessionExpiry = now + 3600 * 1000;
        }
      } catch (err) {
        console.error(`Simulation Handshake fail for ${device.deviceId}`, err);
      }
    }

    // Report Telemetry: Sign telemetry package with LACP checksum
    if (device.sessionToken) {
      const timestamp = now;
      // Signature formula: sha256(deviceId + ":" + sessionToken + ":" + timestamp + ":" + temp)
      const telemetrySignature = crypto.createHash('sha256')
        .update(`${device.deviceId}:${device.sessionToken}:${timestamp}:${temp}`)
        .digest('hex');

      try {
        await fetch(`http://localhost:${PORT}/api/iot/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId: device.deviceId,
            temperature: temp,
            humidity: hum,
            status,
            lat: device.lat,
            lng: device.lng,
            timestamp,
            sessionToken: device.sessionToken,
            signature: telemetrySignature
          })
        });
      } catch (err) {
        // quiet fail on background console
      }
    }
  }
}, 5000); // Polls and simulates every 5 seconds! Awesome!


/*
────────────────────────────────────────────────────────────────
5. VITE DEVELOPMENT MIDDLEWARE SETUP
────────────────────────────────────────────────────────────────
Bridges frontend client assets with full-stack Node container.
*/
async function runServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LACP-IoT Secure Server booted successfully on http://0.0.0.0:${PORT}`);
  });
}

runServer();
