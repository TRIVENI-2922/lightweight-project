import React, { useState } from "react";
import { ShieldCheck, Mail, Lock, LogIn, Database, UserPlus } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: { name: string; email: string; role: 'admin' | 'user' }) => void;
  onNavigateToRegister: () => void;
}

export default function Login({ onLoginSuccess, onNavigateToRegister }: LoginProps) {
  const [email, setEmail] = useState<string>("chilakatriveni0@gmail.com");
  const [password, setPassword] = useState<string>("admin123");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMess, setErrorMess] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMess("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onLoginSuccess(data.user);
      } else {
        setErrorMess(data.error || "Authentication credentials refused.");
      }
    } catch (err) {
      setErrorMess("Gateway connection failure.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdminBypass = () => {
    // Quick demo login bypass
    onLoginSuccess({
      name: "Admin Operator",
      email: "chilakatriveni0@gmail.com",
      role: "admin"
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="absolute top-4 left-4 flex items-center space-x-2">
        <div className="bg-emerald-500/10 text-emerald-400 p-1.5 rounded border border-emerald-500/20">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <span className="text-xs font-mono font-bold text-slate-400 tracking-wider">LACP-IoT SAAS GATEWAY</span>
      </div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden transition-all duration-300">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl"></div>

        {/* Header */}
        <div className="text-center mb-8 relative z-10">
          <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg mb-3">
            <ShieldCheck className="h-6 w-6" id="login-brand" />
          </div>
          <h2 className="text-white font-sans font-bold text-2xl tracking-tight leading-8">Secure Console Access</h2>
          <p className="text-xs text-slate-400 mt-1">Lightweight Encryption Handshake Control Node</p>
        </div>

        {errorMess && (
          <div className="bg-rose-950/40 border border-rose-800/60 rounded-xl p-3 text-rose-400 text-xs font-mono mb-4 text-center">
            {errorMess}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">Gateway Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="chilakatriveni0@gmail.com"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1 font-semibold">Security Token Key</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-slate-600"
              />
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-[10px] text-slate-500 font-mono">Academic Default: chilakatriveni0@gmail.com / admin123</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition duration-200 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            {isLoading ? "Validating Cryptographic Handshake..." : "Sign In to Gateway"}
          </button>
        </form>

        {/* Demo mode click bypass helper */}
        <div className="mt-4 border-t border-slate-800 pt-4 flex flex-col space-y-2 relative z-10">
          <button
            onClick={handleAdminBypass}
            className="w-full bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-700 text-slate-300 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 transition"
          >
            <Database className="h-3.5 w-3.5 text-emerald-400" />
            Bypass & Demo with Standard Profile
          </button>

          <button
            onClick={onNavigateToRegister}
            className="w-full text-slate-400 hover:text-white font-medium py-1.5 rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Operator Account
          </button>
        </div>
      </div>
    </div>
  );
}
