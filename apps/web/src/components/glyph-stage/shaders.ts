/**
 * One instanced quad per symbol. Positions are page coordinates in CSS px;
 * the shader subtracts the scroll, so a symbol at rest sits exactly on the
 * spot it was taken from or is going to, and moves with the page.
 *
 * In flight each symbol follows its own clock (its delay, then uSpan of the
 * shared progress). All of them share one line, from the middle of the face to
 * the middle of the grid: a symbol closes in on it, goes once round it in
 * depth, and opens out again onto its own spot, so together they read as one
 * turning stream. On the way it takes the accent colour, the mind's,
 * and shuffles through the code symbols.
 */
export const vertex = /* glsl */ `
  attribute vec2 aFrom;
  attribute vec2 aTo;
  attribute vec4 aData;  // glyph from, glyph to, seed, delay
  attribute vec2 aLook;  // opacity at the start, tone

  uniform vec2 uView;
  uniform vec2 uScroll;
  uniform float uMix;
  uniform float uSpan;
  uniform float uIn;
  uniform float uSize;
  uniform float uFocal;
  uniform float uSwing;
  uniform float uBow;
  uniform float uLand;
  uniform vec2 uStart;
  uniform vec2 uCore;
  uniform float uCols;
  uniform float uCount;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vHeat;
  varying float vTone;

  void main() {
    float seed = aData.z;
    float t = clamp((uMix - aData.w) / uSpan, 0.0, 1.0);
    float e = t * t * (3.0 - 2.0 * t);
    float arc = sin(3.14159265 * t);

    // The shared line, then where this one is about it: a full turn brings it out where it belongs.
    vec2 line = mix(uStart, uCore, e) + vec2(uBow * arc, 0.0);
    vec2 off = mix(aFrom - uStart, aTo - uCore, e) * (1.0 - 0.5 * arc);
    float turn = 6.2831853 * e;
    float ring = arc * uSwing * (0.35 + 0.65 * fract(seed * 7.31));
    float phase = seed * 6.2831853;
    vec2 p = line - uScroll;
    p.x += off.x * cos(turn) + ring * cos(turn + phase);
    p.y += off.y + ring * 0.3 * sin(turn + phase);
    float z = off.x * sin(turn) + ring * sin(turn + phase) + arc * 90.0;

    float s = uFocal / (uFocal - min(z, uFocal * 0.6));
    vec2 c = uView * 0.5;
    p = c + (p - c) * s;

    vec2 corner = vec2(position.x, -position.y) * uSize * s * mix(1.0, uLand, smoothstep(0.55, 1.0, t));
    vec2 q = p + corner;
    gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, 0.0, 1.0);

    float g = t < 0.5 ? aData.x : aData.y;
    if (t > 0.1 && t < 0.86) g = mod(aData.x + floor(t * 9.0 + seed * 7.0), uCount);
    float col = mod(g, uCols);
    float row = floor(g / uCols);
    vUv = vec2((col + uv.x) / uCols, 1.0 - (row + 1.0 - uv.y) / uCols);

    float seen = max(aLook.x, 0.85 * arc);
    // Those behind the line are fainter, which is what gives the stream its depth.
    float back = 1.0 - 0.6 * arc * smoothstep(40.0, -160.0, z);
    vAlpha = uIn * seen * back * (1.0 - smoothstep(0.88, 1.0, t));
    vHeat = smoothstep(0.12, 0.85, t);
    vTone = aLook.y;
  }
`

export const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uWarm;
  uniform vec3 uCool;
  uniform vec3 uRest;
  uniform vec3 uHeat;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vHeat;
  varying float vTone;

  void main() {
    float m = texture2D(uAtlas, vUv).a * vAlpha;
    if (m < 0.01) discard;
    vec3 base = vTone < 0.5 ? uWarm : vTone < 1.5 ? uCool : uRest;
    vec3 col = mix(base, uHeat, vHeat);
    gl_FragColor = vec4(col * m, m);
  }
`
