import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// Atmosphere / Haze Shaders
// ─────────────────────────────────────────────────────────────────────────────
export const ATMOSPHERE_SHADER = {
  uniforms: {
    sunDir: { value: new THREE.Vector3() },
    hazeColor: { value: new THREE.Color(0.6, 0.8, 1.0) }
  },
  vertexShader: `
    varying vec3 vN;
    varying vec3 vP;
    void main() {
      vN = normalize(normalMatrix * normal);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vP = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    varying vec3 vN;
    varying vec3 vP;
    uniform vec3 sunDir;
    uniform vec3 hazeColor;
    void main() {
      // Fresnel-like rim effect
      float rim = pow(1.0 - abs(dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 2.5);
      // Light falloff based on sun position
      float lit = clamp(dot(normalize(-vP), sunDir) * 0.5 + 0.7, 0.0, 1.0);
      gl_FragColor = vec4(hazeColor * rim * 0.8 * lit, rim * 0.4);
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
    opacity: { value: 1.0 },
    shadowStrength: { value: 1.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vLocalPos;
    void main() {
      vUv = uv;
      vLocalPos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    varying vec3 vLocalPos;
    uniform sampler2D ringMap;
    uniform vec3 sunDir;
    uniform vec3 planetCenter;
    uniform float planetRadius;
    uniform float opacity;
    uniform float shadowStrength;

    void main() {
      vec4 c = texture2D(ringMap, vUv);
      
      // Analytic shadow: distance of fragment from the sun-ray passing through planet center
      vec3 ro = vLocalPos;
      vec3 rd = normalize(sunDir); 
      
      vec3 oc = planetCenter - ro;
      float tProj = dot(oc, rd);
      
      // Closest point on the shadow-casting ray to the planet center
      vec3 closest = ro + rd * max(tProj, 0.0);
      float dist = length(closest - planetCenter);
      
      // Only cast shadow if the planet is actually between the ring fragment and the sun
      float inFront = step(0.0, tProj);
      float shadow = smoothstep(planetRadius * 1.02, planetRadius * 0.98, dist) * inFront;
      
      // Darken shaded areas
      c.rgb *= mix(1.0, 0.12, shadow * shadowStrength);
      
      gl_FragColor = vec4(c.rgb, c.a * opacity);
    }
  `
};
