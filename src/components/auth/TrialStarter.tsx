"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Sparkles } from "lucide-react";

const WHATSAPP_ACTIVATE_URL =
  "https://wa.me/56961354898?text=%C2%A1Hola!%20Ya%20prob%C3%A9%20Mesa%20Sana%20y%20quiero%20activar%20el%20Pack1%20Premium.";

export function TrialStarter({ initialExpired = false }: { initialExpired?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(initialExpired);
  const [error, setError] = useState<string | null>(null);

  async function handleStartTrial() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/trial", { method: "POST", credentials: "same-origin" });
      const data = (await res.json()) as { ok: boolean; expired?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No se pudo abrir la vista previa.");
        return;
      }
      if (data.expired) {
        setExpired(true);
        return;
      }
      window.location.assign("/app");
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  if (expired) {
    return (
      <div className="space-y-3 rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 text-left">
        <p className="text-xs font-extrabold text-[#92400e]">
          Tu vista previa gratuita de 24 horas en este dispositivo ya terminó.
        </p>
        <p className="text-xs leading-relaxed text-[#78350f]">
          Activa tu acceso personal de por vida desde <strong>$4.700 CLP</strong> (pago único)
          para seguir usando todas las recetas y herramientas.
        </p>
        <a
          href={WHATSAPP_ACTIVATE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-4 py-3 text-xs font-extrabold text-white shadow-sm"
        >
          <MessageCircle className="h-4 w-4" />
          Activar mi acceso por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-xl bg-[#fef2f2] px-3 py-2 text-xs font-semibold text-[#991b1b]">
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={handleStartTrial}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#113726] px-5 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1a4c35] disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Abriendo Mesa Sana...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 text-[#b7e567]" />
            Explorar la App por 24 horas (3 recetas abiertas)
          </>
        )}
      </button>
    </div>
  );
}
