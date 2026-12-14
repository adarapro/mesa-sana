"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Plus, RefreshCw, Search, Shield, Smartphone } from "lucide-react";
import type { AccessCodeStats, AccessCodeSummary } from "@/lib/db";

export function AdminDashboard() {
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [codes, setCodes] = useState<AccessCodeSummary[]>([]);
  const [totalCodes, setTotalCodes] = useState(0);
  const [stats, setStats] = useState<AccessCodeStats>({
    total: 0,
    active: 0,
    esencial: 0,
    completo: 0,
    vip: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"" | "esencial" | "completo" | "vip">("");
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [label, setLabel] = useState("");
  const [phone, setPhone] = useState("");
  const [tier, setTier] = useState<"esencial" | "completo" | "vip">("completo");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  async function loadCodes(
    adminKey = secret,
    opts?: { q?: string; filterTier?: "" | "esencial" | "completo" | "vip"; nextLimit?: number }
  ) {
    setLoading(true);
    setError(null);
    const q = opts?.q ?? searchQuery;
    const t = opts?.filterTier ?? tierFilter;
    const lim = opts?.nextLimit ?? limit;
    try {
      const qs = new URLSearchParams({
        q,
        tier: t,
        limit: String(lim),
        offset: "0",
      });
      const res = await fetch(`/api/admin/codes?${qs.toString()}`, {
        headers: { "x-admin-secret": adminKey },
      });
      const data = (await res.json()) as {
        ok: boolean;
        codes?: AccessCodeSummary[];
        total?: number;
        stats?: AccessCodeStats;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Clave incorrecta");
        if (res.status === 401) setUnlocked(false);
        return;
      }
      setCodes(data.codes ?? []);
      setTotalCodes(data.total ?? data.codes?.length ?? 0);
      if (data.stats) setStats(data.stats);
      setUnlocked(true);
    } catch {
      setError("Error de red");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/codes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-secret": secret },
        body: JSON.stringify({ label, phone, tier }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No se pudo crear el código");
        return;
      }
      setLabel("");
      setPhone("");
      await loadCodes();
    } catch {
      setError("Error de red al crear código");
    } finally {
      setLoading(false);
    }
  }

  async function patchCode(
    id: number,
    payload: { active?: boolean; tier?: string; resetDevices?: boolean; maxDevices?: number }
  ) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/codes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-secret": secret },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No se pudo actualizar el código");
        return;
      }
      await loadCodes();
    } catch {
      setError("Error de red al actualizar código");
    }
  }

  function copyWhatsappDelivery(c: AccessCodeSummary) {
    const last4 = c.phone ? c.phone.replace(/\D/g, "").slice(-4) : "";
    const tierName =
      c.access_tier === "vip"
        ? "Recetario Familiar VIP"
        : c.access_tier === "completo"
          ? "Recetario Completo"
          : "Recetario Inicial";
    const origin = typeof window !== "undefined" ? window.location.origin : "https://mesasana.adaradigital.cl";
    const msg = [
      `¡Hola${c.label ? ` ${c.label}` : ""}! Tu acceso a *Mesa Sana (${tierName})* ya está activo 🌿`,
      "",
      `👉 Entra aquí: ${origin}/acceso`,
      `🔑 Tu código: *${c.code}*`,
      last4 ? `📱 Últimos 4 dígitos de tu WhatsApp: *${last4}*` : null,
      "",
      "Puedes guardarla directo en la pantalla de inicio de tu celular. ¡A disfrutar!",
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard.writeText(msg);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-md">
        <div className="flex items-center gap-2.5 text-[#113726]">
          <Shield className="h-5 w-5" />
          <h1 className="text-lg font-extrabold">Panel Admin — Mesa Sana</h1>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCodes();
          }}
          className="mt-4 space-y-3"
        >
          <input
            type="password"
            required
            placeholder="ADMIN_SECRET"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="w-full rounded-xl border border-[#d4e2d0] px-3.5 py-2.5 text-sm"
          />
          {error && <p className="text-xs font-bold text-[#b91c1c]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#113726] py-2.5 text-sm font-extrabold text-white"
          >
            {loading ? "Verificando..." : "Entrar al panel"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#113726]">Códigos de Acceso — Mesa Sana</h1>
          <p className="text-xs text-[#506056]">
            Límites internos por defecto: Esencial/Completo = 2 dispositivos · VIP = 5 dispositivos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadCodes()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4e2d0] bg-white px-3.5 py-2 text-xs font-bold text-[#113726]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualizar
        </button>
      </div>

      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-[#dce8d7] bg-white p-4 sm:grid-cols-4"
      >
        <input
          type="text"
          placeholder="Nombre comprador (ej. María Soto)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="rounded-xl border border-[#d4e2d0] px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="WhatsApp (ej. 56987654321)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border border-[#d4e2d0] px-3 py-2 text-sm"
        />
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as "esencial" | "completo" | "vip")}
          className="rounded-xl border border-[#d4e2d0] bg-white px-3 py-2 text-sm font-semibold"
        >
          <option value="esencial">Recetario Inicial ($4.700)</option>
          <option value="completo">Recetario Completo ($7.700)</option>
          <option value="vip">Recetario Familiar VIP ($11.700)</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#113726] px-4 py-2 text-sm font-extrabold text-white"
        >
          <Plus className="h-4 w-4" />
          Crear código
        </button>
      </form>

      {/* Stats + Search & Filter */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="rounded-xl border border-[#dce8d7] bg-white px-3 py-2">
          <div className="text-[10px] font-bold text-[#55665b] uppercase">Total</div>
          <div className="text-lg font-extrabold text-[#113726]">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-[#dce8d7] bg-white px-3 py-2">
          <div className="text-[10px] font-bold text-[#15803d] uppercase">Activos</div>
          <div className="text-lg font-extrabold text-[#15803d]">{stats.active}</div>
        </div>
        <div className="rounded-xl border border-[#dce8d7] bg-white px-3 py-2">
          <div className="text-[10px] font-bold text-[#55665b] uppercase">Esencial</div>
          <div className="text-lg font-extrabold text-[#113726]">{stats.esencial}</div>
        </div>
        <div className="rounded-xl border border-[#dce8d7] bg-white px-3 py-2">
          <div className="text-[10px] font-bold text-[#55665b] uppercase">Completo</div>
          <div className="text-lg font-extrabold text-[#113726]">{stats.completo}</div>
        </div>
        <div className="col-span-2 rounded-xl border border-[#dce8d7] bg-white px-3 py-2 sm:col-span-1">
          <div className="text-[10px] font-bold text-[#9a3412] uppercase">VIP</div>
          <div className="text-lg font-extrabold text-[#ea580c]">{stats.vip}</div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadCodes(secret, { q: searchQuery, filterTier: tierFilter });
        }}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#dce8d7] bg-white p-3"
      >
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717a]" />
          <input
            type="search"
            placeholder="Buscar por código (MSA-...), nombre o WhatsApp..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#d4e2d0] bg-[#f9fbf7] py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          value={tierFilter}
          onChange={(e) => {
            const nextTier = e.target.value as "" | "esencial" | "completo" | "vip";
            setTierFilter(nextTier);
            loadCodes(secret, { q: searchQuery, filterTier: nextTier });
          }}
          className="rounded-xl border border-[#d4e2d0] bg-white px-3 py-2 text-xs font-bold"
        >
          <option value="">Todas las versiones</option>
          <option value="esencial">Solo Inicial</option>
          <option value="completo">Solo Completo</option>
          <option value="vip">Solo VIP</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#113726] px-4 py-2 text-xs font-extrabold text-white"
        >
          Buscar
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-[#f5c2be] bg-[#fef2f2] px-4 py-2.5 text-xs font-bold text-[#991b1b]">
          {error}
        </div>
      )}

      {/* Mobile Cards (390px friendly, zero horizontal overflow) */}
      <div className="space-y-3 md:hidden">
        {codes.map((c) => (
          <div
            key={c.id}
            className={`rounded-2xl border border-[#dce8d7] bg-white p-4 shadow-2xs ${
              c.active ? "" : "opacity-60"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-sm font-extrabold text-[#113726]">
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#2f5d40]" />
                {c.code}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f8f0] px-2.5 py-0.5 text-xs font-bold text-[#113726]">
                <Smartphone className="h-3.5 w-3.5 text-[#55665b]" />
                {c.used_devices}/{c.max_devices}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#14221a]">
                  {c.label || "Sin nombre"}
                </div>
                <div className="text-xs text-[#55665b]">{c.phone || "Sin teléfono"}</div>
              </div>
              <select
                value={c.access_tier}
                onChange={(e) => patchCode(c.id, { tier: e.target.value })}
                aria-label={`Plan de ${c.code}`}
                className="rounded-lg border border-[#d4e2d0] bg-[#f9fbf7] px-2 py-1 text-xs font-bold uppercase"
              >
                <option value="esencial">esencial</option>
                <option value="completo">completo</option>
                <option value="vip">vip</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => copyWhatsappDelivery(c)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#ebf4e4] px-2.5 py-2 text-xs font-bold text-[#113726]"
              >
                {copiedId === c.id ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copiar WA
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => patchCode(c.id, { resetDevices: true })}
                className="rounded-lg border border-[#d4e2d0] px-2.5 py-2 text-xs font-semibold text-[#3a4d41]"
              >
                Liberar cel.
              </button>
              <button
                type="button"
                onClick={() => patchCode(c.id, { active: c.active !== 1 })}
                className="rounded-lg border border-[#f5c2be] px-2.5 py-2 text-xs font-semibold text-[#991b1b]"
              >
                {c.active === 1 ? "Revocar" : "Reactivar"}
              </button>
            </div>
          </div>
        ))}
        {codes.length === 0 && (
          <div className="rounded-2xl border border-[#dce8d7] bg-white px-4 py-8 text-center text-xs text-[#55665b]">
            Aún no hay códigos generados.
          </div>
        )}
      </div>

      {/* Desktop Codes Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-[#dce8d7] bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e4ece0] bg-[#f4f8f0] text-xs uppercase text-[#2f5d40]">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Comprador / Tel.</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Dispositivos</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ebf2e7]">
            {codes.map((c) => (
              <tr key={c.id} className={c.active ? "" : "opacity-55"}>
                <td className="whitespace-nowrap px-4 py-3 font-mono font-extrabold text-[#113726]">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-[#2f5d40]" />
                    {c.code}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-[#14221a]">{c.label || "Sin nombre"}</div>
                  <div className="text-xs text-[#55665b]">{c.phone || "Sin teléfono"}</div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={c.access_tier}
                    onChange={(e) => patchCode(c.id, { tier: e.target.value })}
                    className="rounded-lg border border-[#d4e2d0] bg-[#f9fbf7] px-2 py-1 text-xs font-bold uppercase"
                  >
                    <option value="esencial">esencial</option>
                    <option value="completo">completo</option>
                    <option value="vip">vip</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-xs font-bold">
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="h-3.5 w-3.5 text-[#55665b]" />
                    {c.used_devices}/{c.max_devices}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyWhatsappDelivery(c)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#ebf4e4] px-2.5 py-1 text-xs font-bold text-[#113726]"
                    >
                      {copiedId === c.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copiar WA
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => patchCode(c.id, { resetDevices: true })}
                      className="rounded-lg border border-[#d4e2d0] px-2 py-1 text-xs font-semibold text-[#3a4d41]"
                    >
                      Liberar cel.
                    </button>
                    <button
                      type="button"
                      onClick={() => patchCode(c.id, { active: c.active !== 1 })}
                      className="rounded-lg border border-[#f5c2be] px-2 py-1 text-xs font-semibold text-[#991b1b]"
                    >
                      {c.active === 1 ? "Revocar" : "Reactivar"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {codes.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#55665b]">
                  Aún no hay códigos generados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {codes.length < totalCodes && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              const nextLimit = limit + 100;
              setLimit(nextLimit);
              loadCodes(secret, { nextLimit });
            }}
            className="rounded-xl border border-[#d4e2d0] bg-white px-5 py-2.5 text-xs font-extrabold text-[#113726]"
          >
            Mostrar más ({codes.length} de {totalCodes})
          </button>
        </div>
      )}
    </div>
  );
}
