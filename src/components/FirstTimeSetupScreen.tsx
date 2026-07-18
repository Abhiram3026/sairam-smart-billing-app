import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Smartphone, 
  CheckCircle2, 
  ShieldCheck, 
  User, 
  Eye, 
  EyeOff, 
  Lock, 
  AlertCircle, 
  Sparkles,
  ArrowRight
} from "lucide-react";
import { OwnerConfig } from "../types";
import { hashPassword } from "../lib/hash";
import { getFirebaseServices, registerOwnerInCloud } from "../lib/firebase";

interface FirstTimeSetupScreenProps {
  onSetupComplete: (owner: OwnerConfig) => void;
}

export default function FirstTimeSetupScreen({ onSetupComplete }: FirstTimeSetupScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter the store owner's name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phoneNumber.length < 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify.");
      return;
    }

    setLoading(true);

    try {
      const passwordHash = await hashPassword(password);
      
      const newOwner: OwnerConfig = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phoneNumber.trim(),
        passwordHash: passwordHash
      };

      // Real-time Firebase Cloud Account Setup integration with full write verification
      const { isRealCloudActive } = getFirebaseServices();
      if (isRealCloudActive) {
        // Creates Auth user, users/{uid} document, and users/owner_config document and verifies both successfully written
        await registerOwnerInCloud(newOwner, password);
      }

      setSuccess(true);
      setLoading(false);

      // Brief animation buffer before completing setup
      setTimeout(() => {
        onSetupComplete(newOwner);
      }, 1500);

    } catch (err: any) {
      console.error("Setup registration error:", err);
      let errMsg = "An unexpected error occurred. Please try again.";
      if (err?.code === "auth/weak-password") {
        errMsg = "The password is too weak. Please choose at least 6 characters.";
      } else if (err?.code === "auth/invalid-email") {
        errMsg = "The email address is invalid.";
      } else if (err?.message) {
        errMsg = err.message;
      }
      setError(errMsg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-between p-6 pb-12 font-sans overflow-hidden relative">
      
      {/* Absolute Decorative Premium Gold Blur Orbs */}
      <div className="absolute top-[-100px] left-[-100px] w-80 h-80 rounded-full bg-gold/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 rounded-full bg-gold/5 blur-3xl pointer-events-none" />

      {/* Header section */}
      <div className="w-full flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/30 flex items-center justify-center text-gold font-bold">
            💎
          </div>
          <span className="font-serif font-semibold text-xs tracking-widest text-[#FAFAFA] uppercase">
            Sri Lakshmi Sairam
          </span>
        </div>
        <span className="text-[10px] uppercase font-mono tracking-wider text-neutral-500 bg-neutral-900 border border-neutral-800 px-2 py-1 rounded">
          First-Time Initialization
        </span>
      </div>

      {/* Central setup container */}
      <div className="w-full max-w-md my-auto z-10">
        {success ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-neutral-950 border border-gold/30 p-8 rounded-3xl premium-glow flex flex-col items-center text-center text-[#FAFAFA]"
          >
            <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/40 flex items-center justify-center text-gold mb-6">
              <CheckCircle2 size={32} className="animate-pulse" />
            </div>
            <h2 className="font-serif text-2xl font-bold tracking-tight mb-2">Setup Complete!</h2>
            <p className="text-sm text-neutral-400 mb-6 font-sans">
              Owner account for <span className="text-gold font-medium">{name}</span> initialized securely. Launching Store Counter...
            </p>
            <div className="flex space-x-1.5 justify-center">
              <div className="w-2.5 h-2.5 bg-gold rounded-full animate-bounce delay-100" />
              <div className="w-2.5 h-2.5 bg-gold rounded-full animate-bounce delay-200" />
              <div className="w-2.5 h-2.5 bg-gold rounded-full animate-bounce delay-300" />
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col space-y-6">
            <div className="text-center space-y-2">
              <span className="text-[10px] uppercase tracking-widest font-mono text-gold-dark font-semibold flex items-center justify-center gap-1">
                <Sparkles size={10} /> POS Terminal Configuration Wizard
              </span>
              <h1 className="font-serif text-2xl md:text-3xl font-semibold text-white tracking-tight leading-snug">
                First Time Account Setup
              </h1>
              <p className="text-xs text-neutral-450 font-sans max-w-xs mx-auto">
                No active credentials detected. Configure your secure, permanent on-device administrative owner credentials here.
              </p>
            </div>

            {/* Config Form Card */}
            <div className="bg-neutral-950 border border-neutral-900 shadow-2xl rounded-3xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 bg-neutral-900 rounded-bl-3xl text-gold/30">
                <ShieldCheck size={18} />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Name field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase block">
                    Owner Name / Brand Name
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <User size={12} />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sri Lakshmi Sairam (Owner)"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                  </div>
                </div>

                {/* Email field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase block">
                    Owner Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <User size={12} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="e.g. owner@srilakshmisairam.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                  </div>
                </div>

                {/* Phone number field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase block">
                    Owner Phone Number (Login UserID)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xs">
                      +91
                    </span>
                    <input
                      type="text"
                      maxLength={10}
                      required
                      placeholder="98480 22351"
                      value={phoneNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        if (val.length <= 10) setPhoneNumber(val);
                      }}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-14 pr-4 text-xs text-[#FAFAFA] font-mono focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase block">
                    Owner Secret Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <Lock size={12} />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="At least 6 characters..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-10 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-all"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Confirm password field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase block">
                    Confirm Secret Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <Lock size={12} />
                    </span>
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      placeholder="Repeat exact password..."
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-10 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 transition-all"
                    >
                      {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl text-red-400 text-[11px] flex items-start gap-2">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || name.length === 0 || !email.includes("@") || phoneNumber.length < 10 || password.length === 0}
                  className="w-full bg-gold hover:bg-gold-dark text-black font-semibold text-xs py-3.5 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-neutral-800 disabled:text-neutral-600 cursor-pointer mt-2"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-charcoal border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Generate Permanent Admin Profile</span>
                      <ArrowRight size={12} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <div className="w-full max-w-sm text-center space-y-1.5 z-10">
        <p className="text-[11px] font-sans text-neutral-500">
          Sri Lakshmi Sairam Fancy Store, Ramachandrapuram
        </p>
        <p className="text-[9px] font-mono text-[#555] uppercase tracking-wider">
          Offline Sandboxed Security Vault • Hashing Protocol Active
        </p>
      </div>

    </div>
  );
}
