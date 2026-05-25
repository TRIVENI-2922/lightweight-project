export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Device {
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

export interface Telemetry {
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

export interface Alert {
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

export interface Complaint {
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

export interface SystemMetrics {
  uptimeSeconds: number;
  handshakeCount: number;
  totalPackets: number;
  compromisedPackets: number;
  authSuccessCount: number;
  avgValidationTimeUs: number; // in microseconds for lightweight profiling
}

export interface LACPExplanationStep {
  name: string;
  description: string;
  originalBytes: number;
  lacpBytes: number;
  savingPercent: number;
}
