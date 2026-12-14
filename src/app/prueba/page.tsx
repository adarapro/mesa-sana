import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getServerViewer } from "@/lib/server-session";
import { resolveAssetUrl } from "@/lib/assets";
import { TrialStarter } from "@/components/auth/TrialStarter";

export default async function PruebaPage() {
  const viewer = await getServerViewer();
  if (viewer.kind === "paid" || viewer.kind === "trial") {
    redirect("/app");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f9f4] px-4 py-8">
      <div className="w-full max-w-md rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-lg shadow-[#113726]/8">
        <div className="flex items-center gap-3">
          <img
            src={resolveAssetUrl("/images/niche/logo-mesa-sana.webp")}
            alt="Mesa Sana"
            className="h-11 w-11 rounded-2xl object-cover"
          />
          <div>
            <span className="text-[11px] font-extrabold tracking-wider text-[#2f5d40] uppercase">
              Acceso 24 horas sin tarjeta
            </span>
            <h1 className="text-xl font-extrabold text-[#113726]">Conoce Mesa Sana por dentro</h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#47584e]">
          Explora la Mini App en tu celular durante 24 horas con{" "}
          <strong>3 recetas reales desbloqueadas</strong> (Marraqueta Sin Gluten, Charquicán
          Antiinflamatorio y Batido Dorado) y revisa cómo funcionan los recetarios de Diabéticos e
          Hígado Graso.
        </p>

        <ul className="mt-4 space-y-2 text-sm text-[#24362c]">
          {[
            "3 recetas completas paso a paso con Plan B chileno",
            "Vista previa del catálogo de 105 recetas",
            "Sin pedir tarjeta ni crear contraseñas",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 rounded-full bg-[#b7e567] p-0.5 text-[#113726]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <TrialStarter initialExpired={viewer.kind === "trial_expired"} />
        </div>

        <div className="mt-4 text-center">
          <Link href="/acceso" className="text-xs font-bold text-[#1f5c35] hover:underline">
            ¿Ya tienes tu código personal? Ingresa aquí
          </Link>
        </div>
      </div>
    </main>
  );
}
