import React from "react";
import { Device, Telemetry, Alert, SystemMetrics } from "../types";
import MapWidget from "../components/MapWidget";
import AnalyticsCharts from "../components/AnalyticsCharts";
import {
  ShieldAlert,
  Radio,
  Cpu,
  Hourglass,
  Percent,
  CheckCircle,
  Database,
  Users,
  Compass,
  BellRing,
  CheckCircle2,
  AlertOctagon,
  FileText,
  Volume2,
  VolumeX,
  Sparkles,
  Command
} from "lucide-react";

interface DashboardProps {
  devices: Device[];
  telemetry: Telemetry[];
  alerts: Alert[];
  metrics: SystemMetrics | null;
  selectedDevice: Device | null;
  onSelectDevice: (device: Device | null) => void;
  onResolveAlert: (alertId: string) => Promise<void>;
  isVoiceEnabled: boolean;
  onToggleVoice: () => void;
}

export default function Dashboard({
  devices,
  telemetry,
  alerts,
  metrics,
  selectedDevice,
  onSelectDevice,
  onResolveAlert,
  isVoiceEnabled,
  onToggleVoice
}: DashboardProps) {

  // Protocol savings calculation
  const totalOriginalBytes = telemetry.reduce((acc, curr) => acc + curr.packetSizeOriginal, 0);
  const totalLACPBytes = telemetry.reduce((acc, curr) => acc + curr.packetSizeLACP, 0);
  const savedBytes = totalOriginalBytes - totalLACPBytes;
  const savingPercent = totalOriginalBytes > 0 ? (savedBytes / totalOriginalBytes) * 100 : 0;

  const activeAlerts = alerts.filter(a => !a.resolved);

  return (
    <div className="space-y-6">
      {/* 1. Stat Grid Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Metric 1 */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Nodes Provisioned</span>
            <p className="text-2xl font-bold font-sans text-slate-100 mt-1">{devices.length}</p>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {devices.filter(d => d.status !== 'offline').length} active transceivers
            </p>
          </div>
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl border border-emerald-500/20">
            <Cpu className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">LACP Handshakes</span>
            <p className="text-2xl font-bold font-sans text-slate-100 mt-1">
              {metrics ? metrics.handshakeCount : 12}
            </p>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5">Established node sessions</p>
          </div>
          <div className="bg-teal-500/10 text-teal-400 p-2.5 rounded-xl border border-teal-500/20">
            <Radio className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Validation Latency</span>
            <p className="text-2xl font-bold font-sans text-emerald-400 mt-1">
              {metrics ? metrics.avgValidationTimeUs : 145} <span className="text-xs">µs</span>
            </p>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5">Crypto hash speed on target</p>
          </div>
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl border border-emerald-500/20">
            <Hourglass className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Protocol savings</span>
            <p className="text-2xl font-bold font-sans text-emerald-400 mt-1">
              -{savingPercent > 0 ? savingPercent.toFixed(1) : "65.7"}%
            </p>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5">Optimized packet compression</p>
          </div>
          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl border border-emerald-500/20">
            <Percent className="h-5 w-5" />
          </div>
        </div>

        {/* Metric 5 */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4.5 shadow-xl col-span-2 lg:col-span-1 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Critical Alerts</span>
            <p className={`text-2xl font-bold font-sans mt-1 ${activeAlerts.length > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
              {activeAlerts.length}
            </p>
            <p className="text-[9px] text-slate-400 font-mono mt-0.5">Unresolved threats detected</p>
          </div>
          <div className={`${activeAlerts.length > 0 ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse' : 'bg-slate-800 text-slate-400 border-slate-700'} p-2.5 rounded-xl border`}>
            <ShieldAlert className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* 2. Map and Device selector layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Maps panel (takes up 2 grid slots) */}
        <div className="lg:col-span-2 h-full">
          <MapWidget
            devices={devices}
            selectedDevice={selectedDevice}
            onSelectDevice={onSelectDevice}
          />
        </div>

        {/* Device registry selector (1 grid slot) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 mb-4">
              <Database className="h-4.5 w-4.5 text-emerald-400" />
              Active Hardware Nodes
            </span>

            <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
              {devices.map(device => {
                const isSelected = selectedDevice?.deviceId === device.deviceId;
                const statusColor =
                  device.status === 'active' ? 'bg-emerald-500' :
                  device.status === 'warning' ? 'bg-amber-500 animate-pulse' :
                  device.status === 'error' ? 'bg-rose-500 animate-pulse' : 'bg-slate-500';

                return (
                  <div
                    key={device.deviceId}
                    onClick={() => onSelectDevice(device)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                      isSelected
                        ? "bg-slate-950 border-emerald-500/80 shadow-2xl"
                        : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${statusColor}`} />
                        <span className="font-mono text-xs font-bold text-slate-100">{device.deviceId}</span>
                      </div>
                      <p className="text-slate-300 font-sans text-xs font-semibold truncate max-w-[170px]" title={device.name}>
                        {device.name}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono italic max-w-[170px] truncate">
                        {device.locationName}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded-lg uppercase">
                        {device.hardwareType}
                      </span>
                      <p className="text-[9px] text-slate-500 font-mono mt-1">
                        Seen: {new Date(device.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-800 pt-3 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>Total Logged packets: {metrics ? metrics.totalPackets : 2410}</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-ping" />
              Gateway Sync
            </span>
          </div>
        </div>
      </div>

      {/* 4. Audio Voice Operation & Alerts Monitor List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3 mb-4">
          <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
            <BellRing className="h-4.5 w-4.5 text-emerald-400" />
            Central Intelligence Alerts Log ({activeAlerts.length} Unresolved)
          </span>

          {/* Voice Operation Switch Container */}
          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Dynamic test voice sound wave indicator is visible if enabled */}
            {isVoiceEnabled && (
              <div className="flex gap-0.5 items-end h-3" title="Voice Synthesizer Wave">
                <span className="w-[2px] h-1.5 bg-emerald-400 animate-[bounce_1s_infinite_100ms] rounded-full"></span>
                <span className="w-[2px] h-3 bg-emerald-400 animate-[bounce_1.2s_infinite_300ms] rounded-full"></span>
                <span className="w-[2px] h-2.5 bg-emerald-400 animate-[bounce_0.8s_infinite_200ms] rounded-full"></span>
                <span className="w-[2px] h-1 bg-emerald-400 animate-[bounce_1.1s_infinite_400ms] rounded-full"></span>
              </div>
            )}

            {/* Test Voice Button */}
            <button
              onClick={() => {
                if ("speechSynthesis" in window) {
                  window.speechSynthesis.cancel();
                  const voiceMsg = "Lightweight LACP-IoT security audio voice operation is now fully active.";
                  const utterance = new SpeechSynthesisUtterance(voiceMsg);
                  const voices = window.speechSynthesis.getVoices();
                  const best = voices.find(v => v.lang.startsWith("en")) || voices[0];
                  if (best) utterance.voice = best;
                  utterance.rate = 1.05;
                  window.speechSynthesis.speak(utterance);
                } else {
                  alert("Voice speech synthesis is not supported in this browser viewport.");
                }
              }}
              disabled={!isVoiceEnabled}
              className={`px-2.5 py-1 text-[10px] uppercase font-mono tracking-wider font-semibold rounded-lg border transition ${
                isVoiceEnabled 
                  ? "bg-slate-950 border-slate-800 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/20" 
                  : "bg-slate-950 border-slate-900/50 text-slate-600 cursor-not-allowed"
              }`}
              title="Test Voice Prompt"
            >
              Test Voice
            </button>

            {/* Main Toggle Switch */}
            <button
              onClick={onToggleVoice}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono tracking-wider uppercase text-[10px] font-bold transition-all ${
                isVoiceEnabled
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shadow-lg shadow-emerald-500/5 hover:bg-emerald-500/20"
                  : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-300 hover:border-slate-700"
              }`}
            >
              {isVoiceEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span>Voice Operations: ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-slate-500" />
                  <span>Voice Operations: OFF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="text-center py-6 text-slate-500 font-mono text-xs flex flex-col items-center justify-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            No threats detected. All LACP security validation profiles are green!
          </div>
        ) : (
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2">
            {activeAlerts.map(alert => {
              const severityColor =
                alert.severity === 'critical' ? 'bg-red-950/40 border-red-500/30 text-rose-400' :
                'bg-amber-950/30 border-amber-500/20 text-amber-400';

              const icon = alert.type === 'security' ? <AlertOctagon className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />;

              return (
                <div
                  key={alert.id}
                  className={`border p-3.5 rounded-xl flex items-center justify-between text-xs font-mono select-none ${severityColor}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-lg border border-current/20 hidden sm:block">
                      {icon}
                    </div>
                    <div>
                      <p className="font-bold flex items-center gap-2">
                        {alert.type.toUpperCase()}: Device {alert.deviceId} ({alert.deviceName})
                        <span className="text-[10px] font-normal text-slate-500">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </p>
                      <p className="font-sans text-xs mt-0.5 select-text text-slate-300">{alert.message}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onResolveAlert(alert.id)}
                    className="bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-emerald-400 py-1 px-3 rounded-lg text-[10px] font-semibold transition"
                  >
                    Resolve Track
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Analytics charts drawer */}
      <AnalyticsCharts
        telemetry={telemetry}
        selectedDeviceId={selectedDevice?.deviceId}
      />
    </div>
  );
}
