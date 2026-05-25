import React from "react";
import { Cpu, ShieldCheck, Database, LogOut, Radio, UserCheck, AlertTriangle, Volume2, VolumeX } from "lucide-react";

interface NavbarProps {
  user: { name: string; email: string; role: 'admin' | 'user' } | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  alertsCount: number;
  isVoiceEnabled: boolean;
  onToggleVoice: () => void;
}

export default function Navbar({ user, activeTab, setActiveTab, onLogout, alertsCount, isVoiceEnabled, onToggleVoice }: NavbarProps) {
  if (!user) return null;

  return (
    <nav className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab("dashboard")}>
            <div className="bg-emerald-500/10 text-emerald-400 p-2 rounded-xl border border-emerald-500/20 animate-pulse">
              <ShieldCheck className="h-6 w-6" id="brand-logo" />
            </div>
            <div>
              <span className="font-sans font-bold tracking-tight text-lg text-slate-100 flex items-center gap-1.5">
                LACP-IoT <span className="text-xs bg-slate-800 px-2 py-0.5 rounded-full text-slate-400 border border-slate-700">v1.2</span>
              </span>
              <p className="text-[10px] text-slate-400 font-mono">Lightweight Secure Node v1</p>
            </div>
          </div>

          {/* Nav Elements */}
          <div className="hidden md:flex items-center space-x-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "dashboard"
                  ? "bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              Operations
            </button>
            <button
              onClick={() => setActiveTab("devices")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "devices"
                  ? "bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              Devices
            </button>
            <button
              onClick={() => setActiveTab("complaints")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "complaints"
                  ? "bg-slate-800 text-red-400 border-b-2 border-red-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              🚨 Dispatch & Complaints
            </button>
            <button
              onClick={() => setActiveTab("lacp")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "lacp"
                  ? "bg-slate-800 text-blue-400 border-b-2 border-blue-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              🔐 Cryptographic Spec
            </button>
            <button
              onClick={() => setActiveTab("ai-core")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "ai-core"
                  ? "bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              AI Predictive
            </button>
            <button
              onClick={() => setActiveTab("simulator")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === "simulator"
                  ? "bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              Simulator UI
            </button>
          </div>

          {/* User info & Logout */}
          <div className="flex items-center space-x-3.5">
            {/* Dynamic AI Voice Active Toggle */}
            <button
              onClick={onToggleVoice}
              className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 transition-all focus:outline-none ${
                isVoiceEnabled
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                  : "bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-400"
              }`}
              title={isVoiceEnabled ? "Mute Security Voice Announces" : "Enable Security Voice Announces"}
            >
              {isVoiceEnabled ? (
                <>
                  <Volume2 className="h-4.5 w-4.5 text-emerald-400 animate-pulse" />
                  <span className="text-[10px] uppercase font-mono tracking-wider font-bold hidden sm:inline">AI Speak On</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4.5 w-4.5" />
                  <span className="text-[10px] uppercase font-mono tracking-wider font-semibold hidden sm:inline text-slate-500">Muted</span>
                </>
              )}
            </button>

            {alertsCount > 0 && (
              <div 
                onClick={() => setActiveTab("dashboard")} 
                className="cursor-pointer relative bg-red-950/40 text-red-400 p-2 rounded-xl border border-red-500/20 hover:bg-red-950/70 transition"
                title={`${alertsCount} Active Alerts`}
              >
                <AlertTriangle className="h-4.5 w-4.5 animate-bounce" />
                <span className="absolute -top-1 -right-1 bg-red-600 text-white font-mono text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center border border-slate-900">
                  {alertsCount}
                </span>
              </div>
            )}

            <div className="flex items-center space-x-2 border-l border-slate-800 pl-4">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-100">{user.name}</p>
                <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1 justify-end">
                  <UserCheck className="h-3 w-3 text-emerald-500" />
                  {user.role === 'admin' ? 'SECURE_ADMIN' : 'GATEWAY_OPERATOR'}
                </p>
              </div>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 flex items-center justify-center font-bold text-xs uppercase" title={user.email}>
                {user.name.substring(0, 2)}
              </div>
              
              <button
                onClick={onLogout}
                className="text-slate-400 hover:text-rose-400 p-2 rounded-lg hover:bg-slate-800 transition-colors"
                title="Logout from SaaS console"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile View navigation rail */}
        <div className="md:hidden flex items-center justify-start gap-1 py-1 px-1 border-t border-slate-800/60 overflow-x-auto select-none scrollbar-none">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "dashboard" ? "bg-slate-800 text-emerald-400 font-bold" : "text-slate-400"
            }`}
          >
            Ops
          </button>
          <button
            onClick={() => setActiveTab("devices")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "devices" ? "bg-slate-800 text-emerald-400 font-bold" : "text-slate-400"
            }`}
          >
            Reg
          </button>
          <button
            onClick={() => setActiveTab("complaints")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "complaints" ? "bg-slate-800 text-red-400 font-bold" : "text-slate-400"
            }`}
          >
            🚨 Dispatch
          </button>
          <button
            onClick={() => setActiveTab("lacp")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "lacp" ? "bg-slate-800 text-blue-400 font-bold" : "text-slate-400"
            }`}
          >
            🔐 Crypto
          </button>
          <button
            onClick={() => setActiveTab("ai-core")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "ai-core" ? "bg-slate-800 text-emerald-400 font-bold" : "text-slate-400"
            }`}
          >
            AI Core
          </button>
          <button
            onClick={() => setActiveTab("simulator")}
            className={`px-3 py-1 rounded-md text-[10px] font-medium shrink-0 ${
              activeTab === "simulator" ? "bg-slate-800 text-emerald-400 font-bold" : "text-slate-400"
            }`}
          >
            Sim
          </button>
        </div>
      </div>
    </nav>
  );
}
