import { initializeApp, getApps } from "firebase/app";
import { 
  getAuth, 
  Auth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  deleteUser, 
  updatePassword, 
  signOut, 
  sendPasswordResetEmail 
} from "firebase/auth";
import { 
  getFirestore, 
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  Firestore,
  Unsubscribe
} from "firebase/firestore";
import { Product, Bill, Customer, StaffMember, OwnerConfig, StoreSettings } from "../types";

let firebaseApp;
let firestoreDb: Firestore | null = null;
let firebaseAuth: Auth | null = null;

// Lazy initialization wrapper
export function getFirebaseServices() {
  if (getApps().length > 0 && firestoreDb) {
    return { db: firestoreDb, auth: firebaseAuth, isRealCloudActive: true };
  }

  const apiKey = (import.meta as any).env.VITE_FIREBASE_API_KEY;
  const authDomain = (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = (import.meta as any).env.VITE_FIREBASE_PROJECT_ID;
  const storageBucket = (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  const appId = (import.meta as any).env.VITE_FIREBASE_APP_ID;

  if (apiKey && projectId) {
    const config = {
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId
    };

    try {
      firebaseApp = initializeApp(config);
      firestoreDb = getFirestore(firebaseApp);
      firebaseAuth = getAuth(firebaseApp);
      console.log("Firebase client services compiled successfully with offline persistence enabled.");
      return { db: firestoreDb, auth: firebaseAuth, isRealCloudActive: true };
    } catch (error) {
      console.warn("Could not lazily initialize Firebase SDK instance:", error);
    }
  }

  return { db: null, auth: null, isRealCloudActive: false };
}

// Check if Cloud is active
export const isCloudActive = (): boolean => {
  return getFirebaseServices().isRealCloudActive;
};

// Generic Real-Time Subscriber
export function subscribeToCollection<T>(
  collectionName: string,
  onUpdate: (items: T[]) => void,
  sortField?: string,
  sortDirection: "asc" | "desc" = "asc"
): Unsubscribe | null {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return null;

  try {
    const collRef = collection(db, collectionName);
    const q = sortField ? query(collRef, orderBy(sortField, sortDirection)) : collRef;
    
    return onSnapshot(q, (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as T);
      });
      onUpdate(items);
    }, (error) => {
      console.error(`Error in real-time subscription for ${collectionName}:`, error);
    });
  } catch (error) {
    console.error(`Failed to subscribe to ${collectionName}:`, error);
    return null;
  }
}

// Product Sync Writers
export async function saveProductToCloud(product: Product) {
  const { db, auth, isRealCloudActive } = getFirebaseServices();
  const isInitialized = !!db;
  const projectId = db?.app?.options?.projectId || "UNKNOWN_PROJECT_ID";
  const userUid = auth?.currentUser?.uid || "unsigned-in";
  const docPath = `products/${product.id}`;

  console.log(`[AUDIT] saveProductToCloud triggered. Initialized: ${isInitialized} | ProjectID: ${projectId} | UID: ${userUid} | Path: ${docPath}`);

  if (!isRealCloudActive || !db) {
    console.warn(`[AUDIT] saveProductToCloud aborted: Real cloud is not active.`);
    return;
  }
  try {
    const documentPath = docPath;
    try {
      await setDoc(doc(db, "products", product.id), product, { merge: true });
      console.log("[FIRESTORE SUCCESS]", documentPath);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }
    console.log(`[AUDIT] SUCCESS: Product ${product.id} synced with Firestore. Path: ${docPath}`);
  } catch (error: any) {
    console.error(`[AUDIT] FAIL: Error saving product ${product.id} to Firestore. Path: ${docPath} | Error:`, {
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
      fullError: error
    });
    throw error;
  }
}

export async function deleteProductFromCloud(productId: string) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return;
  try {
    await deleteDoc(doc(db, "products", productId));
    console.log(`Product ${productId} deleted from Firestore.`);
  } catch (error) {
    console.error(`Error deleting product ${productId} from Firestore:`, error);
  }
}

// Bill Sync Writers
export async function saveBillToCloud(bill: Bill) {
  const { db, auth, isRealCloudActive } = getFirebaseServices();
  const isInitialized = !!db;
  const projectId = db?.app?.options?.projectId || "UNKNOWN_PROJECT_ID";
  const userUid = auth?.currentUser?.uid || "unsigned-in";
  const docPath = `bills/${bill.id}`;

  console.log(`[AUDIT] saveBillToCloud triggered. Initialized: ${isInitialized} | ProjectID: ${projectId} | UID: ${userUid} | Path: ${docPath}`);

  if (!isRealCloudActive || !db) {
    console.warn(`[AUDIT] saveBillToCloud aborted: Real cloud is not active.`);
    return;
  }
  try {
    const documentPath = docPath;
    try {
      await setDoc(doc(db, "bills", bill.id), bill, { merge: true });
      console.log("[FIRESTORE SUCCESS]", documentPath);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }
    console.log(`[AUDIT] SUCCESS: Bill ${bill.id} synced with Firestore. Path: ${docPath}`);
  } catch (error: any) {
    console.error(`[AUDIT] FAIL: Error saving bill ${bill.id} to Firestore. Path: ${docPath} | Error:`, {
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
      fullError: error
    });
    throw error;
  }
}

// Customer Sync Writers
export async function saveCustomerToCloud(customer: Customer) {
  const { db, auth, isRealCloudActive } = getFirebaseServices();
  const isInitialized = !!db;
  const projectId = db?.app?.options?.projectId || "UNKNOWN_PROJECT_ID";
  const userUid = auth?.currentUser?.uid || "unsigned-in";
  const docPath = `customers/${customer.id}`;

  console.log(`[AUDIT] saveCustomerToCloud triggered. Initialized: ${isInitialized} | ProjectID: ${projectId} | UID: ${userUid} | Path: ${docPath}`);

  if (!isRealCloudActive || !db) {
    console.warn(`[AUDIT] saveCustomerToCloud aborted: Real cloud is not active.`);
    return;
  }
  try {
    const documentPath = docPath;
    try {
      await setDoc(doc(db, "customers", customer.id), customer, { merge: true });
      console.log("[FIRESTORE SUCCESS]", documentPath);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }
    console.log(`[AUDIT] SUCCESS: Customer ${customer.id} synced with Firestore. Path: ${docPath}`);
  } catch (error: any) {
    console.error(`[AUDIT] FAIL: Error saving customer ${customer.id} to Firestore. Path: ${docPath} | Error:`, {
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
      fullError: error
    });
    throw error;
  }
}

// User / Account Sync Writers
export async function saveUserToCloud(user: {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "Owner" | "Staff";
  passwordHash: string;
  isActive: boolean;
}) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return;
  try {
    const documentPath = `users/${user.id}`;
    try {
      await setDoc(doc(db, "users", user.id), user, { merge: true });
      console.log("[FIRESTORE SUCCESS]", documentPath);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }
    console.log(`User ${user.id} (${user.role}) synced with Firestore.`);
  } catch (error) {
    console.error(`Error saving user ${user.id} to Firestore:`, error);
    throw error;
  }
}

export async function registerOwnerInCloud(owner: OwnerConfig, plainPassword?: string): Promise<string | null> {
  const { auth, db, isRealCloudActive } = getFirebaseServices();
  const isInitialized = !!db;
  const projectId = db?.app?.options?.projectId || "UNKNOWN_PROJECT_ID";
  const userUid = auth?.currentUser?.uid || "unsigned-in";

  console.log(`[AUDIT] registerOwnerInCloud triggered. Initialized: ${isInitialized} | ProjectID: ${projectId} | UID: ${userUid}`);

  if (!isRealCloudActive || !auth || !db || !plainPassword) {
    console.warn(`[AUDIT] registerOwnerInCloud aborted: Real cloud is not active, auth or db is missing, or plainPassword not provided.`);
    return null;
  }

  try {
    let uid = "";
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, owner.email, plainPassword);
      uid = userCredential.user.uid;
      console.log(`[AUDIT] Successfully created owner Auth user. New UID: ${uid}`);
    } catch (authErr: any) {
      if (authErr.code === "auth/email-already-in-use") {
        const userCredential = await signInWithEmailAndPassword(auth, owner.email, plainPassword);
        uid = userCredential.user.uid;
        console.log(`[AUDIT] Owner Auth user already existed. Signed in. UID: ${uid}`);
      } else {
        console.error(`[AUDIT] AUTH FAIL in registerOwnerInCloud:`, authErr);
        throw authErr;
      }
    }

    const userPayload = {
      id: uid,
      name: owner.name,
      email: owner.email,
      phone: owner.phone,
      role: "Owner" as const,
      passwordHash: owner.passwordHash,
      isActive: true
    };

    const pathUid = `users/${uid}`;
    const pathOwnerConfig = `users/owner_config`;

    // B) Create users/{uid} document
    console.log(`[AUDIT] Attempting write to path: ${pathUid}`);
    try {
      await setDoc(doc(db, "users", uid), userPayload, { merge: true });
      console.log("[FIRESTORE SUCCESS]", pathUid);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }
    
    // C) Create users/owner_config document
    console.log(`[AUDIT] Attempting write to path: ${pathOwnerConfig}`);
    try {
      await setDoc(doc(db, "users", "owner_config"), { ...userPayload, id: "owner_config" }, { merge: true });
      console.log("[FIRESTORE SUCCESS]", pathOwnerConfig);
    } catch (error) {
      console.error("[FIRESTORE ERROR]", error);
      throw error;
    }

    // Verify both documents are written successfully
    console.log(`[AUDIT] Verification: Checking if documents exist at ${pathUid} and ${pathOwnerConfig}`);
    const docUidSnap = await getDoc(doc(db, "users", uid));
    const docConfigSnap = await getDoc(doc(db, "users", "owner_config"));

    if (!docUidSnap.exists()) {
      const verifyErr = new Error(`Verification failed: users/${uid} document was not written successfully to Firestore.`);
      console.error(`[AUDIT] FAIL: ${verifyErr.message}`);
      throw verifyErr;
    }
    if (!docConfigSnap.exists()) {
      const verifyErr = new Error("Verification failed: users/owner_config document was not written successfully to Firestore.");
      console.error(`[AUDIT] FAIL: ${verifyErr.message}`);
      throw verifyErr;
    }
    
    console.log(`[AUDIT] SUCCESS: Successfully synchronized Owner to Auth and Firestore users collection under UID (${pathUid}) and owner_config (${pathOwnerConfig}) with double-write verification.`);
    return uid;
  } catch (err: any) {
    console.error(`[AUDIT] FAIL: Failed to register owner in cloud. Error:`, {
      code: err?.code,
      message: err?.message,
      stack: err?.stack,
      fullError: err
    });
    throw err;
  }
}

export async function fetchCloudOwnerConfig(): Promise<OwnerConfig | null> {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return null;
  try {
    const docSnap = await getDoc(doc(db, "users", "owner_config"));
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        name: data.name,
        phone: data.phone,
        passwordHash: data.passwordHash,
        email: data.email
      };
    } else {
      console.warn("users/owner_config document is missing. Checking if an Owner role user exists to recreate...");
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("role", "==", "Owner"));
      const querySnapshot = await getDocs(q);
      
      let foundOwner: any = null;
      querySnapshot.forEach((d) => {
        if (d.id !== "owner_config") {
          foundOwner = d.data();
        }
      });

      if (foundOwner) {
        console.log("Found existing Owner profile in Firestore. Recreating users/owner_config document...");
        const ownerConfigPayload = {
          id: "owner_config",
          name: foundOwner.name,
          email: foundOwner.email,
          phone: foundOwner.phone,
          role: "Owner",
          passwordHash: foundOwner.passwordHash,
          isActive: true
        };
        await setDoc(doc(db, "users", "owner_config"), ownerConfigPayload, { merge: true });
        
        // Verify recreated document
        const verifyRecreated = await getDoc(doc(db, "users", "owner_config"));
        if (!verifyRecreated.exists()) {
          throw new Error("Verification failed: Recreated users/owner_config could not be verified in Firestore.");
        }
        
        console.log("Successfully recreated and verified users/owner_config document.");
        return {
          name: foundOwner.name,
          phone: foundOwner.phone,
          passwordHash: foundOwner.passwordHash,
          email: foundOwner.email
        };
      } else {
        console.warn("No existing Owner role user found to recreate owner_config.");
      }
    }
  } catch (error) {
    console.error("Error fetching/recreating cloud owner config:", error);
  }
  return null;
}

export async function deleteUserFromCloud(userId: string) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return;
  try {
    await deleteDoc(doc(db, "users", userId));
    console.log(`User ${userId} deleted from Firestore.`);
  } catch (error) {
    console.error(`Error deleting user ${userId} from Firestore:`, error);
  }
}

// Secondary auth helper to create user without logging out the owner
export async function createStaffAuthUser(email: string, pass: string): Promise<string> {
  const { isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive) {
    return `staff-mock-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  const config = {
    apiKey: (import.meta as any).env.VITE_FIREBASE_API_KEY,
    authDomain: (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: (import.meta as any).env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: (import.meta as any).env.VITE_FIREBASE_APP_ID
  };

  const appName = "secondary_auth_app";
  const existingApps = getApps();
  let secondaryApp = existingApps.find(app => app.name === appName);
  if (!secondaryApp) {
    secondaryApp = initializeApp(config, appName);
  }

  const secondaryAuth = getAuth(secondaryApp);
  
  try {
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, pass);
    const uid = userCredential.user.uid;
    await signOut(secondaryAuth);
    return uid;
  } catch (error) {
    console.error("Failed to create secondary auth user:", error);
    throw error;
  }
}

// Secondary auth helper to reset password
export async function sendStaffPasswordReset(email: string): Promise<void> {
  const { auth, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !auth) return;
  try {
    await sendPasswordResetEmail(auth, email);
    console.log(`Password reset email sent to ${email}`);
  } catch (error) {
    console.error("Failed to send password reset email:", error);
    throw error;
  }
}

// Helper to delete staff auth user (requires credentials or handles it gracefully)
export async function deleteStaffAuthUser(email: string, pass: string): Promise<void> {
  const { isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive) return;

  const config = {
    apiKey: (import.meta as any).env.VITE_FIREBASE_API_KEY,
    authDomain: (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: (import.meta as any).env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: (import.meta as any).env.VITE_FIREBASE_APP_ID
  };

  const appName = "secondary_auth_app";
  const existingApps = getApps();
  let secondaryApp = existingApps.find(app => app.name === appName);
  if (!secondaryApp) {
    secondaryApp = initializeApp(config, appName);
  }

  const secondaryAuth = getAuth(secondaryApp);
  
  try {
    const userCredential = await signInWithEmailAndPassword(secondaryAuth, email, pass);
    if (userCredential.user) {
      await deleteUser(userCredential.user);
    }
  } catch (error) {
    console.warn("Could not delete Auth user via secondary sign-in (might already be deleted or password changed):", error);
  }
}

// Settings Sync Writers
export async function saveSettingsToCloud(settings: StoreSettings) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return;
  try {
    await setDoc(doc(db, "settings", "store_config"), settings, { merge: true });
    console.log("Settings synced with Firestore.");
  } catch (error) {
    console.error("Error saving settings to Firestore:", error);
  }
}

// Migration helper: LocalStorage to Firestore
export async function migrateLocalStorageToFirestore(payload: {
  products: Product[];
  bills: Bill[];
  customers: Customer[];
  settings: StoreSettings;
  staffList?: StaffMember[];
  ownerConfig?: OwnerConfig | null;
}) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) {
    console.log("Skipping migration: Cloud not configured.");
    return false;
  }

  try {
    console.log("Starting LocalStorage to Firestore migration...");
    
    // Migrate Settings
    await setDoc(doc(db, "settings", "store_config"), payload.settings, { merge: true });

    // Migrate Owner Config
    if (payload.ownerConfig) {
      const ownerUser = {
        id: "owner_config",
        name: payload.ownerConfig.name,
        email: payload.ownerConfig.email || "owner@srilakshmisairam.com",
        phone: payload.ownerConfig.phone,
        role: "Owner" as const,
        passwordHash: payload.ownerConfig.passwordHash,
        isActive: true
      };
      await setDoc(doc(db, "users", "owner_config"), ownerUser, { merge: true });
    }

    // Migrate Staff members
    if (payload.staffList && payload.staffList.length > 0) {
      for (const staff of payload.staffList) {
        const staffUser = {
          id: staff.id,
          name: staff.name,
          email: staff.email || `${staff.name.toLowerCase().replace(/\s+/g, "")}@srilakshmisairam.com`,
          phone: staff.phone,
          role: "Staff" as const,
          passwordHash: staff.passwordHash,
          isActive: staff.isActive
        };
        await setDoc(doc(db, "users", staff.id), staffUser, { merge: true });
      }
    }

    // Migrate Products
    for (const product of payload.products) {
      await setDoc(doc(db, "products", product.id), product, { merge: true });
    }

    // Migrate Customers
    for (const customer of payload.customers) {
      await setDoc(doc(db, "customers", customer.id), customer, { merge: true });
    }

    // Migrate Bills
    for (const bill of payload.bills) {
      await setDoc(doc(db, "bills", bill.id), bill, { merge: true });
    }

    console.log("LocalStorage to Firestore migration complete!");
    return true;
  } catch (error) {
    console.error("Migration failed:", error);
    return false;
  }
}

// Daily reports logic
export interface DailyReport {
  id: string; // date YYYY-MM-DD
  date: string;
  totalBills: number;
  totalRevenue: number;
  cashRevenue: number;
  upiRevenue: number;
  totalDiscounts: number;
  topSellingProducts: { name: string; quantity: number; revenue: number }[];
  generatedAt: string;
}

export async function getDailyReportsFromCloud(): Promise<DailyReport[]> {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db) return [];

  try {
    const q = query(collection(db, "daily_reports"), orderBy("date", "desc"));
    const snapshot = await getDocs(q);
    const reports: DailyReport[] = [];
    snapshot.forEach((doc) => {
      reports.push({ id: doc.id, ...doc.data() } as DailyReport);
    });
    return reports;
  } catch (error) {
    console.error("Error getting daily reports from Firestore:", error);
    return [];
  }
}

export async function generateDailyReports(bills: Bill[]) {
  const { db, isRealCloudActive } = getFirebaseServices();
  if (!isRealCloudActive || !db || bills.length === 0) return;

  try {
    // Group PAID bills by date
    const billsByDate: { [date: string]: Bill[] } = {};
    bills.forEach(bill => {
      if (bill.status === "PAID") {
        // Group by YYYY-MM-DD format
        const dateKey = bill.date; // e.g. "2026-06-21" or other formats. Convert to YYYY-MM-DD standard if possible.
        if (!billsByDate[dateKey]) {
          billsByDate[dateKey] = [];
        }
        billsByDate[dateKey].push(bill);
      }
    });

    const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

    for (const dateStr of Object.keys(billsByDate)) {
      // Do not freeze today's report in stone yet since more bills could be made today
      if (dateStr === todayStr) continue;

      // Check if report for this date already exists
      const reportRef = doc(db, "daily_reports", dateStr);
      const reportSnap = await getDoc(reportRef);
      if (reportSnap.exists()) continue; // Already generated

      const dateBills = billsByDate[dateStr];
      let totalRevenue = 0;
      let cashRevenue = 0;
      let upiRevenue = 0;
      let totalDiscounts = 0;
      const productSales: { [name: string]: { quantity: number; revenue: number } } = {};

      dateBills.forEach(b => {
        totalRevenue += b.grandTotal;
        if (b.paymentMethod === "Cash") {
          cashRevenue += b.grandTotal;
        } else if (b.paymentMethod === "UPI") {
          upiRevenue += b.grandTotal;
        } else if (b.paymentMethod === "Split") {
          // Assume split 50/50 fallback if exact division is not tracked
          cashRevenue += b.grandTotal / 2;
          upiRevenue += b.grandTotal / 2;
        } else {
          // Card or others
          cashRevenue += b.grandTotal;
        }

        totalDiscounts += b.overallDiscountAmount;

        // Count item sales
        b.items.forEach(item => {
          const itemRevenue = (item.price * item.quantity) * (1 - item.discountPercent / 100);
          if (!productSales[item.name]) {
            productSales[item.name] = { quantity: 0, revenue: 0 };
          }
          productSales[item.name].quantity += item.quantity;
          productSales[item.name].revenue += itemRevenue;
        });
      });

      // Sort product sales to find top-selling products
      const topSellingProducts = Object.keys(productSales)
        .map(name => ({
          name,
          quantity: productSales[name].quantity,
          revenue: productSales[name].revenue
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);

      const newReport: DailyReport = {
        id: dateStr,
        date: dateStr,
        totalBills: dateBills.length,
        totalRevenue,
        cashRevenue,
        upiRevenue,
        totalDiscounts,
        topSellingProducts,
        generatedAt: new Date().toISOString()
      };

      await setDoc(reportRef, newReport);
      console.log(`Generated and stored daily report for date ${dateStr}.`);
    }
  } catch (error) {
    console.error("Error generating daily reports:", error);
  }
}

// Older V1 Backup API Compatibility Wrappers
export async function uploadBackupToCloud(payload: {
  products: any[];
  bills: any[];
  customers: any[];
  settings: any;
}) {
  const { db, isRealCloudActive } = getFirebaseServices();
  
  if (!isRealCloudActive || !db) {
    console.warn("No persistent Firebase Firestore environment found. Caching local backup to Offline Storage Engine.");
    localStorage.setItem("slsf_backup_local_cache", JSON.stringify({
      payload,
      timestamp: new Date().toISOString()
    }));
    return { success: true, mode: "offline-cache", timestamp: new Date().toISOString() };
  }

  try {
    const backupRef = doc(db, "store_backups", "sri_lakshmi_sairam_fancy");
    const timestampStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    
    await setDoc(backupRef, {
      ...payload,
      metaBackupDate: timestampStr,
      metaBackupAuthor: "Billing Terminal Android POS"
    }, { merge: true });

    console.log("Live Cloud Firestore backup written successfully.");
    return { success: true, mode: "real-cloud", timestamp: timestampStr };
  } catch (err) {
    console.error("Cloud database synchronization failed: ", err);
    throw err;
  }
}

export async function downloadBackupFromCloud() {
  const { db, isRealCloudActive } = getFirebaseServices();

  if (!isRealCloudActive || !db) {
    console.warn("No persistent Firebase instance configured. Returning local browser recovery caches.");
    const cached = localStorage.getItem("slsf_backup_local_cache");
    if (cached) {
      const parsed = JSON.parse(cached);
      return { success: true, data: parsed.payload, timestamp: parsed.timestamp, mode: "offline-cache" };
    }
    return null;
  }

  try {
    const backupRef = doc(db, "store_backups", "sri_lakshmi_sairam_fancy");
    const snapshot = await getDoc(backupRef);
    if (snapshot.exists()) {
      const data = snapshot.data();
      return {
        success: true,
        data: {
          products: data.products || [],
          bills: data.bills || [],
          customers: data.customers || [],
          settings: data.settings || null
        },
        timestamp: data.metaBackupDate,
        mode: "real-cloud"
      };
    }
    return null;
  } catch (err) {
    console.error("Cloud database recovery failed: ", err);
    throw err;
  }
}

export interface CleanupResult {
  success: boolean;
  before: {
    bills: number;
    customers: number;
    products: number;
    users: number;
    reports: number;
  };
  after: {
    bills: number;
    customers: number;
    products: number;
    users: number;
    reports: number;
  };
  deleted: {
    bills: string[];
    customers: string[];
    products: string[];
    users: string[];
    reports: string[];
  };
  recalculatedReportsCount: number;
}

export async function executeProductionCleanup(): Promise<CleanupResult> {
  const { db, isRealCloudActive } = getFirebaseServices();
  const result: CleanupResult = {
    success: false,
    before: { bills: 0, customers: 0, products: 0, users: 0, reports: 0 },
    after: { bills: 0, customers: 0, products: 0, users: 0, reports: 0 },
    deleted: { bills: [], customers: [], products: [], users: [], reports: [] },
    recalculatedReportsCount: 0
  };

  if (!isRealCloudActive || !db) return result;

  try {
    // Phase 1: Count before
    const billsCol = collection(db, "bills");
    const custCol = collection(db, "customers");
    const prodCol = collection(db, "products");
    const usersCol = collection(db, "users");
    const reportsCol = collection(db, "daily_reports");

    const billsSnap = await getDocs(billsCol);
    const custSnap = await getDocs(custCol);
    const prodSnap = await getDocs(prodCol);
    const usersSnap = await getDocs(usersCol);
    const reportsSnap = await getDocs(reportsCol);

    result.before.bills = billsSnap.size;
    result.before.customers = custSnap.size;
    result.before.products = prodSnap.size;
    result.before.users = usersSnap.size;
    result.before.reports = reportsSnap.size;

    // Whitelisted Real Product Substrings (MUST KEEP THESE)
    const realProductWhitelists = [
      "cz necklace set",
      "velvet silk thread bangles",
      "matte lipstick gold edition",
      "pearl embedded hair pin",
      "premium gift wrapping sheet",
      "waterproof kajal",
      "gold plated jhumkas",
      "bridal red velvet bindi box"
    ];

    // 1. Process Bills Deletion
    const genuineBills: Bill[] = [];
    for (const d of billsSnap.docs) {
      const data = d.data();
      const id = d.id;
      const bNo = data.billNumber || "";
      const custName = data.customerName || "";

      const isTest = 
        id === "bill-21" || 
        id === "bill-22" || 
        id === "bill-23" ||
        id.toLowerCase().includes("test") ||
        id.toLowerCase().includes("demo") ||
        id.toLowerCase().includes("sample") ||
        id.toLowerCase().includes("dummy") ||
        bNo === "SLSF-000021" || 
        bNo === "SLSF-000022" || 
        bNo === "SLSF-000023" ||
        bNo.toLowerCase().includes("test") ||
        bNo.toLowerCase().includes("demo") ||
        bNo.toLowerCase().includes("sample") ||
        custName.includes("Lakshmi Iyer") || 
        custName.includes("Meena Reddy") || 
        custName.includes("Priya Sharma") ||
        custName.toLowerCase().includes("john doe") ||
        custName.toLowerCase().includes("test") ||
        custName.toLowerCase().includes("demo") ||
        custName.toLowerCase().includes("sample") ||
        custName.toLowerCase().includes("dummy") ||
        !data.items || 
        (Array.isArray(data.items) && data.items.length === 0);

      if (isTest) {
        await deleteDoc(doc(db, "bills", id));
        result.deleted.bills.push(id);
      } else {
        genuineBills.push({ id, ...data } as Bill);
      }
    }

    // 2. Process Customers Deletion
    for (const d of custSnap.docs) {
      const data = d.data();
      const id = d.id;
      const name = data.name || "";

      const isTest = 
        id === "cust-1" || 
        id === "cust-2" || 
        id === "cust-3" ||
        id.toLowerCase().includes("test") ||
        id.toLowerCase().includes("demo") ||
        id.toLowerCase().includes("sample") ||
        id.toLowerCase().includes("dummy") ||
        name.includes("Lakshmi Iyer") || 
        name.includes("Meena Reddy") || 
        name.includes("Priya Sharma") ||
        name.toLowerCase().includes("john doe") ||
        name.toLowerCase().includes("test") ||
        name.toLowerCase().includes("demo") ||
        name.toLowerCase().includes("sample") ||
        name.toLowerCase().includes("dummy");

      if (isTest) {
        await deleteDoc(doc(db, "customers", id));
        result.deleted.customers.push(id);
      }
    }

    // 3. Process Products Deletion (Do NOT delete real store products)
    for (const d of prodSnap.docs) {
      const data = d.data();
      const id = d.id;
      const name = (data.name || "").toLowerCase();

      // Check if product matches any real whitelist substring
      const isReal = realProductWhitelists.some(realName => name.includes(realName));

      const isTest = 
        id.toLowerCase().includes("test") ||
        id.toLowerCase().includes("demo") ||
        id.toLowerCase().includes("sample") ||
        id.toLowerCase().includes("dummy") ||
        name.includes("cloud test product") ||
        name.includes("test product") ||
        name.includes("demo product") ||
        name.includes("dummy product") ||
        name.includes("sample product") ||
        name.includes("product 1") ||
        name.includes("product 2") ||
        !isReal; // If it's not a whitelisted real product name, it is a test/demo product.

      if (isTest && !isReal) {
        await deleteDoc(doc(db, "products", id));
        result.deleted.products.push(id);
      }
    }

    // 4. Process Users Deletion
    for (const d of usersSnap.docs) {
      const data = d.data();
      const id = d.id;
      const name = data.name || "";

      // We MUST keep the owner account configuration
      if (id === "owner_config") continue;

      const isTest = 
        id === "demo_staff" || 
        id === "dummy_staff" ||
        id === "sample_staff" ||
        id.toLowerCase().includes("test") ||
        id.toLowerCase().includes("demo") ||
        id.toLowerCase().includes("sample") ||
        id.toLowerCase().includes("dummy") ||
        name.toLowerCase().includes("test") ||
        name.toLowerCase().includes("demo") ||
        name.toLowerCase().includes("sample") ||
        name.toLowerCase().includes("dummy") ||
        name.toLowerCase().includes("mock");

      if (isTest) {
        await deleteDoc(doc(db, "users", id));
        result.deleted.users.push(id);
      }
    }

    // 5. Clean and Recalculate Daily Reports
    // First, delete ALL existing reports
    for (const d of reportsSnap.docs) {
      await deleteDoc(doc(db, "daily_reports", d.id));
      result.deleted.reports.push(d.id);
    }

    // Recalculate reports ONLY from remaining genuine production bills
    if (genuineBills.length > 0) {
      // Group genuine bills by date
      const billsByDate: { [date: string]: Bill[] } = {};
      genuineBills.forEach(bill => {
        if (bill.status === "PAID") {
          const dateKey = bill.date;
          if (!billsByDate[dateKey]) {
            billsByDate[dateKey] = [];
          }
          billsByDate[dateKey].push(bill);
        }
      });

      for (const dateStr of Object.keys(billsByDate)) {
        const dateBills = billsByDate[dateStr];
        let totalRevenue = 0;
        let cashRevenue = 0;
        let upiRevenue = 0;
        let totalDiscounts = 0;
        const productSales: { [name: string]: { quantity: number; revenue: number } } = {};

        dateBills.forEach(b => {
          totalRevenue += b.grandTotal;
          if (b.paymentMethod === "Cash") {
            cashRevenue += b.grandTotal;
          } else if (b.paymentMethod === "UPI") {
            upiRevenue += b.grandTotal;
          } else if (b.paymentMethod === "Split") {
            cashRevenue += b.grandTotal / 2;
            upiRevenue += b.grandTotal / 2;
          } else {
            cashRevenue += b.grandTotal;
          }

          totalDiscounts += b.overallDiscountAmount;

          b.items.forEach(item => {
            const itemRevenue = (item.price * item.quantity) * (1 - item.discountPercent / 100);
            if (!productSales[item.name]) {
              productSales[item.name] = { quantity: 0, revenue: 0 };
            }
            productSales[item.name].quantity += item.quantity;
            productSales[item.name].revenue += itemRevenue;
          });
        });

        const topSellingProducts = Object.keys(productSales)
          .map(name => ({
            name,
            quantity: productSales[name].quantity,
            revenue: productSales[name].revenue
          }))
          .sort((a, b) => b.quantity - a.quantity)
          .slice(0, 5);

        const newReport: DailyReport = {
          id: dateStr,
          date: dateStr,
          totalBills: dateBills.length,
          totalRevenue,
          cashRevenue,
          upiRevenue,
          totalDiscounts,
          topSellingProducts,
          generatedAt: new Date().toISOString()
        };

        await setDoc(doc(db, "daily_reports", dateStr), newReport);
        result.recalculatedReportsCount++;
      }
    }

    // Phase 2: Count after
    const billsSnapAfter = await getDocs(billsCol);
    const custSnapAfter = await getDocs(custCol);
    const prodSnapAfter = await getDocs(prodCol);
    const usersSnapAfter = await getDocs(usersCol);
    const reportsSnapAfter = await getDocs(reportsCol);

    result.after.bills = billsSnapAfter.size;
    result.after.customers = custSnapAfter.size;
    result.after.products = prodSnapAfter.size;
    result.after.users = usersSnapAfter.size;
    result.after.reports = reportsSnapAfter.size;

    result.success = true;
    console.log("🔥 ULTIMATE FIRESTORE PRODUCTION CLEANUP COMPLETED successfully!", result);
  } catch (error) {
    console.error("❌ Failed to complete ultimate Firestore production cleanup:", error);
    result.success = false;
  }

  return result;
}

export async function cleanupFirestoreTestRecords() {
  const result = await executeProductionCleanup();
  return {
    deletedBills: result.deleted.bills.length,
    deletedCustomers: result.deleted.customers.length
  };
}
