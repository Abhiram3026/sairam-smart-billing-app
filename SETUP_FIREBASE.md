# Sri Lakshmi Sai Ram Fancy Store - Firebase Setup Guide

Follow these exact steps to set up your live, secure Firebase database and authentication for the Sri Lakshmi Sai Ram Fancy Store Billing System.

---

## Step 1: Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it `Sri Lakshmi Sai Ram Fancy Store` (or any name you prefer).
3. Disable or enable Google Analytics according to your preference, then click **Create project**.

---

## Step 2: Enable Cloud Firestore
1. In the left-hand sidebar of your Firebase project console, click **Build** -> **Firestore Database**.
2. Click **Create database**.
3. Select your location (prefer a region closest to your shop, e.g., `asia-south1` for India / Mumbai).
4. Choose **Start in production mode** or **Start in test mode** (starting in test mode is fine as we will deploy production-grade rules in Step 7).
5. Click **Create** to initialize your database.

---

## Step 3: Enable Firebase Authentication
1. In the left sidebar, click **Build** -> **Authentication**.
2. Click **Get started**.
3. Under the **Sign-in method** tab, click **Add new provider**.
4. Select **Email/Password**.
5. Enable **Email/Password** (keep "Email link (passwordless sign-in)" disabled).
6. Click **Save**.

---

## Step 4: Add Web/Android Configurations
1. Click the **Project Overview** gear icon in the left sidebar -> **Project settings**.
2. Under the **General** tab, scroll down to the **Your apps** section.
3. Click the **Web** icon (represented by the `</>` symbol) to register a web app.
   - Name it `Sri Lakshmi Sai Ram Fancy Billing Web`.
   - Click **Register app**.
4. You will see a `firebaseConfig` object under the script code. Copy these values:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`

---

## Step 5: Configure the Local Environment
1. Open the `.env` file in the root directory of your project.
2. Replace the placeholders with your copied Firebase credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_actual_api_key_here
   VITE_FIREBASE_AUTH_DOMAIN=your_actual_auth_domain_here
   VITE_FIREBASE_PROJECT_ID=your_actual_project_id_here
   VITE_FIREBASE_STORAGE_BUCKET=your_actual_storage_bucket_here
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_actual_messaging_sender_id_here
   VITE_FIREBASE_APP_ID=your_actual_app_id_here
   ```
3. Save the `.env` file.
4. Run `npm run build` to rebuild the application with these hardcoded build-time variables.

---

## Step 6: Deploy Firestore Rules
1. In the left sidebar, click **Build** -> **Firestore Database**.
2. Go to the **Rules** tab.
3. Copy the entire contents of `firestore.rules` (which is located in the root of this project folder) and paste them here.
4. Click **Publish**.

This enforces strict zero-trust security where only signed-in staff and owners can access the inventory, customers, and billing modules.

---

## Step 7: Deploy Storage Rules (Optional)
If you decide to enable product image uploads in the future:
1. Click **Build** -> **Storage** in the left sidebar.
2. Click **Get started** and select **Start in production mode**.
3. Go to the **Rules** tab and set the rules as defined in `STORAGE_RULES.txt`.
4. Click **Publish**.

---

## Step 8: Create Your First Owner Account
1. Once your application is running, go to the signup/login screen.
2. Create your first owner account using your email and password.
3. The application will register you as the **Owner** (using the designated owner credentials defined inside the system). Once created, you can log in securely and start managing your store!
