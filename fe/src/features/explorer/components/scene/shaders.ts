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
      
      // Directional lighting: darker on the side facing away from the sun
      vec3 posDir = normalize(vWorldPos); 
      float dotSun = dot(posDir, sunDir);
      // Tightened lighting: strictly follow the sun direction with no ambient glow
      float lit = max(0.0, dotSun);
      
      gl_FragColor = vec4(hazeColor * rim * 1.2 * lit, rim * 0.7 * lit);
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
    varying vec3 vNormal;
    void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0)); // Ring normal is up in local space
        gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    varying vec3 vWorld;
    varying vec3 vNormal;
    uniform sampler2D ringMap;
    uniform vec3 sunDir;        // normalized, world-space, toward sun
    uniform vec3 planetCenter;  // world-space
    uniform float planetRadius;
    uniform float opacity;

    void main() {
        vec4 c = texture2D(ringMap, vUv);

        // 1. Analytic Planet Shadow
        vec3 oc = planetCenter - vWorld;
        float tProj = dot(oc, sunDir);
        vec3 closest = vWorld + sunDir * max(tProj, 0.0);
        float dist = length(closest - planetCenter);
        float inFront = step(0.0, tProj);
        float shadow = smoothstep(planetRadius * 1.04, planetRadius * 0.96, dist) * inFront;

        // 2. Directional Lighting for Rings
        // Strictly follow the sun angle with no ambient base
        float lit = max(0.0, abs(dot(vNormal, sunDir)));

        // Apply both lighting and shadow
        c.rgb *= lit;
        c.rgb *= mix(1.0, 0.15, shadow);
        
        gl_FragColor = vec4(c.rgb, c.a * opacity);
    }
  `
};
