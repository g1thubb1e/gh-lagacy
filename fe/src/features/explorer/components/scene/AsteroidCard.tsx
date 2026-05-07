import { useState, type RefObject } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'

export function AsteroidCard({ title, onClick, visible = true, occlude }: { title: string, onClick: () => void, visible?: boolean, occlude?: RefObject<THREE.Object3D>[] | boolean }) {
  const [hovered, setHovered] = useState(false);

  return (
    <Html
      center
      distanceFactor={15}
      occlude={occlude !== undefined ? occlude : true}
      pointerEvents={visible ? "auto" : "none"}
      style={{
        transition: 'opacity 0.5s ease-out, transform 0.5s ease-out',
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
        transform: `scale(${visible ? 1 : 0.5})`,
      }}
    >
      <div
        onPointerDown={(e) => {
          if (!visible) return;
          e.stopPropagation();
          onClick();
        }}
        onPointerEnter={(e) => {
          if (!visible) return;
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm whitespace-nowrap transition-all duration-300 ease-out pointer-events-auto select-none backdrop-blur-md translate-y-[-40px] border
          ${hovered
            ? 'bg-linear-to-br from-[rgba(55,58,91,0.9)] to-[rgba(38,39,62,0.9)] border-white/40 text-white shadow-[0_0_20px_rgba(255,255,255,0.2)] scale-110'
            : 'bg-linear-to-br from-[rgba(35,38,71,0.5)] to-[rgba(18,19,42,0.5)] border-white/10 text-white/70 shadow-lg scale-100'
          }`}
      >
        <span className={`text-[#ff5555] text-xs transition-opacity duration-300 ${hovered ? 'opacity-100 animate-pulse' : 'opacity-60'}`}>
          ☄
        </span>
        <span className="font-sans font-medium tracking-wide">
          {title}
        </span>
      </div>
    </Html>
  )
}