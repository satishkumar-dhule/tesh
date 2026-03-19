import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// PWA Service Worker Registration
// Only register in production or when explicitly enabled
const shouldRegisterSW = 
  import.meta.env.PROD || 
  import.meta.env.VITE_ENABLE_PWA === "true";

if (shouldRegisterSW) {
  // Dynamically import the service worker registration
  import("virtual:pwa-register").then(({ registerSW }) => {
    // Register the service worker with update prompt
    registerSW({
      immediate: false,
      onNeedRefresh() {
        // Service worker detected a new version
        // The OfflineBanner component will handle showing the update prompt
        console.log("New content available, will be updated when you refresh.");
      },
      onOfflineReady() {
        // App is ready to work offline
        console.log("App is ready to work offline.");
      },
      onRegistered(registration) {
        console.log("Service worker registered:", registration?.scope);
      },
      onRegisterError(error) {
        console.error("Service worker registration failed:", error);
      },
    });
  }).catch((error) => {
    console.warn("PWA registration skipped:", error);
  });
}

createRoot(document.getElementById("root")!).render(<App />);
