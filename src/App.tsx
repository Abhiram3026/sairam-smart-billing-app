import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Home, 
  PlusCircle, 
  Layers, 
  History, 
  Settings, 
  LogOut, 
  Sparkles, 
  Database,
  Crown,
  Barcode
} from "lucide-react";
import { Product, Customer, Bill, StoreSettings, UserSession, BillItem, PaymentMethod, StaffMember, OwnerConfig } from "./types";
import { INITIAL_PRODUCTS, INITIAL_CUSTOMERS, INITIAL_BILLS, INITIAL_SETTINGS } from "./initialData";
import LoginScreen from "./components/LoginScreen";
import FirstTimeSetupScreen from "./components/FirstTimeSetupScreen";
import DashboardScreen from "./components/DashboardScreen";
import NewBillScreen from "./components/NewBillScreen";
import ReceiptScreen from "./components/ReceiptScreen";
import ProductsScreen from "./components/ProductsScreen";
import HistoryScreen from "./components/HistoryScreen";
import SettingsScreen from "./components/SettingsScreen";
import DesignSystemScreen from "./components/DesignSystemScreen";
import BarcodeCenter from "./components/BarcodeCenter";
import ShopLogo from "./components/ShopLogo";
import { 
  uploadBackupToCloud, 
  downloadBackupFromCloud,
  getFirebaseServices,
  subscribeToCollection,
  saveProductToCloud,
  deleteProductFromCloud,
  saveBillToCloud,
  saveCustomerToCloud,
  saveUserToCloud,
  deleteUserFromCloud,
  migrateLocalStorageToFirestore,
  generateDailyReports,
  saveSettingsToCloud,
  cleanupFirestoreTestRecords,
  fetchCloudOwnerConfig
} from "./lib/firebase";
import { hashPassword } from "./lib/hash";

export default function App() {
  const isSyncingFromCloudRef = useRef(false);

  // Authentication session state (offline role bypass options)
  const [session, setSession] = useState<UserSession>(() => {
    const saved = localStorage.getItem("slsf_session");
    if (saved) return JSON.parse(saved);
    return { phone: "", name: "", role: "Staff", loggedIn: false };
  });

  // Master product database list
  const [products, setProducts] = useState<Product[]>(() => {
    const local = localStorage.getItem("slsf_products");
    if (local) return JSON.parse(local);
    return INITIAL_PRODUCTS;
  });

  // Master customer CRM list
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const local = localStorage.getItem("slsf_customers");
    if (local) {
      try {
        const parsed = JSON.parse(local);
        const filtered = parsed.filter((c: any) => {
          const name = c.name || "";
          const id = c.id || "";
          return !(
            id === "cust-1" || id === "cust-2" || id === "cust-3" ||
            name.includes("Lakshmi Iyer") || name.includes("Meena Reddy") || name.includes("Priya Sharma") ||
            name.includes("John") || name.includes("Test") || name.includes("Demo") || name.includes("Sample") || name.includes("Dummy")
          );
        });
        return filtered;
      } catch (e) {
        return INITIAL_CUSTOMERS;
      }
    }
    return INITIAL_CUSTOMERS;
  });

  // Master transaction history lists
  const [bills, setBills] = useState<Bill[]>(() => {
    const local = localStorage.getItem("slsf_bills");
    if (local) {
      try {
        const parsed = JSON.parse(local);
        const filtered = parsed.filter((b: any) => {
          const id = b.id || "";
          const bNo = b.billNumber || "";
          const name = b.customerName || "";
          return !(
            id === "bill-21" || id === "bill-22" || id === "bill-23" ||
            bNo === "SLSF-000021" || bNo === "SLSF-000022" || bNo === "SLSF-000023" ||
            name.includes("Lakshmi Iyer") || name.includes("Meena Reddy") || name.includes("Priya Sharma") ||
            name.includes("John") || name.includes("Test") || name.includes("Demo") || name.includes("Sample") || name.includes("Dummy")
          );
        });
        return filtered;
      } catch (e) {
        return INITIAL_BILLS;
      }
    }
    return INITIAL_BILLS;
  });

  // Store identity settings configurations
  const [settings, setSettings] = useState<StoreSettings>(() => {
    const local = localStorage.getItem("slsf_settings");
    if (local) return JSON.parse(local);
    return INITIAL_SETTINGS;
  });

  // Staff accounts states
  const [staffList, setStaffList] = useState<StaffMember[]>(() => {
    const saved = localStorage.getItem("slsf_staff_members");
    if (saved) return JSON.parse(saved);
    return [];
  });

  // Owner credentials configurations
  const [ownerConfig, setOwnerConfig] = useState<OwnerConfig | null>(() => {
    const saved = localStorage.getItem("slsf_owner_config");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Sync staff lists and owner settings back to persistent storage on any changes
  useEffect(() => {
    localStorage.setItem("slsf_staff_members", JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    if (ownerConfig && ownerConfig.passwordHash) {
      localStorage.setItem("slsf_owner_config", JSON.stringify(ownerConfig));
    }
  }, [ownerConfig]);

  // Active Screen / Tab
  const [activeTab, setActiveTab ] = useState<string>("Dashboard");

  // State indicators for drawing a new bill
  const [activeBillItems, setActiveBillItems] = useState<BillItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<{ name: string; phone: string } | null>(null);
  
  // Pending draft invoice currently previewed in ReceiptScreen before ledger confirmation
  const [draftBillData, setDraftBillData] = useState<{
    customerName: string;
    customerPhone: string;
    items: BillItem[];
    subtotal: number;
    overallDiscountPercent: number;
    overallDiscountAmount: number;
    grandTotal: number;
    paymentMethod: PaymentMethod;
    notes: string;
  } | null>(null);

  // Auto-backup simulated timestamp status
  const [lastBackupDate, setLastBackupDate] = useState<string>(() => {
    return settings.lastBackupDate || "21 June 2026, 09:00 PM";
  });

  // Auto persistent side-effect syncing all states back to localStorage (Durable Offline-First)
  useEffect(() => {
    localStorage.setItem("slsf_session", JSON.stringify(session));
  }, [session]);

  useEffect(() => {
    localStorage.setItem("slsf_products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("slsf_customers", JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem("slsf_bills", JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem("slsf_settings", JSON.stringify(settings));
  }, [settings]);


  // CENTRAL FIREBASE AUTH STATE SYNCHRONIZATION
  useEffect(() => {
    const { auth, db } = getFirebaseServices();
    if (auth && db) {
      const unsubscribe = auth.onAuthStateChanged(async (user) => {
        if (user) {
          try {
            const { doc, getDoc } = await import("firebase/firestore");
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              if (userData.isActive) {
                setSession({
                  email: userData.email,
                  phone: userData.phone || "",
                  name: userData.name,
                  role: userData.role,
                  loggedIn: true
                });
              } else {
                console.warn("🔒 This user account is disabled. Force-signing out.");
                await auth.signOut();
                setSession({ phone: "", name: "", role: "Staff", loggedIn: false });
              }
            }
          } catch (err) {
            console.error("Error synchronizing reactive auth user session profile:", err);
          }
        } else {
          setSession((prev) => {
            if (prev.loggedIn && prev.email) {
              return { phone: "", name: "", role: "Staff", loggedIn: false };
            }
            return prev;
          });
        }
      });
      return unsubscribe;
    }
  }, []);

  // Fetch cloud owner config on mount if local is empty (enabling Login on other devices)
  useEffect(() => {
    const checkCloudOwner = async () => {
      const saved = localStorage.getItem("slsf_owner_config");
      if (!saved) {
        const fetched = await fetchCloudOwnerConfig();
        if (fetched) {
          console.log("☁️ Found owner configuration in Firestore. Syncing to local storage to enable Login Screen.");
          setOwnerConfig(fetched);
          localStorage.setItem("slsf_owner_config", JSON.stringify(fetched));
        }
      }
    };
    checkCloudOwner();
  }, []);


  // CENTRAL CLOUD REAL-TIME SYNCHRONIZERS (Firestore)
  useEffect(() => {
    const { isRealCloudActive } = getFirebaseServices();
    if (!isRealCloudActive) return;

    console.log("🔥 Initializing Cloud Synchronizer snapshot channels...");

    // 1. Products Listener
    const unsubProducts = subscribeToCollection<Product>("products", (items) => {
      console.log("☁️ Products update received from Cloud: Syncing state.");
      const filtered = items.filter(p => {
        const name = p.name || "";
        return !(
          name.includes("Cloud Test Product") ||
          name.includes("Test") ||
          name.includes("Demo") ||
          name.includes("Sample") ||
          name.includes("Dummy") ||
          name.includes("Product 1") ||
          name.includes("Product 2")
        );
      });
      isSyncingFromCloudRef.current = true;
      setProducts(filtered);
      isSyncingFromCloudRef.current = false;
    });

    // 2. Bills Listener
    const unsubBills = subscribeToCollection<Bill>("bills", (items) => {
      console.log("☁️ Bills update received from Cloud: Syncing state.");
      const filtered = items.filter(b => {
        const id = b.id || "";
        const bNo = b.billNumber || "";
        const name = b.customerName || "";
        return !(
          id === "bill-21" || id === "bill-22" || id === "bill-23" ||
          bNo === "SLSF-000021" || bNo === "SLSF-000022" || bNo === "SLSF-000023" ||
          name.includes("Lakshmi Iyer") || name.includes("Meena Reddy") || name.includes("Priya Sharma") ||
          name.includes("John") || name.includes("Test") || name.includes("Demo") || name.includes("Sample") || name.includes("Dummy")
        );
      });
      isSyncingFromCloudRef.current = true;
      setBills(filtered);
      isSyncingFromCloudRef.current = false;
    });

    // 3. Customers Listener
    const unsubCustomers = subscribeToCollection<Customer>("customers", (items) => {
      console.log("☁️ Customers update received from Cloud: Syncing state.");
      const filtered = items.filter(c => {
        const name = c.name || "";
        const id = c.id || "";
        return !(
          id === "cust-1" || id === "cust-2" || id === "cust-3" ||
          name.includes("Lakshmi Iyer") || name.includes("Meena Reddy") || name.includes("Priya Sharma") ||
          name.includes("John") || name.includes("Test") || name.includes("Demo") || name.includes("Sample") || name.includes("Dummy")
        );
      });
      isSyncingFromCloudRef.current = true;
      setCustomers(filtered);
      isSyncingFromCloudRef.current = false;
    });

    // 4. Users (Staff & Owner) Listener
    const unsubUsers = subscribeToCollection<{
      id: string;
      name: string;
      phone: string;
      role: "Owner" | "Staff";
      passwordHash: string;
      isActive: boolean;
    }>("users", (items) => {
      if (items.length > 0) {
        console.log("☁️ User directories received from Cloud: Syncing states.");
        isSyncingFromCloudRef.current = true;
        
        // Find owner
        const ownerDoc = items.find(u => u.id === "owner_config");
        if (ownerDoc) {
          setOwnerConfig({
            name: ownerDoc.name,
            phone: ownerDoc.phone,
            passwordHash: ownerDoc.passwordHash
          });
        }

        // Filter active staff list
        const staffDocs = items.filter(u => u.role === "Staff").map(u => ({
          id: u.id,
          name: u.name,
          phone: u.phone,
          passwordHash: u.passwordHash,
          isActive: u.isActive
        }));
        setStaffList(staffDocs);
        
        isSyncingFromCloudRef.current = false;
      }
    });

    // 5. Store Settings Listener
    const unsubSettings = subscribeToCollection<StoreSettings>("settings", (items) => {
      if (items.length > 0) {
        console.log("☁️ Store Settings received from Cloud: Syncing state.");
        isSyncingFromCloudRef.current = true;
        setSettings(items[0]);
        isSyncingFromCloudRef.current = false;
      }
    });

    return () => {
      unsubProducts?.();
      unsubBills?.();
      unsubCustomers?.();
      unsubUsers?.();
      unsubSettings?.();
    };
  }, []);

  // AUTO BACKUP/MIGRATION TRIGGER
  useEffect(() => {
    const runMigration = async () => {
      const hasMigrated = localStorage.getItem("slsf_migration_completed");
      const { isRealCloudActive } = getFirebaseServices();
      
      if (isRealCloudActive && !hasMigrated) {
        console.log("⚡ Commencing automatic local-to-cloud ledger data migration...");
        const payload = {
          products,
          bills,
          customers,
          settings,
          staffList,
          ownerConfig: ownerConfig || undefined
        };
        const success = await migrateLocalStorageToFirestore(payload);
        if (success) {
          localStorage.setItem("slsf_migration_completed", "true");
          console.log("✅ Cloud Migration Completed Successfully!");
        }
      }
    };
    runMigration();
  }, [ownerConfig]);

  // DAILY REPORTS CALCULATOR TRIGGER
  useEffect(() => {
    if (bills.length > 0) {
      generateDailyReports(bills);
    }
  }, [bills]);

  // AUTOMATED PRE-RELEASE DATABASE CLEANUP TRIGGER (FIRESTORE & LOCAL)
  useEffect(() => {
    const runPrereleaseCleanup = async () => {
      const { isRealCloudActive } = getFirebaseServices();
      if (isRealCloudActive) {
        console.log("🧹 Initializing automatic cloud database cleanup of test records...");
        const result = await cleanupFirestoreTestRecords();
        if (result.deletedBills > 0 || result.deletedCustomers > 0) {
          console.log(`🧹 Cleaned up ${result.deletedBills} bills and ${result.deletedCustomers} customers from cloud storage successfully.`);
        }
      }
    };
    runPrereleaseCleanup();
  }, []);


  // CLOUD STATE WRAPPER MUTATORS
  const handleUpdateProductsCloudAndLocal = (newVal: React.SetStateAction<Product[]>) => {
    if (isSyncingFromCloudRef.current) {
      setProducts(newVal);
      return;
    }
    setProducts(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      
      // Compute delta diffs
      const prevMap = new Map(prev.map(p => [p.id, p]));
      const nextMap = new Map(next.map(p => [p.id, p]));
      
      // Save added/updated to cloud
      next.forEach(p => {
        const prevP = prevMap.get(p.id);
        if (!prevP || JSON.stringify(prevP) !== JSON.stringify(p)) {
          saveProductToCloud(p);
        }
      });
      
      // Delete removed from cloud
      prev.forEach(p => {
        if (!nextMap.has(p.id)) {
          deleteProductFromCloud(p.id);
        }
      });
      
      return next;
    });
  };

  const handleUpdateBillsCloudAndLocal = (newVal: React.SetStateAction<Bill[]>) => {
    if (isSyncingFromCloudRef.current) {
      setBills(newVal);
      return;
    }
    setBills(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      const prevMap = new Map(prev.map(b => [b.id, b]));
      
      next.forEach(b => {
        const prevB = prevMap.get(b.id);
        if (!prevB || JSON.stringify(prevB) !== JSON.stringify(b)) {
          saveBillToCloud(b);
        }
      });
      return next;
    });
  };

  const handleUpdateCustomersCloudAndLocal = (newVal: React.SetStateAction<Customer[]>) => {
    if (isSyncingFromCloudRef.current) {
      setCustomers(newVal);
      return;
    }
    setCustomers(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      const prevMap = new Map(prev.map(c => [c.id, c]));
      
      next.forEach(c => {
        const prevC = prevMap.get(c.id);
        if (!prevC || JSON.stringify(prevC) !== JSON.stringify(c)) {
          saveCustomerToCloud(c);
        }
      });
      return next;
    });
  };

  const handleUpdateStaffListCloudAndLocal = (newVal: React.SetStateAction<StaffMember[]>) => {
    if (isSyncingFromCloudRef.current) {
      setStaffList(newVal);
      return;
    }
    setStaffList(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      const prevMap = new Map(prev.map(s => [s.id, s]));
      const nextMap = new Map(next.map(s => [s.id, s]));
      
      next.forEach(s => {
        const prevS = prevMap.get(s.id);
        if (!prevS || JSON.stringify(prevS) !== JSON.stringify(s)) {
          saveUserToCloud({
            id: s.id,
            name: s.name,
            email: s.email,
            phone: s.phone,
            role: "Staff",
            passwordHash: s.passwordHash,
            isActive: s.isActive
          });
        }
      });
      
      prev.forEach(s => {
        if (!nextMap.has(s.id)) {
          deleteUserFromCloud(s.id);
        }
      });
      return next;
    });
  };

  const handleUpdateOwnerConfigCloudAndLocal = (newVal: React.SetStateAction<OwnerConfig | null>) => {
    if (isSyncingFromCloudRef.current) {
      setOwnerConfig(newVal);
      return;
    }
    setOwnerConfig(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      if (next) {
        saveUserToCloud({
          id: "owner_config",
          name: next.name,
          email: next.email,
          phone: next.phone,
          role: "Owner",
          passwordHash: next.passwordHash,
          isActive: true
        });
      }
      return next;
    });
  };

  const handleUpdateSettingsCloudAndLocal = (newVal: React.SetStateAction<StoreSettings>) => {
    if (isSyncingFromCloudRef.current) {
      setSettings(newVal);
      return;
    }
    setSettings(prev => {
      const next = typeof newVal === 'function' ? (newVal as any)(prev) : newVal;
      saveSettingsToCloud(next);
      return next;
    });
  };


  // Handle single-click manual cloud sync backup
  const handleQuickBackup = async () => {
    try {
      const payload = {
        products,
        bills,
        customers,
        settings
      };
      
      const result = await uploadBackupToCloud(payload);
      const dateStr = result.timestamp || new Date().toLocaleString("en-IN");
      
      setLastBackupDate(dateStr);
      setSettings(prev => ({
        ...prev,
        lastBackupDate: dateStr
      }));
      
      if (result.mode === "real-cloud") {
        alert(`Durable Cloud Sync Complete! Successfully synced all products, invoices, and customer loyalty cards with Firebase Firestore securely on: ${dateStr}`);
      } else {
        alert(`Offline-First Local Backup Written! Secondary localStorage container refreshed successfully on: ${dateStr}. Config live API keys in the dashboard config to synchronize direct with active Cloud vaults.`);
      }
    } catch (err) {
      console.error(err);
      alert("Error writing secure backup payload to Firestore database. Inspect device networking configurations.");
    }
  };

  // Switch session tab context
  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    setActiveTab("Dashboard");
  };

  const handleSignOut = () => {
    if (confirm("Sign out of counter portal?")) {
      const { auth } = getFirebaseServices();
      if (auth) {
        auth.signOut().catch(err => console.error("Firebase Auth Sign Out Error:", err));
      }
      setSession({ phone: "", name: "", role: "Staff", loggedIn: false });
      setDraftBillData(null);
      setActiveBillItems([]);
    }
  };

  // Navigate back to edit active bill drafts
  const handleEditDraftItems = () => {
    setDraftBillData(null);
    setActiveTab("New Bill");
  };

  // Proceed checkout and load receipt preview tab
  const handleProceedToReceipt = (finalDraft: typeof draftBillData) => {
    setDraftBillData(finalDraft);
    setActiveTab("Receipt");
  };

  // Deduplicate and save finalized receipt bill transaction
  const handleConfirmAndSaveBill = () => {
    if (!draftBillData) return;

    // 1. Calculate padded sequential number
    const nextNumStr = (bills.length + 1).toString().padStart(6, "0");
    const generatedNo = `SLSF-${nextNumStr}`;

    // Calculate real dynamic date today matching Kolkata Timezone
    const today = new Date();
    const dateToday = today.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // yields YYYY-MM-DD
    const timeNow = today.toLocaleTimeString("en-IN", { 
      timeZone: "Asia/Kolkata", 
      hour: "2-digit", 
      minute: "2-digit", 
      hour12: true 
    });

    const finalBill: Bill = {
      id: `bill-${Math.random().toString(36).substr(2, 9)}`,
      billNumber: generatedNo,
      date: dateToday,
      time: timeNow,
      customerName: draftBillData.customerName,
      customerPhone: draftBillData.customerPhone,
      items: draftBillData.items,
      subtotal: draftBillData.subtotal,
      overallDiscountPercent: draftBillData.overallDiscountPercent,
      overallDiscountAmount: draftBillData.overallDiscountAmount,
      grandTotal: draftBillData.grandTotal,
      paymentMethod: draftBillData.paymentMethod,
      notes: draftBillData.notes,
      createdBy: session.name, // Real-time Operator Name
      createdByRole: session.role, // Operator Role (Owner or Staff)
      status: "PAID"
    };

    // 2. Decrement inventory standard stock quantities
    handleUpdateProductsCloudAndLocal(prevProducts => {
      return prevProducts.map(p => {
        const matchingBilledItem = draftBillData.items.find(item => item.productId === p.id);
        if (matchingBilledItem) {
          const sellLog = {
            id: `sell-${Math.random().toString(36).substr(2, 9)}`,
            type: "SALE" as const,
            quantity: -matchingBilledItem.quantity,
            notes: `Sold in Bill: ${generatedNo} (Operator: ${session.name})`,
            date: dateToday,
            time: timeNow
          };
          const updatedHistory = [sellLog, ...(p.stockHistory || [
            {
              id: "init-1",
              type: "INITIAL" as const,
              quantity: p.stockQuantity,
              notes: `Baseline catalog sync (Operator: System)`,
              date: "2026-06-21",
              time: "10:00 AM"
            }
          ])];
          return {
            ...p,
            stockQuantity: Math.max(0, p.stockQuantity - matchingBilledItem.quantity),
            stockHistory: updatedHistory
          };
        }
        return p;
      });
    });

    // 3. Register user profile inside loyal CRM records
    handleUpdateCustomersCloudAndLocal(prevCust => {
      const matchIndex = prevCust.findIndex(
        c => c.phone.replace(/\D/g, "") === draftBillData.customerPhone.replace(/\D/g, "")
      );

      if (matchIndex !== -1) {
        const updated = [...prevCust];
        updated[matchIndex] = {
          ...updated[matchIndex],
          visitCount: updated[matchIndex].visitCount + 1,
          totalSpending: updated[matchIndex].totalSpending + draftBillData.grandTotal,
          lastPurchaseDate: dateToday,
          purchaseHistory: [...updated[matchIndex].purchaseHistory, finalBill.id]
        };
        return updated;
      } else if (draftBillData.customerPhone && draftBillData.customerPhone !== "N/A" && draftBillData.customerPhone !== "None") {
        // Create customer auto profile
        const newCust: Customer = {
          id: `cust-${Math.random().toString(36).substr(2, 9)}`,
          name: draftBillData.customerName,
          phone: draftBillData.customerPhone,
          visitCount: 1,
          totalSpending: draftBillData.grandTotal,
          lastPurchaseDate: dateToday,
          purchaseHistory: [finalBill.id]
        };
        return [...prevCust, newCust];
      }
      return prevCust;
    });

    // 4. Save and append bill transaction
    handleUpdateBillsCloudAndLocal(prev => [finalBill, ...prev]);

    // 5. Clear draft indices, route directly to historic ledger logs
    setDraftBillData(null);
    setActiveBillItems([]);
    setSelectedCustomer(null);
    setActiveTab("History");
  };

  // Re-bill duplication trigger
  const handleDuplicateBillToBasket = (oldBill: Bill) => {
    setActiveBillItems(oldBill.items.map(item => ({
      ...item,
      id: Math.random().toString(36).substr(2, 9)
    })));
    setSelectedCustomer({ name: oldBill.customerName, phone: oldBill.customerPhone });
    setActiveTab("New Bill");
  };

  // Directly preview a completed historic bill in Receipts tab
  const handleHistoryViewDetails = (completedBill: Bill) => {
    setDraftBillData({
      customerName: completedBill.customerName,
      customerPhone: completedBill.customerPhone,
      items: completedBill.items,
      subtotal: completedBill.subtotal,
      overallDiscountPercent: completedBill.overallDiscountPercent,
      overallDiscountAmount: completedBill.overallDiscountAmount,
      grandTotal: completedBill.grandTotal,
      paymentMethod: completedBill.paymentMethod,
      notes: completedBill.notes
    });
    setActiveTab("Receipt");
  };

  const handleNavigateToTab = (tab: string) => {
    // Access privileges blocks for non-owner Staff roles
    if (session.role === "Staff" && (tab === "Settings" || tab === "Design System")) {
      alert("🔒 Owner profile clearance is required to view analytical configurations or style primitives.");
      return;
    }
    setActiveTab(tab);
  };

  // Draw content pages mapping
  const renderCurrentPage = () => {
    switch (activeTab) {
      case "Dashboard":
        return (
          <DashboardScreen
            products={products}
            bills={bills}
            userName={session.name}
            userRole={session.role}
            onNavigateToTab={handleNavigateToTab}
            onQuickBackup={handleQuickBackup}
            lastBackupDate={lastBackupDate}
          />
        );
      case "New Bill":
        return (
          <NewBillScreen
            products={products}
            customers={customers}
            activeBillItems={activeBillItems}
            setActiveBillItems={setActiveBillItems}
            selectedCustomer={selectedCustomer}
            setSelectedCustomer={setSelectedCustomer}
            onProceedToReceipt={handleProceedToReceipt}
          />
        );
      case "Receipt":
        // Compute draft serial bill number
        const nextNum = (bills.length + 1).toString().padStart(6, "0");
        return (
          <ReceiptScreen
            billData={draftBillData}
            billNumber={`SLSF-${nextNum}`}
            createdBy={session.name}
            onGoBack={handleEditDraftItems}
            onSaveAndConfirmBill={handleConfirmAndSaveBill}
            settings={settings}
          />
        );
      case "Add Product":
        return (
          <ProductsScreen
            products={products}
            setProducts={handleUpdateProductsCloudAndLocal}
            onNavigateToTab={handleNavigateToTab}
            operatorName={session.name}
          />
        );
      case "History":
        return (
          <HistoryScreen
            bills={bills}
            setBills={handleUpdateBillsCloudAndLocal}
            products={products}
            setProducts={handleUpdateProductsCloudAndLocal}
            onDuplicateBill={handleDuplicateBillToBasket}
            onViewBillDetails={handleHistoryViewDetails}
          />
        );
      case "Barcode Center":
        return (
          <BarcodeCenter
            products={products}
            settings={settings}
            setSettings={handleUpdateSettingsCloudAndLocal}
          />
        );
      case "Settings":
        return (
          <SettingsScreen
            settings={settings}
            setSettings={handleUpdateSettingsCloudAndLocal}
            setProducts={handleUpdateProductsCloudAndLocal}
            setBills={handleUpdateBillsCloudAndLocal}
            setCustomers={handleUpdateCustomersCloudAndLocal}
            staffList={staffList}
            setStaffList={handleUpdateStaffListCloudAndLocal}
            ownerConfig={ownerConfig || undefined}
            setOwnerConfig={handleUpdateOwnerConfigCloudAndLocal}
            onNavigateToTab={handleNavigateToTab}
          />
        );
      case "Design System":
        return <DesignSystemScreen />;
      default:
        return null;
    }
  };

  // Setup Wizard configuration redirect
  if (!ownerConfig || !ownerConfig.phone || !ownerConfig.passwordHash) {
    return (
      <FirstTimeSetupScreen
        onSetupComplete={async (newOwner) => {
          localStorage.setItem("slsf_owner_config", JSON.stringify(newOwner));
          setOwnerConfig(newOwner);
          await saveUserToCloud({
            id: "owner_config",
            name: newOwner.name,
            email: newOwner.email,
            phone: newOwner.phone,
            role: "Owner",
            passwordHash: newOwner.passwordHash,
            isActive: true
          });
        }}
      />
    );
  }

  if (!session.loggedIn) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Setup menus with privileges blocks
  const navigationItems = [
    { label: "Dashboard", icon: Home },
    { label: "New Bill", icon: PlusCircle },
    { label: "Barcode Center", icon: Barcode },
    { label: "Add Product", icon: Layers },
    { label: "History", icon: History },
    ...(session.role === "Owner" ? [
      { label: "Settings", icon: Settings },
    ] : [])
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-charcoal flex flex-col justify-between font-sans relative">
      
      {/* Universal Head Bar */}
      <header className="bg-charcoal text-white py-3.5 px-4 md:px-6 z-10 border-b-2 border-gold sticky top-0 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center overflow-hidden shadow-md border border-neutral-700">
            <ShopLogo size={36} />
          </div>
          <div>
            <h1 className="font-serif text-sm font-bold tracking-tight leading-none text-white uppercase">
              {settings.storeName}
            </h1>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[9px] text-neutral-450 font-mono leading-none">
                AP • GSTIN: {settings.gstNumber || "N/A"}
              </span>
              <span className="w-1 h-1 rounded-full bg-neutral-600" />
              {getFirebaseServices().isRealCloudActive ? (
                <span className="inline-flex items-center gap-1 text-[8px] px-1 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono uppercase tracking-wider font-bold border border-emerald-500/20">
                  <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                  Cloud
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[8px] px-1 py-0.5 rounded bg-amber-500/15 text-amber-400 font-mono uppercase tracking-wider font-bold border border-amber-500/20">
                  <span className="w-1 h-1 rounded-full bg-amber-400" />
                  Offline
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[10px] text-white font-medium flex items-center gap-1 justify-end">
              {session.role === "Owner" && <Crown size={9} className="text-gold animate-bounce" />}
              <span>{session.name.split(" ")[0]}</span>
            </p>
            <p className="text-[8px] font-mono text-gold-light uppercase tracking-wider">{session.role} MODE</p>
          </div>
          
          <button
            onClick={handleSignOut}
            title="Log out of counter"
            className="p-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-red-400 transition-all cursor-pointer border border-neutral-800"
          >
            <LogOut size={13} />
          </button>
        </div>
      </header>

      {/* Main container wrapper */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
          >
            {renderCurrentPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Universal Sticky Gold-accented Footer Bottom Navigation */}
      <nav className="bg-charcoal border-t border-gold/50 text-white sticky bottom-0 z-20 shadow-[0_-5px_15px_rgba(0,0,0,0.2)] md:rounded-t-3xl md:max-w-xl md:mx-auto md:mb-4">
        <div className="grid grid-flow-col auto-cols-fr items-center justify-center py-2 relative">
          {navigationItems.map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.label;
            
            return (
              <button
                key={item.label}
                onClick={() => handleNavigateToTab(item.label)}
                className="flex flex-col items-center justify-center py-1 transition-all cursor-pointer relative"
              >
                <div className={`p-1.5 rounded-xl transition-all ${
                  isSelected ? "text-gold bg-gold/10" : "text-neutral-500 hover:text-neutral-300"
                }`}>
                  <IconComponent size={18} />
                </div>
                <span className={`text-[9px] font-medium tracking-wide mt-0.5 ${
                  isSelected ? "text-gold font-bold" : "text-neutral-500"
                }`}>
                  {item.label
                }</span>

                {/* Micro golden indicator bar */}
                {isSelected && (
                  <motion.div 
                    layoutId="activeTabIndicator"
                    className="absolute bottom-0 w-8 h-0.5 bg-gold rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

    </div>
  );
}
