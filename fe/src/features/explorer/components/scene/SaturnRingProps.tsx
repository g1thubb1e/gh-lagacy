import { useMemo } from 'react'
import * as THREE from 'three'

interface SaturnRingsProps {
    planetScale: number
    commitsCount: number
}

// ─────────────────────────────────────────────────────────────────────────
// Procedural ring texture — modeled on Saturn's real ring divisions
// (C, B, Cassini Division, A with Encke/Keeler gaps, Roche, F).
// Returns a thin radial strip; we remap UVs so u = radial position.
// ─────────────────────────────────────────────────────────────────────────
function makeRingTexture(width = 4096): THREE.CanvasTexture {
    const cv = document.createElement('canvas')
    cv.width = width
    cv.height = 16
    const ctx = cv.getContext('2d')!
    const img = ctx.createImageData(width, 16)

    // Saturn ring radii (in Saturn radii). u=0 → rMin, u=1 → rMax.
    const rMin = 1.24 // inner edge of C ring
    const rMax = 2.34 // outer edge of F ring

    const hash = (n: number) => (Math.sin(n * 12.9898) * 43758.5453) % 1

    for (let i = 0; i < width; i++) {
        const u = i / (width - 1)
        const r = rMin + u * (rMax - rMin)

        let cr = 0, cg = 0, cb = 0, a = 0

        if (r < 1.53) {
            // C Ring — dusky, semi-transparent
            const t = (r - 1.24) / (1.53 - 1.24)
            cr = 132 + t * 10; cg = 102 + t * 8; cb = 78 + t * 6
            a = 0.35 + t * 0.15
        } else if (r < 1.95) {
            // B Ring — brightest, opaque cream
            const t = (r - 1.53) / (1.95 - 1.53)
            cr = 222 + Math.sin(t * 3) * 8
            cg = 196 + Math.sin(t * 3) * 6
            cb = 158 + Math.sin(t * 3) * 4
            a = 0.96
        } else if (r < 2.025) {
            // Cassini Division — mostly empty gap
            const t = (r - 1.95) / (2.025 - 1.95)
            const dip = Math.sin(t * Math.PI)
            cr = 110; cg = 85; cb = 65
            a = 0.18 * (1 - dip * 0.85)
        } else if (r < 2.27) {
            // A Ring — bright but dimmer than B
            cr = 198; cg = 170; cb = 132
            a = 0.86
            if (r > 2.211 && r < 2.218) a *= 0.18 // Encke gap
            if (r > 2.263 && r < 2.267) a *= 0.25 // Keeler gap
        } else if (r < 2.32) {
            // Roche Division — faint
            cr = 150; cg = 122; cb = 92
            a = 0.16
        } else {
            // F Ring — narrow & bright
            const t = (r - 2.32) / 0.02
            cr = 235; cg = 215; cb = 180
            a = Math.max(0, 0.85 - Math.abs(t - 0.5) * 2.2)
        }

        // High-frequency ringlet detail (overlapping sines + noise)
        const ringlets =
            0.5 +
            0.22 * Math.sin(u * 380 * Math.PI) +
            0.16 * Math.sin(u * 870 * Math.PI + 1.3) +
            0.10 * Math.sin(u * 1900 * Math.PI + 2.7) +
            0.08 * (hash(i * 1.7) - 0.5)

        const brightness = 0.78 + ringlets * 0.40
        const alphaWobble = 0.85 + ringlets * 0.30

        cr = Math.min(255, Math.max(0, cr * brightness))
        cg = Math.min(255, Math.max(0, cg * brightness))
        cb = Math.min(255, Math.max(0, cb * brightness))

        // Soft fade at outer edges
        let edgeFade = 1
        if (u < 0.02) edgeFade = u / 0.02
        if (u > 0.985) edgeFade = (1 - u) / 0.015
        const finalA = Math.max(0, Math.min(1, a * alphaWobble)) * edgeFade

        for (let y = 0; y < 16; y++) {
            const idx = (y * width + i) * 4
            img.data[idx] = cr
            img.data[idx + 1] = cg
            img.data[idx + 2] = cb
            img.data[idx + 3] = finalA * 255
        }
    }

    ctx.putImageData(img, 0, 0)
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.ClampToEdgeWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.anisotropy = 16
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    return tex
}

// Custom radial UVs — default RingGeometry UVs map to xy, which doesn't work
// for a radial-banded texture. Remap so u = (r - inner) / (outer - inner).
function makeRingGeometry(inner: number, outer: number): THREE.RingGeometry {
    const geo = new THREE.RingGeometry(inner, outer, 256, 8)
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const d = Math.sqrt(x * x + y * y)
        const u = (d - inner) / (outer - inner)
        const ang = Math.atan2(y, x)
        const v = (ang + Math.PI) / (2 * Math.PI)
        uv.setXY(i, u, v)
    }
    uv.needsUpdate = true
    return geo
}

import { RING_SHADER } from './shaders';

export function SaturnRing({ planetScale, commitsCount }: SaturnRingsProps) {
    const cappedCommits = Math.min(commitsCount, 40000)

    // Inner edge sits just outside the planet; outer width scales with commits.
    const inner = planetScale * 1.55
    const baseWidth = planetScale * 1.0
    const extraWidth = (cappedCommits / 40000) * planetScale * 0.6
    const outer = inner + baseWidth + extraWidth

    // Density → overall opacity (so commits stays meaningful even at fixed size)
    const opacity = 0.55 + (cappedCommits / 40000) * 0.45

    const texture = useMemo(() => makeRingTexture(4096), [])
    const geometry = useMemo(() => makeRingGeometry(inner, outer), [inner, outer])

    // Saturn's real axial tilt: 26.73°
    const tilt = THREE.MathUtils.degToRad(26.73)
    const sunPos = useMemo(() => new THREE.Vector3(-100, 30, 100).normalize(), []);

    const ringUniforms = useMemo(() => ({
        ...RING_SHADER.uniforms,
        ringMap: { value: texture },
        sunDir: { value: sunPos },
        planetRadius: { value: planetScale * 1.02 },
        opacity: { value: opacity }
    }), [texture, sunPos, planetScale, opacity]);

    return (
        <group rotation={[0.06, 0, tilt]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} geometry={geometry}>
                <shaderMaterial
                    uniforms={ringUniforms}
                    vertexShader={RING_SHADER.vertexShader}
                    fragmentShader={RING_SHADER.fragmentShader}
                    transparent
                    side={THREE.DoubleSide}
                    depthWrite={false}
                />
            </mesh>
        </group>
    )
}

