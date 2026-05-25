import React, { useState } from "react";
import { Device } from "../types";
import { BrainCircuit, Cpu, RefreshCcw, ShieldAlert, Sparkles, Terminal, Activity, FileText } from "lucide-react";

interface AIPredictiveProps {
  devices: Device[];
}

export default function AIPredictive({ devices }: AIPredictiveProps) {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.deviceId || "");
  const [analysis, setAnalysis] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>("");

  const handleRunAnalysis = async () => {
    if (!selectedDeviceId) return;
    setLoading(true);
    setAnalysis("");
    
    // Smooth loader state simulator
    const states = [
      "Securing connection path to AI Diagnostic core nodes...",
      "Extracting LACP telemetry array for signature audits...",
      "Injecting recent alert patterns and sequence intervals...",
      "Analyzing sensor logs using Gemini 3.5 Flash engines...",
      "Rendering final diagnostic report..."
    ];

    let currentIdx = 0;
    setStatusText(states[0]);
    const stepInterval = setInterval(() => {
      currentIdx++;
      if (currentIdx < states.length) {
        setStatusText(states[currentIdx]);
      }
    }, 1200);

    try {
      const res = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: selectedDeviceId })
      });
      const data = await res.json();
      clearInterval(stepInterval);
      if (res.ok && data.success) {
        setAnalysis(data.analysisText);
      } else {
        setAnalysis(`### ❌ AI AUDIT REJECTED\nGateway returned code ${res.status}: ${data.error || "Review server.ts GEMINI_API_KEY requirements."}`);
      }
    } catch (e) {
      clearInterval(stepInterval);
      setAnalysis("### ❌ NETWORK ERROR\nCould not bind route with server-side AI model services.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/5 rounded-full blur-2xl"></div>
        <div className="flex items-center justify-between">
          <div className="max-w-2xl">
            <h2 className="text-xl font-bold font-sans text-slate-100 flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-emerald-400" />
              LACP-IoT AI Core Diagnostic Node
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Leverage server-side Google Gemini models to audit telemetry streams. Analyze dynamic nonces, message frequency, sensor drift patterns, and environmental indicators to predict node physical wear or security compromises.
            </p>
          </div>
          <Sparkles className="h-10 w-10 text-emerald-400/25 hidden md:block" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Controls */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl lg:col-span-1 h-fit space-y-4">
          <div>
            <span className="text-slate-100 font-sans font-bold text-xs uppercase tracking-wider block mb-2 font-semibold">Select Target Core</span>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Choose Transceiver --</option>
              {devices.map(d => (
                <option key={d.deviceId} value={d.deviceId}>{d.deviceId}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleRunAnalysis}
            disabled={loading || !selectedDeviceId}
            className="w-full bg-emerald-500 text-slate-950 font-bold rounded-xl py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-600 transition duration-150 disabled:opacity-50 cursor-pointer"
          >
            <BrainCircuit className="h-4 w-4" />
            {loading ? "Analyzing Stream..." : "Initiate AI Diagnostic"}
          </button>

          <div className="text-[10px] text-slate-500 font-mono space-y-1 bg-slate-950 p-3 rounded-lg border border-slate-850">
            <p className="font-bold text-slate-400 flex items-center gap-1">
              <Terminal className="h-3 w-3 text-emerald-500" />
              Audit Parameters:
            </p>
            <p>• Packet Integrity Values</p>
            <p>• Geofence Radius Path</p>
            <p>• Ambient Thermal Variance</p>
            <p>• Nonce Drift Indexes</p>
          </div>
        </div>

        {/* Output Screen */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl lg:col-span-3 flex flex-col justify-between min-h-[480px]">
          <div className="border-b border-slate-800 pb-3 mb-3 flex items-center justify-between bg-slate-950 px-4 py-2.5 rounded-xl">
            <span className="text-slate-300 text-xs font-mono font-bold flex items-center gap-2">
              <Terminal className="h-4 w-4 text-emerald-400" />
              PREDICTIVE SECURITY SYSTEM CONSOLE REPORT
            </span>
            <span className="text-[9px] font-mono text-slate-500">Gemini 3.5 AI diagnostics</span>
          </div>

          {/* Loader content */}
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center space-y-4">
              <div className="bg-slate-950 p-6 rounded-2xl border border-dashed border-emerald-500/20 relative">
                <RefreshCcw className="h-10 w-10 text-emerald-400 animate-spin" />
              </div>
              <p className="text-slate-300 font-mono text-xs animate-pulse text-center">{statusText}</p>
            </div>
          ) : analysis ? (
            <div className="flex-1 overflow-y-auto max-h-[500px] text-left pr-2 font-mono text-xs leading-relaxed text-slate-300 bg-slate-950/40 border border-slate-800/80 p-5 rounded-2xl">
              {/* Parse minimal markup block manually for high performance, no external dependency bugs */}
              {analysis.split("\n").map((line, idx) => {
                if (line.startsWith("###")) {
                  return <h4 key={idx} className="text-emerald-400 font-bold border-b border-emerald-500/20 pb-1.5 mt-4 mb-2 first:mt-0">{line.replace("###", "")}</h4>;
                }
                if (line.startsWith("##")) {
                  return <h3 key={idx} className="text-teal-300 font-bold text-sm mt-5 mb-2">{line.replace("##", "")}</h3>;
                }
                if (line.startsWith("#")) {
                  return <h2 key={idx} className="text-slate-100 font-bold text-base border-b border-slate-800 pb-2.5 mt-5 mb-3">{line.replace("#", "")}</h2>;
                }
                if (line.startsWith("-") || line.startsWith("*")) {
                  return <div key={idx} className="flex gap-2 pl-3 py-1 text-slate-300 font-sans text-xs"><span>•</span><span>{line.substring(2)}</span></div>;
                }
                if (line.trim() === "") {
                  return <div key={idx} className="h-2" />;
                }
                return <p key={idx} className="text-slate-300 pb-1.5 font-sans text-xs">{line}</p>;
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4 py-12">
              <div className="p-4 rounded-full bg-slate-950 border border-slate-850">
                <FileText className="h-8 w-8 text-slate-600" />
              </div>
              <div className="text-center max-w-sm">
                <p className="text-slate-400 font-bold text-xs">No analysis has been initialized.</p>
                <p className="text-[11px] text-slate-500 font-mono mt-1">Select a hardware module on the left side of the screen and trigger standard security evaluations.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
