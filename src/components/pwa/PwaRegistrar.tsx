"use client";

import { useEffect, useState } from "react";
import { Download, MoreVertical, Share, Smartphone, X } from "lucide-react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __mesaSanaDeferredInstall?: BeforeInstallPromptEvent | null;
  }
}

const INSTALL_EVENT = "mesa-sana-install-state";

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__mesaSanaDeferredInstall = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event(INSTALL_EVENT));
    };

    const onAppInstalled = () => {
      window.__mesaSanaDeferredInstall = null;
      window.dispatchEvent(new Event(INSTALL_EVENT));
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  return null;
}

export function usePwaInstall() {
  const [canPrompt, setCanPrompt] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setPlatform("ios");
    } else if (/android/.test(ua)) {
      setPlatform("android");
    } else {
      setPlatform("desktop");
    }

    const sync = () => {
      setCanPrompt(Boolean(window.__mesaSanaDeferredInstall));
      const nowStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
      setIsStandalone(nowStandalone);
    };

    sync();
    window.addEventListener(INSTALL_EVENT, sync);
    window.addEventListener("appinstalled", sync);
    return () => {
      window.removeEventListener(INSTALL_EVENT, sync);
      window.removeEventListener("appinstalled", sync);
    };
  }, []);

  async function triggerInstall(): Promise<"prompted" | "manual"> {
    const promptEvent = window.__mesaSanaDeferredInstall;
    if (!promptEvent) return "manual";
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    if (choice.outcome === "accepted") {
      window.__mesaSanaDeferredInstall = null;
      window.dispatchEvent(new Event(INSTALL_EVENT));
    }
    return "prompted";
  }

  return { canPrompt, isStandalone, platform, triggerInstall };
}

export function PwaInstallGuideModal({
  platform,
  onClose,
}: {
  platform: "ios" | "android" | "desktop";
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Instalar Mesa Sana"
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
    >
      <div className="card-elevated w-full max-w-sm rounded-[28px] bg-white p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#18181b]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fef3c7] text-[#ea580c]">
              <Smartphone className="h-4 w-4" />
            </span>
            Instalar Mesa Sana como App
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className="rounded-full p-1 text-[#71717a] hover:bg-[#f4f4f5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 space-y-2 rounded-2xl bg-[#f8f9fa] p-3.5 text-xs leading-relaxed text-[#3f3f46]">
          {platform === "ios" ? (
            <>
              <p className="font-extrabold text-[#18181b]">En iPhone o iPad (Safari):</p>
              <p className="flex flex-wrap items-center gap-1">
                1. Toca el botón <Share className="inline h-3.5 w-3.5 text-[#0284c7]" />{" "}
                <strong>Compartir</strong> abajo en Safari.
              </p>
              <p>
                2. Elige <strong>«Agregar a inicio»</strong> y confirma arriba a la derecha.
              </p>
            </>
          ) : platform === "android" ? (
            <>
              <p className="font-extrabold text-[#18181b]">En Android (Chrome):</p>
              <p className="flex flex-wrap items-center gap-1">
                1. Toca el menú <MoreVertical className="inline h-3.5 w-3.5 text-[#18181b]" /> arriba a
                la derecha.
              </p>
              <p>
                2. Toca <strong>«Instalar aplicación»</strong> o{" "}
                <strong>«Agregar a la pantalla principal»</strong>.
              </p>
            </>
          ) : (
            <>
              <p className="font-extrabold text-[#18181b]">En PC / Mac (Chrome o Edge):</p>
              <p>
                1. Haz clic en el ícono de <strong>Instalar</strong> (pantalla con flecha{" "}
                <Download className="inline h-3.5 w-3.5 text-[#ea580c]" />) en la barra de
                direcciones arriba a la derecha, o abre el menú <strong>⋮ → Guardar y compartir → Instalar página como aplicación</strong>.
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-full bg-[#18181b] py-2.5 text-xs font-extrabold text-white"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
