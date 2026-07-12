import { useEffect } from "react";
import { requestFcmToken } from "@/lib/firebase-client";

export function useRegisterSw() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const registerPwaAndFcm = async () => {
      try {
        // Register background service worker
        const registration = await navigator.serviceWorker.register("/sw.js");
        console.log("Service Worker registered successfully:", registration.scope);

        // Attempt to request FCM token
        const token = await requestFcmToken();
        if (token) {
          console.log("FCM registration token obtained:", token);
          
          // Send token to backend database via API route
          const response = await fetch("/api/fcm", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
          });

          if (!response.ok) {
            throw new Error(`Failed to save FCM token, status: ${response.status}`);
          }
          console.log("FCM token successfully registered to database.");
        }
      } catch (error) {
        console.error("Failed to register PWA Service Worker / FCM:", error);
      }
    };

    // Delay registration slightly to ensure page load completes smoothly
    window.addEventListener("load", registerPwaAndFcm, { once: true });
    // In case the load event already fired
    if (document.readyState === "complete") {
      registerPwaAndFcm();
    }
  }, []);
}
