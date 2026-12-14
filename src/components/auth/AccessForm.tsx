"use client";

import { useState } from "react";
import { KeyRound, Loader2, MessageCircle, Smartphone } from "lucide-react";

interface AccessFormProps {
  whatsappSupportUrl: string;
}

export function AccessForm({ whatsappSupportUrl }: AccessFormProps) {
  const [code, setCode] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ code: code.trim().toUpperCase(), phoneLast4: phoneLast4.trim() }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No pudimos validar tu código.");
        return;
      }
      window.location.assign("/app");
    } catch {
      setError("Error de conexión. Intenta nuevamente en unos segundos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="access-code" className="block text-sm font-bold text-[#113726]">
          Tu código personal de Mesa Sana
        </label>
        <div className="relative mt-1.5">
          <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5c7063]" />
          <input
            id="access-code"
            type="text"
            required
            autoComplete="off"
            placeholder="Ej: MSA-7K2P"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full rounded-2xl border border-[#d4e2d0] bg-[#f9fbf7] py-3.5 pr-4 pl-10 text-base font-bold tracking-wider text-[#113726] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-[#88998e] focus:border-[#113726] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="phone-last4" className="block text-sm font-bold text-[#113726]">
          Últimos 4 dígitos de tu WhatsApp
        </label>
        <div className="relative mt-1.5">
          <Smartphone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5c7063]" />
          <input
            id="phone-last4"
            type="tel"
            inputMode="numeric"
            maxLength={4}
            placeholder="Ej: 4898"
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className="w-full rounded-2xl border border-[#d4e2d0] bg-[#f9fbf7] py-3.5 pr-4 pl-10 text-base font-bold tracking-widest text-[#113726] placeholder:font-normal placeholder:tracking-normal placeholder:text-[#88998e] focus:border-[#113726] focus:bg-white focus:outline-none"
          />
        </div>
        <p className="mt-1 text-xs text-[#55665b]">
          Si tu código fue creado sin teléfono vinculado, puedes dejar este campo en blanco.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#f5c2be] bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#991b1b]"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#4a7c18] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#4a7c18]/25 transition hover:bg-[#3d6812] disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Verificando acceso...
          </>
        ) : (
          "Entrar a mi Recetario Mesa Sana"
        )}
      </button>

      <div className="pt-2 text-center">
        <a
          href={whatsappSupportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1f5c35] hover:underline"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          ¿No tienes tu código o cambiaste de celular? Escríbenos por WhatsApp
        </a>
      </div>
    </form>
  );
}
