import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/lib/server-session";
import { buildWhatsappUrl } from "@/lib/content-loader";
import { resolveAssetUrl } from "@/lib/assets";
import { AccessForm } from "@/components/auth/AccessForm";

export default async function AccesoPage() {
  const session = await getServerSession();
  if (session) {
    redirect("/app");
  }

  const waSupport = buildWhatsappUrl(
    "¡Hola! Necesito ayuda para ingresar a mi Recetario Mesa Sana."
  );

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f9f4] px-4 py-8">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#2f5d40] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Mesa Sana
        </Link>

        <div className="rounded-3xl border border-[#dce8d7] bg-white p-6 shadow-lg shadow-[#113726]/8 sm:p-7">
          <div className="flex items-center gap-3">
            <img
              src={resolveAssetUrl("/images/niche/logo-mesa-sana.webp")}
              alt="Mesa Sana"
              className="h-11 w-11 rounded-2xl object-cover"
            />
            <div>
              <h1 className="text-xl font-extrabold text-[#113726]">Ingresar a Mesa Sana</h1>
              <p className="text-xs font-medium text-[#526358]">
                Sin claves complicadas: solo tu código y tus últimos 4 dígitos.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <AccessForm whatsappSupportUrl={waSupport} />
          </div>
        </div>
      </div>
    </main>
  );
}
