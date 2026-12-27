import { useMemo } from 'react'
import { encode } from 'uqr'

/** `text` as a QR code: dark modules on white, with the quiet zone scanners need. */
export function QrCode({ text, label, size }: { text: string; label: string; size: number }) {
  const path = useMemo(() => {
    const { data } = encode(text, { border: 2 })
    let d = ''
    data.forEach((row, y) => row.forEach((dark, x) => dark && (d += `M${x} ${y}h1v1h-1z`)))
    return { d, modules: data.length }
  }, [text])
  return (
    <svg
      className="qr"
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${path.modules} ${path.modules}`}
      shapeRendering="crispEdges"
    >
      <rect width={path.modules} height={path.modules} fill="#fff" />
      <path d={path.d} fill="#0b1020" />
    </svg>
  )
}
