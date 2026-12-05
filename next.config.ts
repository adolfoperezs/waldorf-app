import type { NextConfig } from 'next'

/**
 * Cabeceras de seguridad para todas las respuestas.
 *
 * No va aqui una Content-Security-Policy completa: Next inyecta scripts en
 * linea y hacerla estricta exige un nonce por peticion desde proxy.ts. Lo que
 * si va es `frame-ancestors`: nadie puede meter la aplicacion en un marco de
 * otra pagina para enganar a quien la usa.
 */
const cabeceras = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: cabeceras }]
  },
}

export default nextConfig
