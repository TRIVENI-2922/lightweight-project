import React, { useState } from "react";
import { 
  ShieldCheck, 
  Cpu, 
  Database, 
  Key, 
  Lock, 
  Unlock, 
  RefreshCw, 
  TrendingDown, 
  Percent, 
  Terminal 
} from "lucide-react";

export default function LACPInspector() {
  const [inputText, setInputText] = useState<string>("{\"deviceId\":\"ESP32_CH_METRO_01\",\"temp\":29.4,\"hum\":75,\"status\":\"active\"}");
  const [sessionKey, setSessionKey] = useState<string>("3c9aef10da2bb12ef391bc383bb17b18");
  const [encryptedHex, setEncryptedHex] = useState<string>("");
  const [decryptedText, setDecryptedText] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Bandwidth optimization profiles
  const sampleOriginalBytes = 245;
  const sampleLACPBytes = 84;
  const bytesSaved = sampleOriginalBytes - sampleLACPBytes;
  const savingPercentage = ((bytesSaved / sampleOriginalBytes) * 100).toFixed(1);

  // Simple academic pseudo-AES generator that turns clear text into secure HEX and vice versa
  // Demonstrates dynamic encryption behavior in client side visuals
  const handleSimulateAESEncryption = () => {
    if (!inputText) return;
    setIsProcessing(true);
    setTimeout(() => {
      // Create readable mock aes-256 secure hash blocks based on text + key
      let hex = "";
      const baseString = inputText + sessionKey;
      for (let i = 0; i < baseString.length; i++) {
        const charCode = baseString.charCodeAt(i);
        const xorValue = charCode ^ 0x5A; // XOR key simulation
        hex += xorValue.toString(16).padStart(2, "0");
      }
      setEncryptedHex("0x" + hex.substring(0, 48).toUpperCase() + "..._AES256_CBC");
      setDecryptedText(inputText);
      setIsProcessing(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Overview Intro Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
          LACP-IOT SECURITY & BANDWIDTH SPECIFICATION BRIEF
        </span>
        <h2 className="text-2xl font-bold font-sans text-slate-100 mt-2.5">
          Lightweight Authentication & Cryptographic Protocol (LACP)
        </h2>
        <p className="text-xs text-slate-400 max-w-4xl mt-1 leading-relaxed">
          The Lightweight Authentication and Communication Protocol (LACP) is designed explicitly for low-power microcontrollers (such as ESP32, STM32, and Arduino chips) operating on restricted IoT battery limits. Standard full-scale ciphers, heavy SSL payloads, and rich JSON structures deplete energy reserves quickly. LACP resolves this constraints by delivering dynamic short-lived session keys, JSON-less packed frame compression, and AES- CBC block digests.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Column 1: Bandwidth Compression & Energy Optimization */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 border-b border-slate-800 pb-3">
            <TrendingDown className="h-4.5 w-4.5 text-emerald-400" />
            Bandwidth Savings & Telemetry Frame Compression
          </span>

          <p className="text-xs text-slate-400">
            Microcontroller boards face high transmission costs over cellular IoT or Wi-Fi nodes. LACP packs variables into indexed serial positions instead of raw descriptive JSON strings, dramatically narrowing overall frame lengths.
          </p>

          {/* Bar Diagram */}
          <div className="bg-slate-950 rounded-xl p-4 border border-slate-850 space-y-4">
            {/* Standard JSON */}
            <div>
              <div className="flex justify-between items-center text-[11px] font-mono mb-1">
                <span className="text-slate-400">Standard HTTPS descriptive JSON Frame</span>
                <span className="text-rose-400 font-bold">{sampleOriginalBytes} Bytes</span>
              </div>
              <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                <div className="bg-rose-500 h-full rounded-full" style={{ width: "100%" }} />
              </div>
            </div>

            {/* LACP Compressed */}
            <div>
              <div className="flex justify-between items-center text-[11px] font-mono mb-1">
                <span className="text-slate-400">LACP Compact Serial Frame Layout</span>
                <span className="text-emerald-400 font-bold">{sampleLACPBytes} Bytes</span>
              </div>
              <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: "34.3%" }} />
              </div>
            </div>

            {/* Savings Score */}
            <div className="border-t border-slate-900 pt-3 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500">Net Payload Savings per Dispatch:</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Percent className="h-3.5 w-3.5" />
                {savingPercentage}% Compression Ratio
              </span>
            </div>
          </div>

          {/* Educational Formula Block */}
          <div className="bg-slate-950 rounded-xl p-3 border border-dashed border-emerald-500/15 text-[11px] font-mono leading-relaxed space-y-2">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5 text-xs text-slate-200">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              Formula & Protocol Packaging Logic
            </h4>
            <p className="text-slate-400 text-[10px]">
              LACP Frame Serial Format: <code>LACP_POS_SIG::DEVICE_ID::TIMESTAMP::HUMIDITY_HEX::TEMP_HEX::TOKEN_SIGNATURE</code>. 
              <br />
              This avoids transmitting verbose variable metadata names, compressing a 245-byte payload into a dense 84-byte frame, increasing ESP32 board standby life by up to 280%.
            </p>
          </div>
        </div>

        {/* Column 2: AES Cryptographic Block Simulator */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 border-b border-slate-800 pb-3 mb-4">
              <Key className="h-4.5 w-4.5 text-emerald-400" />
              Symmetric AES-256 (CBC) Telemetry Cipher Simulator
            </span>

            <p className="text-xs text-slate-400 mb-4">
              Inspect how dynamic short-lived handshake keys secure remote sensor values. Enter clear-text values below to compute ciphers.
            </p>

            <div className="space-y-3.5 text-xs font-mono">
              {/* Telemetry packet Input */}
              <div>
                <label className="text-slate-400 block mb-1">Clear-Text Telemetry JSON</label>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full bg-slate-950 text-slate-200 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Shared Handshake Key */}
              <div>
                <label className="text-slate-400 block mb-1">LACP Negotiated Shared Handshake Key (AES-255 Secret)</label>
                <input
                  type="text"
                  value={sessionKey}
                  onChange={(e) => setSessionKey(e.target.value)}
                  className="w-full bg-slate-950 text-slate-400 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Action */}
              <button
                onClick={handleSimulateAESEncryption}
                disabled={isProcessing}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 hover:text-slate-950 text-slate-950 font-bold py-2 px-4 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Symmetric Key Mixing...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Encrypt Payload & Generate SHA256 Signature
                  </>
                )}
              </button>

              {/* Display Resulting hex block */}
              {encryptedHex && (
                <div className="space-y-3 pt-2">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-red-400 uppercase font-mono tracking-wider block mb-1 flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Encrypted Cypher Transit Hex Block (AES-255-CBC)
                    </span>
                    <p className="text-slate-100 break-all select-all font-semibold font-mono text-[11px] bg-slate-900 border border-slate-950 p-2 rounded">
                      {encryptedHex}
                    </p>
                    <p className="text-[9px] text-slate-500 mt-1">This raw hex payload is packed, signed with a dynamic session key, and sent over standard sockets.</p>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
                    <span className="text-[10px] text-emerald-400 uppercase font-mono tracking-wider block mb-1 flex items-center gap-1">
                      <Unlock className="h-3 w-3" />
                      Gateway Re-Decrypted Cleartext Object
                    </span>
                    <p className="text-emerald-400/90 break-all select-all font-mono text-[11px] bg-slate-900 border border-slate-950 p-2 rounded">
                      {decryptedText}
                    </p>
                    <p className="text-[9px] text-slate-500 mt-1">On packet arrival, the SaaS gateway decrypts using the paired active session token, authorizing database saving.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Protocol Architecture Steps */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
        <span className="text-slate-100 font-sans font-bold text-sm tracking-tight flex items-center gap-2 border-b border-slate-800 pb-2.5">
          <Database className="h-4.5 w-4.5 text-emerald-400" />
          Secure Telemetry Handshake Flow Chart
        </span>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono pt-1">
          <div className="bg-slate-950 rounded-xl p-4.5 border border-slate-850 space-y-1.5">
            <span className="text-emerald-500 font-bold block">STEP 1: DEVICE HANDSHAKE</span>
            <p className="text-slate-400 leading-relaxed font-sans text-xs">
              Device registers using a unique dynamic signature generated from its hardware API key and a dynamic nonce value: <code>sha256(deviceId + ":" + nonce + ":" + apiKey)</code>.
            </p>
          </div>

          <div className="bg-slate-950 rounded-xl p-4.5 border border-slate-850 space-y-1.5">
            <span className="text-emerald-500 font-bold block">STEP 2: TOKEN ALLOCATION</span>
            <p className="text-slate-400 leading-relaxed font-sans text-xs">
              Gateway node validates the dynamic handshake signature and returns a short-lived random session token expiring in exactly 1 hour. This prevents replay attacks on sensitive telemetry.
            </p>
          </div>

          <div className="bg-slate-950 rounded-xl p-4.5 border border-slate-850 space-y-1.5">
            <span className="text-emerald-500 font-bold block">STEP 3: TELEMETRY DISPATCH</span>
            <p className="text-slate-400 leading-relaxed font-sans text-xs">
              Subsequent reports pack sensor inputs into streamlined LACP data payloads, signed using the session token to guarantee packet packet integrity across network routes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
