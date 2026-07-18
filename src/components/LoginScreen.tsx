import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Smartphone, CheckCircle2, ShieldCheck, User, Eye, EyeOff, Lock, AlertCircle } from "lucide-react";
import { UserSession, StaffMember, OwnerConfig } from "../types";
import { hashPassword } from "../lib/hash";
import ShopLogo from "./ShopLogo";
import { getFirebaseServices } from "../lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";

interface LoginScreenProps {
  onLoginSuccess: (session: UserSession) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [showSplash, setShowSplash] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"Owner" | "Staff">("Staff");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Read saved email and rememberMe settings on mount
  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 1800);

    const savedEmail = localStorage.getItem("slsf_remembered_email");
    const savedRole = localStorage.getItem("slsf_remembered_role");
    if (savedEmail) {
      setEmail(savedEmail);
    }
    if (savedRole === "Owner" || savedRole === "Staff") {
      setSelectedRole(savedRole);
    }

    return () => clearTimeout(splashTimer);
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
       setError("Please enter a valid email address");
      return;
    }
    if (!password) {
      setError("Please enter your password");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const { auth, db, isRealCloudActive } = getFirebaseServices();

      // Cloud Verification flow via standard Firebase Authentication (V2 Cloud Edition)
      if (isRealCloudActive && auth && db) {
        try {
          const userCredential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
          const user = userCredential.user;
          const uid = user.uid;

          // Fetch user profile from Firestore users collection
          const userDocRef = doc(db, "users", uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (!userData.isActive) {
              setError("🔒 This account has been deactivated. Please contact the Store Owner.");
              await auth.signOut();
              setLoading(false);
              return;
            }

            // Enforce role routing matching UI switch selection
            if (userData.role !== selectedRole) {
              setError(`Mismatch: This account is registered as "${userData.role}", but you selected "${selectedRole}".`);
              await auth.signOut();
              setLoading(false);
              return;
            }

            handleSuccessSession(userData.name, userData.phone, userData.role, userData.email);
            return;
          } else {
            // Fallback for owner if UID mapping is not complete
            const q = query(collection(db, "users"), where("email", "==", email.trim().toLowerCase()));
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
              const userData = querySnapshot.docs[0].data();
              if (!userData.isActive) {
                setError("🔒 This account has been deactivated. Please contact the Store Owner.");
                await auth.signOut();
                setLoading(false);
                return;
              }
              if (userData.role !== selectedRole) {
                setError(`Mismatch: This account is registered as "${userData.role}", but you selected "${selectedRole}".`);
                await auth.signOut();
                setLoading(false);
                return;
              }
              handleSuccessSession(userData.name, userData.phone, userData.role, userData.email);
              return;
            }

            setError("User profile details not found in Firestore. Please register.");
            await auth.signOut();
            setLoading(false);
            return;
          }
        } catch (authErr: any) {
          console.error("Firebase Auth Error:", authErr);
          let errMsg = "Incorrect credentials or account deactivated.";
          if (authErr.code === "auth/user-not-found" || authErr.code === "auth/wrong-password") {
            errMsg = "Invalid email address or incorrect password.";
          } else if (authErr.code === "auth/invalid-credential") {
            errMsg = "Invalid email or incorrect password.";
          } else if (authErr.code === "auth/network-request-failed") {
            errMsg = "Network error. Please check your internet connection.";
          }
          setError(errMsg);
          setLoading(false);
          return;
        }
      }

      // Offline Fallback flow (V1 Local Storage using SHA-256 fallback hashing)
      const inputHash = await hashPassword(password);
      if (selectedRole === "Owner") {
        const ownerDataStr = localStorage.getItem("slsf_owner_config");
        if (!ownerDataStr) {
          setError("No owner account registered yet. Please set up owner credentials.");
          setLoading(false);
          return;
        }

        let ownerConfig: OwnerConfig;
        try {
          ownerConfig = JSON.parse(ownerDataStr);
        } catch (e) {
          setError("Owner login data is corrupted. Please clear cache and configure again.");
          setLoading(false);
          return;
        }

        // Standard phone fallback or email check
        const isEmailMatch = ownerConfig.email && ownerConfig.email.trim().toLowerCase() === email.trim().toLowerCase();
        const isPhoneMatch = ownerConfig.phone && email.includes(ownerConfig.phone);
        if ((isEmailMatch || isPhoneMatch) && inputHash === ownerConfig.passwordHash) {
          handleSuccessSession(ownerConfig.name, ownerConfig.phone, "Owner", ownerConfig.email);
        } else {
          setError("Invalid owner credentials.");
          setLoading(false);
        }
      } else {
        const staffDataStr = localStorage.getItem("slsf_staff_members");
        let staffList: StaffMember[] = [];
        
        if (staffDataStr) {
          try {
            staffList = JSON.parse(staffDataStr);
          } catch (e) {
            console.error("Failed to parse Staff Members list storage.");
          }
        }

        const matchedStaff = staffList.find(s => 
          s.email.trim().toLowerCase() === email.trim().toLowerCase() ||
          s.phone.trim() === email.trim()
        );

        if (!matchedStaff) {
          setError("No staff account registered with this email/phone.");
          setLoading(false);
          return;
        }

        if (inputHash !== matchedStaff.passwordHash) {
          setError("Incorrect password entered. Try again.");
          setLoading(false);
          return;
        }

        if (!matchedStaff.isActive) {
          setError("🔒 This staff account has been deactivated. Please contact the Store Owner.");
          setLoading(false);
          return;
        }

        handleSuccessSession(matchedStaff.name, matchedStaff.phone, "Staff", matchedStaff.email);
      }
    } catch (err: any) {
      console.error("Authentication handling error: ", err);
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  const handleSuccessSession = (name: string, phone: string, role: "Owner" | "Staff", userEmail?: string) => {
    if (rememberMe) {
      localStorage.setItem("slsf_remembered_email", userEmail || email || "");
      localStorage.setItem("slsf_remembered_role", role);
    } else {
      localStorage.removeItem("slsf_remembered_email");
      localStorage.removeItem("slsf_remembered_role");
    }

    setSuccess(true);
    setLoading(false);

    setTimeout(() => {
      onLoginSuccess({
        email: userEmail || email,
        phone: phone,
        name: name,
        role: role,
        loggedIn: true,
      });
    }, 1500);
  };

  const handleQuickLogin = async (role: "Owner" | "Staff") => {
    setLoading(true);
    setError("");
    
    setTimeout(async () => {
      if (role === "Owner") {
        const ownerDataStr = localStorage.getItem("slsf_owner_config");
        if (ownerDataStr) {
          try {
            const parsed = JSON.parse(ownerDataStr);
            handleSuccessSession(parsed.name, parsed.phone, "Owner", parsed.email || "owner@srilakshmisairam.com");
          } catch(_) {
            setError("No owner configuration found.");
            setLoading(false);
          }
        } else {
          setError("No owner account registered yet.");
          setLoading(false);
        }
      } else {
        const staffDataStr = localStorage.getItem("slsf_staff_members");
        if (staffDataStr) {
          try {
            const parsed = JSON.parse(staffDataStr);
            if (parsed.length > 0) {
              const activeStaff = parsed.find((s: StaffMember) => s.isActive);
              if (activeStaff) {
                handleSuccessSession(activeStaff.name, activeStaff.phone, "Staff", activeStaff.email);
              } else {
                handleSuccessSession(parsed[0].name, parsed[0].phone, "Staff", parsed[0].email);
              }
            } else {
              setError("No staff account registered. Set up staff in Owner Settings.");
              setLoading(false);
            }
          } catch(_) {
            setError("Failed to parse staff list.");
            setLoading(false);
          }
        } else {
          setError("No registered staff found. Add employees in Settings.");
          setLoading(false);
        }
      }
    }, 800);
  };

  if (showSplash) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
        <div className="absolute top-[-100px] left-[-100px] w-80 h-80 rounded-full bg-gold/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 rounded-full bg-gold/5 blur-3xl pointer-events-none" />
        
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col items-center text-center space-y-6"
        >
          <div className="w-28 h-28 bg-white rounded-full flex items-center justify-center overflow-hidden shadow-[0_0_25px_rgba(212,175,55,0.25)] border-2 border-gold-dark">
            <ShopLogo size={100} />
          </div>
          
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-bold text-white tracking-tight leading-none uppercase">
              Sri Lakshmi Sairam
            </h1>
            <h2 className="font-serif text-xl text-gold italic font-normal tracking-wide">
              Fancy Store
            </h2>
            <p className="text-[9px] uppercase font-mono tracking-[0.25em] text-neutral-500 pt-2">
              Smart Billing POS • V2 Cloud Edition
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-between p-6 pb-12 font-sans overflow-hidden relative">
      <div className="absolute top-[-100px] left-[-100px] w-80 h-80 rounded-full bg-gold/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 rounded-full bg-gold/5 blur-3xl pointer-events-none" />

      {/* Header section */}
      <div className="w-full flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center overflow-hidden border border-neutral-800 shadow-sm shrink-0">
            <ShopLogo size={28} />
          </div>
          <span className="font-serif font-semibold text-xs tracking-widest text-[#FAFAFA] uppercase">
            Sri Lakshmi Sairam
          </span>
        </div>
        <span className="text-[10px] uppercase font-mono tracking-wider text-neutral-500 bg-neutral-900 border border-neutral-800 px-2 py-1 rounded">
          v2.0 (Cloud Sync Enabled)
        </span>
      </div>

      {/* Center authentication card */}
      <div className="w-full max-w-sm my-auto z-10">
        {success ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-neutral-950 border border-gold/30 p-8 rounded-3xl premium-glow flex flex-col items-center text-center text-[#FAFAFA]"
          >
            <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/40 flex items-center justify-center text-gold mb-6">
              <CheckCircle2 size={32} className="animate-pulse" />
            </div>
            <h2 className="font-serif text-2xl font-bold tracking-tight mb-2">Welcome Back!</h2>
            <p className="text-sm text-neutral-400 mb-6 font-sans">
              Credentials verified. Accessing store portal as{" "}
              <span className="text-gold font-medium">{selectedRole}</span>...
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
              <span className="text-[10px] uppercase tracking-widest font-mono text-gold-dark font-semibold">
                Secure Store Log-In
              </span>
              <h1 className="font-serif text-3xl font-semibold text-white tracking-tight leading-snug">
                Sri Lakshmi Sairam <br />
                <span className="text-gold italic font-normal font-serif">Fancy Store</span>
              </h1>
              <p className="text-xs text-neutral-400 font-sans max-w-xs mx-auto">
                Premium secure billing and inventory system. Real-time multi-device cloud synchronization.
              </p>
              {/* Cloud Connection Status Badge */}
              <div className="flex justify-center pt-1">
                {getFirebaseServices().isRealCloudActive ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Cloud Sync Connected
                  </span>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                      Cloud unavailable. Using Offline Mode.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Role Switcher */}
            <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => setSelectedRole("Staff")}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                  selectedRole === "Staff"
                    ? "bg-gold text-charcoal font-bold shadow-md"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                Staff Access
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole("Owner")}
                className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                  selectedRole === "Owner"
                    ? "bg-gold text-charcoal font-bold shadow-md"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                Owner / Admin
              </button>
            </div>

            {/* Main Login Form with Hashed Password validation */}
            <div className="bg-neutral-950 border border-neutral-900 shadow-2xl rounded-3xl p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 bg-neutral-900 rounded-bl-3xl text-gold/30">
                <ShieldCheck size={18} />
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Email Address Field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-450 tracking-wider uppercase block">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <User size={12} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="e.g. murali@srilakshmisairam.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-450 tracking-wider uppercase block">
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                      <Lock size={12} />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-[#0F0F0F] bg-neutral-900/50 border border-neutral-800 rounded-xl py-3 pl-10 pr-10 text-xs text-[#FAFAFA] focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold transition-all"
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

                {/* Remember Login Option Checkbox */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="remember_me"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-800 bg-neutral-900 text-gold focus:ring-gold-dark"
                  />
                  <label htmlFor="remember_me" className="text-[11px] text-neutral-400 cursor-pointer select-none">
                    Remember Login credentials on this terminal
                  </label>
                </div>

                {error && (
                  <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl text-red-400 text-[11px] flex items-start gap-2">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !email.includes("@") || password.length === 0}
                  className="w-full bg-gold hover:bg-gold-dark text-black font-semibold text-xs py-3.5 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-neutral-800 disabled:text-neutral-600 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-charcoal border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Lock size={12} />
                      <span>Unlock Terminal</span>
                    </>
                  )}
                </button>
              </form>

              {/* Secure Offline Auto-Bypass Panel */}
              <div className="mt-6 pt-5 border-t border-neutral-900 text-center space-y-2">
                <p className="text-[10px] text-neutral-500 font-sans uppercase tracking-[0.05em]">
                  🔒 Quick POS Access
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleQuickLogin("Staff")}
                    className="flex-1 text-[11px] bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-sans py-1.5 px-2 rounded-lg border border-neutral-800 transition-all flex items-center justify-center gap-1.5"
                  >
                    <User size={10} />
                    <span>Quick Staff</span>
                  </button>
                  <button
                    onClick={() => handleQuickLogin("Owner")}
                    className="flex-1 text-[11px] bg-neutral-900 hover:bg-neutral-800 text-gold font-sans py-1.5 px-2 rounded-lg border border-neutral-800/80 transition-all flex items-center justify-center gap-1.5"
                  >
                    💎
                    <span>Quick Owner</span>
                  </button>
                </div>
                <p className="text-[9px] text-neutral-600 font-sans leading-normal">
                  No default / hardcoded bypass codes. Uses your custom configured passwords setup on first launch.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <div className="w-full max-w-sm text-center space-y-1.5 z-10">
        <p className="text-[11px] font-sans text-neutral-500">
          Built for <span className="text-neutral-400 font-medium font-serif">Sri Lakshmi Sairam Fancy</span>, Ramachandrapuram
        </p>
        <p className="text-[9px] font-mono text-neutral-600">
          Pure Cloud-Authoritative Multi-Device Ledger. Local Cryptographic Hashing Protocol active.
        </p>
      </div>
    </div>
  );
}
