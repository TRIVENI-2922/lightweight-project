import React, { useState } from "react";
import { ShieldCheck, Mail, Lock, User, UserPlus, LogIn } from "lucide-react";

interface RegisterProps {
  onRegisterSuccess: () => void;
  onNavigateToLogin: () => void;
}

export default function Register({ onRegisterSuccess, onNavigateToLogin }: RegisterProps) {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [role, setRole] = useState<'admin' | 'user'>("user");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMess, setErrorMess] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMess("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onRegisterSuccess();
      } else {
        setErrorMess(data.error || "Registration rejected.");
      }
    } catch (err) {
      setErrorMess("Gateway connection failure.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl"></div>

        {/* Header */}
        <div className="text-center mb-6 relative z-10">
          <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg mb-3">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-white font-sans font-bold text-2xl tracking-tight leading-8">Register IoT Operator</h2>
          <p className="text-xs text-slate-400 mt-1">Join the Lightweight Secure Node Registry</p>
        </div>

        {errorMess && (
          <div className="bg-rose-950/40 border border-rose-800/60 rounded-xl p-3 text-rose-400 text-xs font-mono mb-4 text-center">
            {errorMess}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">Operator Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <User className="h-4 w-4" />
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Chilaka Triveni"
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">Email Address</label>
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
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">Cryptographic Key Set</label>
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
                className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono block mb-1">Assigned Security Role</label>
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold font-mono transition ${
                  role === "user"
                    ? "bg-slate-800 text-emerald-400 border-emerald-500/50"
                    : "bg-slate-950 text-slate-400 border-slate-800/80"
                }`}
              >
                GATEWAY_OPERATOR
              </button>
              <button
                type="button"
                onClick={() => setRole("admin")}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold font-mono transition relative ${
                  role === "admin"
                    ? "bg-slate-800 text-emerald-400 border-emerald-500/50"
                    : "bg-slate-950 text-slate-400 border-slate-800/80"
                }`}
              >
                SECURE_ADMIN
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            {isLoading ? "Provisioning Profile..." : "Register Profile Keys"}
          </button>
        </form>

        <div className="mt-4 border-t border-slate-800 pt-3 text-center">
          <button
            onClick={onNavigateToLogin}
            className="text-slate-400 hover:text-white text-[11px] flex items-center justify-center gap-1 mx-auto transition"
          >
            <LogIn className="h-3.5 w-3.5" />
            Already registered? Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}
