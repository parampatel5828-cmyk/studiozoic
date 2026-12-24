export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.32 + position.x * 0.85) * 0.16;
    p.x += cos(uTime * 0.22 + position.z * 0.75) * 0.10;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * 13.0 * uPixelRatio * (1.0 / max(-mvPosition.z, 0.1));
    vAlpha = smoothstep(-10.0, -2.2, mvPosition.z) * 0.42;
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    float strength = smoothstep(0.5, 0.08, dist);
    if (strength < 0.01) discard;
    gl_FragColor = vec4(0.918, 0.910, 0.890, strength * vAlpha);
  }
`;
