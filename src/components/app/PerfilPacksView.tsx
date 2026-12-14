"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Lock,
  LogOut,
  MessageCircle,
  SlidersHorizontal,
  Smartphone,
} from "lucide-react";
import { resolveThumbUrl } from "@/lib/assets";
import { PwaInstallGuideModal, usePwaInstall } from "@/components/pwa/PwaRegistrar";
import type { PlanTier, VipPdfPack } from "@/lib/schemas";

interface PerfilPacksViewProps {
  viewerKind: "paid" | "trial";
  code?: string;
  tier?: PlanTier;
  unlockedCount: number;
  favoritesCount: number;
  logsCount: number;
  vipPacks: VipPdfPack[];
  onReopenOnboarding: () => void;
  upgradeVipUrl: string;
  supportUrl: string;
}

export function PerfilPacksView({
  viewerKind,
  code,
  tier,
  unlockedCount,
  favoritesCount,
  logsCount,
  vipPacks,
  onReopenOnboarding,
  upgradeVipUrl,
  supportUrl,
}: PerfilPacksViewProps) {
  const isVip = viewerKind === "paid" && tier === "vip";
  const { canPrompt, isStandalone, platform, triggerInstall } = usePwaInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  async function handleInstallClick() {
    const res = await triggerInstall();
    if (res === "manual") setShowInstallGuide(true);
  }

  const tierLabel =
    viewerKind === "trial"
      ? "Vista Previa 24 horas"
      : tier === "vip"
        ? "Recetario Familiar VIP"
        : tier === "completo"
          ? "Recetario Completo"
          : "Recetario Inicial";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/acceso");
  }

  return (
    <div className="space-y-4">
      <div className="card-elevated rounded-[28px] p-6 text-center">
        <div className="relative mx-auto h-20 w-20">
          <img
            src={resolveThumbUrl("/images/niche/logo-mesa-sana.webp")}
            alt="Mesa Sana"
            className="h-full w-full rounded-full object-cover shadow-md"
          />
          <span className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs">
            <CheckCircle2 className="h-5 w-5 text-[#15803d]" />
          </span>
        </div>

        <h2 className="mt-3 text-xl font-extrabold text-[#18181b]">{tierLabel}</h2>
        {code && (
          <p className="mt-0.5 font-mono text-xs font-bold text-[#71717a]">Código: {code}</p>
        )}

        <div className="mt-5 grid grid-cols-3 border-t border-[#f4f4f5] pt-4">
          <div>
            <div className="text-xl font-extrabold text-[#18181b]">{unlockedCount}</div>
            <div className="text-[11px] font-bold text-[#71717a]">Recetas</div>
          </div>
          <div className="border-x border-[#f4f4f5]">
            <div className="text-xl font-extrabold text-[#ea580c]">{favoritesCount}</div>
            <div className="text-[11px] font-bold text-[#71717a]">Favoritas</div>
          </div>
          <div>
            <div className="text-xl font-extrabold text-[#15803d]">{logsCount}</div>
            <div className="text-[11px] font-bold text-[#71717a]">Registros</div>
          </div>
        </div>
      </div>

      <div className="card-soft divide-y divide-[#f4f4f5] rounded-[24px] px-4">
        <button
          type="button"
          onClick={onReopenOnboarding}
          className="flex w-full items-center justify-between py-3.5 text-left"
        >
          <span className="flex items-center gap-3 text-sm font-bold text-[#18181b]">
            <SlidersHorizontal className="h-4 w-4 text-[#ea580c]" />
            Cambiar objetivo o porciones
          </span>
          <ChevronRight className="h-4 w-4 text-[#a1a1aa]" />
        </button>

        <a
          href={supportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between py-3.5 text-left"
        >
          <span className="flex items-center gap-3 text-sm font-bold text-[#18181b]">
            <MessageCircle className="h-4 w-4 text-[#15803d]" />
            Soporte directo por WhatsApp
          </span>
          <ChevronRight className="h-4 w-4 text-[#a1a1aa]" />
        </a>
      </div>

      <div className="card-soft rounded-[26px] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-extrabold tracking-wider text-[#ea580c] uppercase">
              Pack Familiar VIP
            </span>
            <h3 className="text-base font-extrabold text-[#18181b]">
              Biblioteca de 5 PDFs Imprimibles
            </h3>
          </div>
          {!isVip && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f5] px-2.5 py-1 text-[10px] font-extrabold text-[#52525b]">
              <Lock className="h-3 w-3" />
              VIP
            </span>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {vipPacks.map((pack) => (
            <div
              key={pack.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-[#fafafa] p-3"
            >
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-extrabold text-[#9a3412]">
                  {pack.badge}
                </span>
                <div className="mt-1 text-xs font-extrabold text-[#18181b] sm:text-sm">
                  {pack.title}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#71717a]">
                  {pack.description}
                </p>
              </div>
              {isVip ? (
                <a
                  href={`/api/vip-pdf/${pack.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#fcd34d] bg-[#fef3c7] px-3.5 py-2 text-xs font-extrabold text-[#92400e] shadow-2xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </a>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#9ca3af]">
                  <FileText className="h-4 w-4" />
                </span>
              )}
            </div>
          ))}
        </div>

        {!isVip && (
          <a
            href={upgradeVipUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#ea580c] py-3 text-xs font-extrabold text-white shadow-md shadow-[#ea580c]/25 transition hover:bg-[#c2410c]"
          >
            <MessageCircle className="h-4 w-4" />
            Desbloquear los 5 PDFs + 105 recetas ($11.700)
          </a>
        )}
      </div>

      <div className="rounded-[22px] border border-[#fde68a] bg-[#fffbeb] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#92400e]">
            <Smartphone className="h-4 w-4 shrink-0" />
            {isStandalone ? "App instalada en este dispositivo" : "Instala Mesa Sana en tu celular o PC"}
          </div>
          {!isStandalone && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#113726] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
            >
              <Download className="h-3.5 w-3.5" />
              {canPrompt ? "Instalar ahora" : "Cómo instalar"}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#78350f]">
          <strong>Android / PC Chrome:</strong> ícono Instalar en la barra o menú ⋮ →{" "}
          <em>«Instalar aplicación»</em>. <strong>iPhone:</strong> compartir →{" "}
          <em>«Agregar a inicio»</em>.
        </p>
      </div>

      {showInstallGuide && (
        <PwaInstallGuideModal platform={platform} onClose={() => setShowInstallGuide(false)} />
      )}

      {viewerKind === "paid" && (
        <button
          type="button"
          onClick={handleLogout}
          className="card-soft flex w-full items-center justify-center gap-1.5 rounded-full py-3 text-xs font-extrabold text-[#ea580c]"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      )}
    </div>
  );
}
