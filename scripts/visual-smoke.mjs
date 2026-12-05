// Recorrido visual de extremo a extremo (herramienta de desarrollo, no es una prueba automatizada).
// Requiere el BACK en :8000 con ENVIRONMENT=local, vite en :5174 y el log del BACK para leer el código de verificación.
// Uso: BACK_LOG=<ruta> OUT_DIR=<carpeta> [BASE_URL=http://localhost:5174] [GUEST_EMAIL=<correo>] \
//      [STAFF_EMAIL=<correo> STAFF_PASSWORD=<clave>] node scripts/visual-smoke.mjs
// Sin STAFF_EMAIL y STAFF_PASSWORD se omite la parte interna y solo corre la de invitado.
import { readFileSync } from "node:fs"
import { chromium } from "playwright"

const BASE = process.env.BASE_URL ?? "http://localhost:5174"
const BACK_LOG = process.env.BACK_LOG ?? "back-visual.log"
const OUT = process.env.OUT_DIR ?? "."
const GUEST_EMAIL = process.env.GUEST_EMAIL ?? "visual.test@example.com"
const STAFF_EMAIL = process.env.STAFF_EMAIL
const STAFF_PASSWORD = process.env.STAFF_PASSWORD

const MOBILE = { width: 390, height: 844 }
const DESKTOP = { width: 1440, height: 900 }

// Lima es UTC-5 todo el año.
const limaDate = (plusDays) => new Date(Date.now() - 5 * 3600_000 + plusDays * 86_400_000).toISOString().slice(0, 10)
const shot = (page, name, fullPage = true) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage })
const lastCode = () => [...readFileSync(BACK_LOG, "utf8").matchAll(/enlace\/código: (\d{6})\s*$/gm)].at(-1)?.[1]
const next = (page) => page.getByRole("button", { name: "Siguiente", exact: true }).click()

async function launch() {
  try {
    return await chromium.launch()
  } catch {
    return await chromium.launch({ executablePath: "/usr/bin/chromium" })
  }
}

async function verifyGuest(page) {
  await page.goto(`${BASE}/solicitar`)
  await page.getByLabel("Correo electrónico").fill(GUEST_EMAIL)
  await page.getByRole("button", { name: "Enviar código" }).click()
  await page.getByLabel("Código de verificación").waitFor()
  await page.waitForTimeout(800)
  await page.getByLabel("Código de verificación").fill(lastCode())
  await page.getByRole("button", { name: "Verificar" }).click()
  await page.getByText("Correo verificado").first().waitFor()
}

async function guestFlow(browser) {
  const ctx = await browser.newContext({ viewport: MOBILE })
  const page = await ctx.newPage()
  await verifyGuest(page)
  await page.getByRole("radio", { name: /Auditorio/ }).check({ force: true })
  await next(page)
  await page.getByLabel("Fecha", { exact: true }).fill(limaDate(3))
  await page.getByRole("button", { name: /^10:00 a 10:30/ }).click()
  await page.getByLabel("Hora de fin").selectOption("12:00")
  await shot(page, "wizard-guest-paso2-mobile")
  await next(page)
  await page.getByLabel("Nombre de la actividad").fill("Taller de inocuidad alimentaria")
  await page.getByLabel("Propósito").fill("Capacitar a productores de la región")
  await page.getByLabel("Tipo de actividad").selectOption({ index: 1 })
  await page.getByLabel("Número de asistentes").fill("40")
  await page.getByLabel("Responsable de la actividad").fill("Visual Test")
  await shot(page, "wizard-guest-paso3-mobile")
  await next(page)
  await page.getByLabel("Nombre completo").fill("Visual Test")
  await page.getByLabel("Teléfono").fill("987654321")
  await page.getByLabel("Número de documento").fill("12345678")
  await page.getByLabel("Entidad u organización").fill("Asociación de Productores")
  await page.getByRole("checkbox").check()
  await next(page)
  await page.getByRole("button", { name: "Enviar solicitud" }).waitFor()
  await shot(page, "wizard-guest-paso5-mobile")
  await page.getByRole("button", { name: "Enviar solicitud" }).click()
  await page.getByText("Solicitud enviada").waitFor()
  await shot(page, "wizard-guest-confirmacion-mobile")

  await page.setViewportSize(DESKTOP)
  await page.goto(`${BASE}/consultar`)
  await page.getByRole("heading", { name: "Tus solicitudes" }).waitFor()
  await page.getByRole("list").getByRole("link").first().waitFor()
  await shot(page, "consultar-lista")
  await page.getByRole("list").getByRole("link").first().click()
  await page.getByRole("heading", { name: /^RES-/ }).waitFor()
  await shot(page, "consultar-detalle")
  await ctx.close()
}

async function staffFlow(browser) {
  const ctx = await browser.newContext({ viewport: DESKTOP })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/ingresar`)
  await page.getByLabel("Correo institucional").fill(STAFF_EMAIL)
  await page.getByLabel("Contraseña").fill(STAFF_PASSWORD)
  await page.getByRole("button", { name: "Ingresar" }).click()
  await page.waitForURL(/\/app/)
  await page.goto(`${BASE}/app/nueva`)
  await page.getByRole("radio", { name: /Hospedaje/ }).check({ force: true })
  await next(page)
  await page.getByLabel("Fecha de ingreso").fill(limaDate(10))
  await page.getByLabel("Fecha de salida").fill(limaDate(12))
  await page.getByLabel("Número de habitaciones").fill("1")
  await page.getByLabel("Número de habitaciones").blur()
  await page.waitForTimeout(600)
  await shot(page, "wizard-hospedaje-paso2")
  await next(page)
  await page.getByLabel("Actividad vinculada").fill("Pasantía técnica")
  await page.getByLabel("Motivo del hospedaje").fill("Alojamiento de dos técnicos invitados")
  await page.getByLabel("Tipo de actividad").selectOption({ index: 1 })
  await page.getByLabel("Servidor responsable").fill("Visual Interno")
  for (let i = 0; i < 2; i++) {
    if (i > 0) await page.getByRole("button", { name: "Agregar huésped" }).click()
    const group = page.getByRole("group", { name: `Huésped ${i + 1}` })
    await group.getByLabel("Nombre completo").fill(`Huésped Prueba ${i + 1}`)
    await group.getByLabel("Número de documento").fill(`4000000${i}`)
  }
  await next(page)
  await next(page)
  await page.getByRole("button", { name: "Enviar solicitud" }).click()
  await page.getByText("Solicitud enviada").waitFor()
  await page.goto(`${BASE}/app`)
  await page.getByRole("list").getByRole("link").first().waitFor()
  await shot(page, "mis-solicitudes")
  await ctx.close()
}

const browser = await launch()
try {
  await guestFlow(browser)
  if (STAFF_EMAIL && STAFF_PASSWORD) await staffFlow(browser)
  else console.log("Define STAFF_EMAIL y STAFF_PASSWORD para la parte interna")
} finally {
  await browser.close()
}
console.log("Capturas listas en", OUT)
