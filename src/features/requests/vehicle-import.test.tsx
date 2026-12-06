import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useForm } from "react-hook-form"
import { apiError, mockApi } from "@/test/mock-api"
import { ParkingFields } from "./components/parking-fields"
import { emptyActivity, type ActivityValues } from "./schemas"

afterEach(() => vi.restoreAllMocks())

function Host({ count = "2", vehicles = [] as ActivityValues["parking"]["vehicles"], capacity = 5, onPlaces = vi.fn() }) {
  const { control, register, formState } = useForm<ActivityValues>({
    defaultValues: { ...emptyActivity, parking: { enabled: true, count, vehicles } },
  })
  return <ParkingFields control={control} register={register} errors={formState.errors} mode="addon" capacity={capacity} onPlacesChange={onPlaces} />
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
    vi.spyOn(window, "confirm").mockReturnValue(true)
    renderHost({ count: "2", vehicles: [{ plate: "OLD111", description: "" }], onPlaces })
    expect(screen.getByRole("link", { name: /Descargar plantilla/ })).toHaveAttribute("href", "/api/vehicles/template")
    const input = screen.getByLabelText("Archivo de vehículos (.xlsx)") as HTMLInputElement
    pick(xlsx())
    expect(await screen.findByText("Se importaron 3 vehículos.")).toBeInTheDocument()
    expect(window.confirm).toHaveBeenCalled()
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
