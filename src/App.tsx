import React, { useState, useEffect, useRef } from "react";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Devices from "./pages/Devices";
import AIPredictive from "./pages/AIPredictive";
import Complaints from "./pages/Complaints";
import LACPInspector from "./pages/LACPInspector";
import DeviceSimulator from "./components/DeviceSimulator";
import { User, Device, Telemetry, Alert, SystemMetrics, Complaint } from "./types";
import { ShieldCheck, ServerCrash } from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [user, setUser] = useState<User | null>(null);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);

  // Database core state
  const [devices, setDevices] = useState<Device[]>([]);
  const [telemetry, setTelemetry] = useState<Telemetry[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isDisconnected, setIsDisconnected] = useState<boolean>(false);

  // AI voice alert announcement toggle configuration
  const [isVoiceEnabled, setIsVoiceEnabled] = useState<boolean>(() => {
    const stored = localStorage.getItem("lacp_voice_alerts");
    return stored !== null ? stored === "true" : true;
  });

  const isVoiceEnabledRef = useRef<boolean>(isVoiceEnabled);
  useEffect(() => {
    isVoiceEnabledRef.current = isVoiceEnabled;
  }, [isVoiceEnabled]);

  const handleToggleVoice = () => {
    setIsVoiceEnabled(prev => {
      const nextVal = !prev;
      localStorage.setItem("lacp_voice_alerts", String(nextVal));
      return nextVal;
    });
  };

  // Synthesizes dynamic AI-driven alarm and speaks alerts via speech synthesis
  const triggerVoiceAlarm = (alertData: Alert) => {
    if (!isVoiceEnabledRef.current) return;

    // Web Audio Synthesizer Beeps
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const audioCtx = new AudioContextClass();
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc1.type = "sine";
        osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        osc1.frequency.exponentialRampToValueAtTime(783.99, audioCtx.currentTime + 0.15); // G5

        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(261.63, audioCtx.currentTime); // C4
        osc2.frequency.exponentialRampToValueAtTime(392.00, audioCtx.currentTime + 0.15); // G4

        gainNode.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc1.start();
        osc2.start();
        osc1.stop(audioCtx.currentTime + 0.61);
        osc2.stop(audioCtx.currentTime + 0.61);
      }
    } catch (err) {
      console.warn("Audio Context beep was blocked by browser permissions until user interacts.", err);
    }

    // Speech Synthesis Narrator
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel(); // Clears pre-existing triggers immediately
        
        const alertPhrase = `Attention. IoT alert on device: ${alertData.deviceName}. Severity is ${alertData.severity}. Issue: ${alertData.message}`;
        const utterance = new SpeechSynthesisUtterance(alertPhrase);

        const voices = window.speechSynthesis.getVoices();
        const bestVoice = voices.find(v => 
          (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Microsoft")) && v.lang.startsWith("en")
        ) || voices.find(v => v.lang.startsWith("en")) || voices[0];

        if (bestVoice) {
          utterance.voice = bestVoice;
        }
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        window.speechSynthesis.speak(utterance);
      }
    } catch (err) {
      console.error("Speech announcement failed", err);
    }
  };

  const sseSourceRef = useRef<EventSource | null>(null);

  // 1. Initial State Fetching
  const fetchBaselineData = async () => {
    try {
      const [resDevices, resTelemetry, resAlerts, resMetrics, resComplaints, resLogs] = await Promise.all([
        fetch("/api/devices"),
        fetch("/api/data/telemetry"),
        fetch("/api/data/alerts"),
        fetch("/api/system/metrics"),
        fetch("/api/data/complaints"),
        fetch("/api/data/notifications")
      ]);

      if (resDevices.ok) setDevices(await resDevices.json());
      if (resTelemetry.ok) setTelemetry(await resTelemetry.json());
      if (resAlerts.ok) setAlerts(await resAlerts.json());
      if (resMetrics.ok) setMetrics(await resMetrics.json());
      if (resComplaints.ok) setComplaints(await resComplaints.json());
      if (resLogs.ok) setNotifications(await resLogs.json());
      setIsDisconnected(false);
    } catch (e) {
      console.error("Baseline fetch failed (server is booting...)", e);
    }
  };

  useEffect(() => {
    fetchBaselineData();
    // Warm poll metrics occasionally
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/system/metrics");
        if (res.ok) setMetrics(await res.json());
      } catch (err) {}
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // 2. Real-time SSE Stream Listener
  useEffect(() => {
    // Connect to EventSource endpoint
    const connectSSE = () => {
      if (sseSourceRef.current) {
        sseSourceRef.current.close();
      }

      const sse = new EventSource("/api/data/stream");
      sseSourceRef.current = sse;

      sse.onopen = () => {
        setIsDisconnected(false);
        console.log("Real-time telemetry gateway stream connected successfully.");
      };

      sse.onerror = (err) => {
        setIsDisconnected(true);
        console.error("Telemetry stream interrupted. Retrying in 5 seconds...", err);
        sse.close();
        setTimeout(connectSSE, 5000);
      };

      // Handle custom events
      sse.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          const { type, data } = packet;

          switch (type) {
            case "telemetry": {
              // Prepend telemetry and keep latest 200
              setTelemetry(prev => {
                const updated = [...prev, data];
                return updated.slice(-200);
              });
              break;
            }
            case "device_status": {
              setDevices(prev => prev.map(d => {
                if (d.deviceId === data.deviceId) {
                  return {
                    ...d,
                    status: data.status,
                    lastSeen: data.lastSeen,
                    lat: data.lat !== undefined ? data.lat : d.lat,
                    lng: data.lng !== undefined ? data.lng : d.lng
                  };
                }
                return d;
              }));
              break;
            }
            case "alert": {
              setAlerts(prev => [data, ...prev]);
              triggerVoiceAlarm(data);
              break;
            }
            case "alert_resolved": {
              setAlerts(prev => prev.map(a => {
                if (a.id === data) {
                  return { ...a, resolved: true };
                }
                return a;
              }));
              break;
            }
            case "complaint": {
              setComplaints(prev => [data, ...prev]);
              break;
            }
            case "complaint_resolved": {
              setComplaints(prev => prev.map(c => {
                if (c.id === data) {
                  return { ...c, status: 'RESOLVED' };
                }
                return c;
              }));
              break;
            }
            case "notification_dispatch": {
              setNotifications(prev => [
                {
                  id: data.sms.id,
                  timestamp: Date.now(),
                  channel: 'SMS',
                  recipient: data.sms.to,
                  message: data.sms.text,
                  status: 'DELIVERED',
                  deviceId: 'ANY'
                },
                {
                  id: data.email.id,
                  timestamp: Date.now(),
                  channel: 'EMAIL',
                  recipient: data.email.to,
                  message: data.email.text,
                  status: 'DELIVERED',
                  deviceId: 'ANY'
                },
                {
                  id: data.whatsapp.id,
                  timestamp: Date.now(),
                  channel: 'WHATSAPP',
                  recipient: data.whatsapp.to,
                  message: data.whatsapp.text,
                  status: 'DELIVERED',
                  deviceId: 'ANY'
                },
                ...prev
              ]);
              break;
            }
            case "device_added": {
              setDevices(prev => {
                // Prevent duplicate addition
                if (prev.some(d => d.deviceId === data.deviceId)) return prev;
                return [...prev, data];
              });
              break;
            }
            case "device_removed": {
              setDevices(prev => prev.filter(d => d.deviceId !== data));
              break;
            }
            default:
              break;
          }
        } catch (err) {
          // ignore parsing noise or pings
        }
      };
    };

    connectSSE();

    return () => {
      if (sseSourceRef.current) {
        sseSourceRef.current.close();
      }
    };
  }, []);

  // 3. Central System Methods
  const handleAddDevice = async (deviceData: { deviceId: string; name: string; locationName: string; lat: number; lng: number; hardwareType: 'ESP32' | 'RaspberryPi' | 'STM32' | 'Arduino' }) => {
    const res = await fetch("/api/devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(deviceData)
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Registry creation rejected.");
    }
  };

  const handleRemoveDevice = async (deviceId: string) => {
    const res = await fetch(`/api/devices/${deviceId}`, {
      method: "DELETE"
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Could not delete node registry.");
    }
  };

  const handleRegenApiKey = async (deviceId: string) => {
    const res = await fetch(`/api/devices/${deviceId}/regen-key`, {
      method: "POST"
    });

    if (res.ok) {
      // Re-fetch clean devices
      fetchBaselineData();
    } else {
      const data = await res.json();
      alert(`Key rotation rejected: ${data.error}`);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    const res = await fetch(`/api/data/alerts/${alertId}/resolve`, {
      method: "POST"
    });

    if (!res.ok) {
      const data = await res.json();
      alert(`Alert resolution rejected: ${data.error}`);
    }
  };

  const handleTriggerEmergency = async (payload: {
    deviceId: string;
    eventType: string;
    message: string;
    lat: number;
    lng: number;
    temperature?: number;
    humidity?: number;
  }) => {
    const res = await fetch("/api/iot/trigger-emergency", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Emergency dispatch trigger rejected.");
    }
    const result = await res.json();
    return result;
  };

  // Callback from simulator adjusters to manually simulate firmware reports
  const handleTriggerTelemetryOverride = async (deviceId: string, override: any) => {
    // Generate simulated dynamic handshake or telemetry post directly to the server REST endpoints
    const device = devices.find(d => d.deviceId === deviceId);
    if (!device) return;

    const timestamp = Date.now();
    // Recompute signature to simulate actual ESP32 math
    // sha256(deviceId + ":" + sessionToken + ":" + timestamp + ":" + temperature)
    let dynamicSignature = "";
    try {
      const payloadString = `${deviceId}:${device.sessionToken || 'UNASSIGNED'}:${timestamp}:${override.temper}`;
      const msgBuffer = new TextEncoder().encode(payloadString);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      dynamicSignature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      dynamicSignature = "sim_sig_error_failed";
    }

    try {
      await fetch("/api/iot/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId,
          temperature: override.temper,
          humidity: override.humi,
          status: override.state || 'active',
          lat: override.lat,
          lng: override.lng,
          timestamp,
          sessionToken: device.sessionToken || "invalid_or_expired_or_absent",
          signature: dynamicSignature
        })
      });
    } catch (e) {
      console.error("Forced telemetry submission failed", e);
    }
  };

  const handleLogout = () => {
    setUser(null);
  };

  // Render Logic
  if (!user) {
    if (isRegistering) {
      return (
        <Register
          onRegisterSuccess={() => setIsRegistering(false)}
          onNavigateToLogin={() => setIsRegistering(false)}
        />
      );
    }
    return (
      <Login
        onLoginSuccess={(u) => {
          // Login complete. Set state
          setUser({
            id: u.role === "admin" ? "usr_admin" : "usr_member",
            name: u.name,
            email: u.email,
            role: u.role,
            createdAt: new Date().toISOString()
          });
        }}
        onNavigateToRegister={() => setIsRegistering(true)}
      />
    );
  }

  const activeAlertsCount = alerts.filter(a => !a.resolved).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors duration-300">
      {/* Navbar section */}
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
        alertsCount={activeAlertsCount}
        isVoiceEnabled={isVoiceEnabled}
        onToggleVoice={handleToggleVoice}
      />

      {/* Disconnection Warning Overlay */}
      {isDisconnected && (
        <div className="bg-rose-950/90 border-b border-rose-800 text-rose-200 text-xs font-mono py-2 text-center flex items-center justify-center gap-2 animate-pulse">
          <ServerCrash className="h-4 w-4" />
          Real-time Telemetry Gateway disrupted. Retrying secure websocket/SSE connection...
        </div>
      )}

      {/* Main app panel */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === "dashboard" && (
          <Dashboard
            devices={devices}
            telemetry={telemetry}
            alerts={alerts}
            metrics={metrics}
            selectedDevice={selectedDevice}
            onSelectDevice={setSelectedDevice}
            onResolveAlert={handleResolveAlert}
            isVoiceEnabled={isVoiceEnabled}
            onToggleVoice={handleToggleVoice}
          />
        )}

        {activeTab === "devices" && (
          <Devices
            devices={devices}
            user={user}
            onAddDevice={handleAddDevice}
            onRemoveDevice={handleRemoveDevice}
            onRegenApiKey={handleRegenApiKey}
          />
        )}

        {activeTab === "ai-core" && (
          <AIPredictive
            devices={devices}
          />
        )}

        {activeTab === "complaints" && (
          <Complaints
            devices={devices}
            user={user}
            onTriggerEmergency={handleTriggerEmergency}
          />
        )}

        {activeTab === "lacp" && (
          <LACPInspector />
        )}

        {activeTab === "simulator" && (
          <DeviceSimulator
            devices={devices}
            onTriggerTelemetry={handleTriggerTelemetryOverride}
          />
        )}
      </main>

      {/* Humble Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-[11px] font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Academic Research Project. Lightweight Cryptographic IoT Authentication Protocol (LACP-IoT).</p>
          <div className="flex gap-4">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-500" />
              SaaS Central Encrypted
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
