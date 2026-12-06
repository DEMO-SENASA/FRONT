import { MenuIcon, XIcon } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { NavLink } from "react-router"
import { navLinkClass } from "@/app/layouts/nav-classes"

export type NavItem = { to: string; label: string; end?: boolean }

/**
 * Barra azul: enlaces a la izquierda y cuenta a la derecha. En móvil (< md) los enlaces
 * pasan a un panel vertical bajo la barra, que se cierra al navegar y con Escape.
 * `linksFromMd={false}` los oculta en escritorio (p. ej. cuando ya hay un menú lateral).
 */
export function NavBar({
  label,
  items,
  account,
  linksFromMd = true,
}: {
  label: string
  items: NavItem[]
  account: ReactNode
  linksFromMd?: boolean
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className="bg-primary">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2 md:px-6">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary-foreground/15 focus-visible:ring-2 focus-visible:ring-primary-foreground md:hidden"
        >
          {open ? <XIcon aria-hidden="true" className="size-5" /> : <MenuIcon aria-hidden="true" className="size-5" />}
          Menú
        </button>
        {linksFromMd && (
          <nav aria-label={label} className="hidden flex-wrap gap-1 py-1 md:flex">
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={navLinkClass}>
                {i.label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="ml-auto">{account}</div>
      </div>
      <div id={panelId} hidden={!open} className="border-t border-primary-foreground/20 md:hidden">
        {open && (
          <nav aria-label={`${label}, panel`} className="flex flex-col gap-1 px-2 py-2" onClick={() => setOpen(false)}>
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} end={i.end} className={navLinkClass}>
                {i.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  )
}
