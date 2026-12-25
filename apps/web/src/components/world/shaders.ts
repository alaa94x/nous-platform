/**
 * How a thing comes to be here: it is written. A front crosses it in reading
 * direction; behind the front it is solid, and the symbols that make it land
 * on the front itself. What it was made from is read away by the same line.
 */
const COMMON = /* glsl */ `#version 300 es
  precision highp float;
  uniform mat4 uView;
  uniform vec3 uInk[6];   // body, deep, soft, highlight, window, mind
`
/** Where along the writing direction a place lies, 0 written first and 1 last. */
const ALONG = /* glsl */ `
  float along(vec3 p, float dir) { return clamp(0.5 + (p.x * dir * 0.82 - p.y * 0.36) / 2.5, 0.0, 1.0); }
`

/** The way, as places the visitor sees: `s` is how far ahead of them. */
const WAY = /* glsl */ `
  uniform vec3 uWay[40];
  vec3 wayAt(float s) {
    float k = clamp((s + 4.0) / 32.0 * 39.0, 0.0, 38.999);
    int i = int(k);
    return mix(uWay[i], uWay[i + 1], fract(k));
  }
  mat3 wayFrame(float s) {
    vec3 on = normalize(wayAt(s + 0.8) - wayAt(s - 0.8) + vec3(0.0, 0.0, -1e-4));
    vec3 right = normalize(cross(on, vec3(0.0, 1.0, 0.0)));
    return mat3(right, cross(right, on), on);
  }
`

export const solidVertex = COMMON + ALONG + /* glsl */ `
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNormal;
  layout(location=2) in vec2 aKind;   // material, tone
  uniform mat4 uModel;
  uniform float uDir;
  out vec3 vNormal;
  out vec3 vAt;
  out float vAlong;
  flat out vec2 vKind;
  out vec3 vLocal;
  out vec3 vIn;
  void main() {
    vec4 at = uModel * vec4(aPos, 1.0);
    vNormal = mat3(uModel) * aNormal;
    vAt = at.xyz;
    vLocal = aPos;
    vIn = (at.xyz - uModel[3].xyz) / length(uModel[1].xyz);
    vAlong = along(aPos, uDir);
    vKind = aKind;
    gl_Position = uView * at;
  }
`

export const solidFragment = COMMON + /* glsl */ `
  uniform vec2 uShow;     // the front: written up to x (behind it solid), read away up to y
  uniform vec3 uEye;
  uniform vec3 uEdge;
  uniform float uSide;
  uniform float uLight;   // 1 in the light theme
  uniform float uTime;
  uniform float uAwake;
  uniform float uAlpha;
  uniform float uDepth;   // how far off it is, 0 here and 1 out of sight
  in vec3 vNormal;
  in vec3 vAt;
  in float vAlong;
  flat in vec2 vKind;
  in vec3 vLocal;
  in vec3 vIn;   // from the object's middle, in its own size
  out vec4 color;
  float grain(vec3 p) { p = floor(p * 26.0); return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5453); }
  void main() {
    // The front is broken up into grains, as wide as a symbol.
    float g = (grain(vLocal) - 0.5) * 0.13;
    float behind = uShow.x - (vAlong + g);
    float ahead = (vAlong + g) - uShow.y;
    if (behind < 0.0 || ahead < 0.0) discard;

    int k = int(vKind.x + 0.5);
    vec3 ink = uInk[k];
    vec3 n = normalize(vNormal);
    vec3 v = normalize(uEye - vAt);
    // A lamp close by, so even a flat face falls off from one end to the other.
    vec3 lamp = vec3(-1.5 * uSide, 2.1, 2.3) - vIn;
    float away = length(lamp);
    vec3 key = lamp / away;
    vec3 h = normalize(key + v);
    float gloss = k == 1 ? 90.0 : k == 2 ? 18.0 : 46.0;
    float shine = k == 1 ? 0.6 : k == 2 ? 0.08 : k == 5 ? 0.14 : 0.30;
    float lit = max(dot(n, key), 0.0) * clamp(9.5 / (away * away), 0.0, 1.35);
    float sky = 0.5 + 0.5 * n.y;
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    // A long soft window over the object, seen in whatever is glossy.
    vec3 back = reflect(-v, n);
    float window = smoothstep(0.12, 0.42, back.y) * (1.0 - smoothstep(0.62, 0.95, back.y)) * smoothstep(-0.9, 0.1, -back.x * uSide);
    // Less light reaches what lies low and what faces away.
    float shade = mix(0.62, 1.0, smoothstep(-1.15, 0.55, vIn.y)) * mix(0.78, 1.0, smoothstep(-0.6, 0.5, vIn.z));
    float glow = 0.0;

    if (k == 5) {
      float stands = fract(vKind.y);
      float own = floor(vKind.y) / 200.0;
      ink = mix(ink * 0.20, ink * 1.06, smoothstep(0.05, 0.85, stands));
      // Thoughts: a wave crosses the mind, and a few cubes answer it.
      float wave = fract(uTime * 0.11);
      float near = 1.0 - smoothstep(0.0, 0.16, abs(vAlong - wave * 1.5 + 0.25));
      glow = step(0.80, own) * near * 0.85;
      glow = max(glow, step(1.0 - 0.26 * uAwake, own) * (0.55 + 0.25 * sin(uTime * 1.3 + own * 90.0)));
      glow *= stands;
    }
    if (k == 4) glow = 0.55;
    // The mark's colour keeps its own brightness, whatever the lamp does.
    if (k == 3) shade = max(shade, 0.9);

    vec3 fill = mix(vec3(0.17, 0.14, 0.32), vec3(0.42, 0.39, 0.60), sky);
    vec3 c = ink * shade * (mix(fill, fill + 0.34, uLight) + lit * mix(0.92, 0.62, uLight));
    c += window * mix(vec3(0.42, 0.38, 0.72), vec3(0.5), uLight) * (k == 1 ? 0.30 : k == 2 ? 0.05 : 0.17);
    c += shine * pow(max(dot(n, h), 0.0), gloss);
    // The violet of the page around it, and the hero's light from the far side.
    c += rim * mix(vec3(0.34, 0.28, 0.72), vec3(0.20, 0.14, 0.42), uLight) * 0.55;
    float far = max(dot(n, normalize(vec3(0.95 * uSide, 0.05, 0.28))), 0.0);
    c += far * far * uEdge * mix(0.24, 0.10, uLight);
    c = mix(c, uInk[3], clamp(glow, 0.0, 1.0) * (k == 4 ? 0.0 : 1.0));
    if (k == 4) c = mix(ink, vec3(1.0, 0.80, 0.52), 0.78);

    if (k == 3) c = mix(c, ink, 0.62);

    // The line that is writing it.
    float line = min(behind, ahead);
    c = mix(uEdge, c, smoothstep(0.0, 0.055, line));
    // Right at the visitor's eye it clears, so nothing slams into the screen.
    float seen = uAlpha * (1.0 - uDepth) * smoothstep(0.35, 1.9, uEye.z - vAt.z);
    color = vec4(c * seen, seen);
  }
`

export const symbolVertex = COMMON + ALONG + WAY + /* glsl */ `
  layout(location=0) in vec4 aFrom;   // place, material (or, from the hero: glyph, below)
  layout(location=1) in vec4 aTo;
  layout(location=2) in vec4 aSeed;   // three randoms, glyph
  layout(location=3) in vec3 aHero;   // glyph, opacity, size against the rest
  uniform mat4 uFrom;
  uniform mat4 uTo;
  uniform float uMix;
  uniform vec2 uRiver;    // the stretch of the way between what they leave and what they make
  uniform float uDir;
  uniform float uHero;    // 1 when they come off the hero's figure
  uniform float uPx;      // device px of one world unit at the picture's distance
  uniform float uFont;    // device px of a symbol in flight
  uniform float uTime;
  uniform vec4 uPointer;  // clip x, y, strength, aspect
  uniform float uFade;
  uniform vec3 uFly;
  uniform vec3 uHot;
  out vec4 vColor;
  flat out float vGlyph;
  void main() {
    float a = aSeed.x, b = aSeed.y, c = aSeed.z;
    float off = mix(along(aFrom.xyz, uDir), 0.1 + 0.8 * a, uHero);
    float on = along(aTo.xyz, uDir);
    // Off what stood here, down the way ahead of the visitor, and onto what is written next.
    float begin = off * 0.16;
    float t = clamp((uMix - begin) / (mix(0.22, 0.44, uHero) + on * mix(0.40, 0.46, uHero) - begin), 0.0, 1.0);
    float gone = step(0.5, t);
    float leave = clamp(t / 0.3, 0.0, 1.0);
    float come = clamp((t - 0.62) / 0.38, 0.0, 1.0);

    vec3 here = (uFrom * vec4(aFrom.xyz, 1.0)).xyz;
    vec3 there = (uTo * vec4(aTo.xyz, 1.0)).xyz;
    // The river: it winds about the way, each symbol on its own strand.
    float s = mix(uRiver.x, uRiver.y, t * t * (3.0 - 2.0 * t)) + (c - 0.5) * 5.0 * sin(3.14159265 * t);
    float turn = 6.2831853 * a + t * 3.6;
    mat3 frame = wayFrame(s);
    vec3 river = wayAt(s) + (frame[0] * cos(turn) + frame[1] * sin(turn)) * (0.22 + 1.15 * b * b);
    vec3 p = mix(here, river, leave * leave * (3.0 - 2.0 * leave));
    p = mix(p, there, come * come * (3.0 - 2.0 * come));
    float arc = sin(3.14159265 * t);

    // A few never land: they stay about the finished thing.
    float stay = step(0.985, c) * (1.0 - uHero * (1.0 - gone));
    float orbit = uTime * 0.16 + a * 6.2831853;
    vec3 home = mix(uFrom[3].xyz, uTo[3].xyz, gone);
    float reach = length(mix(uFrom[0].xyz, uTo[0].xyz, gone));
    p = mix(p, home + reach * vec3(cos(orbit) * (1.25 + 0.4 * b), (a - 0.5) * 2.1 + 0.08 * sin(uTime + a * 9.0), sin(orbit) * 1.1), stay);

    vec4 clip = uView * vec4(p, 1.0);
    // The pointer parts them, and they close behind it.
    vec2 away = (clip.xy / clip.w - uPointer.xy) * vec2(uPointer.w, 1.0);
    float push = exp(-dot(away, away) * 14.0) * uPointer.z * arc;
    clip.xy += normalize(away + 1e-4) / vec2(uPointer.w, 1.0) * push * 0.16 * clip.w;
    gl_Position = clip;

    float symbol = step(0.56, b);
    float glyphShare = max(symbol, uHero * (1.0 - gone));
    float size = mix(uPx * 0.02, uFont * (0.75 + 0.6 * c), glyphShare);
    size = mix(size, uFont * aHero.z, uHero * (1.0 - gone));
    gl_PointSize = clamp(size * 6.0 / clip.w, 1.0, mix(uPx * 0.028, 64.0, glyphShare));
    vGlyph = glyphShare > 0.5 ? (uHero > 0.5 && gone < 0.5 ? aHero.x : aSeed.w) : -1.0;

    // Standing, the solid shows and its symbols are gone.
    float shown = mix(smoothstep(0.0, 0.2, leave), 1.0 - smoothstep(0.86, 1.0, come), gone);
    float lifted = mix(shown, mix(mix(aHero.y, 1.0, smoothstep(0.0, 0.5, leave)), shown, gone), uHero);
    float near = smoothstep(1.2, 4.6, clip.w) * smoothstep(30.0, 18.0, clip.w);
    float alpha = max(lifted * mix(0.95, 0.7, symbol), stay * 0.5) * near;
    float heat = smoothstep(0.35, 0.95, come) * gone + step(0.9, a) * 0.8;
    vec3 ink = mix(uFly, uInk[int(aTo.w + 0.5)], smoothstep(0.55, 0.9, t) * (1.0 - glyphShare) * 0.6);
    vColor = vec4(mix(ink, uHot, clamp(heat, 0.0, 1.0)), alpha * uFade);
  }
`

/**
 * The way itself: symbols along the walls of a long passage, open in the
 * middle where the content stands, and rings of them to go through. Scrolling
 * moves the visitor down it; drawn again a little further back, they streak.
 */
export const dustVertex = COMMON + WAY + /* glsl */ `
  layout(location=2) in vec4 aSeed;
  uniform float uTravel;
  uniform float uTrail;   // which echo of the streak, 0 the symbol itself
  uniform float uSpeed;   // 0 standing, 1 at full scroll
  uniform float uRing;    // how many of them form the two rings
  uniform float uThread;  // how many run on ahead, towards the next thing
  uniform float uTime;
  uniform float uAspect;
  uniform float uPx;
  uniform float uFont;
  uniform float uFade;
  uniform vec4 uPointer;
  uniform vec3 uFly;
  uniform vec3 uHot;
  out vec4 vColor;
  flat out float vGlyph;
  void main() {
    float id = float(gl_VertexID);
    float ring = step(id, uRing - 0.5);
    float start = mix(aSeed.x, 0.18 + 0.5 * mod(id, 2.0), ring);
    float thread = step(uRing - 0.5, id) * step(id, uRing + uThread - 0.5);
    // What the visitor passes comes round again far ahead. Those behind the streak lie along the way too.
    float s = fract(start - uTravel) * 26.0 - 0.5 + uTrail * uSpeed * 0.42;
    s = mix(s, 8.0 + 19.0 * fract(aSeed.x + uTime * 0.022), thread);
    float angle = mix(aSeed.y * 6.2831853, id / uRing * 6.2831853 + uTime * 0.03 + s * 0.05, ring);
    float wide = mix(mix(1.0 + 3.2 * aSeed.z, 2.2, ring), 0.08 + 0.22 * aSeed.z, thread);
    mat3 frame = wayFrame(s);
    vec3 p = wayAt(s) + frame[0] * cos(angle) * wide * mix(mix(1.0, uAspect, 0.6), 1.0, thread) + frame[1] * sin(angle) * wide;
    p.xy += 0.08 * (1.0 - ring) * vec2(sin(uTime * 0.21 + aSeed.x * 40.0), cos(uTime * 0.17 + aSeed.y * 40.0));
    p.xy -= uPointer.xy * uPointer.z * 0.05 * max(0.0, 26.0 - s) / 6.0;
    vec4 clip = uView * vec4(p, 1.0);
    gl_Position = clip;
    float glyph = max(ring, step(0.5, fract(aSeed.y * 7.7)));
    gl_PointSize = clamp(mix(uPx * 0.026, uFont * 1.55, glyph) * 6.0 / clip.w * (1.0 - 0.1 * uTrail), 1.0, 52.0);
    float far = smoothstep(26.0, 12.0, clip.w);
    float near = smoothstep(0.5, 2.6, clip.w);
    vGlyph = glyph > 0.5 ? aSeed.w : -1.0;
    float glint = pow(max(0.0, sin(uTime * 0.35 + aSeed.z * 60.0)), 24.0);
    float ink = mix(0.30, 0.22, ring) + 0.4 * glint * (1.0 - ring) + uSpeed * 0.75;
    // Standing still, the middle clears for reading.
    ink *= mix(smoothstep(0.35, 1.0, length(clip.xy / clip.w)), 1.0, min(1.0, uSpeed * 2.0));
    // The thread to the next thing shows while the visitor stands, off in the distance.
    ink = mix(ink, 0.42 * (1.0 - uSpeed) * smoothstep(8.0, 11.0, s) * step(uTrail, 0.5), thread);
    vColor = vec4(mix(uFly, uHot, max(max(glint, step(0.88, aSeed.z)) * 0.9, thread * 0.8)), far * near * ink * uFade * pow(0.62, uTrail) * (uTrail > 0.5 ? uSpeed : 1.0));
  }
`

export const symbolFragment = COMMON + /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uCols;
  in vec4 vColor;
  flat in float vGlyph;
  out vec4 color;
  void main() {
    float a;
    if (vGlyph < 0.0) {
      a = 1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5));
    } else {
      vec2 cell = vec2(mod(vGlyph, uCols), floor(vGlyph / uCols));
      a = texture(uAtlas, (cell + gl_PointCoord) / uCols).a;
    }
    a *= vColor.a;
    if (a < 0.004) discard;
    color = vec4(vColor.rgb * a, a);
  }
`
