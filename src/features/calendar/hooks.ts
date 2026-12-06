import { keepPreviousData, useQuery } from "@tanstack/react-query"
import * as api from "./api"

export const useCalendar = (params: api.CalendarParams) =>
  useQuery({ queryKey: ["staff", "calendar", params], queryFn: () => api.fetchCalendar(params), placeholderData: keepPreviousData })
