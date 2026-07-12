import { getApps, initializeApp, cert, App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

const firebaseAdminConfig = process.env.FIREBASE_ADMIN_SDK_JSON;

let app: App | null = null;

if (firebaseAdminConfig) {
  try {
    const serviceAccount = JSON.parse(firebaseAdminConfig);
    const activeApps = getApps();

    if (activeApps.length === 0) {
      app = initializeApp({
        credential: cert(serviceAccount),
      });
    } else {
      app = activeApps[0];
    }
  } catch (error) {
    console.error("Failed to initialize Firebase Admin SDK:", error);
  }
} else {
  console.warn("FIREBASE_ADMIN_SDK_JSON environment variable is missing. Running FCM in mock/stub mode.");
}

export function getMessagingInstance() {
  if (!app) return null;
  return getMessaging(app);
}
