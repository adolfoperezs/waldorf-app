'use client'

/**
 * Ultimo recurso: fallo el marco raiz, asi que aqui no hay estilos ni
 * fuentes de la aplicacion. Tiene que traer su propio <html>.
 */
export default function ErrorGlobal({ retry }: { error: Error; retry: () => void }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.5rem' }}>Algo no salió bien</h1>
        <p>No pudimos cargar la aplicación. Lo que ya guardaste sigue guardado.</p>
        <button onClick={() => retry()} style={{ padding: '0.75rem 1.25rem', fontSize: '1rem' }}>
          Intentar de nuevo
        </button>
      </body>
    </html>
  )
}
