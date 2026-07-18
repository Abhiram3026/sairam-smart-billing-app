# Sri Lakshmi Sai Ram Fancy Store - Android APK Compilation Guide

Since this application uses **Capacitor**, compiling the React web application into a fully working, production-ready Android APK is fast and simple. 

Follow these steps on your development computer to build your APK:

---

## Prerequisites
Ensure you have the following installed on your machine:
1. **Node.js** (v18 or higher)
2. **Android Studio** (with the Android SDK, Command-line Tools, and build tools installed)
3. **Java Development Kit (JDK 17)**

---

## Step 1: Install Dependencies
Open your terminal in the project root directory and run:
```bash
npm install
```

---

## Step 2: Build the Production Web Application
Build the highly optimized static React/Vite web application:
```bash
npm run build
```
This compiles the code, styles, and fonts into the `dist` directory.

---

## Step 3: Synchronize Web Assets with Android Platform
Sync the compiled static assets into your native Android subproject:
```bash
npx cap sync
```
This updates the Gradle assets directory and ensures Capacitor plugins (such as Camera, Share, and Filesystem) are linked to Android native modules.

---

## Step 4: Open and Build the APK in Android Studio
1. Launch **Android Studio**.
2. Click **File** -> **Open...** and select the `/android` folder inside this project's root directory.
3. Wait for Android Studio to complete indexing and syncing the Gradle files. This may take 1-3 minutes.
4. Verify that the build completes successfully without errors in the Build Console.

### Option A: Build a Quick Debug APK (For testing immediately on your phone)
1. In Android Studio, click **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)** from the top menu.
2. Android Studio will compile the Gradle project. Once complete, a notification popup will appear at the bottom right corner of Android Studio.
3. Click **locate** inside that popup. This will open your file manager at the compiled APK location, e.g.:
   `android/app/build/outputs/apk/debug/app-debug.apk`
4. Copy this `app-debug.apk` to your Android phone and install it directly!

### Option B: Build a Signed Production Release APK (For everyday store use)
To build a highly optimized, smaller release APK:
1. In Android Studio, click **Build** -> **Generate Signed Bundle / APK...**.
2. Select **APK** and click **Next**.
3. Create a new Keystore Path (if you don't have one) and choose a secure password. Remember these credentials, as they are needed for future updates.
4. Set destination to your preferred output directory.
5. Choose **Release** build variant.
6. Click **Finish**.
7. Locate the release APK in your output directory and install it on your shop tablet or phone!

---

## Troubleshooting Common Errors

### 1. Camera Permissions or Access Issues
Make sure you allow Camera permissions on your phone when prompted. The Capacitor app is configured to request permission automatically. If you clicked "Deny" accidentally, go to **Settings** -> **Apps** -> **Sri Lakshmi Sai Ram Fancy Store** -> **Permissions** -> enable **Camera**.

### 2. Barcode Scanning Issues
The app integrates `html5-qrcode` to use the high-speed rear camera for instant scanning. For best results, scan barcodes under bright lighting and steady your phone.

### 3. "App not installed" Error
- If you have an older version of the app already installed on your phone, uninstall it completely first, then install the new APK.
- Ensure "Install from Unknown Sources" is enabled in your Android device's settings.
