/* PWA install & mobile-only prompt logic + SW registration */

const SNOOZE_DAYS = 14;
const isMobile = () =>
  window.matchMedia("(pointer: coarse)").matches ||
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const isIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

const banner = document.getElementById("install-banner");
const btnInstall = document.getElementById("btn-install");
const btnDecline = document.getElementById("btn-decline");
const iosTip = document.getElementById("ios-tip");
const iosDismiss = document.getElementById("ios-dismiss");

let deferredPrompt = null;

function snoozed() {
  const at = localStorage.getItem("pwaInstallDismissedAt");
  if (!at) return false;
  const ms = Date.now() - Number(at);
  return ms < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

function showBanner() {
  if (!isMobile()) return;            // only mobile
  if (isStandalone()) return;         // already installed
  if (snoozed()) return;              // user said "not now"
  banner.style.display = "flex";
}

function hideBanner() {
  banner.style.display = "none";
}

function showIosTip() {
  if (!isMobile()) return;
  if (!isIos()) return;
  if (isStandalone()) return;
  if (snoozed()) return;
  iosTip.style.display = "flex";
}

function hideIosTip() {
  iosTip.style.display = "none";
}

window.addEventListener("beforeinstallprompt", (e) => {
  // Chrome/Edge/Android will fire this when installable
  e.preventDefault();
  deferredPrompt = e;
  showBanner();
});

btnInstall?.addEventListener("click", async () => {
  if (!deferredPrompt) return; // If null, likely iOS or not installable yet
  hideBanner();
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  if (outcome === "dismissed") {
    localStorage.setItem("pwaInstallDismissedAt", Date.now().toString());
  }
});

btnDecline?.addEventListener("click", () => {
  localStorage.setItem("pwaInstallDismissedAt", Date.now().toString());
  hideBanner();
});

// iOS never fires beforeinstallprompt; show a brief “how to” tip.
iosDismiss?.addEventListener("click", () => {
  localStorage.setItem("pwaInstallDismissedAt", Date.now().toString());
  hideIosTip();
});

// If no beforeinstallprompt arrives (iOS), show the tip after a short delay.
window.addEventListener("load", () => {
  // Service worker registration (OK to be on desktop too; UI is still mobile-only)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .catch(console.error);
  }

  if (isMobile() && !isIos()) {
    // Android/others: if BIP doesn’t fire in a couple seconds, don’t show anything.
    // (We only show the banner when BIP fires.)
  } else if (isIos()) {
    // On iOS, gently nudge once
    setTimeout(showIosTip, 1200);
  }
});
