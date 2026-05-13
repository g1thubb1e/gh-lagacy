import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// Atmosphere / Haze Shaders
// ─────────────────────────────────────────────────────────────────────────────
export const ATMOSPHERE_SHADER = {
  uniforms: {
    sunDir: { value: new THREE.Vector3() },
    hazeColor: { value: new THREE.Color(0.6, 0.8, 1.0) }
  },
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewDir;

    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewDir = normalize(-mvPosition.xyz);
      
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewDir;
    uniform vec3 sunDir;
    uniform vec3 hazeColor;

    void main() {
      // Fresnel-like rim effect based on camera view direction
      float rim = pow(1.0 - abs(dot(normalize(vNormal), vViewDir)), 2.5);
      
      // Light falloff based on sun direction (normalized toward sun)
      // vWorldPos is world space, but for lighting we often want normalized direction from center
      vec3 posDir = normalize(vWorldPos); 
      float lit = clamp(dot(posDir, sunDir) * 0.5 + 0.5, 0.0, 1.0);
      
      // Combine rim and lighting for a soft atmospheric glow
      gl_FragColor = vec4(hazeColor * rim * 1.2 * lit, rim * 0.6 * lit);
    }
  `
};

// ─────────────────────────────────────────────────────────────────────────────
// Realistic Ring Shaders (with analytic shadow)
// ─────────────────────────────────────────────────────────────────────────────
export const RING_SHADER = {
  uniforms: {
    ringMap: { value: null },
    sunDir: { value: new THREE.Vector3() },
    planetCenter: { value: new THREE.Vector3(0, 0, 0) },
    planetRadius: { value: 1.0 },
    opacity: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorld;
    void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    varying vec3 vWorld;
    uniform sampler2D ringMap;
    uniform vec3 sunDir;        // normalized, world-space, toward sun
    uniform vec3 planetCenter;  // world-space
    uniform float planetRadius;
    uniform float opacity;

    void main() {
        vec4 c = texture2D(ringMap, vUv);

        // Distance from sun ray (origin = fragment, direction = sunDir) to planet center.
        vec3 oc = planetCenter - vWorld;
        float tProj = dot(oc, sunDir);
        
        // Closest point on the ray from fragment toward sun to the planet center
        vec3 closest = vWorld + sunDir * max(tProj, 0.0);
        float dist = length(closest - planetCenter);

        // Only shadow if the planet is in front of the fragment along the sun direction.
        float inFront = step(0.0, tProj);
        
        // Soft shadow edge (penumbra)
        float shadow = smoothstep(planetRadius * 1.04, planetRadius * 0.96, dist) * inFront;

        // Apply shadow: mix between full brightness and a dark factor
        // 0.12 is the "ambient" light level in the shadow
        c.rgb *= mix(1.0, 0.12, shadow);
        
        gl_FragColor = vec4(c.rgb, c.a * opacity);
    }
  `
};
