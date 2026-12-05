import { Link } from "react-router"
import escudo from "@/assets/brand/escudo-peru.png"
import senasaLogo from "@/assets/brand/senasa-logo.png"

/** Triángulos decorativos de las esquinas (solo adorno, no tapan contenido). */
function Corner({ side }: { side: "left" | "right" }) {
  const left = side === "left"
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 90"
      className={`pointer-events-none absolute top-0 hidden h-full w-28 md:block ${left ? "left-0" : "right-0 -scale-x-100"}`}
    >
      <polygon points="0,0 70,0 0,70" className="fill-brand-sky opacity-40" />
      <polygon points="0,0 44,0 0,44" className="fill-brand-sky-strong opacity-60" />
      <polygon points="0,90 40,90 0,50" className="fill-brand-sky opacity-30" />
    </svg>
  )
}

/** Encabezado institucional: gobierno (escudo, PERÚ, ministerio), nombre de SENASA y logo. */
export function InstitutionalHeader() {
  return (
    <div className="relative overflow-hidden border-b bg-card">
      <Corner side="left" />
      <Corner side="right" />
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <div className="flex shrink-0 items-stretch" data-testid="gov-block">
          <img src={escudo} alt="Escudo del Perú" className="mr-1.5 h-10 w-auto self-center sm:h-12" />
          <span className="flex items-center bg-gov-red px-2 text-sm font-semibold text-white sm:px-3">PERÚ</span>
          <span className="hidden max-w-44 items-center bg-gov-gray px-3 py-1 text-xs leading-tight text-white sm:flex">
            Ministerio de Desarrollo Agrario y Riego
          </span>
        </div>
        <div className="hidden min-w-0 flex-1 text-center md:block">
          <p className="font-heading text-lg font-bold tracking-[0.1em] text-primary uppercase lg:text-xl xl:text-2xl">
            Servicio Nacional de Sanidad Agraria
          </p>
          <p className="hidden text-sm text-foreground lg:block">
            Sanidad e inocuidad agroalimentaria para una agricultura competitiva
          </p>
        </div>
        <Link to="/" className="shrink-0 rounded-sm">
          <img
            src={senasaLogo}
            alt="SENASA - Servicio Nacional de Sanidad Agraria, Perú"
            className="h-9 w-auto sm:h-12"
          />
        </Link>
      </div>
    </div>
  )
}
