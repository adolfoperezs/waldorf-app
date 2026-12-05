/**
 * Mientras llega la pagina: la barra lateral ya esta, y aqui va la silueta
 * del contenido. Con senal debil, es lo que dice "te escuche".
 */
export default function Cargando() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse space-y-8">
      <span className="sr-only">Cargando…</span>
      <div className="space-y-3">
        <div className="h-9 w-56 rounded-suave bg-crema-200" />
        <div className="h-4 w-80 max-w-full rounded-suave bg-crema-200" />
      </div>
      <div className="space-y-3">
        <div className="h-24 rounded-organico bg-crema-200" />
        <div className="h-24 rounded-organico bg-crema-200" />
        <div className="h-24 rounded-organico bg-crema-200" />
      </div>
    </div>
  )
}
