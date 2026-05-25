import React, { useState } from "react";
import { Device } from "../types";
import { Plus, Trash2, Key, HelpCircle, MapPin, Cpu, CheckCircle, RefreshCcw, Info, Link } from "lucide-react";

interface DevicesProps {
  devices: Device[];
  user: { role: 'admin' | 'user' } | null;
  onAddDevice: (deviceData: { deviceId: string; name: string; locationName: string; lat: number; lng: number; hardwareType: 'ESP32' | 'RaspberryPi' | 'STM32' | 'Arduino' }) => Promise<void>;
  onRemoveDevice: (deviceId: string) => Promise<void>;
  onRegenApiKey: (deviceId: string) => Promise<void>;
}

export default function Devices({ devices, user, onAddDevice, onRemoveDevice, onRegenApiKey }: DevicesProps) {
  const [deviceIdInput, setDeviceIdInput] = useState<string>("");
  const [nameInput, setNameInput] = useState<string>("");
  const [locationNameInput, setLocationNameInput] = useState<string>("");
  const [latInput, setLatInput] = useState<string>("");
  const [lngInput, setLngInput] = useState<string>("");
  const [hardwareType, setHardwareType] = useState<'ESP32' | 'RaspberryPi' | 'STM32' | 'Arduino'>("ESP32");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [err, setErr] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setSuccessMsg("");

    if (!deviceIdInput.trim() || !nameInput.trim() || !locationNameInput.trim()) {
      setErr("Please fulfill all mandatory parameters.");
      return;
    }

    const pathFilter = /^[a-zA-Z0-9_-]+$/;
    if (!pathFilter.test(deviceIdInput)) {
      setErr("Device code must be alpha-numeric characters only (no spaces).");
      return;
    }

    const latitude = parseFloat(latInput) || 12.9716;
    const longitude = parseFloat(lngInput) || 77.5946;

    try {
      await onAddDevice({
        deviceId: deviceIdInput.trim(),
        name: nameInput.trim(),
        locationName: locationNameInput.trim(),
        lat: latitude,
        lng: longitude,
        hardwareType
      });
      setSuccessMsg(`Successfully provisioned hardware. Core initialized.`);
      // Reset inputs
      setDeviceIdInput("");
      setNameInput("");
      setLocationNameInput("");
      setLatInput("");
      setLngInput("");
    } catch (e: any) {
      setErr(e.message || "Failed to process hardware setup.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Intro */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-2xl"></div>
        <h2 className="text-xl font-bold font-sans text-slate-100 flex items-center gap-2">
          <Cpu className="h-5 w-5 text-emerald-400" />
          IoT Transceiver Registry Console
        </h2>
        <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
          Provision, verify, and monitor credentials for field micro-controllers. Operating parameters utilize our Lightweight Authentication and Communication Protocol (LACP-IoT). Stored static API validation keys generate dynamic session states on boot.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Provision Form */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
            <Plus className="h-4.5 w-4.5 text-emerald-400" />
            Provision New Hardware Node
          </span>

          {err && <div className="bg-rose-950/30 border border-rose-900 text-rose-400 text-[11px] p-2.5 rounded-lg mb-3 font-mono">{err}</div>}
          {successMsg && <div className="bg-emerald-950/30 border border-emerald-900 text-emerald-400 text-[11px] p-2.5 rounded-lg mb-3 font-mono">{successMsg}</div>}

          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Unique Device Code Code (ID)</label>
              <input
                type="text"
                required
                value={deviceIdInput}
                onChange={(e) => setDeviceIdInput(e.target.value)}
                placeholder="ESP32_CH_METRO_02"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">Alphanumeric, no spaces. Ex: ESP32_BOARD_01</span>
            </div>

            <div>
              <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Descriptive Device Name</label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Terminal-A Logistics Transceiver"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Physical Installation Site</label>
              <input
                type="text"
                required
                value={locationNameInput}
                onChange={(e) => setLocationNameInput(e.target.value)}
                placeholder="Chennai Central Depot Site C"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Inception Latitude</label>
                <input
                  type="text"
                  value={latInput}
                  onChange={(e) => setLatInput(e.target.value)}
                  placeholder="13.0827"
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Inception Longitude</label>
                <input
                  type="text"
                  value={lngInput}
                  onChange={(e) => setLngInput(e.target.value)}
                  placeholder="80.2707"
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase font-mono text-slate-400 block mb-1">Chipset Processing Core</label>
              <select
                value={hardwareType}
                onChange={(e) => setHardwareType(e.target.value as any)}
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
              >
                <option value="ESP32">ESP32 (Tensilica dual-core 240MHz)</option>
                <option value="RaspberryPi">Raspberry Pi (Cortex Broadcom)</option>
                <option value="STM32">STM32 (ARM Cortex-M Hardware)</option>
                <option value="Arduino">Arduino Core (ATmega micro controller)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition duration-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Cpu className="h-4 w-4" />
              Register Cryptographic Node
            </button>
          </form>
        </div>

        {/* Device Matrix Grid */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl lg:col-span-2">
          <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
            <Key className="h-4.5 w-4.5 text-emerald-400" />
            Provisioned Micro-controller Index
          </span>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 text-[10px] uppercase font-semibold">
                  <th className="py-2.5">Node ID</th>
                  <th>Specifications</th>
                  <th>Location & coordinates</th>
                  <th>Dynamic Authentication Key (Static)</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {devices.map(device => (
                  <tr key={device.deviceId} className="hover:bg-slate-950/25 transition">
                    <td className="py-3.5 pr-2">
                      <p className="font-bold text-slate-200">{device.deviceId}</p>
                      <span className="text-[10px] text-slate-500">{device.hardwareType}</span>
                    </td>
                    <td>
                      <p className="font-sans text-slate-300 max-w-[150px] truncate" title={device.name}>{device.name}</p>
                      <span className="text-[9px] text-slate-500">{device.ipAddress}</span>
                    </td>
                    <td>
                      <p className="font-sans text-slate-400 max-w-[150px] truncate" title={device.locationName}>{device.locationName}</p>
                      <span className="text-[9px] text-slate-500">[{device.lat.toFixed(3)}, {device.lng.toFixed(3)}]</span>
                    </td>
                    <td className="relative">
                      <div className="flex items-center gap-1">
                        <span className="bg-slate-950 border border-slate-800 text-emerald-400 px-2 py-1 rounded text-[10px] font-mono select-all">
                          {device.apiKey.substring(0, 16)}...
                        </span>
                        <button
                          onClick={() => handleCopy(device.apiKey)}
                          className="hover:text-white p-1 hover:bg-slate-800 rounded transition text-slate-500"
                          title="Copy secure Api key for microcontroller"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {copiedKey === device.apiKey && (
                        <span className="absolute left-[36px] top-[-10px] text-[9px] bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded font-bold shadow animate-bounce">
                          Copied!
                        </span>
                      )}
                    </td>
                    <td className="text-right space-x-1.5">
                      <button
                        onClick={() => onRegenApiKey(device.deviceId)}
                        className="hover:text-emerald-400 p-1.5 hover:bg-slate-800 rounded transition duration-150 inline-flex"
                        title="Rotate key and revoke existing token states"
                      >
                        <RefreshCcw className="h-3.5 w-3.5 text-slate-500 hover:text-emerald-400" />
                      </button>
                      <button
                        onClick={() => onRemoveDevice(device.deviceId)}
                        className="hover:text-red-400 p-1.5 hover:bg-slate-800 rounded transition duration-150 inline-flex"
                        title="Remove device from SaaS telemetry loops"
                        disabled={user?.role !== 'admin' && devices.length <= 3} // protect default nodes unless admin
                      >
                        <Trash2 className="h-3.5 w-3.5 text-slate-500 hover:text-red-400" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
