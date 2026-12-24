export const LAB_LIQUID_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LAB_LIQUID_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uDistortion;
  uniform float uContrast;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect;
    vec2 ptr = (uPointer - 0.5) * aspect;

    float distToPointer = length(uv - ptr);
    float ripple = exp(-distToPointer * 3.4) * sin(distToPointer * 22.0 - uTime * 3.6) * 0.14 * uDistortion;

    vec2 q = vec2(
      fbm(uv * 2.4 + vec2(uTime * 0.14, -uTime * 0.08)),
      fbm(uv * 2.4 + vec2(-uTime * 0.1, uTime * 0.16) + 5.2)
    );

    vec2 r = vec2(
      fbm(uv * 3.1 + 3.2 * q + ripple + vec2(1.7, 9.2) + uTime * 0.12),
      fbm(uv * 3.1 + 3.2 * q - ripple + vec2(8.3, 2.8) - uTime * 0.11)
    );

    float f = fbm(uv * 2.8 + 2.6 * r);

    // Liquid mercury specular ridge bands
    float ridge = smoothstep(0.32, 0.78, f);
    float spec = pow(clamp(dot(normalize(vec3(r - q, 0.55)), normalize(vec3(ptr.x * 0.7, ptr.y * 0.7, 1.0))), 0.0, 1.0), 7.0);
    float caustic = smoothstep(0.58, 0.92, sin(f * 14.0 + uTime * 0.8) * 0.5 + 0.5) * 0.35;

    float lum = mix(0.02, 0.72, pow(ridge, uContrast)) + spec * 0.65 + caustic;
    lum *= smoothstep(1.15, 0.2, length(uv));

    // Strictly obsidian -> silver -> ivory monochrome
    vec3 obsidian = vec3(0.02, 0.02, 0.02);
    vec3 silver = vec3(0.655, 0.655, 0.655);
    vec3 ivory = vec3(0.918, 0.910, 0.890);

    vec3 col = mix(obsidian, silver, clamp(lum, 0.0, 1.0));
    col = mix(col, ivory, smoothstep(0.75, 1.25, lum));

    // Subtle analog grain
    float grain = (hash(vUv * uResolution + fract(uTime)) - 0.5) * 0.028;
    col += grain;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;
