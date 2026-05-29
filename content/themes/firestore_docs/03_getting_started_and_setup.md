# Firebase Firestore
## 3. Getting Started & Setup

This chapter covers creating a Firestore database, configuring SDKs across **Web**, **iOS (Swift)**, and **Android (Kotlin)**, and setting up the **Firebase CLI** and **Emulator Suite** for local development.

### Step 1: Create a Firebase Project

1. Go to the **Firebase Console** (`console.firebase.google.com`).
2. Click **Add project**, name it, and (optionally) enable Google Analytics.
3. In the left nav, select **Build → Firestore Database**.
4. Click **Create database**.
5. Choose a **location** (region or multi-region). **This is permanent** — pick the region closest to your users.
6. Start in **production mode** (locked rules) or **test mode** (open rules with a 30-day expiry). Use test mode only for prototyping.

### Step 2: Register Your App

In the console, click the platform icon (Web `</>`, iOS, or Android) and follow the prompts to obtain your configuration.

- **Web** produces a `firebaseConfig` object.
- **iOS** produces a `GoogleService-Info.plist`.
- **Android** produces a `google-services.json`.

### Web Setup (Modular v9+ SDK)

Install via npm:

```bash
npm install firebase
```

Initialize Firestore:

```javascript
// firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "my-app.firebaseapp.com",
  projectId: "my-app",
  storageBucket: "my-app.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
```

For **offline persistence** and cache control, use `initializeFirestore` **before** any reads/writes:

```javascript
import { initializeFirestore, persistentLocalCache,
         persistentMultipleTabManager } from "firebase/firestore";

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});
```

### iOS Setup (Swift)

Add Firebase via **Swift Package Manager**: in Xcode, `File → Add Packages`, enter
`https://github.com/firebase/firebase-ios-sdk`, and select `FirebaseFirestore`.

Add `GoogleService-Info.plist` to your project, then configure in your app entry point:

```swift
import SwiftUI
import FirebaseCore
import FirebaseFirestore

@main
struct MyApp: App {
    init() {
        FirebaseApp.configure()
    }
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}
```

Obtain a Firestore reference:

```swift
let db = Firestore.firestore()

// Read a document
let docRef = db.collection("cities").document("LA")
let snapshot = try await docRef.getDocument()
if let data = snapshot.data() {
    print("City: \(data)")
}
```

### Android Setup (Kotlin)

In your project, add `google-services.json` to the `app/` module. In `build.gradle.kts` (app module):

```kotlin
plugins {
    id("com.google.gms.google-services")
}

dependencies {
    implementation(platform("com.google.firebase:firebase-bom:33.0.0"))
    implementation("com.google.firebase:firebase-firestore-ktx")
}
```

Use Firestore with Kotlin coroutines:

```kotlin
import com.google.firebase.firestore.ktx.firestore
import com.google.firebase.ktx.Firebase
import kotlinx.coroutines.tasks.await

val db = Firebase.firestore

suspend fun loadCity() {
    val snapshot = db.collection("cities").document("LA").get().await()
    if (snapshot.exists()) {
        Log.d("Firestore", "City: ${snapshot.data}")
    }
}
```

### Server / Admin Setup (Node.js)

For backend code, use the **Admin SDK**, which bypasses Security Rules and has full access.

```bash
npm install firebase-admin
```

```javascript
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

initializeApp({
  credential: cert(serviceAccount)  // service account JSON
});
const db = getFirestore();

const snap = await db.collection("cities").doc("LA").get();
console.log(snap.data());
```

### Firebase CLI

Install and authenticate the CLI for deploys, emulators, and rules management:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # creates firestore.rules + firestore.indexes.json
```

The `firebase.json` records your config:

```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  }
}
```

Deploy rules and indexes:

```bash
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

### Local Development with the Emulator Suite

The **Emulator Suite** lets you run Firestore locally without touching production data or incurring costs.

```bash
firebase init emulators        # select Firestore (and Auth, Functions, etc.)
firebase emulators:start
```

Point your app to the emulator in development:

```javascript
import { connectFirestoreEmulator } from "firebase/firestore";

if (location.hostname === "localhost") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
```

The emulator includes a UI (default `http://127.0.0.1:4000`) to inspect data and test rules.

### Project Structure Recommendation

```
my-app/
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── functions/            # Cloud Functions
└── src/
    └── firebase.js       # SDK initialization
```

### Key Takeaways

- Create the database in the **Firebase Console** and choose a **permanent location** wisely.
- Web uses the **modular v9+ SDK** (`npm install firebase`); use `initializeFirestore` for cache control.
- **iOS** uses Swift Package Manager + `GoogleService-Info.plist`; **Android** uses the Firebase BoM + `google-services.json`.
- The **Admin SDK** is for trusted server code and **bypasses Security Rules**.
- Use the **Firebase CLI** to manage rules and indexes, and the **Emulator Suite** for safe, free local development.
