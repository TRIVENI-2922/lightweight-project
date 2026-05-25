import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from "recharts";
import { Telemetry } from "../types";
import { Activity, ShieldCheck, Database, HardDrive, Network } from "lucide-react";

interface AnalyticsChartsProps {
  telemetry: Telemetry[];
  selectedDeviceId?: string;
}

export default function AnalyticsCharts({ telemetry, selectedDeviceId }: AnalyticsChartsProps) {
  // Filter telemetry logs for the selected device or show overall last 20
  const filteredLogs = selectedDeviceId
    ? telemetry.filter(t => t.deviceId === selectedDeviceId).slice(-15)
    : telemetry.slice(-20);

  // Map logs to clean charting structures
  const chartData = filteredLogs.map(log => ({
    time: new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    temp: parseFloat(log.temperature.toFixed(1)),
    humidity: Math.round(log.humidity),
    deviceId: log.deviceId,
    originalBytes: log.packetSizeOriginal,
    lacpBytes: log.packetSizeLACP,
  }));

  // Protocol savings calculation
  const totalOriginalBytes = filteredLogs.reduce((acc, curr) => acc + curr.packetSizeOriginal, 0);
  const totalLACPBytes = filteredLogs.reduce((acc, curr) => acc + curr.packetSizeLACP, 0);
  const savedBytes = totalOriginalBytes - totalLACPBytes;
  const savingPercent = totalOriginalBytes > 0 ? (savedBytes / totalOriginalBytes) * 100 : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Live Temperature & Humidity */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-emerald-400" />
              Live Telemetry Stream ({selectedDeviceId ? selectedDeviceId : "All Nodes"})
            </span>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
              Real-time Sensors
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Historical plot representing the latest sensor packets</p>
        </div>

        <div className="h-64 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
              Waiting for telemetry handshake packets...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" style={{ fontSize: "10px", fontFamily: "monospace" }} />
                <YAxis stroke="#64748b" style={{ fontSize: "10px", fontFamily: "monospace" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#f8fafc", borderRadius: "10px" }}
                  labelClassName="font-mono text-[10px] text-slate-400"
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "11px", fontFamily: "sans-serif", color: "#94a3b8" }} />
                <Area type="monotone" dataKey="temp" name="Temperature (°C)" stroke="#f59e0b" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={2} />
                <Area type="monotone" dataKey="humidity" name="Humidity (%)" stroke="#10b981" fillOpacity={1} fill="url(#colorHum)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Chart 2: LACP Bandwidth Savings */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
              <Network className="h-4.5 w-4.5 text-emerald-400" />
              LACP Protocol Bandwidth Audit (Bytes comparison)
            </span>
            <div className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
              -{savingPercent.toFixed(1)}% Overhead Redux
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Academic benchmark showcasing the savings of LACP compression over unoptimized raw JSON</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4 text-center font-mono text-xs">
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            <p className="text-slate-500 text-[9px] uppercase tracking-wider font-semibold">Standard Bytes</p>
            <p className="text-slate-200 mt-0.5 font-bold">{totalOriginalBytes} B</p>
          </div>
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
            <p className="text-emerald-500 text-[9px] uppercase tracking-wider font-semibold">LACP Packed</p>
            <p className="text-emerald-400 mt-0.5 font-bold">{totalLACPBytes} B</p>
          </div>
          <div className="bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-500/20 text-emerald-400">
            <p className="text-emerald-500 text-[9px] uppercase tracking-wider font-semibold">Data Saved</p>
            <p className="font-bold mt-0.5">{savedBytes} B</p>
          </div>
        </div>

        <div className="h-48 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
              Awaiting payload sizing parameters...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.slice(-10)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" style={{ fontSize: "10px", fontFamily: "monospace" }} />
                <YAxis stroke="#64748b" style={{ fontSize: "10px", fontFamily: "monospace" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#f8fafc", borderRadius: "10px" }}
                  labelClassName="font-mono text-[10px]"
                />
                <Legend iconType="square" wrapperStyle={{ fontSize: "11px", fontFamily: "sans-serif" }} />
                <Bar dataKey="originalBytes" name="Standard REST Body payload (JSON)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lacpBytes" name="LACP Cryptographic Compact Payload" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
