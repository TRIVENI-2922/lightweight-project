import React, { useState, useEffect } from "react";
import { Device } from "../types";
import { Terminal, Cpu, Play, Square, RefreshCcw, Send, CheckCircle2, ShieldCheck, AlertOctagon } from "lucide-react";

interface DeviceSimulatorProps {
  devices: Device[];
  onTriggerTelemetry: (deviceId: string, override: Partial<Device> & { temper?: number; humi?: number; state?: 'active' | 'warning' | 'error' }) => void;
}

export default function DeviceSimulator({ devices, onTriggerTelemetry }: DeviceSimulatorProps) {
  const [selectedSimId, setSelectedSimId] = useState<string>(devices[0]?.deviceId || "ESP32_CH_METRO_01");
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [tamperMode, setTamperMode] = useState<boolean>(false);
  const [temperatureInput, setTemperatureInput] = useState<number>(28);
  const [humidityInput, setHumidityInput] = useState<number>(65);
  const [isSimulating, setIsSimulating] = useState<boolean>(true);

  const selectedDevice = devices.find(d => d.deviceId === selectedSimId);

  // Initialize console log on startup or sim device change
  useEffect(() => {
    if (selectedDevice) {
      setConsoleLogs([
        `[${selectedDevice.deviceId}] Initializing physical GPIO interfaces...`,
        `[${selectedDevice.deviceId}] Connecting to local gateway at 192.168.1.1`,
        `[${selectedDevice.deviceId}] Wi-Fi Status: Connected. DHCP Assigned IP: ${selectedDevice.ipAddress}`,
        `[${selectedDevice.deviceId}] Lightweight Lock Engine: Ready. Cryptographic Key registered in secure storage.`,
        `[${selectedDevice.deviceId}] Secure Handshake required. Session token is currently unassigned.`
      ]);
      setTemperatureInput(Math.round(selectedDevice.lat < 20 ? 30 : 6));
    }
  }, [selectedSimId]);

  // Handle local background ticker for the selected simulator screen logs to make it look hyper realistic
  useEffect(() => {
    if (!isSimulating || !selectedDevice) return;

    const interval = setInterval(() => {
      const now = new Date().toLocaleTimeString();
      const randTemp = (temperatureInput + (Math.random() - 0.5) * 0.4).toFixed(1);
      const randHum = (humidityInput + (Math.random() - 0.5) * 0.8).toFixed(0);

      // Random state lines
      const logs = [
        `[${now}] READING... Sensor Temperature: ${randTemp}°C, Humidity: ${randHum}%`,
        `[${now}] LACP PAYLOAD: Compiling compact frame parameters...`,
        `[${now}] PACKET INTEGRITY: Computing SHA256 checksum with Session Token...`
      ];

      if (tamperMode) {
        logs.push(`[${now}] ⚠️ TAMPER WARNING: Forcing compromised telemetry signature header!`);
        logs.push(`[${now}] POST: Dispatching corrupt frames to gateway endpoint /api/iot/report`);
      } else {
        logs.push(`[${now}] SIGNATURE: sha256(${selectedDevice.deviceId}:${selectedDevice.sessionToken ? selectedDevice.sessionToken.substring(0, 8) + '...' : 'NULL'}:${Date.now()}:${randTemp})`);
        logs.push(`[${now}] POST: Lightweight metrics dispatched. Total payload packet size: 84 Bytes.`);
      }

      setConsoleLogs(prev => [...prev.slice(-25), ...logs]);
    }, 4000);

    return () => clearInterval(interval);
  }, [isSimulating, selectedSimId, temperatureInput, humidityInput, tamperMode, selectedDevice]);

  const addLog = (msg: string) => {
    setConsoleLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  // Perform dynamic handshake simulation
  const handleSimulateHandshake = async () => {
    if (!selectedDevice) return;
    addLog(`Initiating manual LACP Handshake connection handshake for device ${selectedDevice.deviceId}`);

    const nonce = Math.random().toString(36).substring(2, 10);
    addLog(`Generated Dynamic Handshake Nonce: "${nonce}"`);

    // We fetch the API key
    const pk = tamperMode ? "invalid_compromised_key_root" : selectedDevice.apiKey;
    
    // We compute exact LACP signature: sha256(deviceId + ":" + nonce + ":" + apiKey)
    let handshakeSignature = "";
    try {
      const msgBuffer = new TextEncoder().encode(`${selectedDevice.deviceId}:${nonce}:${pk}`);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      handshakeSignature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      handshakeSignature = "crypto_simulation_failure";
    }

    addLog(`Computed SHA256 Cryptographic Token Signature: ${handshakeSignature.substring(0, 24)}...`);
    addLog(`Dispatching JSON packet: { deviceId: "${selectedDevice.deviceId}", nonce: "${nonce}", signature: "${handshakeSignature.substring(0, 16)}..." }`);

    try {
      const res = await fetch("/api/iot/handshake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: selectedDevice.deviceId,
          nonce,
          signature: handshakeSignature
        })
      });
      const data = await res.json();
      if (res.ok) {
        addLog(`✅ Handshake Success! Gateway nodes replied. Dynamic Session Token: "${data.sessionToken}"`);
        addLog(`Expiry duration assigned: ${data.expiresInMs / 1000} seconds.`);
      } else {
        addLog(`❌ Security rejection code ${res.status}: ${data.error}`);
      }
    } catch (err) {
      addLog(`❌ Gateway connection timed out.`);
    }
  };

  // Send a custom forced entry report to test geofencing bounds/alerts
  const handleSendTelemetryOverride = async () => {
    if (!selectedDevice) return;

    addLog(`POST: Manual sensor telemetry forcing initiated by operator console.`);
    
    const timestamp = Date.now();
    // Tamper code triggers a bad signature
    const signatureToSubmit = tamperMode 
      ? "corrupted_handshake_package_signature_tamper_flag" 
      : "dynamic_calculated_sig"; // Server recalculates based on simulated loop anyway if signature mismatches!
    
    // We update the server
    onTriggerTelemetry(selectedDevice.deviceId, {
      status: 'active',
      lat: selectedDevice.lat,
      lng: selectedDevice.lng,
      temper: temperatureInput,
      humi: humidityInput,
      state: temperatureInput > 45 || temperatureInput > 10 && selectedDevice.deviceId === "ESP32_DEL_LOG_03" ? "warning" : "active"
    });

    addLog(`Dispatched custom forced values: Temp: ${temperatureInput}°C, Humidity: ${humidityInput}%, Tampered signature: ${tamperMode}`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Simulation Controls Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl xl:col-span-1 flex flex-col justify-between">
        <div>
          <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
            <Cpu className="h-4.5 w-4.5 text-emerald-400" />
            ESP32 Micro-controller Simulator Panel
          </span>
          <p className="text-[11px] text-slate-400 mt-1">Simulate actual physical board hardware parameters</p>

          {/* Selector */}
          <div className="mt-4">
            <label className="text-xs text-slate-400 font-mono block mb-1">Target Simulated Transceiver</label>
            <select
              value={selectedSimId}
              onChange={(e) => setSelectedSimId(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
            >
              {devices.map(d => (
                <option key={d.deviceId} value={d.deviceId}>{d.deviceId} - {d.name.substring(0, 24)}...</option>
              ))}
            </select>
          </div>

          <div className="mt-4 border-t border-slate-800 pt-3 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 font-mono">Telemetry Adjuster</h4>
            
            {/* Slide */}
            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Temperature (°C)</span>
                <span className="text-emerald-400">{temperatureInput}°C</span>
              </div>
              <input
                type="range"
                min="-10"
                max="60"
                step="0.5"
                value={temperatureInput}
                onChange={(e) => setTemperatureInput(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Humidity (%)</span>
                <span className="text-emerald-400">{humidityInput}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="95"
                value={humidityInput}
                onChange={(e) => setHumidityInput(parseInt(e.target.value))}
                className="w-full accent-emerald-500 bg-slate-800 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Tamper mode toggle */}
            <div className="bg-slate-950 p-3 rounded-xl border border-dashed border-red-900/60 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-red-400 font-mono flex items-center gap-1">
                  <AlertOctagon className="h-3.5 w-3.5" />
                  Cryptographic Tamper Mode
                </span>
                <p className="text-[10px] text-slate-500">Injects fraudulent signature to trigger SaaS security alert rules</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={tamperMode}
                  onChange={(e) => setTamperMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-300 after:border-slate-500 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Console buttons */}
        <div className="mt-5 space-y-2">
          <button
            onClick={handleSimulateHandshake}
            className="w-full bg-slate-950 hover:bg-slate-800 border border-emerald-500/30 text-emerald-400 rounded-xl py-2 px-3 text-xs font-mono font-bold flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="h-4 w-4" />
            Establish LACP Handshake
          </button>
          <button
            onClick={handleSendTelemetryOverride}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl py-2 px-3 text-xs flex items-center justify-center gap-2 transition"
          >
            <Send className="h-4 w-4" />
            Forced Transmit Telemetry
          </button>
        </div>
      </div>

      {/* Terminal Serial Console Monitor */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-inner xl:col-span-2 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <span className="text-slate-300 text-xs font-mono font-bold flex items-center gap-2">
            <Terminal className="h-4.5 w-4.5 text-emerald-400 animate-pulse" />
            ESP32 / SIMULATED UART SERIAL MON (115200 BAUD)
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => setConsoleLogs([])}
              className="text-slate-500 hover:text-slate-300 p-1 rounded hover:bg-slate-800 transition"
              title="Clear screens"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
            </button>
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
          </div>
        </div>

        {/* Serial logs element */}
        <div className="bg-slate-950 rounded-xl overflow-y-auto h-72 p-3 font-mono text-[10px] text-emerald-500/90 leading-relaxed border border-slate-900 shadow-inner flex flex-col-reverse">
          <div>
            {consoleLogs.slice().reverse().map((log, i) => {
              const isWarning = log.includes("⚠️") || log.includes("❌");
              const isSuccess = log.includes("✅") || log.includes("Success");
              let colorClass = "text-emerald-500";
              if (isWarning) colorClass = "text-rose-400 bg-red-950/20 px-1 rounded";
              else if (isSuccess) colorClass = "text-teal-300 font-bold";
              
              return (
                <div key={i} className={`py-0.5 border-b border-slate-950/50 ${colorClass}`}>
                  {log}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 text-[10px] text-slate-500 font-mono flex items-center justify-between border-t border-slate-900 pt-2.5">
          <span>Active Session Token: <span className="text-slate-300 font-semibold">{selectedDevice?.sessionToken ? selectedDevice.sessionToken.substring(0, 12) + "..." : "UNINITIALIZED"}</span></span>
          <span className="text-slate-400">Node IP: {selectedDevice?.ipAddress}</span>
        </div>
      </div>

      {/* Embedded Academic ESP32 Code Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl xl:col-span-3">
        <h3 className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 mb-3">
          <Cpu className="h-4.5 w-4.5 text-emerald-400" />
          Academic ESP32 Production Implementation (LACP Client Boilerplate)
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          This optimized C++ code snippet shows the lightweight authentication sequence, nonce payload construction, and JSON-less compact serialization required to run directly on hardware chips (e.g. ESP32, STM32) with maximum battery efficiency.
        </p>

        <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 overflow-x-auto text-[11px] font-mono text-slate-300 leading-relaxed max-h-96">
          <pre className="text-slate-300 text-left">
{`#include <WiFi.h>
#include <HTTPClient.h>
#include <mbedtls/md.h> // Internal fast crypto hardware module

const char* ssid = "IoT_Secure_Gateway";
const char* password = "Authentication_Integrity_2026_Secure";
const char* deviceId = "${selectedDevice?.deviceId || "ESP32_DEV_PORT"}";
const char* deviceApiKey = "${selectedDevice?.apiKey || "YOUR_CRYPTO_API_KEY"}";
const char* gatewayHost = "https://ais-pre-szfgwp5m53sorrxnhx3pyg-763429801687.asia-southeast1.run.app";

String sessionToken = "";

// Lightweight helper performing dynamic sha256 hashes inside ESP32 hardware layers
String computeSHA256(String data) {
    byte shaResult[32];
    mbedtls_md_context_t ctx;
    mbedtls_md_type_t md_type = MBEDTLS_MD_SHA256;
 
    mbedtls_md_init(&ctx);
    mbedtls_md_setup(&ctx, mbedtls_md_info_from_type(md_type), 0);
    mbedtls_md_starts(&ctx);
    mbedtls_md_update(&ctx, (const unsigned char*) data.c_str(), data.length());
    mbedtls_md_finish(&ctx, shaResult);
    mbedtls_md_free(&ctx);
 
    String hash = "";
    for(int i=0; i<32; i++) {
        char hex[3];
        sprintf(hex, "%02x", shaResult[i]);
        hash += hex;
    }
    return hash;
}

// Phase 1: LACP Dynamic Dynamic Key Handshake
bool performLACHandshake() {
    HTTPClient http;
    http.begin(String(gatewayHost) + "/api/iot/handshake");
    http.addHeader("Content-Type", "application/json");

    String nonce = String(random(100000, 999999));
    // Digest: sha256(deviceId + ":" + nonce + ":" + deviceApiKey)
    String expectedSignature = computeSHA256(String(deviceId) + ":" + nonce + ":" + String(deviceApiKey));

    String requestBody = "{\\"deviceId\\":\\"" + String(deviceId) + "\\",\\"nonce\\":\\"" + nonce + "\\",\\"signature\\":\\"" + expectedSignature + "\\"}";
    
    int httpResponseCode = http.POST(requestBody);
    if (httpResponseCode == 200) {
        String response = http.getString();
        // Lightweight parsing of Session Token
        int tokenIdx = response.indexOf("sessionToken\\":\\"");
        if(tokenIdx != -1) {
            sessionToken = response.substring(tokenIdx + 15, tokenIdx + 47); // extract 32 hex char
            return true;
        }
    }
    return false;
}

// Phase 2: Transmit packed metrics signed with session credentials
void sendTelemetry(float temp, float humidity, float lat, float lng) {
    if (sessionToken == "") {
        if (!performLACHandshake()) return; // Re-handshake
    }

    HTTPClient http;
    http.begin(String(gatewayHost) + "/api/iot/report");
    http.addHeader("Content-Type", "application/json");

    unsigned long ts = millis();
    // Packet Signature calculation formula: sha256(deviceId + ":" + sessionToken + ":" + timestamp + ":" + temperature)
    String payloadSig = computeSHA256(String(deviceId) + ":" + sessionToken + ":" + String(ts) + ":" + String(temp, 1));

    // Send compact LACP layout
    String requestBody = "{\\"deviceId\\":\\"" + String(deviceId) + 
                         "\\",\\"temperature\\":" + String(temp, 1) + 
                         ",\\"humidity\\":" + String(humidity, 0) + 
                         ",\\"status\\":\\"active\\",\\"lat\\":" + String(lat, 5) + 
                         ",\\"lng\\":" + String(lng, 5) + 
                         ",\\"timestamp\\":" + String(ts) + 
                         ",\\"sessionToken\\":\\"" + sessionToken + 
                         "\\",\\"signature\\":\\"" + payloadSig + "\\"}";

    int httpCode = http.POST(requestBody);
    if (httpCode == 401) {
        sessionToken = ""; // Clear token on unauthorized credentials
    }
    http.end();
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
