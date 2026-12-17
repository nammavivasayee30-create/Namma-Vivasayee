import { Capacitor } from "@capacitor/core";

// Native-only behaviour for the Android / iOS app (does nothing in a browser).
export async function setupNative() {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add("is-native");
  const [{ App }, { StatusBar, Style }, { SplashScreen }] = await Promise.all([
    import("@capacitor/app"), import("@capacitor/status-bar"), import("@capacitor/splash-screen"),
  ]);
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (Capacitor.getPlatform() === "android") await StatusBar.setBackgroundColor({ color: "#0c2a1c" });
  } catch { /* status bar not available */ }
  // Android back button: go back inside the app (including inside the Vivasayam pages); exit on the first screen.
  App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back(); else App.exitApp();
  });
  SplashScreen.hide();
}
