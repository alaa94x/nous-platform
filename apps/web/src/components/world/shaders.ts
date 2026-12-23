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

export const symbolVertex = COMMON + ALONG + /* glsl */ `
  layout(location=0) in vec4 aFrom;   // place, material (or, from the hero: glyph, below)
  layout(location=1) in vec4 aTo;
  layout(location=2) in vec4 aSeed;   // three randoms, glyph
  layout(location=3) in vec3 aHero;   // glyph, opacity, size against the rest
  uniform mat4 uFrom;
  uniform mat4 uTo;
  uniform float uMix;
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
    // First half: off what stood here, out and past the visitor.
    float leave = clamp((uMix - off * 0.16) / 0.32, 0.0, 1.0);
    // Second half: from far ahead, round the way in, onto what is written next.
    float come = clamp((uMix - 0.26) / (0.18 + on * 0.46), 0.0, 1.0);
    float gone = step(1.0, leave) * step(0.26, uMix);
    float t = mix(leave * 0.5, 0.5 + come * 0.5, gone);

    vec3 here = (uFrom * vec4(aFrom.xyz, 1.0)).xyz;
    float k = leave * leave;
    vec2 ray = normalize(here.xy + vec2(a - 0.5, b - 0.5) * 1.6 + 1e-3);
    here.xy += ray * k * (0.7 + 2.0 * c) + vec2(-ray.y, ray.x) * k * 0.7 * (b - 0.3);
    here.z += k * (5.0 + 5.0 * b);

    vec3 there = (uTo * vec4(aTo.xyz, 1.0)).xyz;
    float e = come * come * (3.0 - 2.0 * come);
    float turn = 6.2831853 * a + (1.0 - e) * 2.4;
    vec3 ring = vec3(cos(turn) * 1.5, sin(turn), 0.0) * (1.5 + 1.9 * b) - vec3(0.0, 0.0, 3.0 + 11.0 * c);
    ring.xy += uTo[3].xy * 0.8;   // about the thing's own axis, clear of the copy
    there = mix(ring, there, e);
    vec3 p = mix(here, there, gone);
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
    gl_PointSize = clamp(size * 6.0 / clip.w, 1.0, 64.0);
    vGlyph = glyphShare > 0.5 ? (uHero > 0.5 && gone < 0.5 ? aHero.x : aSeed.w) : -1.0;

    // Standing, the solid shows and its symbols are gone.
    float shown = mix(smoothstep(0.0, 0.12, leave), smoothstep(0.0, 0.25, come) * (1.0 - smoothstep(0.86, 1.0, come)), gone);
    float lifted = mix(shown, mix(mix(aHero.y, 1.0, smoothstep(0.0, 0.5, leave)), shown, gone), uHero);
    float near = smoothstep(0.4, 1.8, clip.w) * smoothstep(21.0, 13.0, clip.w);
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
export const dustVertex = COMMON + /* glsl */ `
  layout(location=2) in vec4 aSeed;
  uniform float uTravel;
  uniform float uTrail;   // which echo of the streak, 0 the symbol itself
  uniform float uSpeed;   // 0 standing, 1 at full scroll
  uniform float uRing;    // how many of them form the two rings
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
    // What the visitor passes comes round again far ahead.
    float z = fract(start + uTravel) * 26.0 - 20.0 - uTrail * uSpeed * 0.34;
    float angle = mix(aSeed.y * 6.2831853, id / uRing * 6.2831853 + uTime * 0.03 + z * 0.05, ring);
    float wide = mix(1.0 + 3.2 * aSeed.z, 2.2, ring);
    vec3 p = vec3(cos(angle) * wide * mix(1.0, uAspect, 0.6), sin(angle) * wide, z);
    p.xy += 0.08 * (1.0 - ring) * vec2(sin(uTime * 0.21 + aSeed.x * 40.0), cos(uTime * 0.17 + aSeed.y * 40.0));
    p.xy -= uPointer.xy * uPointer.z * 0.05 * (z + 20.0) / 6.0;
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
    vColor = vec4(mix(uFly, uHot, max(glint, step(0.88, aSeed.z)) * 0.9), far * near * ink * uFade * pow(0.62, uTrail) * (uTrail > 0.5 ? uSpeed : 1.0));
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
