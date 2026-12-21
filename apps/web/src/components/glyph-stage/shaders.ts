/**
 * One instanced quad per symbol. Positions are page coordinates in CSS px;
 * the shader subtracts the scroll, so a symbol at rest sits exactly on the
 * spot it was taken from or is going to, and moves with the page.
 *
 * In flight each symbol follows its own clock (its delay, then uSpan of the
 * shared progress): it eases from aFrom to aTo, swings out sideways, lifts
 * toward the viewer (a perspective scale about the viewport centre), warms
 * toward the accent colour and shuffles through the code symbols.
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
  uniform float uDepth;
  uniform float uSwing;
  uniform float uFromFixed; // 1: aFrom is on the screen, not the page
  uniform float uToFixed;   // 1: aTo is on the screen
  uniform float uCols;
  uniform float uCount;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vHeat;
  varying float vTone;

  float ease(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float seed = aData.z;
    float t = clamp((uMix - aData.w) / uSpan, 0.0, 1.0);
    float e = ease(t);
    float arc = sin(3.14159265 * t);

    vec2 p = mix(aFrom - uScroll * (1.0 - uFromFixed), aTo - uScroll * (1.0 - uToFixed), e);
    float a = seed * 6.2831853 + t * 2.6;
    p += vec2(cos(a), sin(a * 1.3)) * arc * uSwing * (0.4 + fract(seed * 7.31));

    float z = arc * uDepth * (0.45 + fract(seed * 3.17));
    float s = uFocal / (uFocal - z);
    vec2 c = uView * 0.5;
    p = c + (p - c) * s;

    vec2 corner = vec2(position.x, -position.y) * uSize * s * mix(1.0, 0.86, e);
    vec2 q = p + corner;
    gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, 0.0, 1.0);

    float g = t < 0.5 ? aData.x : aData.y;
    if (t > 0.1 && t < 0.86) g = mod(aData.x + floor(t * 9.0 + seed * 7.0), uCount);
    float col = mod(g, uCols);
    float row = floor(g / uCols);
    vUv = vec2((col + uv.x) / uCols, 1.0 - (row + 1.0 - uv.y) / uCols);

    float seen = max(aLook.x, 0.8 * arc);
    vAlpha = uIn * seen * (1.0 - smoothstep(0.8, 1.0, t));
    vHeat = arc;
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
    vec3 col = mix(base, uHeat, vHeat * 0.75);
    gl_FragColor = vec4(col * m, m);
  }
`
