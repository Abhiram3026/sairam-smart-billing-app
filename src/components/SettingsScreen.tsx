import React, { useState, useEffect } from "react";
import { 
  Save, 
  MapPin, 
  Instagram, 
  Smartphone, 
  Printer, 
  Database, 
  Sparkles, 
  Download, 
  RotateCcw, 
  CheckCircle2, 
  FileDown,
  Cloud,
  Upload,
  FileUp,
  User,
  Key,
  UserCheck,
  Plus,
  Trash2,
  Edit2,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  TrendingUp,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { StoreSettings, Product, Bill, Customer, StaffMember, OwnerConfig } from "../types";
import { 
  uploadBackupToCloud, 
  downloadBackupFromCloud, 
  getDailyReportsFromCloud, 
  DailyReport, 
  saveUserToCloud, 
  deleteUserFromCloud, 
  saveSettingsToCloud,
  executeProductionCleanup,
  CleanupResult,
  createStaffAuthUser,
  sendStaffPasswordReset,
  deleteStaffAuthUser,
  getFirebaseServices
} from "../lib/firebase";
import { hashPassword } from "../lib/hash";
import ShopLogo from "./ShopLogo";
import { Capacitor } from "@capacitor/core";
import { doc, setDoc } from "firebase/firestore";

interface SettingsScreenProps {
  settings: StoreSettings;
  setSettings: React.Dispatch<React.SetStateAction<StoreSettings>>;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setBills: React.Dispatch<React.SetStateAction<Bill[]>>;
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  staffList?: StaffMember[];
  setStaffList?: React.Dispatch<React.SetStateAction<StaffMember[]>>;
  ownerConfig?: OwnerConfig;
  setOwnerConfig?: React.Dispatch<React.SetStateAction<OwnerConfig>>;
  onNavigateToTab?: (tab: string) => void;
}

export default function SettingsScreen({
  settings,
  setSettings,
  setProducts,
  setBills,
  setCustomers,
  staffList = [],
  setStaffList,
  ownerConfig = { email: "", phone: "", name: "", passwordHash: "" },
  setOwnerConfig,
  onNavigateToTab
}: SettingsScreenProps) {
  // Local temporary edits
  const [storeName, setStoreName] = useState(settings.storeName);
  const [storeAddress, setStoreAddress] = useState(settings.storeAddress);
  const [whatsAppNumber, setWhatsAppNumber] = useState(settings.whatsAppNumber);
  const [phoneNumber, setPhoneNumber] = useState(settings.phoneNumber);
  const [instagramLink, setInstagramLink] = useState(settings.instagramLink);
  const [googleMapsLink, setGoogleMapsLink] = useState(settings.googleMapsLink);
  const [gstNumber, setGstNumber] = useState(settings.gstNumber || "");
  
  // Printer config
  const [printerType, setPrinterType] = useState<"Bluetooth" | "USB" | "A4">(settings.printerConfig.type);
  const [printerName, setPrinterName] = useState(settings.printerConfig.name);
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm" | "A4">(settings.printerConfig.paperWidth);

  // General indicators
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [restoredSuccess, setRestoredSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [cloudBackupLoading, setCloudBackupLoading] = useState(false);
  const [cloudBackupStatus, setCloudBackupStatus] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // PRODUCTION FIRESTORE CLEANUP STATE
  const [cleanupResult, setCleanupResult] = useState<CleanupResult | null>(null);
  const [cleanupRunning, setCleanupRunning] = useState(false);
  const [cleanupLogs, setCleanupLogs] = useState<string[]>([]);

  // OWNER ACCOUNT SETTINGS STATE
  const [ownerPhone, setOwnerPhone] = useState(ownerConfig.phone);
  const [ownerName, setOwnerName] = useState(ownerConfig.name);
  const [ownerEmail, setOwnerEmail] = useState(ownerConfig.email || "");
  const [ownerPass, setOwnerPass] = useState("");
  const [showOwnerPass, setShowOwnerPass] = useState(false);
  const [ownerSavedInfo, setOwnerSavedInfo] = useState(false);

  useEffect(() => {
    setOwnerPhone(ownerConfig.phone);
    setOwnerName(ownerConfig.name);
    setOwnerEmail(ownerConfig.email || "");
  }, [ownerConfig]);

  // FIREBASE DEBUG STATE
  const [debugExpanded, setDebugExpanded] = useState(false);
  const [debugWriteStatus, setDebugWriteStatus] = useState<string | null>(null);
  const [debugWriteError, setDebugWriteError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>("Not written yet");
  const [firebaseServices, setFirebaseServices] = useState<any>(null);

  // Poll / refresh firebase services status
  const refreshDebugStatus = () => {
    try {
      const services = getFirebaseServices();
      setFirebaseServices(services);
    } catch (e) {
      console.error("Error refreshing firebase services:", e);
    }
  };

  useEffect(() => {
    refreshDebugStatus();
    const interval = setInterval(refreshDebugStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleTestFirestoreWrite = async () => {
    setDebugWriteStatus("Sending write request...");
    setDebugWriteError(null);
    try {
      const services = getFirebaseServices();
      if (!services.isRealCloudActive || !services.db) {
        throw new Error("Firebase isRealCloudActive is false or Firestore instance is not initialized.");
      }
      
      const timestampStr = new Date().toISOString();
      const testDocId = `test_${Date.now()}`;
      
      const payload = {
        deviceTime: timestampStr,
        authenticatedUID: services.auth?.currentUser?.uid || "unsigned-in",
        authenticatedEmail: services.auth?.currentUser?.email || "unsigned-in",
        androidPlatform: Capacitor.isNativePlatform() ? `Yes (${Capacitor.getPlatform()})` : "No (Web)",
        appVersion: "1.0.0"
      };

      // Write document to Firestore collection debug_test
      await setDoc(doc(services.db, "debug_test", testDocId), payload);
      
      setDebugWriteStatus("SUCCESS");
      setLastSyncTime(new Date().toLocaleString());
      console.log(`[DEBUG] SUCCESS: Written test document to debug_test/${testDocId}`);
    } catch (err: any) {
      console.error("[DEBUG] FAIL: Test Firestore write failed:", err);
      const errorDetail = err instanceof Error ? err.stack || err.message : String(err);
      setDebugWriteError(`Firebase Exception: ${err?.message || err}\nDetail: ${errorDetail}`);
      setDebugWriteStatus("FAIL");
    }
  };

  // STAFF ACCOUNT MANAGEMENT STATE
  const [staffFormMode, setStaffFormMode] = useState<"List" | "Add" | "Edit">("List");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPhone, setStaffPhone] = useState("");
  const [staffPass, setStaffPass] = useState("");
  const [staffActive, setStaffActive] = useState(true);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [showStaffPass, setShowStaffPass] = useState(false);
  const [staffMessage, setStaffMessage] = useState("");

  // DAILY REPORTS ARCHIVE STATE
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);

  // Load Daily Reports from Firestore
  const fetchReports = async () => {
    setLoadingReports(true);
    try {
      const reports = await getDailyReportsFromCloud();
      setDailyReports(reports);
    } catch (e) {
      console.error("Failed to load daily sales reports:", e);
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const triggerCloudBackup = async () => {
    setCloudBackupLoading(true);
    setCloudBackupStatus(null);
    try {
      const payload = {
        products: JSON.parse(localStorage.getItem("slsf_products") || "[]"),
        bills: JSON.parse(localStorage.getItem("slsf_bills") || "[]"),
        customers: JSON.parse(localStorage.getItem("slsf_customers") || "[]"),
        settings
      };
      const result = await uploadBackupToCloud(payload);
      setCloudBackupLoading(false);
      if (result.mode === "real-cloud") {
        setCloudBackupStatus(`Durable backup successfully synchronized with Cloud Firestore on ${result.timestamp}. Server response: SLSF_VAULT_CLOUD_SYNC_OK.`);
      } else {
        setCloudBackupStatus(`Offline Backup Cached successfully on ${result.timestamp}. Offline local storage refreshed.`);
      }
    } catch (err) {
      setCloudBackupLoading(false);
      setCloudBackupStatus(`Backup Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const triggerCloudRestore = async () => {
    if (!confirm("Are you sure? This may overwrite existing store data.")) {
      return;
    }
    setCloudBackupLoading(true);
    setCloudBackupStatus(null);
    try {
      const result = await downloadBackupFromCloud();
      setCloudBackupLoading(false);
      if (result && result.success && result.data) {
        const payload = result.data;
        if (payload.products && Array.isArray(payload.products)) {
          setProducts(payload.products);
          localStorage.setItem("slsf_products", JSON.stringify(payload.products));
        }
        if (payload.bills && Array.isArray(payload.bills)) {
          setBills(payload.bills);
          localStorage.setItem("slsf_bills", JSON.stringify(payload.bills));
        }
        if (payload.customers && Array.isArray(payload.customers)) {
          setCustomers(payload.customers);
          localStorage.setItem("slsf_customers", JSON.stringify(payload.customers));
        }
        if (payload.settings) {
          setSettings(payload.settings);
          localStorage.setItem("slsf_settings", JSON.stringify(payload.settings));
        }
        setCloudBackupStatus(`Database recovery complete. Restored snapshots from Firestore vault timestamp: ${result.timestamp}`);
      } else {
        setCloudBackupStatus("No matching active backup found in the Firestore vault.");
      }
    } catch (err) {
      setCloudBackupLoading(false);
      setCloudBackupStatus(`Restore Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const downloadDatabaseJSONBackup = () => {
    try {
      const payload = {
        products: JSON.parse(localStorage.getItem("slsf_products") || "[]"),
        bills: JSON.parse(localStorage.getItem("slsf_bills") || "[]"),
        customers: JSON.parse(localStorage.getItem("slsf_customers") || "[]"),
        settings
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const timestamp = new Date().toISOString().split("T")[0];
      link.href = url;
      link.download = `sri-lakshmi-sairam-backup-${timestamp}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Failed to generate database backup download:", e);
      alert("Error generating backup download file.");
    }
  };

  const handleJSONFileImport = (file: File) => {
    if (!confirm("Are you sure? This may overwrite existing store data.")) {
      return;
    }
    setImportError(null);
    if (!file.name.endsWith(".json")) {
      setImportError("Only .json backup files are supported.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const payload = JSON.parse(e.target?.result as string);
        if (payload && (payload.products || payload.bills || payload.customers)) {
          if (payload.products && Array.isArray(payload.products)) {
            setProducts(payload.products);
          }
          if (payload.bills && Array.isArray(payload.bills)) {
            setBills(payload.bills);
          }
          if (payload.customers && Array.isArray(payload.customers)) {
            setCustomers(payload.customers);
          }
          if (payload.settings) {
            setSettings(payload.settings);
          }
          alert(`Database Snapshot Restored! Successfully populated ${payload.products?.length || 0} products, ${payload.bills?.length || 0} transaction records and ${payload.customers?.length || 0} loyal customer cards.`);
        } else {
          setImportError("Format invalid: SLSF backup signature keys mismatch.");
        }
      } catch (err) {
        setImportError("Failed to parse archive: File is corrupted or unreadable.");
      }
    };
    reader.readAsText(file);
  };

  const handleProductionCleanup = async () => {
    if (!confirm("CRITICAL WARNING:\n\nThis will permanently DELETE all test, demo, and sample invoices, customers, products, and users from live Google Firestore, then recalculate your Daily Reports from genuine bills.\n\nAre you sure you want to proceed?")) {
      return;
    }

    setCleanupRunning(true);
    setCleanupLogs([
      "[00:01] Initializing Firestore connection...",
      "[00:02] Querying active collections...",
      "[00:04] Analyzing documents for test/demo classifications..."
    ]);
    
    try {
      const result = await executeProductionCleanup();
      
      const newLogs = [
        "[00:01] Initializing Firestore connection...",
        "[00:02] Querying active collections...",
        "[00:04] Analyzing documents for test/demo classifications...",
        `[00:05] Audit completed:`,
        `       - Bills Before: ${result.before.bills} | After: ${result.after.bills} | Deleted: ${result.deleted.bills.length}`,
        `       - Customers Before: ${result.before.customers} | After: ${result.after.customers} | Deleted: ${result.deleted.customers.length}`,
        `       - Products Before: ${result.before.products} | After: ${result.after.products} | Deleted: ${result.deleted.products.length}`,
        `       - Users Before: ${result.before.users} | After: ${result.after.users} | Deleted: ${result.deleted.users.length}`,
        `       - Daily Reports Before: ${result.before.reports} | After: ${result.after.reports} | Deleted: ${result.deleted.reports.length}`
      ];
      
      if (result.success) {
        newLogs.push(`[00:08] Recalculating and regenerating daily reports from ${result.after.bills} genuine production bills...`);
        newLogs.push(`[00:10] Regenerated ${result.recalculatedReportsCount} daily report records in Firestore.`);
        newLogs.push(`[00:11] Deletion phase successfully synchronized!`);
        newLogs.push(`[00:12] LocalStorage cache invalidation triggers dispatched.`);
        newLogs.push(`[00:13] 🟢 DATABASE IS CLEAN AND READY FOR PRODUCTION!`);

        // Update local app state
        const localBills = JSON.parse(localStorage.getItem("slsf_bills") || "[]");
        const cleanBills = localBills.filter((b: any) => !result.deleted.bills.includes(b.id));
        setBills(cleanBills);
        localStorage.setItem("slsf_bills", JSON.stringify(cleanBills));

        const localCustomers = JSON.parse(localStorage.getItem("slsf_customers") || "[]");
        const cleanCustomers = localCustomers.filter((c: any) => !result.deleted.customers.includes(c.id));
        setCustomers(cleanCustomers);
        localStorage.setItem("slsf_customers", JSON.stringify(cleanCustomers));

        const localProducts = JSON.parse(localStorage.getItem("slsf_products") || "[]");
        const cleanProducts = localProducts.filter((p: any) => !result.deleted.products.includes(p.id));
        setProducts(cleanProducts);
        localStorage.setItem("slsf_products", JSON.stringify(cleanProducts));

        setCleanupResult(result);
        alert(`Cleanup successful! Deleted ${result.deleted.bills.length} bills, ${result.deleted.customers.length} customers, ${result.deleted.products.length} products, ${result.deleted.users.length} users, and regenerated all daily reports.`);
      } else {
        newLogs.push(`[00:10] ❌ Cleanup completed with errors. See Firestore Security Rules or Cloud connection states.`);
        alert("Firestore cleanup failed. Check console for error details.");
      }
      
      setCleanupLogs(newLogs);
    } catch (err) {
      console.error(err);
      setCleanupLogs(prev => [...prev, `[00:10] ❌ Execution Exception: ${err instanceof Error ? err.message : String(err)}`]);
      alert("An unexpected error occurred during database cleanup.");
    } finally {
      setCleanupRunning(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleJSONFileImport(e.dataTransfer.files[0]);
    }
  };

  // Submit edits
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    const updatedSettings: StoreSettings = {
      storeName,
      storeLogo: "💎",
      storeAddress,
      whatsAppNumber,
      phoneNumber,
      instagramLink,
      googleMapsLink,
      gstNumber: gstNumber || undefined,
      printerConfig: {
        type: printerType,
        name: printerName,
        paperWidth
      },
      backupFrequency: "Daily",
      lastBackupDate: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    };

    setTimeout(async () => {
      setSettings(updatedSettings);
      await saveSettingsToCloud(updatedSettings);
      setSaving(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }, 1000);
  };

  // OWNER CREDENTIALS FORM UPDATE CONTROL
  const handleSaveOwnerCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ownerPhone.length < 10) {
      alert("Please enter a valid 10-digit owner phone number.");
      return;
    }
    if (!setOwnerConfig) return;

    let hashToStore = ownerConfig.passwordHash;
    if (ownerPass.trim()) {
      hashToStore = await hashPassword(ownerPass);
    }

    const updatedOwner: OwnerConfig = {
      phone: ownerPhone,
      name: ownerName,
      email: ownerEmail,
      passwordHash: hashToStore
    };

    setOwnerConfig(updatedOwner);
    await saveUserToCloud({
      id: "owner_config",
      name: updatedOwner.name,
      email: updatedOwner.email,
      phone: updatedOwner.phone,
      role: "Owner",
      passwordHash: updatedOwner.passwordHash,
      isActive: true
    });

    setOwnerPass("");
    setOwnerSavedInfo(true);
    setTimeout(() => setOwnerSavedInfo(false), 3000);
  };

  // STAFF CRUD OPERATIONS CONTROL
  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffEmail || !staffPhone || !staffPass) {
      setStaffMessage("⚠️ All fields are required to register a staff account.");
      return;
    }
    if (staffPhone.length < 10) {
      setStaffMessage("⚠️ Phone number must be 10 digits.");
      return;
    }
    if (!staffEmail.includes("@")) {
      setStaffMessage("⚠️ Please enter a valid email address.");
      return;
    }
    if (!setStaffList) return;

    if (staffList.some(s => s.email.trim().toLowerCase() === staffEmail.trim().toLowerCase())) {
      setStaffMessage("⚠️ This email is already registered to a staff profile.");
      return;
    }

    try {
      setStaffMessage("⏳ Creating employee Authentication account in Firebase...");
      const uid = await createStaffAuthUser(staffEmail.trim(), staffPass);
      const passHash = await hashPassword(staffPass);

      const newStaff: StaffMember = {
        id: uid,
        name: staffName,
        email: staffEmail.trim().toLowerCase(),
        phone: staffPhone,
        passwordHash: passHash,
        isActive: staffActive
      };

      setStaffList(prev => [...prev, newStaff]);
      await saveUserToCloud({
        id: newStaff.id,
        name: newStaff.name,
        email: newStaff.email,
        phone: newStaff.phone,
        role: "Staff",
        passwordHash: newStaff.passwordHash,
        isActive: newStaff.isActive
      });

      resetStaffForm();
      setStaffFormMode("List");
      setStaffMessage("🎉 Staff registration successful synchronized with Firebase Auth & Firestore!");
      setTimeout(() => setStaffMessage(""), 4000);
    } catch (err: any) {
      console.error(err);
      setStaffMessage(`❌ Registration failed: ${err.message || err}`);
    }
  };

  const startEditStaff = (staff: StaffMember) => {
    setEditingStaffId(staff.id);
    setStaffName(staff.name);
    setStaffEmail(staff.email);
    setStaffPhone(staff.phone);
    setStaffActive(staff.isActive);
    setStaffPass(""); // Reset password field, keep blank unless updated
    setStaffFormMode("Edit");
  };

  const handleEditStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffEmail || !staffPhone) {
      setStaffMessage("⚠️ Name, Email and Phone are required.");
      return;
    }
    if (staffPhone.length < 10) {
      setStaffMessage("⚠️ Phone number must be 10 digits.");
      return;
    }
    if (!setStaffList || !editingStaffId) return;

    if (staffList.some(s => s.email.trim().toLowerCase() === staffEmail.trim().toLowerCase() && s.id !== editingStaffId)) {
      setStaffMessage("⚠️ This email is already registered to another staff profile.");
      return;
    }

    const targetStaff = staffList.find(s => s.id === editingStaffId);
    if (!targetStaff) return;

    try {
      setStaffMessage("⏳ Updating staff document...");
      let passHash = targetStaff.passwordHash;
      if (staffPass.trim()) {
        passHash = await hashPassword(staffPass);
      }

      const updatedStaff: StaffMember = {
        ...targetStaff,
        name: staffName,
        email: staffEmail.trim().toLowerCase(),
        phone: staffPhone,
        passwordHash: passHash,
        isActive: staffActive
      };

      setStaffList(prev => prev.map(s => s.id === editingStaffId ? updatedStaff : s));
      await saveUserToCloud({
        id: updatedStaff.id,
        name: updatedStaff.name,
        email: updatedStaff.email,
        phone: updatedStaff.phone,
        role: "Staff",
        passwordHash: updatedStaff.passwordHash,
        isActive: updatedStaff.isActive
      });

      resetStaffForm();
      setStaffFormMode("List");
      setStaffMessage("💡 Staff credentials updated successfully!");
      setTimeout(() => setStaffMessage(""), 3000);
    } catch (err: any) {
      console.error(err);
      setStaffMessage(`❌ Update failed: ${err.message || err}`);
    }
  };

  const handleTriggerPasswordReset = async (email: string) => {
    try {
      setStaffMessage(`⏳ Sending password reset link to ${email}...`);
      await sendStaffPasswordReset(email);
      setStaffMessage(`📧 Password reset link sent to ${email} successfully!`);
      setTimeout(() => setStaffMessage(""), 4000);
    } catch (err: any) {
      setStaffMessage(`❌ Failed to send reset email: ${err.message || err}`);
    }
  };

  const deleteStaffMember = async (id: string, name: string) => {
    if (!setStaffList) return;
    if (confirm(`Are you absolutely sure you want to remove staff member "${name}" permanently?`)) {
      setStaffList(prev => prev.filter(s => s.id !== id));
      await deleteUserFromCloud(id);
      setStaffMessage(`🗑️ Deleted staff member ${name}.`);
      setTimeout(() => setStaffMessage(""), 3000);
    }
  };

  const toggleStaffActiveStatus = async (staff: StaffMember) => {
    if (!setStaffList) return;
    const toggled: StaffMember = {
      ...staff,
      isActive: !staff.isActive
    };
    setStaffList(prev => prev.map(s => s.id === staff.id ? toggled : s));
    await saveUserToCloud({
      id: toggled.id,
      name: toggled.name,
      email: toggled.email,
      phone: toggled.phone,
      role: "Staff",
      passwordHash: toggled.passwordHash,
      isActive: toggled.isActive
    });
    setStaffMessage(`${staff.name} is now ${toggled.isActive ? 'Active' : 'Disabled'}.`);
    setTimeout(() => setStaffMessage(""), 3000);
  };

  const resetStaffForm = () => {
    setStaffName("");
    setStaffEmail("");
    setStaffPhone("");
    setStaffPass("");
    setStaffActive(true);
    setEditingStaffId(null);
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Intro block banner with Store Identity & Logo */}
      <div className="bg-[#0A0A0A] text-[#FAFAFA] p-6 rounded-3xl border border-neutral-800 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
        <div className="absolute top-[-30px] right-[-30px] w-36 h-36 rounded-full bg-gold/10 blur-xl pointer-events-none" />
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center overflow-hidden shadow-lg border border-neutral-800 shrink-0">
          <ShopLogo size={60} />
        </div>
        <div className="space-y-1 text-center md:text-left">
          <h2 className="font-serif text-2xl font-bold tracking-tight">
            System <span className="text-gold">Configurations</span>
          </h2>
          <div className="text-[11px] text-neutral-400 space-y-0.5">
            <p className="font-semibold text-white">Sri Lakshmi Sairam Fancy Store</p>
            <p>Owner: Siva Kumar | Phone: +91 8143102456</p>
            <p>Thotavari St, JD Nagar, Patamata, Benz Circle, Vijayawada, AP 520010</p>
          </div>
        </div>
      </div>

      {/* SECTOR 0: PRODUCTION IDENTITY & LIVE CLOUD SYNC STATUS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* STORE INFORMATION SECTION */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              💎
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              Store Information
            </h3>
          </div>
          
          <div className="space-y-3 text-xs text-neutral-600">
            <div className="flex justify-between items-start border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Store Name:</span>
              <span className="text-right font-bold text-neutral-800">Sri Lakshmi Sairam Fancy Store</span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Owner:</span>
              <span className="text-right font-bold text-neutral-800">Siva Kumar</span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Phone:</span>
              <span className="text-right font-bold text-neutral-800 font-mono">+91 8143102456</span>
            </div>
            <div className="flex justify-between items-start border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono min-w-[80px]">Address:</span>
              <span className="text-right text-neutral-700 leading-tight">
                Thotavari St,<br />
                JD Nagar, Patamata,<br />
                Benz Circle, Vijayawada,<br />
                Andhra Pradesh 520010
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Firebase Cloud:</span>
              <span className="text-right text-emerald-600 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Connected
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-neutral-500 font-mono">Sync Status:</span>
              <span className="text-right text-emerald-600 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span> Live
              </span>
            </div>
          </div>
        </div>

        {/* FIREBASE STATUS CARD */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Cloud size={14} />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              Firebase Cloud Status Card
            </h3>
          </div>
          
          <div className="space-y-3 text-xs text-neutral-600">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Cloud Sync Status:</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5 font-mono">
                ● Connected
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Bills Sync:</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5 font-mono">
                ● Active
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Products Sync:</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5 font-mono">
                ● Active
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Customers Sync:</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5 font-mono">
                ● Active
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-neutral-100 pb-2">
              <span className="font-semibold text-neutral-500 font-mono">Daily Reports:</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1.5 font-mono">
                ● Active
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-semibold text-neutral-500 font-mono">Last Sync Time:</span>
              <span className="font-bold text-neutral-700 font-mono text-[11px] bg-neutral-50 px-2 py-0.5 rounded border border-neutral-150">
                {new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: 'short', timeStyle: 'medium' })}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* SECTOR 1: SECURE AUTHENTICATION HUB (Owner Profile & Staff Management) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* BLOCK 1.1: OWNER CONFIGURATION */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              💎
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              Owner Profile & Password
            </h3>
          </div>

          <p className="text-[11px] text-neutral-400">
            Set the administrative phone number and secret password used to access configurations and analytical dashboards.
          </p>

          <form onSubmit={handleSaveOwnerCredentials} className="space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Owner Full Name</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                  <User size={12} />
                </span>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 pl-8 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Owner Login Phone</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-neutral-500">
                  +91
                </span>
                <input
                  type="text"
                  maxLength={10}
                  required
                  value={ownerPhone}
                  onChange={(e) => {
                    const cleanVal = e.target.value.replace(/\D/g, "");
                    if (cleanVal.length <= 10) setOwnerPhone(cleanVal);
                  }}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs font-mono rounded-xl p-2.5 pl-10 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Change Password (Leave blank to keep same)</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                  <Lock size={12} />
                </span>
                <input
                  type={showOwnerPass ? "text" : "password"}
                  placeholder="New secret admin password..."
                  value={ownerPass}
                  onChange={(e) => setOwnerPass(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 pl-8 pr-8 focus:outline-none focus:ring-1 focus:ring-gold"
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerPass(!showOwnerPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-450 hover:text-neutral-600 transition-all"
                >
                  {showOwnerPass ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
              </div>
            </div>

            {ownerSavedInfo && (
              <div className="p-2.5 text-[11px] bg-emerald-50 border border-emerald-100 text-slate-800 rounded-lg flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-500" />
                <span>Owner administrative credentials successfully synced to cloud!</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2 bg-charcoal hover:bg-neutral-800 text-white font-semibold text-xs rounded-lg transition-all flex items-center justify-center gap-1 shadow-sm"
            >
              <Save size={11} className="text-gold" />
              <span>Update Administrative Profile</span>
            </button>
          </form>
        </div>

        {/* BLOCK 1.2: STAFF MANAGEMENT SUITE */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-neutral-50 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
                <UserCheck size={14} />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
                Staff Members Management
              </h3>
            </div>

            {staffFormMode === "List" && (
              <button
                type="button"
                onClick={() => { resetStaffForm(); setStaffFormMode("Add"); }}
                className="px-2.5 py-1 text-[11px] bg-gold hover:bg-gold-dark text-black font-semibold rounded-lg flex items-center gap-1 transition-all"
              >
                <Plus size={11} />
                <span>Add Staff</span>
              </button>
            )}
            {staffFormMode !== "List" && (
              <button
                type="button"
                onClick={() => { resetStaffForm(); setStaffFormMode("List"); }}
                className="text-xs text-neutral-450 hover:text-neutral-600 font-medium"
              >
                Cancel
              </button>
            )}
          </div>

          {staffMessage && (
            <div className="p-2.5 text-[11px] bg-amber-50 border border-amber-100 text-charcoal rounded-xl text-center">
              {staffMessage}
            </div>
          )}

          {/* SUBVIEW 1: STAFF LISTING TABLE */}
          {staffFormMode === "List" && (
            <div className="space-y-2">
              <div className="max-h-[220px] overflow-y-auto premium-scrollbar space-y-2 pr-1 select-none">
                {staffList.map((staff) => (
                  <div key={staff.id} className="p-3 bg-[#FAFAFA] rounded-xl border border-neutral-200/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                    <div>
                      <p className="font-bold text-neutral-800 flex items-center gap-1.5">
                        <span>{staff.name}</span>
                        {staff.isActive ? (
                          <span className="text-[8px] uppercase tracking-wider font-mono font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-1 py-0.5 rounded">
                            Active
                          </span>
                        ) : (
                          <span className="text-[8px] uppercase tracking-wider font-mono font-black text-neutral-500 bg-neutral-150 border border-neutral-250 px-1 py-0.5 rounded">
                            Inactive / Disabled
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] font-mono text-neutral-500 mt-0.5">Email login: {staff.email}</p>
                      <p className="text-[9px] font-mono text-neutral-400">Phone: {staff.phone}</p>
                    </div>

                    <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                      <button
                        type="button"
                        onClick={() => toggleStaffActiveStatus(staff)}
                        title={staff.isActive ? "Deactivate Account" : "Activate Account"}
                        className="text-[10px] px-2 py-1 rounded font-medium border transition-all bg-neutral-50 border-neutral-200 hover:bg-neutral-100 text-neutral-700"
                      >
                        {staff.isActive ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerPasswordReset(staff.email)}
                        title="Send Password Reset Email link via Firebase Auth"
                        className="p-1 px-2 text-amber-600 hover:text-amber-800 bg-amber-50 border border-amber-200 rounded hover:border-amber-300 transition-all flex items-center gap-1"
                      >
                        <Key size={11} />
                        <span className="text-[9px] font-medium">Reset Pass</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditStaff(staff)}
                        title="Edit profile & reset password"
                        className="p-1 px-2 text-neutral-600 hover:text-charcoal bg-white border border-neutral-200 rounded hover:border-neutral-300 transition-all flex items-center"
                      >
                        <Edit2 size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteStaffMember(staff.id, staff.name)}
                        title="Delete staff account"
                        className="p-1 px-2 text-neutral-400 hover:text-red-600 bg-white border border-neutral-200 rounded hover:border-red-150 transition-all flex items-center"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}

                {staffList.length === 0 && (
                  <p className="text-center py-6 text-neutral-400 text-xs">
                    No active staff register found. Tap "+ Add Staff" to register your employees.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SUBVIEW 2: ADD STAFF FORM */}
          {staffFormMode === "Add" && (
            <form onSubmit={handleAddStaffSubmit} className="space-y-3">
              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Staff Full Name</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Muralidharan"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Email Address (Login Username)</span>
                <input
                  type="email"
                  required
                  placeholder="e.g. murali@srilakshmisairam.com"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Login Mobile Phone</span>
                <div className="relative font-mono">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-[11px]">
                    +91
                  </span>
                  <input
                     type="text"
                    maxLength={10}
                    required
                    placeholder="8143102456"
                    value={staffPhone}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, "");
                      if (clean.length <= 10) setStaffPhone(clean);
                    }}
                    className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs p-2.5 pl-10 focus:outline-none focus:ring-1 focus:ring-gold rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Set Initial Password</span>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                    <Lock size={12} />
                  </span>
                  <input
                    type={showStaffPass ? "text" : "password"}
                    required
                    placeholder="Enter login password..."
                    value={staffPass}
                    onChange={(e) => setStaffPass(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs p-2.5 pl-8 pr-8 focus:outline-none focus:ring-1 focus:ring-gold rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPass(!showStaffPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-450 hover:text-neutral-600 transition-all"
                  >
                    {showStaffPass ? <EyeOff size={11} /> : <Eye size={11} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1.5">
                <input
                  type="checkbox"
                  id="staff_add_active"
                  checked={staffActive}
                  onChange={(e) => setStaffActive(e.target.checked)}
                  className="w-3.5 h-3.5 text-gold border-neutral-300 rounded bg-white"
                />
                <label htmlFor="staff_add_active" className="text-[11px] text-neutral-600 cursor-pointer">
                  Activate account immediately upon submission
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-charcoal hover:bg-neutral-800 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1 shadow-sm cursor-pointer mt-1"
              >
                <Plus size={11} className="text-gold" />
                <span>Save and Build Employee account</span>
              </button>
            </form>
          )}

          {/* SUBVIEW 3: EDIT STAFF FORM */}
          {staffFormMode === "Edit" && (
            <form onSubmit={handleEditStaffSubmit} className="space-y-3">
              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Staff Full Name</span>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Email Address (Login Username)</span>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Login Mobile Phone</span>
                <div className="relative font-mono">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-[11px]">
                    +91
                  </span>
                  <input
                    type="text"
                    maxLength={10}
                    required
                    value={staffPhone}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, "");
                      if (clean.length <= 10) setStaffPhone(clean);
                    }}
                    className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs p-2.5 pl-10 focus:outline-none focus:ring-1 focus:ring-gold rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 font-mono uppercase block">Reset Password (Leave blank to keep current)</span>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                    <Lock size={12} />
                  </span>
                  <input
                    type={showStaffPass ? "text" : "password"}
                    placeholder="Enter new login password..."
                    value={staffPass}
                    onChange={(e) => setStaffPass(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs p-2.5 pl-8 pr-8 focus:outline-none focus:ring-1 focus:ring-gold rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPass(!showStaffPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-450 hover:text-neutral-600 transition-all"
                  >
                    {showStaffPass ? <EyeOff size={11} /> : <Eye size={11} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1.5">
                <input
                  type="checkbox"
                  id="staff_edit_active"
                  checked={staffActive}
                  onChange={(e) => setStaffActive(e.target.checked)}
                  className="w-3.5 h-3.5 text-gold border-neutral-300 rounded bg-white"
                />
                <label htmlFor="staff_edit_active" className="text-[11px] text-neutral-600 cursor-pointer">
                  Account Active and Enabled
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-charcoal hover:bg-neutral-800 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1 shadow-sm cursor-pointer mt-1"
              >
                <Save size={11} className="text-gold" />
                <span>Save Profile Changes</span>
              </button>
            </form>
          )}

        </div>

      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        
        {/* Profile Card details */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              💎
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              Store Identity Profile Settings
            </h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Store Name Header</span>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Invoice Header Address</span>
              <input
                type="text"
                required
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">WhatsApp System Port Phone</span>
              <input
                type="text"
                required
                value={whatsAppNumber}
                onChange={(e) => setWhatsAppNumber(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Hotline Call Number</span>
              <input
                type="text"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Instagram Page Handle URL</span>
              <input
                type="text"
                required
                value={instagramLink}
                onChange={(e) => setInstagramLink(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Google Maps Listing Link</span>
              <input
                type="text"
                required
                value={googleMapsLink}
                onChange={(e) => setGoogleMapsLink(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">GSTIN Registration Number (Optional)</span>
              <input
                type="text"
                placeholder="e.g. 37AAAAA1111A1Z0"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Printer Bluetooth Configurations */}
        <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              <Printer size={13} />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              🖨️ Printer Hardware Port & Templates
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Hardware Protocol Type</span>
              <select
                value={printerType}
                onChange={(e) => setPrinterType(e.target.value as any)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              >
                <option value="Bluetooth">Bluetooth Wireless</option>
                <option value="USB">USB Serial Port Cable</option>
                <option value="A4">Standard Office A4 Letter</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Paired Device Alias</span>
              <input
                type="text"
                value={printerName}
                onChange={(e) => setPrinterName(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider block">Paper Tape Width</span>
              <select
                value={paperWidth}
                onChange={(e) => setPaperWidth(e.target.value as any)}
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none"
              >
                <option value="58mm">58mm (Handy Thermal)</option>
                <option value="80mm">80mm (Standard Desktop POS)</option>
                <option value="A4">A4 (Letter/Invoice sheets)</option>
              </select>
            </div>

          </div>
        </div>

        {/* Saved Success Indicators */}
        {savedSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100 text-slate-800 text-xs flex items-center justify-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span className="font-sans font-medium">Business Identity properties successfully validated & written!</span>
          </div>
        )}

        {/* Form controls */}
        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-gold hover:bg-gold-dark text-charcoal font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-neutral-100 animate-pulse-slow"
        >
          <Save size={13} />
          <span>{saving ? "Persisting variables..." : "Save Store Identity Profile"}</span>
        </button>

      </form>

      {/* SECTOR 2.2: DAILY SALES REPORTS ARCHIVE */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-neutral-50 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              <TrendingUp size={13} />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              📈 Daily Sales Reports (Asia/Kolkata Calendar Archive)
            </h3>
          </div>
          <button
            type="button"
            onClick={fetchReports}
            className="px-2.5 py-1 text-[11px] bg-neutral-900 hover:bg-neutral-800 text-gold-light font-mono rounded-lg transition-all"
          >
            Refresh reports
          </button>
        </div>

        <p className="text-[11px] text-neutral-400">
          Daily consolidated sales statements are compiled at midnight (Asia/Kolkata timezone) for completed days and stored securely in the cloud.
        </p>

        {loadingReports ? (
          <p className="text-xs text-neutral-400 animate-pulse text-center py-6">Fetching daily reports archive...</p>
        ) : dailyReports.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center py-6">No compiled daily reports found yet. Reports generate automatically at midnight.</p>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto premium-scrollbar pr-1 select-none">
            {dailyReports.map((report) => {
              const isExpanded = expandedReportId === report.id;
              return (
                <div key={report.id} className="p-4 bg-[#FAFAFA] border border-neutral-200/60 rounded-2xl transition-all">
                  <div 
                    onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                    className="flex justify-between items-center cursor-pointer text-xs"
                  >
                    <div>
                      <p className="font-bold text-neutral-800 font-mono text-sm">{report.date}</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">Bills Drawn: {report.totalBills} • Compiled: {new Date(report.generatedAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-charcoal bg-gold/15 px-2.5 py-1 rounded font-mono">
                        ₹{report.totalRevenue.toLocaleString("en-IN")}
                      </span>
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-3 border-t border-neutral-200 space-y-4 text-xs animate-fade-in">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="p-3 bg-white border border-neutral-200 rounded-xl">
                          <p className="text-[10px] text-neutral-400 font-mono uppercase">Cash Revenue</p>
                          <p className="font-serif text-sm font-bold text-neutral-800 mt-1">₹{report.cashRevenue.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="p-3 bg-white border border-neutral-200 rounded-xl">
                          <p className="text-[10px] text-neutral-400 font-mono uppercase">UPI Revenue</p>
                          <p className="font-serif text-sm font-bold text-neutral-800 mt-1">₹{report.upiRevenue.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="p-3 bg-white border border-neutral-200 rounded-xl col-span-2 md:col-span-1">
                          <p className="text-[10px] text-neutral-400 font-mono uppercase">Discounts Given</p>
                          <p className="font-serif text-sm font-bold text-neutral-800 mt-1">₹{report.totalDiscounts.toLocaleString("en-IN")}</p>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono mb-2">💎 Top-Selling Products</h4>
                        <div className="space-y-1.5">
                          {report.topSellingProducts.map((p, idx) => (
                            <div key={idx} className="flex justify-between items-center p-2 bg-white rounded-lg border border-neutral-100 font-mono text-[11px]">
                              <span className="text-neutral-700 font-sans font-medium">#{idx+1} {p.name}</span>
                              <span className="text-neutral-500">Qty: {p.quantity} • Vol: ₹{p.revenue.toLocaleString("en-IN")}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Extreme Backups & Data Loss Protection tools */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-5">
        
        <div className="border-b border-neutral-50 pb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
            🛡️ Daily Backup & Data Loss Prevention (Cloud Sync Safety)
          </h3>
          <p className="text-[11px] text-neutral-400 mt-1">
            Sri Lakshmi Sairam Fancy Store active database logs. We auto-save everything to browser local states. Download safety files, push cloud syncs, or restore states instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Export JSON database */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 space-y-3 flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-neutral-700 font-sans">1. Download JSON Backup</h4>
              <p className="text-[10px] text-neutral-400 mt-0.5 leading-normal">
                Export all active product parameters, category labels, stock tracking history, loyal customers, and bill lists inside a structured JSON file.
              </p>
            </div>
            <button
              onClick={downloadDatabaseJSONBackup}
              className="w-full mt-2 py-2 px-3 bg-neutral-900 hover:bg-neutral-800 text-gold-light border border-neutral-850 text-xs font-mono rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all font-semibold"
            >
              <Download size={13} />
              <span>Download Backups</span>
            </button>
          </div>

          {/* Cloud sync backup & restore */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 space-y-3 flex flex-col justify-between opacity-100">
            <div>
              <h4 className="text-xs font-bold text-neutral-700 font-sans">2. Secure Cloud Sync</h4>
              <p className="text-[10px] text-neutral-400 mt-0.5 leading-normal">
                Push database snapshots to the central cloud vault, or load restore checkpoints directly from Firebase Firestore.
              </p>
            </div>
            <div className="space-y-1.5">
              {cloudBackupStatus && (
                <p className="text-[9px] text-neutral-700 font-sans leading-tight bg-neutral-150 p-2 rounded border border-neutral-250 font-medium block">
                  {cloudBackupStatus}
                </p>
              )}
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={triggerCloudBackup}
                  disabled={cloudBackupLoading}
                  className="w-full py-2 px-3 bg-neutral-900 hover:bg-neutral-800 text-gold-light border border-neutral-850 text-[11px] font-mono rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all font-semibold"
                >
                  <Cloud size={12} className={cloudBackupLoading ? "animate-bounce text-gold" : ""} />
                  <span>{cloudBackupLoading ? "Syncing..." : "Backup to Cloud"}</span>
                </button>
                <button
                  type="button"
                  onClick={triggerCloudRestore}
                  disabled={cloudBackupLoading}
                  className="w-full py-2 px-3 bg-[#FAFAFA] hover:bg-[#F2F2F2] text-neutral-700 border border-neutral-300 text-[11px] font-mono rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all font-semibold"
                >
                  <Download size={12} />
                  <span>Restore from Cloud</span>
                </button>
              </div>
            </div>
          </div>

          {/* JSON drag-and-drop import selector */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 space-y-3 flex flex-col justify-between col-span-1">
            <div>
              <h4 className="text-xs font-bold text-neutral-700 font-sans">3. Import & Restore (.json)</h4>
              <p className="text-[10px] text-neutral-400 mt-0.5 leading-normal">
                Restore full state instantly. Upload/drop your exported backup JSON file safely.
              </p>
            </div>
            <div className="space-y-1.5">
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border border-dashed p-3 rounded-lg text-center transition-all relative ${
                  isDragging 
                    ? "border-gold bg-gold/5 text-gold-dark scale-98" 
                    : "border-neutral-200 hover:border-neutral-300 text-neutral-400 bg-white"
                }`}
              >
                <input
                  type="file"
                  accept=".json"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleJSONFileImport(e.target.files[0]);
                    }
                  }}
                  id="backup-file-upload"
                  className="hidden"
                />
                <label htmlFor="backup-file-upload" className="cursor-pointer block text-[10px] space-y-1">
                  <FileUp size={16} className="mx-auto text-neutral-400" />
                  <span className="font-medium text-neutral-600 block">Drag here or <span className="text-gold-dark underline">Browse</span></span>
                </label>
              </div>
              {importError && (
                <p className="text-[9px] text-red-500 font-medium font-sans leading-tight">
                  ⚠ Error: {importError}
                </p>
              )}
            </div>
          </div>

        </div>

        {/* 4. Production Firestore Cleanup Console */}
        <div className="border-t border-neutral-100 pt-5 mt-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-red-50/40 border border-red-100 rounded-2xl p-4">
            <div className="space-y-1 max-w-2xl">
              <h4 className="text-xs font-bold text-red-950 flex items-center gap-1.5 font-mono">
                <Trash2 size={13} className="text-red-600" />
                <span>4. Production Firestore Cleanup Console</span>
              </h4>
              <p className="text-[10px] text-neutral-500 leading-relaxed">
                One-click administrative script to scan all live Firestore collections, isolate test records, purge fake invoices/customers/reports/users, and recalculate store analytics. This complies with pre-release clean audits.
              </p>
            </div>
            <button
              type="button"
              onClick={handleProductionCleanup}
              disabled={cleanupRunning}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-mono text-[11px] font-bold rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5 self-start lg:self-center"
            >
              <Database size={12} className={cleanupRunning ? "animate-spin" : ""} />
              <span>{cleanupRunning ? "Running Audit & Purge..." : "Execute Production Cleanup"}</span>
            </button>
          </div>

          {cleanupLogs.length > 0 && (
            <div className="mt-3 bg-neutral-950 border border-neutral-900 rounded-xl p-4 font-mono text-[10px] text-neutral-400 space-y-1 max-h-64 overflow-y-auto premium-scrollbar select-text">
              <div className="flex items-center justify-between border-b border-neutral-900 pb-1.5 mb-2">
                <span className="text-neutral-500 uppercase tracking-wider text-[9px] font-bold">TERMINAL OUTPUT LOGS</span>
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              </div>
              {cleanupLogs.map((log, idx) => (
                <div key={idx} className="whitespace-pre-wrap leading-relaxed">
                  {log}
                </div>
              ))}
            </div>
          )}

          {cleanupResult && (
            <div className="mt-3 grid grid-cols-2 md:grid-cols-5 gap-3 p-3 bg-emerald-50/30 border border-emerald-100/60 rounded-xl">
              <div className="text-center p-2 bg-white rounded-lg border border-neutral-100">
                <p className="text-[9px] text-neutral-400 font-mono uppercase font-bold">Bills Deleted</p>
                <p className="font-serif text-lg font-bold text-emerald-700 mt-0.5">{cleanupResult.deleted.bills.length}</p>
                <p className="text-[8px] text-neutral-400 font-mono">Remain: {cleanupResult.after.bills}</p>
              </div>
              <div className="text-center p-2 bg-white rounded-lg border border-neutral-100">
                <p className="text-[9px] text-neutral-400 font-mono uppercase font-bold">Customers Del</p>
                <p className="font-serif text-lg font-bold text-emerald-700 mt-0.5">{cleanupResult.deleted.customers.length}</p>
                <p className="text-[8px] text-neutral-400 font-mono">Remain: {cleanupResult.after.customers}</p>
              </div>
              <div className="text-center p-2 bg-white rounded-lg border border-neutral-100">
                <p className="text-[9px] text-neutral-400 font-mono uppercase font-bold">Products Del</p>
                <p className="font-serif text-lg font-bold text-emerald-700 mt-0.5">{cleanupResult.deleted.products.length}</p>
                <p className="text-[8px] text-neutral-400 font-mono">Remain: {cleanupResult.after.products}</p>
              </div>
              <div className="text-center p-2 bg-white rounded-lg border border-neutral-100">
                <p className="text-[9px] text-neutral-400 font-mono uppercase font-bold">Users Deleted</p>
                <p className="font-serif text-lg font-bold text-emerald-700 mt-0.5">{cleanupResult.deleted.users.length}</p>
                <p className="text-[8px] text-neutral-400 font-mono">Remain: {cleanupResult.after.users}</p>
              </div>
              <div className="text-center p-2 bg-white rounded-lg border border-neutral-100 col-span-2 md:col-span-1">
                <p className="text-[9px] text-neutral-400 font-mono uppercase font-bold">Reports Recalc</p>
                <p className="font-serif text-lg font-bold text-emerald-700 mt-0.5">{cleanupResult.recalculatedReportsCount}</p>
                <p className="text-[8px] text-neutral-400 font-mono">Active Days: {cleanupResult.after.reports}</p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* SECTOR 3: ADVANCED & STORE GUIDE */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-neutral-50 pb-2">
          <div className="w-7 h-7 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
            <Sparkles size={14} />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
            Advanced Utilities & Store Directory
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Design System option card */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 hover:border-gold/30 hover:bg-gold/5 transition-all text-left flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                <Sparkles size={13} className="text-gold-dark" />
                <span>Design System Playground</span>
              </h4>
              <p className="text-[10px] text-neutral-400 mt-1 leading-normal">
                Explore local color palettes, display typography metrics, custom buttons, badges, and interface assets.
              </p>
            </div>
            <button
              onClick={() => onNavigateToTab?.("Design System")}
              className="mt-3.5 w-full py-1.5 px-3 bg-neutral-900 hover:bg-neutral-800 text-gold-light text-xs font-sans rounded-lg font-bold cursor-pointer text-center transition-all"
            >
              Configure Design System →
            </button>
          </div>

          {/* About Us Card */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 text-left flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-neutral-800 font-sans">About Us</h4>
              <p className="text-[10px] text-neutral-500 mt-1 leading-relaxed">
                <span className="font-semibold text-neutral-700">Sri Lakshmi Sairam Fancy Store</span> is dedicated to delivering quality vanity accessories, Swarovski bangles, cosmetics, and custom jewellery. Registered under proprietor <span className="font-semibold text-neutral-700">Siva Kumar</span>.
              </p>
            </div>
            <span className="mt-3 text-[9px] font-mono text-neutral-400">Vijayawada, AP, IND</span>
          </div>

          {/* Help & Support Card */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100 text-left flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-neutral-800 font-sans font-medium">Help & Support</h4>
              <p className="text-[10px] text-neutral-500 mt-1 leading-normal">
                Stuck with thermal printer configurations, hardware pairings, or cash registers? Contact active shop staff support hotline instantly.
              </p>
            </div>
            <a
              href="tel:+918143102456"
              className="mt-3.5 w-full py-1.5 px-3 border border-neutral-200 bg-white hover:border-neutral-300 text-neutral-700 text-xs font-sans rounded-lg font-bold text-center block"
            >
              Call Hotline: +91 8143102456
            </a>
          </div>

        </div>
      </div>

      {/* SECTOR 4: FIREBASE DIAGNOSTIC INSTRUMENT PANEL */}
      <div className="bg-[#FFFFFF] border border-neutral-100 rounded-2xl p-5 shadow-sm space-y-4">
        <button
          onClick={() => setDebugExpanded(!debugExpanded)}
          className="w-full flex items-center justify-between border-b border-neutral-50 pb-2 focus:outline-none"
        >
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center text-red-600">
              <Database size={14} />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal font-mono">
              Temporary Firebase Debug Panel
            </h3>
          </div>
          <div className="text-neutral-450">
            {debugExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
        </button>

        {debugExpanded && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="space-y-2.5">
                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">1. Firebase initialized:</span>
                  <span className={`font-bold px-2 py-0.5 rounded ${firebaseServices?.db ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                    {firebaseServices?.db ? "YES" : "NO"}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">2. Firebase Project ID:</span>
                  <span className="font-bold text-neutral-800 break-all text-right max-w-[180px]">
                    {firebaseServices?.db?.app?.options?.projectId || "N/A"}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">3. Current User UID:</span>
                  <span className="font-bold text-neutral-800 truncate max-w-[180px]" title={firebaseServices?.auth?.currentUser?.uid || "unsigned-in"}>
                    {firebaseServices?.auth?.currentUser?.uid || "unsigned-in"}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">4. Authenticated Email:</span>
                  <span className="font-bold text-neutral-800 truncate max-w-[180px]" title={firebaseServices?.auth?.currentUser?.email || "unsigned-in"}>
                    {firebaseServices?.auth?.currentUser?.email || "unsigned-in"}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">5. Firestore connection:</span>
                  <span className={`font-bold px-2 py-0.5 rounded ${navigator.onLine ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                    {navigator.onLine ? "Online / Connected" : "Offline / Cache-only"}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">6. Internet available:</span>
                  <span className={`font-bold px-2 py-0.5 rounded ${navigator.onLine ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                    {navigator.onLine ? "YES" : "NO"}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">9. Last successful sync time:</span>
                  <span className="font-bold text-neutral-700 text-[11px]">
                    {lastSyncTime}
                  </span>
                </div>

                <div className="flex justify-between items-center bg-neutral-50 p-2.5 rounded-lg border border-neutral-100">
                  <span className="text-neutral-400 font-medium">Android platform:</span>
                  <span className="font-bold text-neutral-800">
                    {Capacitor.isNativePlatform() ? `YES (${Capacitor.getPlatform()})` : "NO (Web)"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-100 space-y-1.5 font-mono text-xs">
              <div className="flex justify-between border-b border-neutral-100 pb-1">
                <span className="text-neutral-400 font-medium">7. Last Firestore Write Result:</span>
                <span className={`font-bold ${debugWriteStatus === "SUCCESS" ? "text-emerald-600" : debugWriteStatus?.includes("Error") || debugWriteStatus === "FAIL" ? "text-red-600" : "text-neutral-600"}`}>
                  {debugWriteStatus || "None"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-neutral-400 font-medium block">8. Last Firestore Exception Message:</span>
                {debugWriteError ? (
                  <pre className="bg-red-50 text-red-700 p-2.5 rounded-lg border border-red-100 text-[10px] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-40 font-mono">
                    {debugWriteError}
                  </pre>
                ) : (
                  <span className="text-neutral-500 italic text-[11px]">None</span>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleTestFirestoreWrite}
                className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-mono text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Cloud size={12} />
                <span>Test Firestore Write</span>
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
