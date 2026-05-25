import React, { useState, useEffect } from "react";
import { Device, Complaint } from "../types";
import { 
  ShieldAlert, 
  MapPin, 
  Send, 
  CheckCircle, 
  Phone, 
  Volume2, 
  Mail, 
  MessageSquare, 
  AlertTriangle, 
  Search, 
  Clock, 
  FileSpreadsheet,
  Activity,
  User,
  ShieldCheck,
  Zap,
  Info
} from "lucide-react";

interface ComplaintsProps {
  devices: Device[];
  user: { name: string; email: string };
  onTriggerEmergency: (data: {
    deviceId: string;
    eventType: string;
    message: string;
    lat: number;
    lng: number;
    temperature?: number;
    humidity?: number;
  }) => Promise<any>;
}

export default function Complaints({ devices, user, onTriggerEmergency }: ComplaintsProps) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Emergency injection form states
  const [targetDeviceId, setTargetDeviceId] = useState<string>(devices[0]?.deviceId || "ESP32_CH_METRO_01");
  const [eventType, setEventType] = useState<string>("Unauthorized Access Intrusion");
  const [customMessage, setCustomMessage] = useState<string>("Motion sensor threshold tripped in restricted warehouse zone.");
  const [customLat, setCustomLat] = useState<string>("");
  const [customLng, setCustomLng] = useState<string>("");
  const [customTemp, setCustomTemp] = useState<string>("34.5");
  const [customHum, setCustomHum] = useState<string>("78");
  const [injectionSuccess, setInjectionSuccess] = useState<string>("");

  const selectedDeviceForForm = devices.find(d => d.deviceId === targetDeviceId);

  // Set form coordinates to match device presets if selected
  useEffect(() => {
    if (selectedDeviceForForm) {
      setCustomLat(selectedDeviceForForm.lat.toString());
      setCustomLng(selectedDeviceForForm.lng.toString());
    }
  }, [targetDeviceId]);

  const loadComplaintsData = async () => {
    try {
      const [resCmp, resNotif] = await Promise.all([
        fetch("/api/data/complaints"),
        fetch("/api/data/notifications")
      ]);
      if (resCmp.ok) setComplaints(await resCmp.json());
      if (resNotif.ok) setNotifications(await resNotif.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadComplaintsData();
    // Warm polling every 3.5 seconds
    const interval = setInterval(loadComplaintsData, 3500);
    return () => clearInterval(interval);
  }, []);

  const handleInjectEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDeviceId || !eventType) return;

    setIsLoading(true);
    setInjectionSuccess("");
    try {
      const payload = {
        deviceId: targetDeviceId,
        eventType,
        message: customMessage,
        lat: parseFloat(customLat) || (selectedDeviceForForm?.lat || 13.0827),
        lng: parseFloat(customLng) || (selectedDeviceForForm?.lng || 80.2707),
        temperature: parseFloat(customTemp) || 31.2,
        humidity: parseFloat(customHum) || 65
      };

      const result = await onTriggerEmergency(payload);
      setInjectionSuccess(`Successfully logged entry ${result.complaint.id}. Despatching police unit: ${result.complaint.policeStation.name}.`);
      setCustomMessage("");
      loadComplaintsData();
    } catch (err: any) {
      alert("Emergency simulation call failed: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveComplaint = async (id: string) => {
    try {
      const res = await fetch(`/api/data/complaints/${id}/resolve`, {
        method: "POST"
      });
      if (res.ok) {
        setComplaints(prev => prev.map(c => {
          if (c.id === id) return { ...c, status: 'RESOLVED' };
          return c;
        }));
        loadComplaintsData();
      }
    } catch (e) {
      console.warn(e);
    }
  };

  const filteredComplaints = complaints.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      c.deviceId.toLowerCase().includes(q) ||
      c.alertType.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q) ||
      c.policeStation.name.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Overview Intro Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-rose-500 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-full animate-pulse">
              INTELLIGENT SECURE INCIDENT MANAGEMENT
            </span>
            <span className="text-[10px] bg-slate-950 font-mono text-slate-400 px-2.5 py-1 rounded-full border border-slate-800">
              ACTIVE NODE LOG
            </span>
          </div>
          <h2 className="text-2xl font-bold font-sans text-slate-100 mt-2">
            Automated Police Dispatch & Emergency Administration
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl mt-1.5 leading-relaxed">
            Whenever a remote hardware node senses critical physical breaches (such as security intrusion, device vandalism, coordinates geo-fence leakage, core overheating, or device tampering), LACP-IoT triggers the emergency responder protocol. Exact GPS values are geocoded, nearest police stations are queried, AI classifications estimate potential threat values, and secure complaint logs are transmitted instantly to dispatch partners.
          </p>
        </div>
        <div className="absolute top-0 right-0 h-full w-1/3 bg-radial from-rose-500/5 to-transparent pointer-events-none" />
      </div>

      {/* Primary Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 1. Incident Signal Injection Terminal (Left Column) */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <span className="text-slate-200 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
                <Zap className="h-4.5 w-4.5 text-rose-500 animate-pulse" />
                Incident Injector Console
              </span>
              <span className="text-[9px] bg-rose-500/10 text-rose-400 font-mono px-2 py-0.5 rounded border border-rose-500/20">
                LACP TESTBED
              </span>
            </div>

            <form onSubmit={handleInjectEmergency} className="space-y-3.5">
              {/* Select device */}
              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Target IoT Device</label>
                <select
                  value={targetDeviceId}
                  onChange={(e) => setTargetDeviceId(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-rose-500"
                >
                  {devices.map(d => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.deviceId} ({d.name.substring(0, 18)}...)
                    </option>
                  ))}
                </select>
              </div>

              {/* Threat Incident Selection */}
              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Emergency Event Type</label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-rose-500"
                >
                  <option value="Intrusion Breach Detected">Intrusion Breach Detected</option>
                  <option value="Device Tampering Attempt">Device Tampering Attempt</option>
                  <option value="Smoke & Thermal Spikes Level exceeds limit">Smoke & Thermal Spikes</option>
                  <option value="Vandalism/Motion Sensor Tripped">Vandalism/Motion Sensor</option>
                  <option value="Unauthorized Hardware Handshake Attempt">Unauthorized Signature Hijack</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">SaaS Incident Logs</label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:border-rose-500 placeholder-slate-600 leading-relaxed"
                  placeholder="Enter custom incident description notes..."
                />
              </div>

              {/* Coordinate offsets */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={customLng}
                    onChange={(e) => setCustomLng(e.target.value)}
                    className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {/* Extra sensor logs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">Temp (°C)</label>
                  <input
                    type="number"
                    value={customTemp}
                    onChange={(e) => setCustomTemp(e.target.value)}
                    className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 block mb-1">Humidity (%)</label>
                  <input
                    type="number"
                    value={customHum}
                    onChange={(e) => setCustomHum(e.target.value)}
                    className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-950/40 text-slate-950 hover:text-white font-bold font-sans rounded-xl py-2 px-4 text-xs font-mono flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Activity className="h-4 w-4 animate-spin" />
                    Analyzing Emergency State...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Inject Emergency Threat
                  </>
                )}
              </button>
            </form>
          </div>

          {injectionSuccess && (
            <div className="mt-4 p-3 bg-slate-950 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono rounded-xl leading-relaxed flex items-start gap-2 animate-[slideIn_0.3s_ease]">
              <span className="text-emerald-400 mt-0.5">ℹ️</span>
              <p>{injectionSuccess}</p>
            </div>
          )}
        </div>

        {/* 2. Dispatch Incident Complaints Feed (Middle & Right Columns) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
              <FileSpreadsheet className="h-4.5 w-4.5 text-rose-500" />
              Automated Incident Complaint Registry ({filteredComplaints.length})
            </span>
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search complaint log ID, address, police..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 text-xs text-slate-300 font-mono border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 w-full sm:w-64 focus:outline-none focus:border-rose-500"
              />
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            </div>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[500px] pr-1 scrollbar-thin">
            {filteredComplaints.length === 0 ? (
              <div className="text-center py-12 text-slate-500 font-mono text-xs flex flex-col items-center justify-center gap-2">
                <ShieldCheck className="h-8 w-8 text-emerald-500/40" />
                No police complaint files currently dispatched. Secure operations are fully nominal.
              </div>
            ) : (
              filteredComplaints.map(cmp => {
                const isResolved = cmp.status === 'RESOLVED';
                
                // Color mapping for threat levels
                const badgeColor = 
                  cmp.threatLevel === 'critical' ? 'bg-red-950/50 text-red-400 border-red-500/25' :
                  cmp.threatLevel === 'high' ? 'bg-rose-950/30 text-rose-400 border-rose-500/20' :
                  cmp.threatLevel === 'medium' ? 'bg-amber-950/30 text-amber-400 border-amber-500/15' :
                  'bg-slate-950 text-slate-400 border-slate-800';

                return (
                  <div 
                    key={cmp.id}
                    className={`bg-slate-950 rounded-xl p-4.5 border transition-all flex flex-col justify-between gap-4 select-text relative ${
                      isResolved 
                        ? 'border-slate-800/40 opacity-60' 
                        : 'border-slate-800 hover:border-slate-700 shadow-lg shadow-rose-950/5'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-900 pb-2.5">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-100 flex items-center gap-1">
                            <span className={`h-1.5 w-1.5 rounded-full ${isResolved ? 'bg-slate-500' : 'bg-red-500 animate-ping'}`} />
                            {cmp.id}
                          </span>
                          <span className={`text-[9px] uppercase font-mono tracking-wider font-bold border px-2 py-0.5 rounded ${badgeColor}`}>
                            THREAT: {cmp.threatLevel.toUpperCase()}
                          </span>
                          <span className={`text-[9px] font-mono px-2 py-0.5 rounded border ${
                            isResolved 
                              ? 'bg-emerald-950/20 text-emerald-400 border-emerald-500/25' 
                              : 'bg-rose-950/30 text-rose-400 border-rose-500/20'
                          }`}>
                            {cmp.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 font-sans font-semibold mt-1">
                          Node: {cmp.deviceId} • Event: <span className="text-rose-400 font-mono text-[11px] font-bold">{cmp.alertType}</span>
                        </p>
                      </div>

                      <div className="text-right flex items-center gap-1.5 font-mono text-[10px] text-slate-500 self-end sm:self-auto">
                        <Clock className="h-3 w-3" />
                        {new Date(cmp.timestamp).toLocaleTimeString()} ({new Date(cmp.timestamp).toLocaleDateString()})
                      </div>
                    </div>

                    {/* Sensor & Address Description */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-1">📍 GEOGRAPHIC INCIDENT BOUNDS</span>
                        <p className="text-slate-300 font-sans font-semibold flex items-start gap-1">
                          <MapPin className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                          {cmp.address}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Coords: [{cmp.lat.toFixed(5)}, {cmp.lng.toFixed(5)}]
                        </p>
                      </div>

                      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-3">
                        <span className="text-[10px] text-slate-500 block mb-1">🚔 ASSIGNED PUBLIC RESPONDERS</span>
                        <p className="text-slate-300 font-sans font-bold flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                          {cmp.policeStation.name}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Address: {cmp.policeStation.address}
                        </p>
                        <p className="text-emerald-400 font-bold text-[10px] flex items-center gap-1.5 mt-1.5 cursor-pointer hover:underline" title="Call Police Station">
                          <Phone className="h-3 w-3" />
                          Phone: {cmp.policeStation.contact} ({cmp.policeStation.distance} distance)
                        </p>
                      </div>
                    </div>

                    {/* Telemetry packet details */}
                    <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800/50 flex flex-wrap gap-x-6 gap-y-1.5 text-[10px] font-mono text-slate-400">
                      <span>🌡️ Temp: <strong className="text-slate-300">{cmp.sensorData.temperature?.toFixed(1) || "N/A"} °C</strong></span>
                      <span>💧 Humidity: <strong className="text-slate-300">{cmp.sensorData.humidity?.toFixed(0) || "N/A"} %</strong></span>
                      <span>🛡️ Secure handshakes: <strong className="text-emerald-400">PASSED</strong></span>
                      <span>⚡ Encryption: <strong className="text-blue-400">AES-256 (CBC)</strong></span>
                    </div>

                    {/* Notification Dispatched Outbox Flags */}
                    <div className="border-t border-slate-900 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex gap-2 flex-wrap text-[10px] font-mono">
                        <span className="text-slate-500 flex items-center mr-1">Alert dispatched to:</span>
                        
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400">
                          <MessageSquare className="h-3 w-3" />
                          <span>SMS Pol: Active ({cmp.notificationDispatch.smsPhone})</span>
                        </div>

                        <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-teal-400">
                          <Mail className="h-3 w-3" />
                          <span>Email: Active (admin@lacpiot.gov)</span>
                        </div>

                        <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-teal-500">
                          <Volume2 className="h-3 w-3" />
                          <span>WhatsApp WA API: Connected</span>
                        </div>
                      </div>

                      {!isResolved && (
                        <button
                          onClick={() => handleResolveComplaint(cmp.id)}
                          className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-mono font-bold text-emerald-400 px-4 py-1.5 rounded-xl transition cursor-pointer self-end sm:self-auto"
                        >
                          Resolve Complaint & Alert
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 3. Notification dispatch outbox real-time monitoring (Full Row) */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2">
                <Volume2 className="h-4.5 w-4.5 text-emerald-400 animate-pulse" />
                Real-Time Secure Notification Outbox History Logs
              </span>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Simulated API outbox stream for SMS, WhatsApp, and SMTP relays</p>
            </div>
            <span className="text-[10px] text-slate-400 font-mono bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-full">
              SaaS Dispatch Service
            </span>
          </div>

          <div className="bg-slate-950 rounded-xl max-h-[220px] overflow-y-auto border border-slate-850 p-2 font-mono text-[10px] leading-relaxed">
            {notifications.length === 0 ? (
              <div className="text-center py-6 text-slate-600">No emergency telemetry dispatches registered.</div>
            ) : (
              <table className="w-full text-left font-mono">
                <thead>
                  <tr className="border-b border-slate-900 text-slate-500 uppercase text-[9px] tracking-wider">
                    <th className="py-2 px-3">Timestamp</th>
                    <th className="py-2 px-3">Device Node</th>
                    <th className="py-2 px-3">Relay Channel</th>
                    <th className="py-2 px-3">Recipient Name/ID</th>
                    <th className="py-2 px-3">Payload Message</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/60 text-slate-300">
                  {notifications.map(notif => {
                    const isSMS = notif.channel === 'SMS';
                    const isEML = notif.channel === 'EMAIL';
                    let channelColor = "text-emerald-400";
                    if (isSMS) channelColor = "text-emerald-400";
                    else if (isEML) channelColor = "text-teal-400";
                    else channelColor = "text-teal-500";

                    return (
                      <tr key={notif.id} className="hover:bg-slate-900/40">
                        <td className="py-2 px-3 text-slate-500 text-[9px]">
                          {new Date(notif.timestamp).toLocaleTimeString()}
                        </td>
                        <td className="py-2 px-3 text-slate-400 font-bold">{notif.deviceId}</td>
                        <td className="py-2 px-3 font-bold">
                          <span className={`px-2 py-0.5 rounded bg-slate-900 border border-slate-800/80 ${channelColor}`}>
                            {notif.channel}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-400 text-slate-300 truncate max-w-[150px]">{notif.recipient}</td>
                        <td className="py-2 px-3 text-slate-300 font-sans italic" title={notif.message}>{notif.message.substring(0, 75)}...</td>
                        <td className="py-2 px-3 text-right">
                          <span className="bg-emerald-950/30 text-emerald-400 font-bold px-2 py-0.5 border border-emerald-500/20 rounded">
                            {notif.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
