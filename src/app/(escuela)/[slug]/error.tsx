'use client'

import { useParams } from 'next/navigation'
import { AlgoFallo } from '@/shared/ui/algo-fallo'

/** Dentro de la escuela: la barra lateral sigue en su lugar y se puede seguir. */
export default function ErrorEnLaEscuela(props: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  const { slug } = useParams<{ slug: string }>()
  return <AlgoFallo {...props} inicio={`/${slug}`} />
}
