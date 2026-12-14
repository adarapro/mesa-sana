"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import type {
  DigestionStatus,
  PlanTier,
  WellnessLogRow,
  WellnessMoment,
  WellnessStatus,
} from "@/lib/schemas";
import { computeMetricTrend, formatWellnessWhatsappSummary } from "@/lib/recipe-math";

interface MiLibretaViewProps {
  viewerKind: "paid" | "trial";
  tier?: PlanTier;
  logs: WellnessLogRow[];
  onRefreshLogs: () => Promise<void>;
  upgradeCompletoUrl: string;
  upgradeVipUrl: string;
}

function nowLocalInputValue(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const MOMENT_LABELS: Record<WellnessMoment, string> = {
  ayunas: "Ayunas",
  antes_comida: "Antes de comer",
  despues_comida: "Después de comer",
  otro: "Otro",
};

const STATUS_BADGE: Record<WellnessStatus, string> = {
  baja: "bg-[#fef3c7] text-[#9a3412]",
  normal: "bg-[#dcfce7] text-[#15803d]",
  alta: "bg-[#fee2e2] text-[#b91c1c]",
};

export function MiLibretaView({
  viewerKind,
  tier,
  logs,
  onRefreshLogs,
  upgradeCompletoUrl,
  upgradeVipUrl,
}: MiLibretaViewProps) {
  const hasLibreta = viewerKind === "paid" && (tier === "completo" || tier === "vip");
  const isVip = viewerKind === "paid" && tier === "vip";

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [measuredAt, setMeasuredAt] = useState(nowLocalInputValue);
  const [metricValue, setMetricValue] = useState("");
  const [moment, setMoment] = useState<WellnessMoment>("ayunas");
  const [statusLevel, setStatusLevel] = useState<WellnessStatus>("normal");
  const [digestion, setDigestion] = useState<DigestionStatus>("liviano");
  const [note, setNote] = useState("");
  const [range, setRange] = useState<"7" | "30" | "all">("7");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    if (range === "all") return logs;
    const days = Number(range);
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return logs.filter((l) => {
      const ts = Date.parse(l.measured_at);
      return Number.isNaN(ts) ? true : ts >= cutoff;
    });
  }, [logs, range]);

  const stats = useMemo(() => {
    const latest = filteredLogs[0]?.metric_value ?? null;
    const prev = filteredLogs[1]?.metric_value ?? null;
    const latestStatus = filteredLogs[0]?.status_level ?? "normal";
    const baja = filteredLogs.filter((l) => l.status_level === "baja").length;
    const normal = filteredLogs.filter((l) => l.status_level === "normal").length;
    const alta = filteredLogs.filter((l) => l.status_level === "alta").length;
    const total = Math.max(1, filteredLogs.length);
    const ringRatio = latest !== null ? Math.min(1, Math.max(0.2, latest / 180)) : 0.65;
    const sparkPoints = [...filteredLogs].slice(0, 7).reverse();
    return { latest, prev, latestStatus, baja, normal, alta, total, ringRatio, sparkPoints };
  }, [filteredLogs]);

  // SVG Emerald Curve (hook placed before early return)
  const chartCoords = useMemo(() => {
    const pts = stats.sparkPoints;
    if (pts.length < 2) return null;
    const vals = pts.map((p) => p.metric_value ?? 100);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(12, maxV - minV);
    const w = 320;
    const h = 88;
    const padX = 24;
    const padTop = 22;
    const padBot = 14;
    const usableW = w - padX * 2;
    const usableH = h - padTop - padBot;

    const coords = pts.map((p, idx) => {
      const v = p.metric_value ?? 100;
      const x = padX + (idx / (pts.length - 1)) * usableW;
      const y = padTop + (1 - (v - (minV - span * 0.25)) / (span * 1.5)) * usableH;
      return { id: p.id, x, y, v, status: p.status_level };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");
    const areaPath = `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${h} L ${coords[0]!.x.toFixed(1)} ${h} Z`;
    return { w, h, coords, linePath, areaPath };
  }, [stats.sparkPoints]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const num = Number(metricValue);
    if (!metricValue.trim() || Number.isNaN(num) || num < 10 || num > 999) {
      setError("Ingresa un valor numérico válido (entre 10 y 999).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/user/wellness-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          measuredAt,
          metricType: "glucosa",
          metricValue: num,
          moment,
          statusLevel,
          digestion,
          note,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "No se pudo guardar el registro.");
        return;
      }
      setMetricValue("");
      setNote("");
      setMeasuredAt(nowLocalInputValue());
      setShowAddSheet(false);
      await onRefreshLogs();
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      const res = await fetch(`/api/user/wellness-logs?id=${id}`, { method: "DELETE" });
      if (res.status === 401 && typeof window !== "undefined") {
        window.location.assign("/acceso");
        return;
      }
      if (!res.ok) {
        setError("No se pudo eliminar el registro.");
        return;
      }
      await onRefreshLogs();
    } catch {
      setError("Error de conexión al eliminar.");
    }
  }

  const whatsappSummaryHref = `https://wa.me/?text=${encodeURIComponent(
    formatWellnessWhatsappSummary(filteredLogs)
  )}`;

  if (!hasLibreta) {
    return (
      <div className="card-elevated rounded-[28px] p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#dcfce7] text-[#15803d]">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="mt-3 text-lg font-extrabold text-[#18181b]">
          Mi Libreta de Control Diario
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#52525b]">
          Tablero visual de tus mediciones diarias por fecha y hora, gráfico de tendencia y estado
          digestivo para tu control médico. Disponible desde el{" "}
          <strong>Recetario Completo ($7.700 CLP)</strong>.
        </p>
        <a
          href={upgradeCompletoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#ea580c] px-6 py-3 text-xs font-extrabold text-white shadow-md"
        >
          <MessageCircle className="h-4 w-4" />
          Activar Recetario Completo ($7.700)
        </a>
      </div>
    );
  }

  const gaugeRadius = 54;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - stats.ringRatio);
  const latestTrend = computeMetricTrend(stats.latest, stats.prev);
  const ringStroke =
    stats.latestStatus === "alta"
      ? "#ea580c"
      : stats.latestStatus === "baja"
        ? "#f59e0b"
        : "#15803d";

  return (
    <div className="space-y-4">
      {/* Option A Health Dashboard: Emerald Ring & Trend + Terracotta Action + Honey Accents */}
      <div className="card-elevated rounded-[28px] p-5 text-center sm:p-6">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold tracking-wider text-[#15803d] uppercase">
            Resumen reciente
          </span>
          <div className="flex gap-1 rounded-full bg-[#f4f4f5] p-1">
            {[
              { id: "7", label: "7D" },
              { id: "30", label: "30D" },
              { id: "all", label: "Todo" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRange(f.id as "7" | "30" | "all")}
                className={`rounded-full px-3 py-0.5 text-[10px] font-extrabold transition ${
                  range === f.id ? "bg-[#18181b] text-white" : "text-[#71717a]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Circular SVG Ring */}
        <div className="relative mx-auto mt-3 flex h-36 w-36 items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
            <circle cx="66" cy="66" r={gaugeRadius} stroke="#f4f4f5" strokeWidth="11" fill="none" />
            <circle
              cx="66"
              cy="66"
              r={gaugeRadius}
              stroke={ringStroke}
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={gaugeCirc}
              strokeDashoffset={gaugeOffset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-3xl font-extrabold tracking-tight text-[#18181b]">
              {stats.latest ?? "—"}
            </span>
            <span className="text-[11px] font-bold text-[#71717a]">
              {stats.latest !== null ? "mg/dL último" : "Sin datos"}
            </span>
          </div>
        </div>

        {stats.latest !== null && (
          <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-3.5 py-1 text-[11px] font-extrabold text-[#9a3412]">
            {latestTrend.direction === "up" && <ArrowUp className="h-3 w-3 text-[#ea580c]" />}
            {latestTrend.direction === "down" && <ArrowDown className="h-3 w-3 text-[#15803d]" />}
            {latestTrend.label}
          </div>
        )}

        {/* 3 Cohesive Status Progress Bars (Amber / Emerald / Terracotta — zero blue!) */}
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Baja", count: stats.baja, color: "#f59e0b", pct: (stats.baja / stats.total) * 100 },
            { label: "Normal", count: stats.normal, color: "#15803d", pct: (stats.normal / stats.total) * 100 },
            { label: "Alta", count: stats.alta, color: "#ea580c", pct: (stats.alta / stats.total) * 100 },
          ].map((bar) => (
            <div key={bar.label}>
              <div className="text-xs font-bold text-[#71717a]">{bar.label}</div>
              <div className="text-sm font-extrabold text-[#18181b]">{bar.count}</div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f4f4f5]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${Math.max(bar.count > 0 ? 22 : 6, bar.pct)}%`, backgroundColor: bar.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* SVG Emerald Area + Line Chart */}
        {chartCoords && (
          <div className="mt-5 rounded-2xl border border-[#e4e4e7] bg-[#fafafa] p-3.5">
            <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-[#52525b] uppercase">
              <span>Tendencia últimas {stats.sparkPoints.length} anotaciones</span>
              <span className="text-[#15803d]">mg/dL</span>
            </div>
            <svg viewBox={`0 0 ${chartCoords.w} ${chartCoords.h}`} className="h-24 w-full overflow-visible">
              <defs>
                <linearGradient id="trendGradEmerald" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#15803d" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#15803d" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path d={chartCoords.areaPath} fill="url(#trendGradEmerald)" />
              <path
                d={chartCoords.linePath}
                fill="none"
                stroke="#15803d"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {chartCoords.coords.map((c) => {
                const dotColor =
                  c.status === "alta" ? "#ea580c" : c.status === "baja" ? "#f59e0b" : "#15803d";
                return (
                  <g key={c.id}>
                    <circle cx={c.x} cy={c.y} r="5.5" fill="#ffffff" stroke={dotColor} strokeWidth="3" />
                    <text
                      x={c.x}
                      y={c.y - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#18181b"
                    >
                      {c.v}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAddSheet(true)}
          className="no-print mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#ea580c] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#ea580c]/25 transition hover:bg-[#c2410c]"
        >
          <Plus className="h-4 w-4" />
          Anotar nueva medición
        </button>
      </div>

      {/* Action Buttons: Soft Honey Print + Emerald WhatsApp */}
      <div className="no-print flex gap-2.5">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#fcd34d] bg-[#fef3c7] py-3 text-xs font-extrabold text-[#92400e] transition hover:bg-[#fde68a]"
        >
          <Printer className="h-3.5 w-3.5" />
          Imprimir PDF
        </button>
        {isVip ? (
          <a
            href={whatsappSummaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#15803d] py-3 text-xs font-extrabold text-white shadow-sm"
          >
            <Share2 className="h-3.5 w-3.5" />
            Enviar por WhatsApp
          </a>
        ) : (
          <a
            href={upgradeVipUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#18181b] py-3 text-xs font-extrabold text-[#fef3c7]"
          >
            <Lock className="h-3 w-3" />
            Exportar WA (VIP)
          </a>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-[#e4e4e7] bg-white px-4 py-3 text-[11px] leading-snug text-[#52525b]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" />
        <p>
          <strong className="text-[#18181b]">Registro personal de seguimiento</strong> para llevar a
          tu control médico. Esta herramienta no calcula dosis de insulina ni reemplaza indicaciones
          de tu doctor.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {filteredLogs.map((log, idx) => {
          const prevLog = filteredLogs[idx + 1];
          const trend = computeMetricTrend(log.metric_value, prevLog?.metric_value ?? null);
          return (
            <div key={log.id} className="card-soft flex items-center justify-between gap-2 rounded-[20px] p-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-base font-extrabold text-[#18181b]">
                    {log.metric_value ?? "—"} <span className="text-xs font-semibold">mg/dL</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${STATUS_BADGE[log.status_level]}`}
                  >
                    {log.status_level}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#f4f4f5] px-2 py-0.5 text-[10px] font-bold text-[#3f3f46]">
                    {trend.direction === "up" && <ArrowUp className="h-3 w-3 text-[#ea580c]" />}
                    {trend.direction === "down" && <ArrowDown className="h-3 w-3 text-[#15803d]" />}
                    {trend.direction === "same" && <Minus className="h-3 w-3" />}
                    {trend.label}
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#71717a]">
                  {log.measured_at.replace("T", " · ").slice(0, 18)} · {MOMENT_LABELS[log.moment]} · Estómago:{" "}
                  <strong className="capitalize text-[#18181b]">{log.digestion}</strong>
                </div>
                {log.note && <p className="mt-0.5 text-xs text-[#3f3f46]">{log.note}</p>}
              </div>

              <button
                type="button"
                onClick={() => handleDelete(log.id)}
                aria-label="Eliminar registro"
                className="no-print rounded-full p-2 text-[#a1a1aa] hover:bg-[#fee2e2] hover:text-[#ea580c]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom Sheet Form */}
      {showAddSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Anotar nueva medición"
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSave}
            className="card-elevated w-full max-w-md space-y-4 rounded-t-[28px] p-6 sm:rounded-[28px]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#18181b]">Anotar nueva medición</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowAddSheet(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f5] text-[#52525b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#3f3f46]">Fecha y hora</label>
                <input
                  type="datetime-local"
                  value={measuredAt}
                  onChange={(e) => setMeasuredAt(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#f4f4f5] px-3 py-2.5 text-xs font-bold text-[#18181b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3f3f46]">Medición (mg/dL)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  min={10}
                  max={999}
                  placeholder="Ej: 106"
                  value={metricValue}
                  onChange={(e) => setMetricValue(e.target.value)}
                  className="mt-1 w-full rounded-2xl bg-[#f4f4f5] px-3 py-2.5 text-sm font-extrabold text-[#18181b]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3f3f46]">Momento</label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {(Object.keys(MOMENT_LABELS) as WellnessMoment[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoment(m)}
                    className={`rounded-full py-2 text-xs font-extrabold ${
                      moment === m ? "bg-[#18181b] text-white" : "bg-[#f4f4f5] text-[#3f3f46]"
                    }`}
                  >
                    {MOMENT_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#3f3f46]">Estado</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {(["baja", "normal", "alta"] as WellnessStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusLevel(st)}
                      className={`rounded-full py-1.5 text-[11px] font-extrabold capitalize ${
                        statusLevel === st
                          ? "bg-[#15803d] text-white"
                          : "bg-[#f4f4f5] text-[#3f3f46]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3f3f46]">Estómago</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {(["liviano", "normal", "hinchado"] as DigestionStatus[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDigestion(d)}
                      className={`rounded-full py-1.5 text-[11px] font-extrabold capitalize ${
                        digestion === d
                          ? "bg-[#15803d] text-white"
                          : "bg-[#f4f4f5] text-[#3f3f46]"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <input
              type="text"
              maxLength={240}
              placeholder="Nota opcional (ej: Después de almorzar charquicán)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-2xl bg-[#f4f4f5] px-3.5 py-2.5 text-xs text-[#18181b]"
            />

            {error && (
              <div className="rounded-xl bg-[#fee2e2] px-3 py-2 text-xs font-bold text-[#b91c1c]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-[#ea580c] py-3.5 text-sm font-extrabold text-white shadow-md disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar en Mi Libreta"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
