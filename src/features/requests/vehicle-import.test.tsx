import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useForm } from "react-hook-form"
import { apiError, mockApi } from "@/test/mock-api"
import { ParkingFields } from "./components/parking-fields"
import { emptyActivity, type ActivityValues } from "./schemas"

afterEach(() => vi.restoreAllMocks())

function Host({ count = "2", vehicles = [] as ActivityValues["parking"]["vehicles"], capacity = 5, onPlaces = vi.fn(), enabled = true, mode = "addon" as "addon" | "solo", units = 0 }) {
  const { control, register, formState } = useForm<ActivityValues>({
    defaultValues: { ...emptyActivity, parking: { enabled, count, vehicles } },
  })
  return <ParkingFields control={control} register={register} errors={formState.errors} mode={mode} capacity={capacity} units={units} onPlacesChange={onPlaces} />
}

const renderHost = (props: Parameters<typeof Host>[0] = {}) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Host {...props} />
    </QueryClientProvider>,
  )

const xlsx = (name = "v.xlsx", size = 10) => {
  const f = new File(["x"], name)
  Object.defineProperty(f, "size", { value: size })
  return f
}
const pick = (file: File) => fireEvent.change(screen.getByLabelText("Archivo de vehículos (.xlsx)"), { target: { files: [file] } })
const plates = () => screen.queryAllByLabelText("Placa").map((i) => (i as HTMLInputElement).value)

describe("importar vehículos desde Excel", () => {
  it("reemplaza la lista, sube las plazas y lista los errores por fila", async () => {
    const onPlaces = vi.fn()
    const fetchMock = mockApi({
      "POST /vehicles/import": {
        body: { vehicles: [{ plate: "ABC123", description: "Camión" }, { plate: "XYZ987", description: null }, { plate: "QWE456", description: null }], errors: [{ row: 4, message: "Placa inválida" }] },
      },
    })
    renderHost({ count: "2", vehicles: [{ plate: "OLD111", description: "" }], onPlaces })
    expect(screen.getByRole("link", { name: /Descargar plantilla/ })).toHaveAttribute("href", "/api/vehicles/template")
    const input = screen.getByLabelText("Archivo de vehículos (.xlsx)") as HTMLInputElement
    pick(xlsx())
    expect(await screen.findByRole("alertdialog", { name: "¿Reemplazar el vehículo registrado?" })).toBeInTheDocument()
    await userEvent.click(await screen.findByRole("button", { name: "Reemplazar" }))
    expect(await screen.findByText("Se importaron 3 vehículos.")).toBeInTheDocument()
    expect(plates()).toEqual(["ABC123", "XYZ987", "QWE456"])
    expect(onPlaces).toHaveBeenCalledWith(3)
    expect(screen.getByText("Se ajustó el número de plazas a 3.")).toBeInTheDocument()
    expect(screen.getByText("Fila 4: Placa inválida")).toBeInTheDocument()
    expect(input.value).toBe("")
    const init = fetchMock.mock.calls.find(([u]) => String(u).includes("/vehicles/import"))![1]
    expect(init!.body).toBeInstanceOf(FormData)
    expect(new Headers(init?.headers).has("Content-Type")).toBe(false)
  })

  it("no cambia nada si excede la capacidad", async () => {
    mockApi({ "POST /vehicles/import": { body: { vehicles: [{ plate: "AAA111", description: null }, { plate: "BBB222", description: null }], errors: [] } } })
    const onPlaces = vi.fn()
    renderHost({ capacity: 1, count: "1", onPlaces })
    pick(xlsx())
    expect(await screen.findByText(/solo tiene 1 plazas/)).toBeInTheDocument()
    expect(plates()).toEqual([])
    expect(onPlaces).not.toHaveBeenCalled()
  })

  it("rechaza en el cliente por extensión o tamaño sin llamar al BACK", () => {
    const fetchMock = mockApi({})
    renderHost()
    pick(xlsx("v.csv"))
    expect(screen.getByText(/debe ser un Excel \(\.xlsx\)/)).toBeInTheDocument()
    pick(xlsx("v.xlsx", 300 * 1024))
    expect(screen.getByText("El archivo supera el tamaño máximo de 256 KB.")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("muestra el mensaje del BACK ante un 415", async () => {
    mockApi({ "POST /vehicles/import": apiError(415, "FILE_TYPE_INVALID", "El archivo no es un Excel válido.") })
    renderHost()
    pick(xlsx())
    await waitFor(() => expect(screen.getByText("El archivo no es un Excel válido.")).toBeInTheDocument())
  })
})

const IMPORTED = { vehicles: [{ plate: "AAA111", description: null }, { plate: "BBB222", description: null }], errors: [] }

describe("zona de importación", () => {
  it("con teclado abre el selector de archivos", async () => {
    mockApi({})
    renderHost()
    const click = vi.spyOn(screen.getByLabelText("Archivo de vehículos (.xlsx)"), "click")
    const zone = screen.getByRole("button", { name: /Arrastra tu archivo/ })
    zone.focus()
    await userEvent.keyboard("{Enter}")
    await userEvent.keyboard(" ")
    expect(click).toHaveBeenCalledTimes(2)
  })

  it("al soltar un archivo llama a la importación", async () => {
    const fetchMock = mockApi({ "POST /vehicles/import": { body: IMPORTED } })
    renderHost()
    const zone = screen.getByRole("button", { name: /Arrastra tu archivo/ }).parentElement!
    fireEvent.dragOver(zone)
    fireEvent.drop(zone, { dataTransfer: { files: [xlsx()] } })
    expect(await screen.findByText("Se importaron 2 vehículos.")).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/vehicles/import"))).toBe(true)
    expect(plates()).toEqual(["AAA111", "BBB222"])
  })

  it("cancelar el reemplazo no cambia la lista", async () => {
    mockApi({ "POST /vehicles/import": { body: IMPORTED } })
    renderHost({ vehicles: [{ plate: "OLD111", description: "" }] })
    pick(xlsx())
    await userEvent.click(await screen.findByRole("button", { name: "Cancelar" }))
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument())
    expect(plates()).toEqual(["OLD111"])
    expect(screen.queryByText(/Se importaron/)).not.toBeInTheDocument()
  })
})

describe("estacionamiento: presentación", () => {
  it("el interruptor abre y cierra el panel", async () => {
    const user = userEvent.setup()
    renderHost({ enabled: false })
    const sw = screen.getByRole("switch", { name: /Estacionamiento para tu evento/ })
    expect(sw).toHaveAttribute("aria-checked", "false")
    expect(screen.queryByLabelText("Número de plazas")).not.toBeInTheDocument()
    await user.click(sw)
    expect(sw).toHaveAttribute("aria-checked", "true")
    expect(screen.getByLabelText("Número de plazas")).toBeInTheDocument()
    await user.click(sw)
    expect(screen.queryByLabelText("Número de plazas")).not.toBeInTheDocument()
  })

  it("el stepper respeta los límites y actualiza el medidor", async () => {
    const user = userEvent.setup()
    renderHost({ count: "1", capacity: 3 })
    const meter = screen.getByRole("meter")
    expect(screen.getByRole("button", { name: "Quitar una plaza" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Agregar una plaza" }))
    await user.click(screen.getByRole("button", { name: "Agregar una plaza" }))
    expect(screen.getByLabelText("Número de plazas")).toHaveValue("3")
    expect(meter).toHaveAttribute("aria-valuenow", "3")
    expect(screen.getByText("3 de 3 plazas")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Agregar una plaza" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Quitar una plaza" }))
    expect(meter).toHaveAttribute("aria-valuenow", "2")
  })

  it("estado vacío, mayúsculas automáticas y quitar por aria-label", async () => {
    const user = userEvent.setup()
    renderHost({ count: "2" })
    expect(screen.getByText(/Aún no registras vehículos/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Agregar manualmente/ }))
    expect(screen.queryByText(/Aún no registras vehículos/)).not.toBeInTheDocument()
    await user.type(screen.getByLabelText("Placa"), "abc-123")
    expect(screen.getByLabelText("Placa")).toHaveValue("ABC-123")
    await user.click(screen.getByRole("button", { name: "Quitar vehículo 1" }))
    expect(screen.getByText(/Aún no registras vehículos/)).toBeInTheDocument()
  })

  it("estacionamiento solo: medidor de lectura sin interruptor ni stepper", () => {
    renderHost({ mode: "solo", units: 4, enabled: false })
    expect(screen.queryByRole("switch")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Número de plazas")).not.toBeInTheDocument()
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "4")
    expect(screen.getByText(/Cambiar en el paso anterior/)).toBeInTheDocument()
  })
})
