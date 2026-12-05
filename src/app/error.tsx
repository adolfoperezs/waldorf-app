'use client'

import { AlgoFallo } from '@/shared/ui/algo-fallo'

export default function ErrorDePantalla(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  return <AlgoFallo {...props} />
}
