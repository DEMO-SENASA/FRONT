/** Aviso informativo cuando se llega con `?motivo=expirada`. */
export function ExpiredNotice({ message }: { message: string }) {
  return (
    <div role="status" className="mb-4 rounded-md border border-info/40 bg-info-soft p-3 text-sm text-info">
      {message}
    </div>
  )
}
