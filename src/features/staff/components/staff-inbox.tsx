import { useSearchParams } from "react-router"
import { filtersFromParams, filtersToParams, type InboxFilters } from "../filters"
import { useInbox } from "../hooks"
import { InboxCounters } from "./inbox-counters"
import { InboxFiltersBar } from "./inbox-filters"
import { InboxList } from "./inbox-list"

/** Bandeja de gestión; los filtros viven en la URL (se pueden compartir y volver atrás). */
export function StaffInbox() {
  const [params, setParams] = useSearchParams()
  const filters = filtersFromParams(params)
  const { data, isPending, isFetching, error } = useInbox(filters)

  // Cualquier cambio de filtro vuelve a la primera página.
  const change = (patch: Partial<InboxFilters>) =>
    setParams(filtersToParams({ ...filters, page: 1, ...patch }), { replace: true })

  return (
    <div className="space-y-6">
      <InboxCounters filters={filters} onChange={change} />
      <InboxFiltersBar filters={filters} onChange={change} />
      <InboxList data={data} loading={isPending} fetching={isFetching} error={error} page={filters.page} onPage={(page) => change({ page })} sort={filters.sort} onSort={(sort) => change({ sort })} />
    </div>
  )
}
