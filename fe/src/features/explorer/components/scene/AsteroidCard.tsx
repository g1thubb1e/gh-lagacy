import { useState } from 'react'
import { Html } from '@react-three/drei'

export function AsteroidCard({ title, onClick }: { title: string, onClick: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Html center distanceFactor={15} zIndexRange={[100, 0]}>
      <div
        onPointerEnter={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerLeave={(e) => { e.stopPropagation(); setHovered(false); document.body.style.cursor = 'auto'; }}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        className={`px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-300 pointer-events-auto select-none backdrop-blur-sm translate-y-[-25px] text-white ${hovered
            ? 'bg-[rgba(20,20,30,0.9)] border border-[rgba(255,255,255,0.8)] opacity-100 shadow-[0_0_15px_rgba(255,255,255,0.3)]'
            : 'bg-[rgba(20,20,30,0.2)] border border-[rgba(255,255,255,0.1)] opacity-40'
          }`}
      >
        {title}
      </div>
    </Html>
  )
}
