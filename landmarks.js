import {buildBeijing} from './beijing.js'
import {buildRiverfront} from './shanghai-river.js'
import {appendCore,inCore} from './taipei-core.js'
// High-detail 3D cities for Shanghai (Region 2) & Taipei (Region 3):
// - Exquisite multi-part landmarks (Lujiazui trio, Oriental Pearl, Bund & Concession, Waibaidu Bridge,
//   Taipei 101, Nan Shan Plaza, The Sky Taipei, Taipei Dome, CKS Memorial Hall & Two Halls,
//   Grand Hotel Yuanshan, Presidential Office, Shin Kong, Taipei Main Station, Miramar Wheel, Bridges)
// - Dense multi-part urban architecture (Neoclassical Concession blocks, Art Deco setbacks, Shikumen,
//   chamfered curtain-wall towers)
// - Real-time O(1) spatial-hash aircraft OBB collision, ray-OBB weapon impacts, and 3-stage
//   progressive building destruction (blast scorching -> structural fire & smoke -> pancake collapse).
import {TAIPEI_URBAN} from './taipei-urban.js'
import {SHANGHAI_URBAN} from './shanghai-urban.js'
const {cos: C, sin: S, PI, hypot, abs, max, min, floor, atan2} = Math

const MAT_GLASS = 0.737   // Procedural glass curtain-wall skyscraper shader in gpu.js
const MAT_MASONRY = 0.437 // Procedural stone/brick/concrete window facade shader in gpu.js
const MAT_METAL = 0.86
const MAT_COPPER = 0.60
const MAT_ROOF = 0.35
const MAT_STONE = 0.38
const MAT_RUBBLE = 0.30
const MAT_CABLE = 0.82
const MAT_EMIT_GOLD = -2.0
const MAT_EMIT_CYAN = -1.9
const MAT_EMIT_WARM = -1.8
const MAT_EMIT_GREEN = -1.85
const MAT_EMIT_RED = -2.5

export function buildRegionCity(regionId, ground, core=null) {
  if (regionId !== 2 && regionId !== 3 && regionId !== 4) return null

  const out = []
  const buildings = []
  let curB = null

  const pushV = (x, y, z, nx, ny, nz, r, g, b, m) => {
    out.push(x, y, z, 0, 0, nx, ny, nz, r, g, b, m)
  }
  const rgb = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]
  const gAt = (x, z) => max(8.5, ground(x, z))
  const sink = 6.0

  function beginBldg(x, z, hw, hd, yaw, baseY, topY, hp = 140, destructible = true) {
    curB = {
      id: buildings.length,
      x, z,
      hw: max(4, hw),
      hd: max(4, hd),
      ca: C(yaw),
      sa: S(yaw),
      baseY,
      topY,
      curTopY: topY,
      hp,
      maxHp: hp,
      destructible,
      vStart: out.length,
      vEnd: out.length,
      state: 0, // 0=intact, 1=scorched, 2=burning, 3=collapsed/collapsing
      collapsing: false,
      collapseT: 0,
      tiltX: ((buildings.length * 37) % 11 - 5) * 0.028,
      tiltZ: ((buildings.length * 53) % 11 - 5) * 0.028,
      fire: null
    }
    return curB
  }

  function endBldg(offset=out.length) {
    if (!curB) return null
    curB.vEnd = offset
    const b = curB
    curB = null
    if (b.vEnd > b.vStart) buildings.push(b)
    return b
  }

  function tri(a, b, c, hex, mat = MAT_STONE, forceN = null) {
    let nx, ny, nz
    if (forceN) {
      ;[nx, ny, nz] = forceN
    } else {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      nx = uy * vz - uz * vy
      ny = uz * vx - ux * vz
      nz = ux * vy - uy * vx
      const len = hypot(nx, ny, nz) || 1
      nx /= len; ny /= len; nz /= len
    }
    const [r, g, bl] = rgb(hex)
    pushV(a[0], a[1], a[2], nx, ny, nz, r, g, bl, mat)
    pushV(b[0], b[1], b[2], nx, ny, nz, r, g, bl, mat)
    pushV(c[0], c[1], c[2], nx, ny, nz, r, g, bl, mat)
  }

  function quad(a, b, c, d, hex, mat = MAT_STONE) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const len = hypot(nx, ny, nz) || 1
    const n = [nx / len, ny / len, nz / len]
    tri(a, b, c, hex, mat, n)
    tri(a, c, d, hex, mat, n)
  }

  function rotBox(cx, baseY, cz, w, h, d, yaw, hex, mat = MAT_STONE, roofHex = null) {
    const hw = w * 0.5, hd = d * 0.5, ca = C(yaw), sa = S(yaw)
    const pt = (lx, ly, lz) => [cx + lx * ca - lz * sa, ly, cz + lx * sa + lz * ca]
    const y0 = baseY, y1 = baseY + h
    const p00 = pt(-hw, y0, -hd), p10 = pt(hw, y0, -hd), p11 = pt(hw, y0, hd), p01 = pt(-hw, y0, hd)
    const q00 = pt(-hw, y1, -hd), q10 = pt(hw, y1, -hd), q11 = pt(hw, y1, hd), q01 = pt(-hw, y1, hd)
    quad(p00, p10, q10, q00, hex, mat)
    quad(p10, p11, q11, q10, hex, mat)
    quad(p11, p01, q01, q11, hex, mat)
    quad(p01, p00, q00, q01, hex, mat)
    if (roofHex !== false) quad(q00, q10, q11, q01, roofHex ?? hex, roofHex != null ? MAT_ROOF : mat)
  }

  function box(cx, baseY, cz, w, h, d, hex, mat = MAT_STONE, roofHex = null) {
    rotBox(cx, baseY, cz, w, h, d, 0, hex, mat, roofHex)
  }

  // Tapered hipped/mansard roof or flared imperial Chinese eave block!
  function taperedBox(cx, y0, cz, w0, d0, w1, d1, h, yaw, hex, mat = MAT_ROOF, capHex = null) {
    const ca = C(yaw), sa = S(yaw), y1 = y0 + h
    const pt = (lx, ly, lz) => [cx + lx * ca - lz * sa, ly, cz + lx * sa + lz * ca]
    const b0 = pt(-w0 * 0.5, y0, -d0 * 0.5), b1 = pt(w0 * 0.5, y0, -d0 * 0.5)
    const b2 = pt(w0 * 0.5, y0, d0 * 0.5), b3 = pt(-w0 * 0.5, y0, d0 * 0.5)
    const t0 = pt(-w1 * 0.5, y1, -d1 * 0.5), t1 = pt(w1 * 0.5, y1, -d1 * 0.5)
    const t2 = pt(w1 * 0.5, y1, d1 * 0.5), t3 = pt(-w1 * 0.5, y1, d1 * 0.5)
    quad(b0, b1, t1, t0, hex, mat)
    quad(b1, b2, t2, t1, hex, mat)
    quad(b2, b3, t3, t2, hex, mat)
    quad(b3, b0, t0, t3, hex, mat)
    if (w1 > 0.25 && d1 > 0.25 && capHex !== false) {
      quad(t0, t1, t2, t3, capHex ?? hex, mat)
    }
  }

  // Traditional East Asian sweeping imperial double-curve hip-and-gable palace roof (庑殿/歇山顶)
  function palaceRoof(cx, y0, cz, w, d, h, yaw, tileHex, ridgeHex = null) {
    // Flared lower eave skirt + steeper upper ridge tier + ridge crest bar
    taperedBox(cx, y0, cz, w * 1.14, d * 1.14, w * 0.78, d * 0.78, h * 0.36, yaw, tileHex, MAT_ROOF, false)
    taperedBox(cx, y0 + h * 0.36, cz, w * 0.78, d * 0.78, w * 0.34, d * 0.14, h * 0.64, yaw, tileHex, MAT_ROOF, ridgeHex ?? tileHex)
    rotBox(cx, y0 + h - 0.6, cz, w * 0.38, 1.4, max(1.5, d * 0.08), yaw, ridgeHex ?? tileHex, MAT_METAL)
  }

  // Chamfered octagonal skyscraper tier (far sleeker than a plain box!)
  function chamferBox(cx, y0, cz, w, d, h, ch, yaw, hex, mat = MAT_GLASS, roofHex = null, scaleTop = 1.0) {
    const hw = w * 0.5, hd = d * 0.5, c = min(ch, hw * 0.45, hd * 0.45)
    const ca = C(yaw), sa = S(yaw)
    const ring = (sc, y) => [
      [-hw + c, -hd], [hw - c, -hd], [hw, -hd + c], [hw, hd - c],
      [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c]
    ].map(([lx, lz]) => [cx + (lx * sc) * ca - (lz * sc) * sa, y, cz + (lx * sc) * sa + (lz * sc) * ca])
    loftRings([ring(1, y0), ring(scaleTop, y0 + h)], hex, mat, roofHex !== false, roofHex)
  }

  function prism(cx, y0, cz, r0, r1, h, segs, hex, mat = MAT_GLASS, twist0 = 0, twist1 = 0, sx = 1, sz = 1, capTop = true, roofHex = null) {
    const y1 = y0 + h
    const ring0 = [], ring1 = []
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * PI * 2 + twist0
      const a1 = (i / segs) * PI * 2 + twist1
      ring0.push([cx + C(a0) * r0 * sx, y0, cz + S(a0) * r0 * sz])
      ring1.push([cx + C(a1) * r1 * sx, y1, cz + S(a1) * r1 * sz])
    }
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs
      quad(ring0[i], ring0[j], ring1[j], ring1[i], hex, mat)
    }
    if (capTop && r1 > 0.2) {
      const cTop = [cx, y1, cz]
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs
        tri(ring1[j], ring1[i], cTop, roofHex ?? hex, MAT_ROOF, [0, 1, 0])
      }
    }
  }

  function dome(cx, y0, cz, rx, rz, h, segs, rings, hex, mat = MAT_COPPER) {
    for (let r = 0; r < rings; r++) {
      const t0 = (r / rings) * PI * 0.5
      const t1 = ((r + 1) / rings) * PI * 0.5
      const py0 = y0 + S(t0) * h, py1 = y0 + S(t1) * h
      const c0 = C(t0), c1 = C(t1)
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * PI * 2, a1 = ((s + 1) / segs) * PI * 2
        const p00 = [cx + C(a0) * rx * c0, py0, cz + S(a0) * rz * c0]
        const p10 = [cx + C(a1) * rx * c0, py0, cz + S(a1) * rz * c0]
        const p11 = [cx + C(a1) * rx * c1, py1, cz + S(a1) * rz * c1]
        const p01 = [cx + C(a0) * rx * c1, py1, cz + S(a0) * rz * c1]
        if (r === rings - 1) tri(p00, p10, [cx, y0 + h, cz], hex, mat)
        else quad(p00, p10, p11, p01, hex, mat)
      }
    }
  }

  function loftRings(rings, hex, mat = MAT_GLASS, capTop = true, roofHex = null) {
    const segs = rings[0].length
    for (let k = 0; k < rings.length - 1; k++) {
      const r0 = rings[k], r1 = rings[k + 1]
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs
        quad(r0[i], r0[j], r1[j], r1[i], hex, mat)
      }
    }
    if (capTop) {
      const top = rings[rings.length - 1]
      let cx = 0, cy = 0, cz = 0
      for (const p of top) { cx += p[0]; cy += p[1]; cz += p[2] }
      cx /= segs; cy /= segs; cz /= segs
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs
        tri(top[j], top[i], [cx, cy, cz], roofHex ?? hex, MAT_ROOF, [0, 1, 0])
      }
    }
  }

  function sphere(cx, cy, cz, radius, segs, rings, hex, mat = MAT_METAL) {
    for (let r = 0; r < rings; r++) {
      const t0 = (r / rings) * PI - PI * 0.5
      const t1 = ((r + 1) / rings) * PI - PI * 0.5
      const y0 = cy + S(t0) * radius, y1 = cy + S(t1) * radius
      const rad0 = C(t0) * radius, rad1 = C(t1) * radius
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * PI * 2, a1 = ((s + 1) / segs) * PI * 2
        const p00 = [cx + C(a0) * rad0, y0, cz + S(a0) * rad0]
        const p10 = [cx + C(a1) * rad0, y0, cz + S(a1) * rad0]
        const p11 = [cx + C(a1) * rad1, y1, cz + S(a1) * rad1]
        const p01 = [cx + C(a0) * rad1, y1, cz + S(a0) * rad1]
        if (r === 0) tri(p00, p11, p01, hex, mat)
        else if (r === rings - 1) tri(p00, p10, p11, hex, mat)
        else quad(p00, p10, p11, p01, hex, mat)
      }
    }
  }

  function beam(p0, p1, halfW, hex, mat = MAT_CABLE) {
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2]
    let sx = -dz, sz = dx
    const sl = hypot(sx, sz)
    if (sl < 1e-3) { sx = 1; sz = 0 } else { sx /= sl; sz /= sl }
    const wx = sx * halfW, wz = sz * halfW
    quad([p0[0] - wx, p0[1], p0[2] - wz], [p0[0] + wx, p0[1], p0[2] + wz], [p1[0] + wx, p1[1], p1[2] + wz], [p1[0] - wx, p1[1], p1[2] - wz], hex, mat)
    quad([p0[0], p0[1] - halfW, p0[2]], [p0[0], p0[1] + halfW, p0[2]], [p1[0], p1[1] + halfW, p1[2]], [p1[0], p1[1] - halfW, p1[2]], hex, mat)
  }

  function beacon(x, y, z, r = 3.2, hex = 0xff281c) {
    box(x, y, z, r, r, r, hex, MAT_EMIT_RED)
  }

  // Multi-part architectural building templates (replaces crude single boxes!)
  function neoclassicalBldg(x, y0, z, w, h, d, yaw, stoneCol, roofCol, domeStyle = 0) {
    const podH = min(14, h * 0.28)
    const bodyH = h - podH
    // Rusticated stone base podium + projecting belt course
    rotBox(x, y0, z, w + 2.2, podH + sink, d + 2.2, yaw, stoneCol, MAT_STONE, 0x7c7366)
    // Recessed masonry window shaft
    rotBox(x, y0 + podH + sink, z, w, bodyH, d, yaw, stoneCol, MAT_MASONRY, false)
    // Projecting classical stone cornice ledge
    const top = y0 + sink + h
    rotBox(x, top - 2.2, z, w + 2.6, 2.4, d + 2.6, yaw, 0xd8ccb8, MAT_STONE, 0x7d7466)
    if (domeStyle === 1) {
      // Mansard slate/terracotta roof
      taperedBox(x, top + 0.2, z, w - 1.5, d - 1.5, w * 0.68, d * 0.68, min(9, h * 0.18), yaw, roofCol, MAT_ROOF)
    } else if (domeStyle === 2) {
      // Drum + verdigris copper dome cupola
      taperedBox(x, top + 0.2, z, w - 2, d - 2, w * 0.75, d * 0.75, 5.5, yaw, roofCol, MAT_ROOF)
      prism(x, top + 5.7, z, min(w, d) * 0.23, min(w, d) * 0.22, 6, 10, 0xd6cab4, MAT_STONE)
      dome(x, top + 11.7, z, min(w, d) * 0.22, min(w, d) * 0.22, min(w, d) * 0.20, 10, 4, 0x45806d, MAT_COPPER)
    } else {
      // Rooftop penthouse / classical pediment
      rotBox(x, top + 0.2, z, w * 0.56, min(7, h * 0.15), d * 0.56, yaw, stoneCol, MAT_MASONRY, roofCol)
    }
  }

  function artDecoTower(x, y0, z, w, h, d, yaw, col, trimCol, addSpire = false) {
    const h1 = h * 0.58, h2 = h * 0.26, h3 = h * 0.16
    rotBox(x, y0, z, w + 3, min(16, h * 0.16) + sink, d + 3, yaw, trimCol, MAT_STONE, 0x5c5852)
    chamferBox(x, y0 + sink, z, w, d, h1, 3.2, yaw, col, MAT_MASONRY, trimCol)
    chamferBox(x, y0 + sink + h1, z, w * 0.76, d * 0.76, h2, 2.6, yaw, col, MAT_MASONRY, trimCol)
    chamferBox(x, y0 + sink + h1 + h2, z, w * 0.52, d * 0.52, h3, 2.0, yaw, col, MAT_MASONRY, trimCol)
    if (addSpire) prism(x, y0 + sink + h, z, 2.2, 0.4, min(26, h * 0.22), 6, 0xe2e8ee, MAT_METAL)
  }

  function modernSkyscraper(x, y0, z, w, h, d, yaw, col, roofCol, style = 0) {
    // Retail/lobby podium
    const podH = min(20, h * 0.14)
    rotBox(x, y0, z, w + 7, podH + sink, d + 7, yaw, 0x7c8e9e, MAT_GLASS, roofCol)
    if (style === 0) {
      // Chamfered octagonal curtain-wall tower + mechanical crown + rooftop helipad/penthouse
      chamferBox(x, y0 + sink, z, w, d, h * 0.88, min(6.5, min(w, d) * 0.22), yaw, col, MAT_GLASS, roofCol, 0.94)
      chamferBox(x, y0 + sink + h * 0.88, z, w * 0.78, d * 0.78, h * 0.12, 4.0, yaw, col, MAT_GLASS, roofCol, 0.88)
      if (h > 135) rotBox(x, y0 + sink + h - 3.5, z, w * 0.72, 3.2, d * 0.72, yaw, 0xd8f0ff, MAT_EMIT_WARM)
    } else if (style === 1) {
      // Stepped twin-volume setback curtain-wall skyscraper
      rotBox(x, y0 + sink, z, w, h * 0.72, d, yaw, col, MAT_GLASS, roofCol)
      rotBox(x, y0 + sink + h * 0.15, z, w * 0.62, h * 0.85, d * 1.06, yaw, col, MAT_GLASS, roofCol)
      rotBox(x, y0 + sink + h, z, w * 0.36, min(14, h * 0.1), d * 0.42, yaw, 0x9ab0c2, MAT_METAL, roofCol)
    } else {
      // Diagonal-crown tapered glass prism
      chamferBox(x, y0 + sink, z, w, d, h, min(7, min(w, d) * 0.25), yaw, col, MAT_GLASS, roofCol, 0.80)
      taperedBox(x, y0 + sink + h, z, w * 0.72, d * 0.72, w * 0.22, d * 0.22, min(18, h * 0.12), yaw, 0xbcd4e6, MAT_METAL)
    }
    if (h > 145) beacon(x, y0 + sink + h + (style === 2 ? min(18, h * 0.12) : 2), z, 2.4)
  }

  function shikumenBlock(x, y0, z, w, h, d, yaw, brickCol, roofCol) {
    rotBox(x, y0, z, w, h + sink, d, yaw, brickCol, MAT_MASONRY, false)
    taperedBox(x, y0 + sink + h, z, w + 1.2, d + 1.2, w * 0.88, 1.2, min(6.5, h * 0.34), yaw, roofCol, MAT_ROOF)
  }

  const exclusions = []
  const reserve = (x, z, r) => exclusions.push([x, z, r])

  if(regionId===4)buildBeijing({beginBldg,endBldg,gAt,box,rotBox,prism,beam,dome,palaceRoof,taperedBox,loftRings,chamferBox,quad,tri,beacon,neoclassicalBldg,modernSkyscraper})
  let seed = regionId === 2 ? 20261226 : 20261010
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const pick = arr => arr[floor(rand() * arr.length)]

  // ===========================================================================
  // REGION 2: CHINA · SHANGHAI (Exact WGS-84 Satellite-Aligned 3D City)
  // ===========================================================================
  if (regionId === 2) {
    // 1. 上海中心大厦 Shanghai Tower (632 m) — 24-seg 18-tier helical twist + inner core + spiral notch
    {
      const x = 17036, z = 24499, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 118)
      beginBldg(x, z, 46, 46, 0, g, g + 636, 560)
      prism(x, y0, z, 62, 56, 38, 16, 0x8ea6ba, MAT_GLASS, 0, 0, 1, 1, true, 0x526475)
      // Inner structural cylindrical core
      prism(x, y0 + 28, z, 22, 15, 582, 12, 0x61849e, MAT_MASONRY, 0, 0, 1, 1, false)
      const segs = 24, levels = 18, rings = []
      for (let k = 0; k <= levels; k++) {
        const f = k / levels
        const h = y0 + 30 + f * 596
        const baseR = 46 * (1 - 0.43 * f)
        const twist = f * (120 * PI / 180)
        const ring = []
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * PI * 2
          const notch = i === 0 ? 0.84 : (i === 1 || i === segs - 1 ? 0.93 : 1.0)
          const rad = baseR * (1 + 0.135 * C(3 * a)) * notch
          const slant = f > 0.88 ? 18 * ((f - 0.88) / 0.12) * S(a + 0.45) : 0
          ring.push([x + C(a + twist) * rad, h + slant, z + S(a + twist) * rad])
        }
        rings.push(ring)
      }
      loftRings(rings, 0x89b7cf, MAT_GLASS, true, 0x455a6e)
      // Sky-lobby horizontal refuge bands + internal glowing atrium rings + vertical spiral V-notch spine
      for (const f of [0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.84]) {
        const rB = 46 * (1 - 0.43 * f) * 1.02
        const yB = y0 + 30 + f * 596
        prism(x, yB, z, rB, rB, f === 0.22 || f === 0.44 || f === 0.66 || f === 0.84 ? 3.4 : 1.8, 18, 0xc2dced, MAT_METAL, f * 2.1, f * 2.1, 1, 1, false)
        prism(x, yB - 1.2, z, rB * 0.96, rB * 0.96, 1.4, 18, 0xd8f3ff, MAT_EMIT_CYAN, f * 2.1, f * 2.1, 1, 1, false)
      }
      for (let k = 0; k < levels; k++) {
        const f0 = k / levels, f1 = (k + 1) / levels
        const r0 = 46 * (1 - 0.43 * f0) * 0.96, r1 = 46 * (1 - 0.43 * f1) * 0.96
        const t0 = f0 * (120 * PI / 180), t1 = f1 * (120 * PI / 180)
        beam([x + C(t0) * r0, y0 + 30 + f0 * 596, z + S(t0) * r0], [x + C(t1) * r1, y0 + 30 + f1 * 596, z + S(t1) * r1], 1.35, 0xd2e6f2, MAT_METAL)
      }
      prism(x, y0 + 608, z, 28, 25, 18, 16, 0xd8f3ff, MAT_EMIT_CYAN, 2.0, 2.1, 1, 1, false)
      beacon(x + 12, y0 + 642, z, 4.0); beacon(x - 12, y0 + 634, z, 4.0)
      endBldg()
    }

    // 2. 上海环球金融中心 SWFC (492 m) — 12-level lofted diagonal wing-chamfers + metallic ribs + skybridges
    {
      const x = 17205, z = 24392, g = gAt(x, z), y0 = g - sink
      const yaw = 0.28, ca = C(yaw), sa = S(yaw)
      const pt = (lx, ly, lz) => [x + lx * ca - lz * sa, y0 + ly, z + lx * sa + lz * ca]
      reserve(x, z, 112)
      beginBldg(x, z, 34, 34, yaw, g, g + 494, 500)
      rotBox(x, y0, z, 74, 28, 70, yaw, 0x7a9ab5, MAT_GLASS, 0x4b5e70)
      const bodyRings = []
      for (let k = 0; k <= 12; k++) {
        const f = k / 12, y = 20 + f * 392
        const cCut = f * 22.5
        const w = 32 - f * 2.5, d = 32 - f * 20.5
        bodyRings.push([
          pt(-w + cCut * 0.25, y, -d), pt(w - cCut * 0.25, y, -d),
          pt(w, y, -d * 0.35), pt(w, y, d * 0.35),
          pt(w - cCut * 0.25, y, d), pt(-w + cCut * 0.25, y, d),
          pt(-w, y, d * 0.35), pt(-w, y, -d * 0.35)
        ])
      }
      loftRings(bodyRings, 0x6492b8, MAT_GLASS, true, 0x44576a)
      // Diagonal metallic wing-edge ribs tracing SWFC's sculpted bevels
      for (const sgn of [-1, 1]) {
        beam(pt(sgn * 29, 20, -32), pt(sgn * 24, 412, -11.5), 1.4, 0xcadce8, MAT_METAL)
        beam(pt(sgn * 29, 20, 32), pt(sgn * 24, 412, 11.5), 1.4, 0xcadce8, MAT_METAL)
      }
      const dxCol = 21.5
      rotBox(x - dxCol * ca, y0 + 412, z - dxCol * sa, 13.5, 64, 21.5, yaw, 0x5c8ab0, MAT_GLASS, 0x485b6e)
      rotBox(x + dxCol * ca, y0 + 412, z + dxCol * sa, 13.5, 64, 21.5, yaw, 0x5c8ab0, MAT_GLASS, 0x485b6e)
      // 94F/97F suspended glass skybridge + 100F main skybridge & glowing cyan aperture frame
      rotBox(x, y0 + 436, z, 32, 5.4, 12, yaw, 0xa8d4ee, MAT_GLASS, 0xd4e6f2)
      rotBox(x, y0 + 474, z, 57, 18, 17, yaw, 0x8db2cf, MAT_GLASS, 0xc8d8e6)
      rotBox(x, y0 + 412.5, z, 30, 3.0, 22, yaw, 0x9deeff, MAT_EMIT_CYAN)
      rotBox(x, y0 + 471.5, z, 30, 3.0, 18, yaw, 0x9deeff, MAT_EMIT_CYAN)
      beacon(x + 25 * ca, y0 + 493, z + 25 * sa, 3.8); beacon(x - 25 * ca, y0 + 493, z - 25 * sa, 3.8)
      endBldg()
    }

    // 3. 金茂大厦 Jin Mao Tower (421 m) — 8-tier cruciform pagoda setbacks + stainless corner ribs + lattice crown
    {
      const x = 17050, z = 24317, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 102)
      beginBldg(x, z, 30, 30, 0, g, g + 422, 460)
      box(x, y0, z, 72, 26, 72, 0x8c9aa6, MAT_MASONRY, 0x586470)
      const tiers = [
        [20, 56, 50], [76, 52, 45], [128, 46, 40], [174, 41, 35.5],
        [215, 37, 31], [252, 33, 26.5], [285, 29, 22.5], [314, 26, 18.5],
      ]
      for (const [ty, th, tw] of tiers) {
        box(x, y0 + ty, z, tw, th, tw, 0x7b9ab2, MAT_GLASS, 0xc4d0d9)
        box(x, y0 + ty, z, tw * 1.10, th * 0.96, tw * 0.54, 0x98b2c4, MAT_GLASS, 0xc9d4dc)
        box(x, y0 + ty, z, tw * 0.54, th * 0.96, tw * 1.10, 0x98b2c4, MAT_GLASS, 0xc9d4dc)
        // Stainless corner mullions
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          box(x + sx * tw * 0.48, y0 + ty, z + sz * tw * 0.48, 3.2, th, 3.2, 0xd4dfe8, MAT_METAL)
        }
        box(x, y0 + ty + th - 2.4, z, tw * 1.12, 2.4, tw * 1.12, 0xd2dde6, MAT_METAL)
      }
      for (let c = 0; c < 4; c++) {
        const w = 16 - c * 2.8, cy = 340 + c * 11
        box(x, y0 + cy, z, w, 10.5, w, 0xc8d5df, MAT_METAL, 0xe4edf3)
      }
      box(x, y0 + 379, z, 11.5, 4.5, 11.5, 0xfff0b8, MAT_EMIT_GOLD)
      prism(x, y0 + 384, z, 5.2, 0.8, 38, 8, 0xeaf2f7, MAT_METAL)
      beacon(x, y0 + 422, z, 3.8)
      endBldg()
    }

    // 4. 东方明珠广播电视塔 Oriental Pearl Tower (468 m)
    {
      const x = 16455, z = 23795, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 118)
      beginBldg(x, z, 32, 32, 0, g, g + 468, 480)
      prism(x, y0, z, 58, 52, 16, 20, 0x9aa5ae, MAT_STONE, 0, 0, 1, 1, true, 0xc2ccd4)
      prism(x, y0 + 16, z, 42, 38, 12, 20, 0xb2bcc4, MAT_GLASS, 0, 0, 1, 1, true, 0xd0d8df)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.35, b = ((i + 1) / 3) * PI * 2 + 0.35
        beam([x + C(a) * 42, y0 + 10, z + S(a) * 42], [x + C(a) * 14, y0 + 98, z + S(a) * 14], 4.5, 0xd8dee4, MAT_STONE)
        prism(x + C(a) * 14.5, y0 + 22, z + S(a) * 14.5, 4.6, 4.2, 242, 12, 0xd6dde4, MAT_STONE)
        // Cross-bracing rings between the 3 vertical columns
        for (const ry of [140, 172, 204, 234]) {
          beam([x + C(a) * 14.5, y0 + ry, z + S(a) * 14.5], [x + C(b) * 14.5, y0 + ry, z + S(b) * 14.5], 2.1, 0xcfd7de, MAT_STONE)
        }
        for (const my of [140, 164, 188, 212, 234]) {
          sphere(x + C(a) * 14.5, y0 + my, z + S(a) * 14.5, 5.8, 12, 6, 0xd95287, MAT_METAL)
        }
      }
      prism(x, y0 + 22, z, 6.8, 5.8, 334, 12, 0xcbd2da, MAT_STONE)
      sphere(x, y0 + 98, z, 25.5, 22, 12, 0xd94b82, MAT_METAL)
      prism(x, y0 + 95.5, z, 27.0, 27.0, 5, 22, 0xffd56a, MAT_EMIT_GOLD, 0, 0, 1, 1, false)
      sphere(x, y0 + 263, z, 22.8, 22, 12, 0xd94b82, MAT_METAL)
      prism(x, y0 + 261, z, 24.2, 24.2, 4.4, 22, 0x8ef5ff, MAT_EMIT_CYAN, 0, 0, 1, 1, false)
      sphere(x, y0 + 350, z, 8.5, 14, 8, 0xe86499, MAT_METAL)
      prism(x, y0 + 358, z, 4.2, 2.4, 52, 8, 0xeef2f5, MAT_METAL)
      prism(x, y0 + 410, z, 2.4, 1.3, 30, 8, 0xdc3c34, MAT_METAL)
      prism(x, y0 + 440, z, 1.3, 0.7, 28, 8, 0xffffff, MAT_METAL)
      beacon(x, y0 + 468, z, 4.2)
      endBldg()
    }

    // 4b. 陆家嘴明珠环天桥 (Mingzhu Ring Elevated Pedestrian Skybridge)
    {
      const rx = 16593, rz = 23946, rg = gAt(rx, rz), ry = rg + 10.5
      reserve(rx, rz, 78)
      beginBldg(rx, rz, 74, 74, 0, rg, ry + 4, 180, false)
      const segs = 20, rad = 68
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * PI * 2, a1 = ((i + 1) / segs) * PI * 2
        const p0 = [rx + C(a0) * rad, ry, rz + S(a0) * rad], p1 = [rx + C(a1) * rad, ry, rz + S(a1) * rad]
        beam(p0, p1, 4.6, 0xc6d4de, MAT_METAL)
        if (i % 4 === 0) {
          prism(p0[0], rg - 4, p0[2], 2.2, 2.0, 14.5, 6, 0xa8b4be, MAT_STONE)
          beam(p0, [rx + C(a0) * (rad + 26), ry, rz + S(a0) * (rad + 26)], 3.2, 0xc6d4de, MAT_METAL)
        }
      }
      endBldg()
    }

    // 4c. 陆家嘴滨江地标: 震旦国际大楼 (Aurora Plaza), 花旗集团大厦 (Citigroup), 正大广场 (Super Brand Mall)
    {
      const ax = 16465, az = 24397, ag = gAt(ax, az), ay0 = ag - sink
      reserve(ax, az, 60)
      beginBldg(ax, az, 22, 20, 0.25, ag, ag + 188, 280)
      rotBox(ax, ay0, az, 44, 152 + sink, 36, 0.25, 0xc49f5c, MAT_GLASS, 0x8a6d38)
      // Famous warm-gold riverfront LED screen facing the Bund
      rotBox(ax - 18 * C(0.25), ay0 + sink + 42, az - 18 * S(0.25), 2.0, 62, 28, 0.25, 0xffd56a, MAT_EMIT_GOLD)
      taperedBox(ax, ay0 + sink + 152, az, 40, 32, 20, 18, 34, 0.25, 0xd8b468, MAT_METAL)
      beacon(ax, ay0 + sink + 188, az, 2.4)
      endBldg()

      const cx = 16542, cz = 24449, cg = gAt(cx, cz)
      reserve(cx, cz, 56)
      beginBldg(cx, cz, 22, 20, 0.25, cg, cg + 182, 270)
      modernSkyscraper(cx, cg - sink, cz, 40, 180, 36, 0.25, 0x7ea6c4, 0x526a7e, 0)
      endBldg()

      if(!core){
      const sx = 16413, sz = 24158, sg = gAt(sx, sz), sy0 = sg - sink
      reserve(sx, sz, 95)
      beginBldg(sx, sz, 62, 48, 0.3, sg, sg + 54, 260)
      rotBox(sx, sy0, sz, 118, 34 + sink, 88, 0.3, 0xa8b4be, MAT_GLASS, 0xc8d2da)
      dome(sx, sy0 + sink + 34, sz, 32, 26, 14, 14, 4, 0xb8dce8, MAT_GLASS)
      endBldg()
      }
    }

    // 5. Lujiazui & North Bund Core Skyscrapers (Exact WGS-84)
    for (const [x, z, h, y] of [[16706, 24111, 260, 0.4], [16613, 24168, 250, -0.35]]) {
      const g = gAt(x, z), y0 = g - sink
      reserve(x, z, 75)
      beginBldg(x, z, 26, 22, y, g, g + h, 320)
      rotBox(x, y0, z, 68, 28, 54, y, 0x8ea6bc, MAT_GLASS, 0x5c6e80)
      prism(x, y0 + 22, z, 29, 25, h - 22, 8, 0x8aa8c2, MAT_GLASS, y, y + 0.1, 1.25, 0.85, true, 0xb8cddb)
      prism(x, y0 + h - 9, z, 26, 21, 8, 8, 0xbcecff, MAT_EMIT_CYAN, y + 0.1, y + 0.1, 1.22, 0.82, false)
      beacon(x, y0 + h + 3, z, 2.6)
      endBldg()
    }
    for (const [x, z, w, h, d, col, style] of [
      [16812, 23950, 38, 226, 34, 0x6f94b0, 1], // BOC Tower
      [16835, 23856, 30, 265, 36, 0x6d92b0, 2], // Bocom N
      [16879, 23874, 30, 232, 34, 0x7da0bd, 2], // Bocom S
      [16308, 22756, 46, 320, 42, 0x7ca2be, 0], // Sinar Mas Magnolia Plaza 320m
      [17160, 22380, 36, 263, 32, 0x7999b3, 0], // North Bund Raffles W
      [17267, 22380, 36, 263, 32, 0x7999b3, 0], // North Bund Raffles E
    ]) {
      const g = gAt(x, z)
      reserve(x, z, 72)
      beginBldg(x, z, w * 0.5, d * 0.5, 0.15, g, g + h, 300)
      modernSkyscraper(x, g - sink, z, w, h, d, 0.15, col, 0x526270, style)
      endBldg()
    }

    // =========================================================================
    // 6. 外滩万国建筑博览群 + 外白渡桥 + 上海大厦 (Exact West Bank Curve!)
    // =========================================================================
    // West bank curve function: returns exact x of Bund Zhongshan E-1 Rd building line for any z
    const bundBankX = z => {
      if (z < 23500) return 15465
      if (z < 23950) return 15425
      if (z < 24300) return 15425 + ((z - 23950) / 350) * 65
      if (z < 24750) return 15490 + ((z - 24300) / 450) * 230
      return 15720 + ((z - 24750) / 550) * 340
    }

    // 上海大厦 Broadway Mansions (1934 iconic red-brick Art Deco stepped V-tower, 82m)
    {
      const x = 15534, z = 23311, g = gAt(x, z)
      reserve(x, z, 72)
      beginBldg(x, z, 36, 22, 0.1, g, g + 84, 210)
      artDecoTower(x, g - sink, z, 32, 82, 26, 0.08, 0x9c5644, 0xc2a88e, false)
      rotBox(x - 22, g - sink, z + 6, 26, 58, 20, -0.32, 0x9c5644, MAT_MASONRY, 0x6e4238)
      rotBox(x + 22, g - sink, z + 6, 26, 58, 20, 0.42, 0x9c5644, MAT_MASONRY, 0x6e4238)
      endBldg()
    }

    // 外白渡桥 Waibaidu Steel Camelback Truss Bridge across Suzhou Creek (1907 heritage landmark!)
    {
      const bx = 15557.5, z0 = 23367, z1 = 23473, deckY = 15.5
      reserve(bx, 23420, 62)
      beginBldg(bx, 23420, 13, 55, .27, 10, 31, 260)
      rotBox(bx, deckY - 1.8, 23420, 22, 2.2, 110, .27, 0x646c73, MAT_STONE, 0x484e54)
      // Twin-span steel Parker/camelback overhead trusses
      for (let span = 0; span < 2; span++) {
        const sa = z0 + span * 53, sb = sa + 53
        const segs = 6
        for (const side of [-9.8, 9.8]) {
          for (let i = 0; i < segs; i++) {
            const f0 = i / segs, f1 = (i + 1) / segs
            const zz0 = sa + 53 * f0, zz1 = sa + 53 * f1
            const h0 = deckY + 2 + 11.5 * S(f0 * PI), h1 = deckY + 2 + 11.5 * S(f1 * PI)
            beam([bx + side - .274*(zz0-23420), h0, zz0], [bx + side - .274*(zz1-23420), h1, zz1], 0.85, 0x8d97a0, MAT_METAL)
            beam([bx + side - .274*(zz0-23420), deckY, zz0], [bx + side - .274*(zz0-23420), h0, zz0], 0.65, 0x859099, MAT_METAL)
            beam([bx + side - .274*(zz0-23420), deckY, zz0], [bx + side - .274*(zz1-23420), h1, zz1], 0.52, 0x7b868f, MAT_METAL)
          }
          // Overhead lateral sway struts
          beam([bx - 9.8 - .274*(sa+26.5-23420), deckY + 12.2, (sa + sb) * 0.5], [bx + 9.8 - .274*(sa+26.5-23420), deckY + 12.2, (sa + sb) * 0.5], 0.7, 0x8d97a0, MAT_METAL)
        }
      }
      endBldg()
    }

    // 外滩人民英雄纪念塔 Bund Monument (60m 3-pillar concrete obelisk) & Huangpu River Promenade Wall
    {
      const x = 15640, z = 23527, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 48)
      beginBldg(x, z, 15, 15, 0, g, g + 60, 180)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2
        beam([x + C(a) * 11, y0, z + S(a) * 11], [x + C(a) * 2.2, y0 + 60, z + S(a) * 2.2], 3.2, 0xd8d0c4, MAT_STONE)
      }
      endBldg()
    }

    // 外滩中国银行大楼 Bank of China Bund (76m Art Deco stone tower + blue Chinese pyramidal roof)
    {
      const x = 15513, z = 23844, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 52)
      beginBldg(x, z, 24, 28, 0, g, g + 78, 220)
      neoclassicalBldg(x, y0, z, 44, 58, 52, 0, 0xcabca4, 0x6e6658, 0)
      box(x + 6, y0 + sink + 58, z, 26, 15, 28, 0xd4c7b0, MAT_MASONRY)
      palaceRoof(x + 6, y0 + sink + 73, z, 28, 30, 8.5, 0, 0x2c568c, 0x4570a8)
      endBldg()
    }

    // 和平饭店北楼 Peace Hotel North (77m Sassoon House w/ iconic green copper pyramid!)
    {
      const x = 15475, z = 23891, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 56)
      beginBldg(x, z, 27, 23, 0, g, g + 80, 230)
      neoclassicalBldg(x, y0, z, 52, 50, 44, 0, 0xc9ba9e, 0x7a705f, 0)
      box(x + 10, y0 + sink + 50, z, 24, 14, 24, 0xd5c7ad, MAT_MASONRY, 0x7d7362)
      prism(x + 10, y0 + sink + 64, z, 16.5, 1.0, 19, 4, 0x368c72, MAT_COPPER, PI / 4, PI / 4)
      endBldg()
    }

    // 和平饭店南楼 Peace Hotel South ( Palace Hotel — Renaissance red-brick & white-stone + twin Baroque white cupolas!)
    {
      const x = 15472, z = 23943, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 52)
      beginBldg(x, z, 25, 21, 0, g, g + 54, 190)
      neoclassicalBldg(x, y0, z, 48, 38, 40, 0, 0xa85546, 0x7a4238, 1)
      box(x, y0 + sink + 14, z, 49.2, 4.5, 41.2, 0xe2d8c8, MAT_STONE)
      box(x, y0 + sink + 28, z, 49.2, 4.0, 41.2, 0xe2d8c8, MAT_STONE)
      for (const dz of [-13, 13]) {
        prism(x + 16, y0 + sink + 38, z + dz, 5.2, 4.8, 7, 8, 0xeae3d5, MAT_STONE)
        dome(x + 16, y0 + sink + 45, z + dz, 5.0, 5.0, 6.0, 8, 4, 0xf2ece0, MAT_STONE)
      }
      endBldg()
    }

    // 江海关大楼 Customs House (79m Doric portico + stepped clock tower + 4 illuminated gold clock faces!)
    {
      const x = 15529, z = 24165, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 56)
      beginBldg(x, z, 26, 24, 0.05, g, g + 83, 240)
      neoclassicalBldg(x, y0, z, 50, 42, 46, 0.05, 0xcdc1ab, 0x7a7162, 0)
      // Front Doric stone columns facing Huangpu River
      for (let c = -2; c <= 2; c++) {
        prism(x + 25.5, y0 + sink, z + c * 6.5, 1.8, 1.6, 22, 8, 0xdfd5c2, MAT_STONE)
      }
      box(x + 10, y0 + sink + 42, z, 18, 30, 18, 0xd8cdb8, MAT_MASONRY, 0x7a7368)
      for (const [dx, dz, w, d] of [[10, -9.4, 7.4, 1.2], [10, 9.4, 7.4, 1.2], [0.6, 0, 1.2, 7.4], [19.4, 0, 1.2, 7.4]]) {
        box(x + dx, y0 + sink + 57, z + dz, w, 7.4, d, 0xffe490, MAT_EMIT_GOLD)
      }
      prism(x + 10, y0 + sink + 72, z, 11.5, 3.5, 11, 8, 0x527d6e, MAT_COPPER)
      endBldg()
    }

    // 原汇丰银行大楼 HSBC Building (Grand Neoclassical tripartite facade + ribbed verdigris Pantheon dome!)
    {
      const x = 15520, z = 24238, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 60)
      beginBldg(x, z, 28, 28, 0.08, g, g + 70, 240)
      neoclassicalBldg(x, y0, z, 54, 42, 54, 0.08, 0xd6cab4, 0x7e7566, 0)
      for (let c = -3; c <= 3; c++) {
        prism(x + 26.5, y0 + sink + 4, z + c * 4.4, 1.35, 1.2, 22, 8, 0xe8dfd0, MAT_STONE)
      }
      rotBox(x + 26, y0 + sink, z, 6, 26, 28, 0.08, 0xe4dac6, MAT_STONE, 0x8e8474)
      prism(x + 6, y0 + sink + 42, z, 15.8, 15.0, 10, 16, 0xdcd0ba, MAT_STONE)
      dome(x + 6, y0 + sink + 52, z, 15.2, 15.2, 13.8, 16, 6, 0x4b7868, MAT_COPPER)
      prism(x + 6, y0 + sink + 65, z, 2.8, 1.2, 5.2, 8, 0x5d8d7c, MAT_COPPER)
      endBldg()
    }

    // Shanghai International Convention Center, twin glazed globes.
    if(core)for(const [x,z,r] of [[16133,23898,20],[16208,23796,25]]){
      const y=gAt(x,z)+48
      beginBldg(x,z,r,r,0,y-1,y+r,180,false)
      dome(x,y-.7,z,r,r,r,24,10,0x72b2c6,MAT_GLASS)
      for(let i=0;i<12;i++){
        const a=i*PI/6
        const point=t=>[x+C(a)*r*C(t),y+r*S(t),z+S(a)*r*C(t)]
        for(let j=0;j<8;j++)beam(point(j*PI/16),point((j+1)*PI/16),.44,0xd7e2df,MAT_METAL)
      }
      endBldg()
    }
    if(core)buildRiverfront({beginBldg,endBldg,rotBox,prism,gAt,quad,beam})
    // 外滩滨江观景平台 (Continuous stone embankment promenade) & 外滩气象信号塔 (Gutzlaff Signal Tower)
    if(!core)for (let pz = 23480; pz <= 25000; pz += 190) {
      const px = bundBankX(pz) + 34
      rotBox(px, 2, pz, 18, 12, 198, -atan2(bundBankX(pz + 95) - bundBankX(pz - 95), 190), 0xc8c0b2, MAT_STONE, 0xaaa296)
    }
    {
      const gx = 15718, gz = 24488, gg = gAt(gx, gz), gy0 = gg - sink
      reserve(gx, gz, 26)
      beginBldg(gx, gz, 7, 7, 0, gg, gg + 52, 120)
      box(gx, gy0, gz, 11, 36 + sink, 11, 0xb85244, MAT_MASONRY, 0xe2dad0)
      box(gx, gy0 + sink + 14, gz, 12.2, 2.6, 12.2, 0xeae4d8, MAT_STONE)
      box(gx, gy0 + sink + 28, gz, 12.2, 2.6, 12.2, 0xeae4d8, MAT_STONE)
      prism(gx, gy0 + sink + 36, gz, 5.2, 1.0, 14, 6, 0xeef2f5, MAT_METAL)
      endBldg()
    }

    // Continuous 20 Historic Bund Waterfront Buildings lining the full west bank curve!
    const bundSlots = [
      [23515, 42, 46, 50, 0xcab89e, 1], [23575, 44, 50, 48, 0xbfa98e, 2],
      [23850, 46, 48, 52, 0xd2c4ac, 2], [23910, 44, 44, 48, 0xc4b59e, 1],
      [24145, 48, 52, 54, 0xbfa88b, 1], [24215, 48, 48, 52, 0xd6cab3, 2],
      [24285, 46, 46, 50, 0xc1ae95, 1], [24355, 48, 54, 52, 0xccb99f, 2], // Bund 18 / Three on the Bund
      [24425, 50, 50, 54, 0xd0c2ab, 1], [24495, 48, 48, 52, 0xbba88f, 2], // Waldorf Astoria Bund 2
      [24565, 46, 44, 48, 0xc8b89f, 1], [24635, 46, 52, 50, 0xd2c3aa, 2],
      [24705, 44, 42, 48, 0xc4b298, 1], [24775, 46, 48, 50, 0xcebda2, 0],
      [24845, 48, 54, 50, 0xbda98e, 1], [24920, 48, 50, 52, 0xd4c6ae, 2],
      [25000, 50, 58, 52, 0xc6b69d, 0],
    ]
    if(!core)for (const [bz, bw, bh, bd, col, dStyle] of bundSlots) {
      const bx = bundBankX(bz) - 5
      const yaw = atan2(bundBankX(bz + 40) - bundBankX(bz - 40), 80)
      const g = gAt(bx, bz)
      reserve(bx, bz, 44)
      beginBldg(bx, bz, bw * 0.5, bd * 0.5, -yaw, g, g + bh + 14, 175)
      neoclassicalBldg(bx, g - sink, bz, bw, bh, bd, -yaw, col, 0x6e4b3e, dStyle)
      endBldg()
    }
    // BFC Bund Finance Center Twin Towers (180m bronze-gold curtain-wall)
    for (const [bx, bz] of [[16379, 25382], [16283, 25358]]) {
      const g = gAt(bx, bz)
      reserve(bx, bz, 62)
      beginBldg(bx, bz, 20, 20, 0.25, g, g + 182, 260)
      modernSkyscraper(bx, g - sink, bz, 36, 180, 34, 0.25, 0x9e876a, 0x4c453c, 0)
      endBldg()
    }

    // =========================================================================
    // 7. 外滩租界区地标与密集街区 (Bund Concession District: International & French Concessions!)
    // =========================================================================
    // 圣三一红礼拜堂 Holy Trinity Red Cathedral (Gothic red-brick nave + spire in Concession heart!)
    {
      const x = 15181, z = 24185, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 48)
      beginBldg(x, z, 24, 18, 0.08, g, g + 58, 160)
      shikumenBlock(x, y0, z, 44, 22, 22, 0.08, 0xa33d32, 0x4a3834)
      shikumenBlock(x, y0, z, 18, 22, 36, 0.08, 0xa33d32, 0x4a3834)
      box(x - 14, y0, z, 12, 34 + sink, 12, 0x9c382e, MAT_MASONRY)
      prism(x - 14, y0 + sink + 34, z, 7.5, 0.6, 24, 6, 0x5c3e3a, MAT_ROOF)
      endBldg()
    }
    // 国际饭店 Park Hotel (1934 dark-brown brick Art Deco skyscraper, 84m — once tallest in Asia!)
    {
      const x = 13774, z = 24501, g = gAt(x, z)
      reserve(x, z, 54)
      beginBldg(x, z, 22, 19, 0.1, g, g + 92, 220)
      artDecoTower(x, g - sink, z, 40, 84, 34, 0.1, 0x5c3d34, 0x7d5a4e, true)
      endBldg()
    }
    // 人民广场 · 上海市政府 & 上海大剧院 (Curved white winged roof!)
    {
      const x = 13967, z = 24854, g = gAt(x, z)
      reserve(x, z, 65)
      // People's Square street grid runs NW–SE / NE–SW.
      const a=-.65
      beginBldg(x,z,89,45,a,g,g+50,220)
      rotBox(x,g-sink,z,176,13+sink,68,a,0xd6cebd,MAT_MASONRY)
      rotBox(x,g+13,z,109,29,56,a,0xc9bfb0,MAT_MASONRY)
      rotBox(x,g+42,z,54,8,41,a,0xe2dccf,MAT_STONE)
      for(const side of [-1,1]){
        const t=side*70
        rotBox(x+t*C(a),g+13,z+t*S(a),34,14,66,a,0xcecbbe,MAT_MASONRY)
      }
      endBldg()
      const gx=13804,gz=24960,gg=gAt(gx,gz)
      reserve(gx,gz,70)
      beginBldg(gx,gz,57,53,a,gg,gg+42,190)
      rotBox(gx,gg-sink,gz,94,6+sink,100,a,0xe4ddce,MAT_STONE)
      rotBox(gx,gg+6,gz,90,25,94,a,0x94b5c8,MAT_GLASS)
      // Concave steel canopy and glazed entrance.
      const arc=(u,v,h)=>[gx+C(a)*u-S(a)*v,gg+30+h+9*(u/56)**2,gz+S(a)*u+C(a)*v]
      for(let u=-56;u<56;u+=4){
        quad(arc(u,-52,3),arc(u,52,3),arc(u+4,52,3),arc(u+4,-52,3),0xf2f6fa,MAT_STONE)
        quad(arc(u,-52,0),arc(u+4,-52,0),arc(u+4,52,0),arc(u,52,0),0xc4ced5,MAT_METAL)
        for(const v of [-52,52])beam(arc(u,v,1.5),arc(u+4,v,1.5),3,0xebeff2,MAT_STONE)
      }
      for(const u of [-56,-39,-26,-13,0,13,26,39,56]){
        if(Math.abs(u)===56)beam(arc(u,-52,1.5),arc(u,52,1.5),3,0xe9eff3,MAT_STONE)
        else beam(arc(u,48,-28),arc(u,48,0),1.3,0xdce1df,MAT_METAL)
      }
      endBldg()
    }
    // 世茂国际广场 Shimao Intl Plaza (333m) & 明天广场 Tomorrow Square (285m)
    {
      const x = 14174, z = 24415, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 72)
      beginBldg(x, z, 24, 21, 0, g, g + 333, 360)
      chamferBox(x, y0, z, 44, 38, 248 + sink, 5, 0, 0x8eaac2, MAT_GLASS, 0xc8d8e4, 0.92)
      prism(x - 10, y0 + sink + 248, z, 3.2, 0.6, 85, 6, 0xf2f7fb, MAT_METAL)
      prism(x + 10, y0 + sink + 248, z, 3.2, 0.6, 85, 6, 0xf2f7fb, MAT_METAL)
      beacon(x - 10, y0 + sink + 333, z, 3.0); beacon(x + 10, y0 + sink + 333, z, 3.0)
      endBldg()

      const tx = 13582, tz = 24863, tg = gAt(tx, tz), ty0 = tg - sink
      reserve(tx, tz, 70)
      beginBldg(tx, tz, 22, 22, 0, tg, tg + 285, 330)
      box(tx, ty0, tz, 38, 152 + sink, 38, 0x7c9cb8, MAT_GLASS, 0x5c7185)
      rotBox(tx, ty0 + sink + 152, tz, 33, 92, 33, PI / 4, 0x94b6d0, MAT_GLASS, 0xd8e4ed)
      prism(tx, ty0 + sink + 244, tz, 16, 1, 41, 4, 0xe4eff6, MAT_METAL, PI / 4, PI / 4)
      beacon(tx, ty0 + sink + 285, tz, 2.8)
      endBldg()
    }
    // Plaza 66, Wheelock Square, Grand Gateway Twins (WGS-84 aligned)
    for (const [tx, tz, th, tw, col, st] of [
      [12056, 25064, 288, 38, 0x87a4bd, 0], [12125, 25018, 228, 34, 0x9ab3c7, 0],
      [11437, 25641, 270, 36, 0x728fa8, 2],
      [10397, 28760, 262, 35, 0x82a1ba, 2], [10477, 28800, 262, 35, 0x82a1ba, 2],
    ]) {
      const g = gAt(tx, tz)
      reserve(tx, tz, 65)
      beginBldg(tx, tz, tw * 0.5, tw * 0.5, 0.1, g, g + th, 310)
      modernSkyscraper(tx, g - sink, tz, tw, th, tw, 0.1, col, 0x586674, st)
      endBldg()
    }
    // 上海体育场 Shanghai Stadium
    {
      const x = 10913, z = 30053, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 165)
      beginBldg(x, z, 130, 130, 0, g, g + 60, 340)
      prism(x, y0, z, 132, 142, 42 + sink, 24, 0xd4dce3, MAT_MASONRY, 0, 0, 1, 1, false)
      prism(x, y0 + sink + 42, z, 148, 124, 18, 24, 0xf2f6f9, MAT_ROOF, 0, 0, 1, 1, false)
      endBldg()
    }

    // 8. 世博园区地标 (China Art Museum & Mercedes-Benz Arena, WGS-84 aligned)
    {
      const x = 15865, z = 29865, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 120)
      beginBldg(x, z, 65, 65, 0, g, g + 72, 300)
      for (const dx of [-34, 34]) for (const dz of [-34, 34]) box(x + dx, y0, z + dz, 18, 36 + sink, 18, 0xa8221e, MAT_STONE)
      for (let i = 0; i < 5; i++) {
        const w = 88 + i * 16, ty = y0 + sink + 30 + i * 8
        box(x, ty, z, w, 7.2, w, i % 2 ? 0xc82b24 : 0xa61e1a, 0.56, 0x8f1a16)
      }
      endBldg()

      const mx = 15741, mz = 29421, mg = gAt(mx, mz), my0 = mg - sink
      reserve(mx, mz, 110)
      beginBldg(mx, mz, 75, 75, 0, mg, mg + 48, 280)
      prism(mx, my0, mz, 62, 84, 22 + sink, 24, 0x8aa0b2, MAT_GLASS, 0, 0, 1, 1, false)
      dome(mx, my0 + sink + 22, mz, 86, 86, 25, 24, 5, 0xd8e1e8, MAT_METAL)
      endBldg()
    }

    // 9. 黄浦江三大标志性大桥 (Nanpu, Yangpu, Lupu — WGS-84 aligned across true river!)
    function cableStayedBridge(pW, pE, pylonH, deckH, deckW, aFrame = false) {
      const dx = pE[0] - pW[0], dz = pE[1] - pW[1], span = hypot(dx, dz)
      const dirX = dx / span, dirZ = dz / span
      const yaw = atan2(dirZ, dirX), ext = 240
      const midX = (pW[0] + pE[0]) * 0.5, midZ = (pW[1] + pE[1]) * 0.5
      beginBldg(midX, midZ, (span + ext * 2) * 0.5, deckW * 0.5, -yaw, deckH - 2, deckH + 8, 420, false)
      rotBox(midX, deckH, midZ, span + ext * 2, 5.5, deckW, -yaw, 0x76808a, MAT_STONE, 0x4b525a)
      endBldg()
      for (const [px, pz] of [pW, pE]) {
        reserve(px, pz, 85)
        beginBldg(px, pz, 18, 18, 0, 4, pylonH, 380)
        const nX = -dirZ * (deckW * 0.55), nZ = dirX * (deckW * 0.55)
        if (aFrame) {
          beam([px - nX, 2, pz - nZ], [px, pylonH, pz], 4.2, 0xc8a97e, MAT_STONE)
          beam([px + nX, 2, pz + nZ], [px, pylonH, pz], 4.2, 0xc8a97e, MAT_STONE)
          beam([px - nX * 0.7, deckH + 34, pz - nZ * 0.7], [px + nX * 0.7, deckH + 34, pz + nZ * 0.7], 3.2, 0xc8a97e, MAT_STONE)
        } else {
          beam([px - nX, 2, pz - nZ], [px - nX * 0.85, pylonH, pz - nZ * 0.85], 4.0, 0xd4dade, MAT_STONE)
          beam([px + nX, 2, pz + nZ], [px + nX * 0.85, pylonH, pz + nZ * 0.85], 4.0, 0xd4dade, MAT_STONE)
          beam([px - nX, pylonH * 0.72, pz - nZ], [px + nX, pylonH * 0.72, pz + nZ], 3.2, 0xd4dade, MAT_STONE)
          beam([px - nX * 0.9, pylonH * 0.92, pz - nZ * 0.9], [px + nX * 0.9, pylonH * 0.92, pz + nZ * 0.9], 3.0, 0xd4dade, MAT_STONE)
        }
        beacon(px, pylonH + 3, pz, 2.8)
        for (const sgn of [-1, 1]) {
          for (let k = 1; k <= 7; k++) {
            const anchorDist = k * (span * 0.068), topY = pylonH - (7 - k) * 9.5
            beam([px, topY, pz], [px + dirX * anchorDist * sgn, deckH + 4, pz + dirZ * anchorDist * sgn], 0.95, 0xdfe8f0, MAT_CABLE)
          }
        }
        endBldg()
      }
    }
    cableStayedBridge([16103, 27138], [16655, 27415], 150, 52, 26, false) // 南浦大桥
    cableStayedBridge([20159, 21703], [20673, 22169], 208, 54, 28, true)  // 杨浦大桥
    // 卢浦大桥 Lupu Bridge
    {
      const pW = [14035, 29190], pE = [14455, 29386]
      const dx = pE[0] - pW[0], dz = pE[1] - pW[1], span = hypot(dx, dz)
      const dirX = dx / span, dirZ = dz / span, yaw = atan2(dirZ, dirX)
      const midX = (pW[0] + pE[0]) * 0.5, midZ = (pW[1] + pE[1]) * 0.5
      beginBldg(midX, midZ, (span + 280) * 0.5, 16, -yaw, 44, 106, 380)
      rotBox(midX, 46, midZ, span + 320, 5.2, 26, -yaw, 0x707b85, MAT_STONE, 0x485058)
      const nX = -dirZ * 14, nZ = dirX * 14
      for (let i = 0; i < 12; i++) {
        const f0 = i / 12, f1 = (i + 1) / 12
        const h0 = 10 + 96 * 4 * f0 * (1 - f0), h1 = 10 + 96 * 4 * f1 * (1 - f1)
        const x0 = pW[0] + dx * f0, z0 = pW[1] + dz * f0, x1 = pW[0] + dx * f1, z1 = pW[1] + dz * f1
        for (const sgn of [-1, 1]) {
          beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x1 + nX * sgn, h1, z1 + nZ * sgn], 3.4, 0xd8e0e6, MAT_METAL)
          if (i > 0 && h0 > 48) beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x0 + nX * sgn, 49, z0 + nZ * sgn], 0.9, 0xd4dde5, MAT_CABLE)
        }
      }
      endBldg()
    }

    // 10. 浦东国际机场航站楼 & 迪士尼城堡
    {
      const px = 45943, pz = 34041, g = gAt(px, pz), y0 = g - sink, yaw = -16.6 * PI / 180
      const ca = C(yaw), sa = S(yaw)
      const put = (lx, lz, w, h, d, col) => {
        const wx = px + lx * ca - lz * sa, wz = pz + lx * sa + lz * ca
        beginBldg(wx, wz, w * 0.5, d * 0.5, yaw, g, g + h, 350)
        rotBox(wx, y0, wz, w, h + sink, d, yaw, col, MAT_GLASS, 0xdce4ea)
        endBldg()
      }
      put(-280, -340, 82, 34, 1180, 0x8ea6ba)
      put(160, -340, 86, 36, 1220, 0x8ea6ba)
      put(-60, -340, 380, 26, 220, 0x7c97ae)
      put(-280, 920, 62, 28, 720, 0x8da4b8)
      put(160, 920, 62, 28, 720, 0x8da4b8)
      put(-60, 920, 440, 26, 95, 0x8da4b8)
    }
    {
      const x = 31384, z = 34431, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 95)
      beginBldg(x, z, 26, 24, 0, g, g + 62, 240)
      neoclassicalBldg(x, y0, z, 46, 30, 42, 0, 0xe8dcc8, 0x3b6cb2, 0)
      prism(x, y0 + sink + 28, z, 11, 0.8, 34, 8, 0x3b6cb2, MAT_COPPER)
      for (const [dx, dz, r, h] of [[-19, -15, 6, 22], [19, -15, 6, 22], [-19, 15, 6, 20], [19, 15, 6, 20]]) {
        prism(x + dx, y0, z + dz, r, r, 24 + sink, 8, 0xe4d7c1, MAT_MASONRY)
        prism(x + dx, y0 + sink + 24, z + dz, r + 1.2, 0.5, h, 8, 0x4174bd, MAT_COPPER)
      }
      endBldg()
    }

    // 10b. 浦西与前滩核心地标: 上海博物馆 (青铜鼎), 上海展览中心, 静安寺金顶, K11, 来福士, 环球港双塔, 前滩中心
    {
      // Shanghai Museum (天圆地方青铜鼎形)
      const x = 14158, z = 25103, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 68)
      const a=-.65,mx=x-10,mz=z-14
      beginBldg(x,z,66,43,a,g,g+32,220)
      rotBox(x,y0,z,82,12+sink,85,a,0xcfc4b7,MAT_STONE)
      rotBox(x+16,y0,z+21,131,12+sink,33,a,0xc9bfac,MAT_MASONRY)
      prism(mx,g+12,mz,34,39,14,32,0xdcd3c6,MAT_STONE)
      prism(mx,g+26,mz,39,39,1,32,0x9b9487,MAT_METAL)
      dome(mx,g+27,mz,21,21,3,24,4,0x89aab8,MAT_GLASS)
      for(let i=0;i<4;i++){
        const t=a+i*PI/2
        rotBox(mx+C(t)*34,g+24,mz+S(t)*34,6,8,20,t,0xdcd3c6,MAT_STONE)
      }
      endBldg()

      // Shanghai Exhibition Center (上海展览中心 — Russian neoclassical colonnade + gilded spire & red star!)
      const ex = 11295, ez = 25108, eg = gAt(ex, ez), ey0 = eg - sink
      reserve(ex, ez, 96)
      beginBldg(ex, ez, 66, 48, 0.1, eg, eg + 112, 280)
      rotBox(ex, ey0, ez, 124, 24 + sink, 46, 0.1, 0xe8dfd0, MAT_MASONRY, 0xbca88c)
      rotBox(ex, ey0 + sink + 24, ez, 38, 22, 34, 0.1, 0xe8dfd0, MAT_STONE, 0xcab48e)
      prism(ex, ey0 + sink + 46, ez, 14, 9, 24, 8, 0xdca842, MAT_METAL)
      prism(ex, ey0 + sink + 70, ez, 6.2, 0.9, 38, 8, 0xf2c852, MAT_METAL)
      beacon(ex, ey0 + sink + 110, ez, 3.6, 0xff2818)
      endBldg()

      // Jing'an Temple (金顶静安寺 — elevated stone base + vermilion halls + dazzling golden roofs!)
      const jx = 10790, jz = 25397, jg = gAt(jx, jz), jy0 = jg - sink
      reserve(jx, jz, 62)
      beginBldg(jx, jz, 40, 40, 0.1, jg, jg + 54, 240)
      rotBox(jx, jy0, jz, 76, 8 + sink, 76, 0.1, 0xd8d0c2, MAT_STONE, 0xc2b8a8)
      rotBox(jx, jy0 + sink + 8, jz, 54, 20, 48, 0.1, 0x9e221a, MAT_MASONRY, false)
      palaceRoof(jx, jy0 + sink + 28, jz, 62, 54, 15, 0.1, 0xe8aa22, 0xffd048)
      prism(jx, jy0 + sink + 42, jz, 8.5, 2.2, 12, 8, 0xf2bd32, MAT_EMIT_GOLD)
      endBldg()

      // K11, Raffles City People's Square, Qiantan Center & Global Harbor Twin Towers
      for (const [tx, tz, w, h, d, col, st] of [
        [13961, 25627, 42, 242, 38, 0x6f98b8, 0], // K11
        [14284, 24599, 42, 222, 36, 0x7ba2bc, 1], // Raffles City People's Sq
        [13960, 33155, 44, 280, 40, 0x78a4c2, 0], // Qiantan Center
      ]) {
        const g = gAt(tx, tz); reserve(tx, tz, 65)
        beginBldg(tx, tz, w * 0.5, d * 0.5, 0.12, g, g + h, 310)
        modernSkyscraper(tx, g - sink, tz, w, h, d, 0.12, col, 0x4c5e6e, st)
        endBldg()
      }
      for (const [tx, tz] of [[8090, 24380], [8155, 24445]]) {
        const g = gAt(tx, tz); reserve(tx, tz, 55)
        beginBldg(tx, tz, 22, 22, 0, g, g + 248, 290)
        neoclassicalBldg(tx, g - sink, tz, 42, 228, 38, 0, 0xd8c8ae, 0x5c6872, 2)
        beacon(tx, g + 248, tz, 2.6)
        endBldg()
      }
    }

    // =========================================================================
    // 11. Structured Bund Concession Street Grid + Fact-Aligned Greater Shanghai
    //     (Satellite-derived SHANGHAI_URBAN + Real Parks + District Typologies!)
    // =========================================================================
    const pdX = 47677.8, pdZ = 34632.7, pdA = -16.6 * PI / 180
    const pdCA = C(pdA), pdSA = S(pdA)
    const shCombatPads = [[16400, 22650], [18250, 23850], [19100, 22450], [14200, 24800]]
    const shOccupied = (x, z, rad) => {
      if(core&&inCore(x,z,2))return true
      if (ground(x, z) < 7.8) return true
      // Preserve real major downtown parks!
      if (x > 16630 && x < 16960 && z > 23770 && z < 24060) return true // 陆家嘴中心绿地
      if (x > 13280 && x < 13680 && z > 24320 && z < 24620) return true // 人民公园
      if (x > 20150 && x < 21650 && z > 25700 && z < 26950) return true // 世纪公园
      const dx = x - pdX, dz = z - pdZ
      if (abs(dx * pdCA + dz * pdSA) < 720 && abs(-(dx * pdSA - dz * pdCA)) < 2050) return true
      for (const [cx, cz] of shCombatPads) if (hypot(x - cx, z - cz) < 165) return true
      for (const [ex, ez, er] of exclusions) if (hypot(x - ex, z - ez) < er + rad) return true
      return false
    }

    const stonePalette = [0xcfc2aa, 0xc4b59c, 0xd8ccb6, 0xbca98e, 0xc8baa4, 0xb8a38c]
    const brickPalette = [0xa45c4c, 0x965446, 0xb26e5c, 0x8e7f74, 0x9c8e82]
    const terraRoofs = [0x8c4a3c, 0x7a4236, 0x684840, 0x525c64]
    const glassPalette = [0x6f94b2, 0x7e9eb8, 0x5c7c96, 0x8aa8bf, 0x678399, 0x95aec2, 0x557792]
    const darkRoofs = [0x4c5660, 0x5b646e, 0x424a52, 0x666d74]
    const resPalette = [0xd4ccc0, 0xc8c0b4, 0xbcb5aa, 0xdcd4c6, 0xc6b6a4, 0xadb2b8]
    const indRoofCols = [0x4c7da8, 0x5a86ad, 0x8c9aa6, 0x74828e]

    // A) Structured Bund International Concession & French Concession Street Grid!
    for (let bz = 23450; bz <= 26900; bz += 92) {
      const eastLimit = bundBankX(min(25300, bz)) - 62
      for (let bx = 12650; bx <= eastLimit; bx += 88) {
        if (abs(bz - 23820 - (15400 - bx) * 0.24) < 26) continue
        if (abs(bz - 24650) < 28) continue
        const jx = bx + (rand() - 0.5) * 20
        const jz = bz + (rand() - 0.5) * 20
        const distBund = eastLimit - jx
        const isFrench = jz > 25150
        const w = 30 + rand() * 24, d = 28 + rand() * 22
        if (shOccupied(jx, jz, max(w, d) * 0.56)) continue
        const g = gAt(jx, jz), y0 = g - sink
        const yaw = 0.06 + (rand() - 0.5) * 0.12
        const rRoll = rand()
        if (distBund < 950 && !isFrench) {
          if (rRoll < 0.56) {
            const h = 28 + rand() * 32
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h + 8, 95 + h)
            neoclassicalBldg(jx, y0, jz, w, h, d, yaw, pick(stonePalette), pick(terraRoofs), rand() < 0.28 ? 2 : 1)
            endBldg()
          } else if (rRoll < 0.84) {
            const h = 46 + rand() * 52
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h, 120 + h)
            artDecoTower(jx, y0, jz, w, h, d, yaw, pick(rand() < 0.4 ? brickPalette : stonePalette), 0xb8aa96, rand() < 0.3)
            endBldg()
          } else {
            const h = 78 + rand() * 95
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h, 160 + h * 0.8)
            modernSkyscraper(jx, y0, jz, w, h, d, yaw, pick(glassPalette), pick(darkRoofs), floor(rand() * 3))
            endBldg()
          }
        } else if (isFrench) {
          if (rRoll < 0.62) {
            // Paired parallel Shikumen (石库门弄堂) pitched-roof courtyard lane rows!
            const h = 14 + rand() * 11
            beginBldg(jx, jz, w * 0.54, d * 0.48, yaw, g, g + h + 5, 80)
            shikumenBlock(jx, y0, jz - 9, w * 1.08, h, 13, yaw, pick(brickPalette), pick(terraRoofs))
            shikumenBlock(jx, y0, jz + 9, w * 1.08, h, 13, yaw, pick(brickPalette), pick(terraRoofs))
            endBldg()
          } else if (rRoll < 0.86) {
            const h = 26 + rand() * 28
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h + 7, 105)
            neoclassicalBldg(jx, y0, jz, w, h, d, yaw, pick(stonePalette), pick(terraRoofs), 1)
            endBldg()
          } else {
            const h = 75 + rand() * 115
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h, 165 + h * 0.7)
            modernSkyscraper(jx, y0, jz, w, h, d, yaw, pick(glassPalette), pick(darkRoofs), floor(rand() * 3))
            endBldg()
          }
        } else {
          if (rRoll < 0.42) {
            const h = 32 + rand() * 44
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h, 110 + h * 0.6)
            artDecoTower(jx, y0, jz, w, h, d, yaw, pick(stonePalette), 0x9e9589, false)
            endBldg()
          } else {
            const h = 68 + (rand() ** 1.35) * 145
            beginBldg(jx, jz, w * 0.5, d * 0.5, yaw, g, g + h, 150 + h * 0.8)
            modernSkyscraper(jx, y0, jz, w, h, d, yaw, pick(glassPalette), pick(darkRoofs), floor(rand() * 3))
            endBldg()
          }
        }
      }
    }

    // B) Light Lujiazui high-rise accent around the supertall core
    if(!core)for (let k = 0, tries = 0; k < 85 && tries < 600; tries++) {
      const x = 16150 + rand() * 2150, z = 23500 + rand() * 1950
      const w = 28 + rand() * 18, d = 26 + rand() * 18
      if (shOccupied(x, z, max(w, d) * 0.6)) continue
      const g = gAt(x, z), h = 88 + (rand() ** 1.25) * 135, yaw = (rand() - 0.5) * 0.25
      beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 8, 150 + h * 0.7)
      modernSkyscraper(x, g - sink, z, w, h, d, yaw, pick(glassPalette), pick(darkRoofs), floor(rand() * 3))
      endBldg()
      reserve(x, z, max(w, d) * 0.5)
      k++
    }

    // C) Satellite-Derived Greater Shanghai Fabric (SHANGHAI_URBAN) by Real District Typology!
    const inShCBD = (x, z) =>
      (x > 16050 && x < 18500 && z > 23400 && z < 25600) || // Lujiazui
      (x > 15800 && x < 18200 && z > 22000 && z < 23200) || // North Bund
      (x > 10200 && x < 12650 && z > 24600 && z < 25600) || // Nanjing W Rd / Jing'an
      (x > 10100 && x < 11400 && z > 28400 && z < 29600) || // Xujiahui
      (x > 13600 && x < 14600 && z > 32600 && z < 33800)    // Qiantan
    const isOuterPort = (x, z) => z < 19500 || x > 25500

    for (let i = 0; i < SHANGHAI_URBAN.length; i += 3) {
      const x = SHANGHAI_URBAN[i], z = SHANGHAI_URBAN[i + 1], cls = SHANGHAI_URBAN[i + 2]
      const cbd = inShCBD(x, z), port = isOuterPort(x, z)
      const w = port ? 52 + rand() * 38 : cbd ? 28 + rand() * 16 : 38 + rand() * 24
      const d = port ? 36 + rand() * 28 : cbd ? 26 + rand() * 14 : 18 + rand() * 14
      if (shOccupied(x, z, max(w, d) * 0.48)) continue
      const g = gAt(x, z), y0 = g - sink, yaw = (rand() - 0.5) * 0.1
      if (port && rand() < 0.56) {
        // Outer Waigaoqiao/Baoshan/Jinqiao industrial/port warehouses
        const h = 11 + rand() * 9
        beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 3, 90)
        rotBox(x, y0, z, w, h + sink, d, yaw, 0xbec6cc, MAT_METAL, false)
        taperedBox(x, y0 + sink + h, z, w + 1.2, d + 1.2, w, 1.4, 2.8, yaw, pick(indRoofCols), MAT_METAL)
        endBldg()
      } else if (cbd || (cls === 2 && rand() < 0.34)) {
        // Commercial skyscraper or modern 18-30F residential high-rise tower (高层住宅小区)
        const h = cbd ? 72 + (rand() ** 1.3) * 145 : 54 + rand() * 44
        const useGlass = cbd ? rand() < 0.78 : rand() < 0.38
        beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 6, 110 + h * 0.75)
        chamferBox(x, y0, z, w, d, h + sink, 3.2, yaw, useGlass ? pick(glassPalette) : pick(resPalette), useGlass ? MAT_GLASS : MAT_MASONRY, pick(darkRoofs), 0.96)
        rotBox(x, y0 + sink + h, z, w * 0.45, 5, d * 0.4, yaw, 0x8a929a, MAT_METAL, 0x4c5258)
        endBldg()
      } else {
        // Classic Shanghai 6-story south-facing pitched-roof 老公房 walk-up apartment slab!
        const fl = cls === 1 ? 5 + floor(rand() * 4) : 4 + floor(rand() * 3)
        const h = fl * 3.1
        beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 5, 72 + h)
        rotBox(x, y0, z, w, h + sink, d, yaw, pick(resPalette), MAT_MASONRY, false)
        taperedBox(x, y0 + sink + h, z, w + 1.0, d + 1.0, w * 0.92, 1.2, 4.2, yaw, rand() < 0.55 ? 0x8e4c3e : 0x566470, MAT_ROOF)
        endBldg()
      }
    }
  }

  // ===========================================================================
  // REGION 3: CHINA · TAIPEI (Exquisite Core Landmarks & Real Urban Fabric)
  // ===========================================================================
  if (regionId === 3) {
    // 1. 台北 101 Taipei 101 (508 m) — 16-vertex double-notched W-corner bamboo "dou" tiers,
    //    3D Ancient Coin (古钱外圆内方), curling Ruyi crests, observation deck & 3-stage spire!
    {
      const x = 31870, z = 31357, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 134)
      // Retail podium extends north from the tower along the axis of the block.
      beginBldg(x + 10, z - 85, 49, 51, 0, g, g + 42, 240)
      chamferBox(x + 10, y0, z - 85, 98, 102, 34 + sink, 10, 0, 0x8aaab2, MAT_GLASS, 0x5c7078)
      rotBox(x + 10, g + 34, z - 85, 48, 4, 88, 0, 0xc8dce2, MAT_METAL, 0x627a82)
      dome(x + 10, g + 37, z - 85, 22, 42, 8, 16, 4, 0xbee4ea, MAT_GLASS)
      endBldg()

      beginBldg(x, z, 34, 34, 0, g, g + 508, 560)
      // Authentic 16-vertex double-notched W-corner profile (Taipei 101 serrated corner brackets!)
      const douRing = (w, n, y) => {
        const s = w - n, d = w - n * 0.45
        return [
          [-s, -w], [s, -w], [s, -d], [d, -d], [d, -s], [w, -s],
          [w, s], [d, s], [d, d], [s, d], [s, w], [-s, w],
          [-s, d], [-d, d], [-d, s], [-w, s], [-w, -s], [-d, -s], [-d, -d], [-s, -d]
        ].map(([lx, lz]) => [x + lx, y0 + sink + y, z + lz])
      }
      // Monumental truncated pyramidal base (0..114m) with serrated corner fins
      loftRings([douRing(33.5, 4.2, -sink), douRing(27.0, 3.6, 62), douRing(23.0, 3.2, 114)], 0x4b8b83, MAT_GLASS, true, 0x3b6862)
      // Stone corner buttresses bracing base
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        taperedBox(x + sx * 24, y0, z + sz * 24, 9.5, 9.5, 5.5, 5.5, 112 + sink, PI / 4, 0x90a6a2, MAT_STONE)
      }
      // Multi-part 3D Ancient Coin emblem (古钱外圆内方) on all 4 faces at y=94m
      for (const [dx, dz, ry] of [[0, -24.4, 0], [0, 24.4, 0], [-24.4, 0, PI / 2], [24.4, 0, PI / 2]]) {
        rotBox(x + dx, y0 + sink + 86, z + dz, 14.5, 14.5, 2.2, ry, 0xc2d4d0, MAT_METAL)
        rotBox(x + dx, y0 + sink + 89.2, z + dz, 9.6, 8.2, 2.6, ry, 0x4c8c84, MAT_GLASS)
        rotBox(x + dx, y0 + sink + 91.2, z + dz, 4.4, 4.4, 3.1, ry, 0x2f544f, MAT_STONE)
      }
      // 8 Iconic Inverted-Trapezoid Flared Bamboo "Dou" (斗) Tiers (114m .. 446m)
      const jadeGlass = 0x4c9188, eaveMetal = 0xbdd5d1
      for (let m = 0; m < 8; m++) {
        const mb = 114 + m * 41.5, mt = mb + 39.2
        loftRings([douRing(19.0, 2.8, mb), douRing(23.8, 3.4, mt)], jadeGlass, MAT_GLASS, false)
        // Stepped metallic cornice eave + subtle jade architectural glow ring
        loftRings([douRing(24.0, 3.4, mt), douRing(24.8, 3.5, mt + 2.3)], eaveMetal, MAT_METAL, true, 0x416863)
        if (m === 7 || m % 2 === 1) {
          loftRings([douRing(24.1, 3.4, mt - 1.2), douRing(24.3, 3.4, mt + 0.1)], 0x9ef5d8, MAT_EMIT_GREEN, false)
        }
        // Curling Ruyi (如意) double-scroll crest on all 4 faces at every tier joint
        for (const [dx, dz, ry] of [[0, -24.2, 0], [0, 24.2, 0], [-24.2, 0, PI / 2], [24.2, 0, PI / 2]]) {
          rotBox(x + dx, y0 + sink + mt - 6.2, z + dz, 9.6, 5.8, 2.2, ry, 0xc8deda, MAT_METAL)
          rotBox(x + dx, y0 + sink + mt - 4.0, z + dz, 4.8, 7.2, 2.6, ry, 0xd8eae7, MAT_METAL)
        }
      }
      // Recessed 89F/91F Observation Deck + octagonal spire turret + 3-stage telescoping 508m pinnacle!
      chamferBox(x, y0 + sink + 446, z, 28, 28, 6, 4.0, 0, 0x406c66, MAT_GLASS, 0xbdd5d1, 0.92)
      chamferBox(x, y0 + sink + 452, z, 23, 23, 10, 3.4, 0, 0x5ea69d, MAT_GLASS, 0xc2d8d4, 0.84)
      chamferBox(x, y0 + sink + 462, z, 17, 17, 6.5, 2.6, 0, 0xa8ffe4, MAT_EMIT_GREEN, 0xcce2de)
      prism(x, y0 + sink + 468.5, z, 5.4, 3.4, 14, 8, 0xdceae8, MAT_METAL)
      prism(x, y0 + sink + 482.5, z, 3.2, 1.9, 13, 8, 0xe8f2f0, MAT_METAL)
      prism(x, y0 + sink + 495.5, z, 1.7, 0.6, 12.5, 8, 0xffffff, MAT_METAL)
      beacon(x, y0 + sink + 508, z, 4.2)
      endBldg()
    }

    // 2. 台北南山广场 Taipei Nan Shan Plaza (272 m) — Bi-fold praying-hands faceted prism + Breeze podium
    {
      const x = 32130, z = 31276, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 96)
      beginBldg(x, z, 28, 26, 0.35, g, g + 272, 340)
      // Breeze Nan Shan terraced retail podium + triangular entrance canopy
      rotBox(x + 30, y0, z + 12, 60, 30 + sink, 50, 0.2, 0x90aab8, MAT_GLASS, 0x5c717d)
      taperedBox(x + 32, y0 + sink + 30, z + 12, 52, 42, 42, 32, 10, 0.2, 0xb2cbd6, MAT_GLASS, 0x627c88)
      const nsRings = []
      for (let k = 0; k <= 8; k++) {
        const f = k / 8, y = y0 + sink + f * 252
        const s = 1 - f * 0.14
        const cut = f > 0.74 ? (f - 0.74) / 0.26 * 26 : 0
        nsRings.push([
          [x - 27 * s, y + cut, z - 12 * s], [x + 4 * s, y + cut * 0.85, z - 29 * s],
          [x + 29 * s, y, z - 8 * s], [x + 23 * s, y - cut * 0.35, z + 21 * s],
          [x - 6 * s, y, z + 27 * s], [x - 29 * s, y + cut * 0.45, z + 10 * s]
        ])
      }
      loftRings(nsRings, 0x7cb2ca, MAT_GLASS, true, 0xc2dceb)
      // Signature vertical central blade fin splitting the folded glass wings
      beam([x - 2, y0 + sink + 20, z + 24], [x - 2, y0 + sink + 266, z + 20], 2.2, 0xd8eef7, MAT_METAL)
      prism(x - 6, y0 + sink + 250, z - 4, 14, 3.5, 22, 6, 0xace0f2, MAT_GLASS)
      beacon(x - 6, y0 + sink + 272, z - 4, 3.0)
      endBldg()
    }

    // 3. 陶朱隐园 Agora Garden (93 m) — Iconic 90° Double-Helix DNA Twisting Tower!
    {
      const x = 32430, z = 30818, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 65)
      beginBldg(x, z, 28, 22, 0.15, g, g + 95, 220)
      // Central cylindrical elevator core
      prism(x, y0, z, 11, 11, 92 + sink, 14, 0x90a8ad, MAT_GLASS, 0, 0, 1, 1, true, 0x567a62)
      // 16 stepped 90-degree twisting double-wing residential floors w/ lush green terrace slabs!
      for (let f = 0; f < 16; f++) {
        const y = y0 + sink + 6 + f * 5.2
        const ang = 0.15 + (f / 15) * (PI * 0.5)
        rotBox(x, y, z, 54 - f * 0.5, 3.4, 16, ang, 0x7ea6a0, MAT_GLASS, 0x3f7d4e)
        rotBox(x, y - 0.6, z, 56 - f * 0.5, 1.1, 18, ang, 0x458554, MAT_ROOF)
      }
      // Twin mega-columns flanking the twist
      prism(x, y0 + sink + 89, z, 16, 13, 4.5, 14, 0x628c6c, MAT_METAL)
      endBldg()
    }

    // 4. 台北市政府 Taipei City Hall (Double-Ten 双十 courtyard) + W Taipei / Uni-President + Xinyi Supertalls
    {
      // Taipei City Hall (55m authentic 双十 shaped courtyard wings facing Taipei 101!)
      if(!core){
      const hx = 31765, hz = 30927, hg = gAt(hx, hz), hy0 = hg - sink
      reserve(hx, hz, 95)
      beginBldg(hx, hz, 54, 48, 0, hg, hg + 56, 260)
      for (const dz of [-24, 24]) box(hx, hy0, hz + dz, 96, 48 + sink, 18, 0xc8c0b4, MAT_MASONRY, 0x626c74)
      for (const dx of [-24, 24]) box(hx + dx, hy0, hz, 18, 48 + sink, 96, 0xc8c0b4, MAT_MASONRY, 0x626c74)
      box(hx, hy0 + sink + 48, hz, 34, 8, 34, 0xd8d2c6, MAT_STONE, 0x5c6670)
      endBldg()

      }
      // W Taipei / Uni-President Plaza (152m & 180m)
      const wx = 31940, wz = 30620, wg = gAt(wx, wz)
      reserve(wx, wz, 72)
      beginBldg(wx, wz, 24, 22, 0, wg, wg + 155, 250)
      modernSkyscraper(wx, wg - sink, wz, 46, 152, 42, 0, 0x80a6be, 0x526470, 1)
      endBldg()

      // The Sky Taipei (280m pleated bamboo-emerald tower + stepped sky crown)
      const x = 31995, z = 31071, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 82)
      beginBldg(x, z, 23, 23, 0.18, g, g + 280, 330)
      chamferBox(x, y0, z, 44, 38, 256 + sink, 7, 0.18, 0x5c968e, MAT_GLASS, 0x9ec4be, 0.88)
      taperedBox(x, y0 + sink + 256, z, 36, 30, 14, 24, 24, 0.18, 0x78b5ac, MAT_GLASS, 0xd4ece8)
      beacon(x, y0 + sink + 280, z, 3.0)
      endBldg()

      // Cathay Landmark (212m)
      const cx = 32073, cz = 30604, cg = gAt(cx, cz)
      reserve(cx, cz, 70)
      beginBldg(cx, cz, 24, 22, 0.05, cg, cg + 212, 280)
      modernSkyscraper(cx, cg - sink, cz, 46, 212, 40, 0.05, 0x6f97b5, 0x4c5e6e, 1)
      endBldg()

      // Farglory Financial Center (208m w/ golden obelisk lotus crown!)
      const fx = 31809, fz = 30715, fg = gAt(fx, fz), fy0 = fg - sink
      reserve(fx, fz, 70)
      beginBldg(fx, fz, 22, 22, 0, fg, fg + 208, 280)
      chamferBox(fx, fy0, fz, 42, 42, 168 + sink, 6, 0, 0x688ca6, MAT_GLASS, 0xc8a862, 0.90)
      taperedBox(fx, fy0 + sink + 168, fz, 32, 32, 16, 16, 20, 0, 0xd4af5a, MAT_METAL)
      prism(fx, fy0 + sink + 188, fz, 8, 1.0, 20, 8, 0xffe08a, MAT_EMIT_GOLD)
      beacon(fx, fy0 + sink + 208, fz, 2.6)
      endBldg()
    }

    // 5. 台北大巨蛋 Taipei Dome (ribbed titanium oval + adjacent office tower) & 国父纪念馆
    {
      const x = 31341, z = 30394, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 180)
      beginBldg(x, z, 128, 96, 0.15, g, g + 68, 360)
      prism(x, y0, z, 104, 114, 22 + sink, 32, 0x8aa0b0, MAT_GLASS, 0.15, 0.15, 1.24, 0.92, false)
      dome(x, y0 + sink + 20, z, 136, 99, 45, 32, 7, 0xd4dde5, MAT_METAL)
      // Structural skylight arch ribs across dome shell
      for (const a of [0.15, 0.94, 1.72, 2.50]) {
        const ca = C(a), sa = S(a)
        beam([x - ca * 118, y0 + sink + 28, z - sa * 86], [x, y0 + sink + 66, z], 1.8, 0x9aaab6, MAT_METAL)
        beam([x + ca * 118, y0 + sink + 28, z + sa * 86], [x, y0 + sink + 66, z], 1.8, 0x9aaab6, MAT_METAL)
      }
      endBldg()

      if(core){
        // Taipei Arena, separate from the larger dome to the southeast.
        const a=30389,b=29471,h=gAt(a,b)
        beginBldg(a,b,73,58,0,h,h+38,230)
        prism(a,h-sink,b,60,65,22+sink,36,0x72929a,MAT_GLASS,0,0,1.2,.93,false)
        dome(a,h+21,b,78,60,17,36,6,0xbecbd0,MAT_METAL)
        endBldg()
      }

      // Sun Yat-sen Memorial Hall (Sweeping golden imperial double-eave roof + perimeter columns!)
      const sx = 31415, sz = 30656, sg = gAt(sx, sz), sy0 = sg - sink
      reserve(sx, sz, 98)
      beginBldg(sx, sz, 46, 42, 0, sg, sg + 44, 220)
      box(sx, sy0, sz, 98, 8 + sink, 90, 0xdcd6c8, MAT_STONE, 0xc2baa8)
      box(sx, sy0 + sink + 8, sz, 66, 18, 60, 0xe8e0d2, MAT_MASONRY, false)
      for (let i = -3; i <= 3; i++) {
        prism(sx + i * 11.5, sy0 + sink + 8, sz - 36, 1.4, 1.3, 18, 6, 0xede6d8, MAT_STONE)
        prism(sx + i * 11.5, sy0 + sink + 8, sz + 36, 1.4, 1.3, 18, 6, 0xede6d8, MAT_STONE)
      }
      palaceRoof(sx, sy0 + sink + 26, sz, 88, 80, 16, 0, 0xd89624, 0xf2bc42)
      endBldg()
    }

    // 6. 中正纪念堂 + 两厅院 + 自由广场五间六柱牌楼 (Liberty Square Grand Ceremonial Complex!)
    {
      const x = 27535, z = 31247, g = gAt(x, z), y0 = g - sink
      const yaw = 0.493, ca = C(yaw), sa = S(yaw)
      const pt = (ox, oy, oz) => [x + ox * ca - oz * sa, oy, z + ox * sa + oz * ca]
      reserve(x, z, 150)

      // Paved white Liberty Square forecourt slab
      rotBox(27308, gAt(27308, 31125) - 4, 31125, 305, 4.6, 140, yaw, 0xe4e8ee, MAT_STONE, 0xe8ecf2)

      beginBldg(x, z, 46, 46, yaw, g, g + 76, 340)
      // Two-tier white marble ceremonial podium + 3-flight grand stairs w/ central imperial ramp
      rotBox(x, y0, z, 102, 10 + sink, 102, yaw, 0xeceff4, MAT_STONE, 0xd8dde4)
      rotBox(x, y0 + sink + 10, z, 86, 6, 86, yaw, 0xf2f5fa, MAT_STONE, 0xe2e6ed)
      for (const sz of [-20, 0, 20]) {
        const sp = pt(-56, y0, sz)
        rotBox(sp[0], sp[1], sp[2], 32, (sz === 0 ? 14 : 11) + sink, sz === 0 ? 16 : 12, yaw, 0xf4f7fc, MAT_STONE, 0xe6ebf2)
      }
      // Monumental white marble square hall + recessed dark bronze arched portals
      rotBox(x, y0 + sink + 16, z, 68, 30, 68, yaw, 0xf6f8fc, MAT_STONE, 0xe2e6ed)
      for (const [ox, oz, w, d] of [[-34.2, 0, 1.4, 18], [0, -34.2, 18, 1.4], [0, 34.2, 18, 1.4]]) {
        const dp = pt(ox, y0 + sink + 16, oz)
        rotBox(dp[0], dp[1], dp[2], w, 20, d, yaw, 0x2a3542, MAT_METAL)
      }
      // Sapphire-blue octagonal double-eave pyramidal glazed-tile roof + 8 WHITE MARBLE HIP RIDGES!
      prism(x, y0 + sink + 46, z, 48, 34, 9.5, 8, 0x1d4b96, MAT_ROOF, yaw + PI / 8, yaw + PI / 8, 1, 1, false)
      prism(x, y0 + sink + 55.5, z, 37, 2.0, 17, 8, 0x2156ab, MAT_ROOF, yaw + PI / 8, yaw + PI / 8)
      const apex = [x, y0 + sink + 73, z]
      for (let i = 0; i < 8; i++) {
        const a = yaw + PI / 8 + (i / 8) * PI * 2
        beam([x + C(a) * 37, y0 + sink + 55.5, z + S(a) * 37], apex, 0.72, 0xf2f5fa, MAT_STONE)
      }
      sphere(x, y0 + sink + 73.5, z, 2.6, 10, 6, 0xffd04a, MAT_EMIT_GOLD)
      endBldg()

      // National Theater (国家戏剧院) & National Concert Hall (国家音乐厅)
      // Vermilion 3D perimeter columns + emerald-blue architrave band + sweeping golden-orange double-eave roofs!
      for (const [hx, hz, doubleEave] of [[27174, 31177, true], [27278, 30984, false]]) {
        const hg = gAt(hx, hz), hy0 = hg - sink
        const hpt = (ox, oy, oz) => [hx + ox * ca - oz * sa, oy, hz + ox * sa + oz * ca]
        reserve(hx, hz, 88)
        beginBldg(hx, hz, 38, 30, yaw, hg, hg + 46, 240)
        rotBox(hx, hy0, hz, 80, 9 + sink, 66, yaw, 0xedeff2, MAT_STONE, 0xd6dbe0)
        rotBox(hx, hy0 + sink + 9, hz, 54, 18, 40, yaw, 0xa4221a, MAT_MASONRY, false)
        // Real 3D vermilion perimeter colonnade + emerald-blue painted Dougong architrave
        for (let ix = -3; ix <= 3; ix++) for (const iz of [-24, 24]) {
          const cp = hpt(ix * 9.8, hy0 + sink + 9, iz)
          prism(cp[0], cp[1], cp[2], 1.15, 1.05, 17, 6, 0xb8241c, MAT_STONE)
        }
        for (const ix of [-31, 31]) for (let iz = -1; iz <= 1; iz++) {
          const cp = hpt(ix, hy0 + sink + 9, iz * 11)
          prism(cp[0], cp[1], cp[2], 1.15, 1.05, 17, 6, 0xb8241c, MAT_STONE)
        }
        rotBox(hx, hy0 + sink + 25.2, hz, 68, 2.8, 54, yaw, 0x266e68, MAT_ROOF)
        if (doubleEave) {
          taperedBox(hx, hy0 + sink + 28, hz, 78, 64, 62, 48, 5.5, yaw, 0xdc841a, MAT_ROOF, false)
          palaceRoof(hx, hy0 + sink + 33.5, hz, 66, 52, 13, yaw, 0xe49222, 0xf8b238)
        } else {
          palaceRoof(hx, hy0 + sink + 28, hz, 74, 60, 17, yaw, 0xdc841a, 0xf5a832)
        }
        endBldg()
      }

      // Liberty Square 5-Arch White & Sapphire Paifang (自由广场五间六柱牌楼)
      const ax = 27125, az = 31026, ag = gAt(ax, az), ay0 = ag - sink
      reserve(ax, az, 56)
      beginBldg(ax, az, 9, 35, yaw, ag, ag + 34, 160)
      const pCA = C(yaw + PI / 2), pSA = S(yaw + PI / 2)
      for (const off of [-28, -16, -5, 5, 16, 28]) {
        const hP = abs(off) < 8 ? 24 : abs(off) < 18 ? 20 : 17
        rotBox(ax + pCA * off, ay0, az + pSA * off, 3.6, hP + sink, 3.6, yaw, 0xf4f7fc, MAT_STONE)
        rotBox(ax + pCA * off, ay0, az + pSA * off, 4.8, 3.0 + sink, 4.8, yaw, 0xd8dee6, MAT_STONE)
      }
      // Horizontal white lintel beams spanning all 5 arches
      rotBox(ax, ay0 + sink + 14.5, az, 4.2, 2.2, 58, yaw, 0xf2f5fa, MAT_STONE)
      rotBox(ax, ay0 + sink + 19.5, az, 4.4, 2.2, 14, yaw, 0xf2f5fa, MAT_STONE)
      palaceRoof(ax, ay0 + sink + 23.5, az, 9.5, 20, 6.8, yaw, 0x1d4e9c, 0x2c64bd)
      palaceRoof(ax + pCA * 16, ay0 + sink + 19.5, az + pSA * 16, 8.2, 14, 5.2, yaw, 0x1d4e9c)
      palaceRoof(ax - pCA * 16, ay0 + sink + 19.5, az - pSA * 16, 8.2, 14, 5.2, yaw, 0x1d4e9c)
      palaceRoof(ax + pCA * 27, ay0 + sink + 16.5, az + pSA * 27, 7.2, 11, 4.4, yaw, 0x1d4e9c)
      palaceRoof(ax - pCA * 27, ay0 + sink + 16.5, az - pSA * 27, 7.2, 11, 4.4, yaw, 0x1d4e9c)
      endBldg()
    }

    // 7. 圆山大饭店 Grand Hotel Taipei (87 m on Yuanshan + 3D colonnade + crimson front Paifang!)
    {
      const x = 27979, z = 26380, g = gAt(x, z), y0 = g - sink, yaw = 0.22
      const ca = C(yaw), sa = S(yaw)
      const pt = (ox, oy, oz) => [x + ox * ca - oz * sa, oy, z + ox * sa + oz * ca]
      reserve(x, z, 130)
      beginBldg(x, z, 58, 36, yaw, g, g + 89, 350)
      // Stepped stone hillside terrace + front approach stairs
      rotBox(x, y0, z, 128, 14 + sink, 78, yaw, 0xdcd6c8, MAT_STONE, 0xc2baa8)
      const stP = pt(0, y0, 48)
      rotBox(stP[0], stP[1], stP[2], 32, 9 + sink, 24, yaw, 0xe4dfd4, MAT_STONE, 0xd0c9ba)
      // Front crimson & gold ceremonial archway (圆山牌楼)
      const pf = pt(0, y0, 62)
      for (const ox of [-15, -5.5, 5.5, 15]) {
        const pp = pt(ox, y0, 62)
        rotBox(pp[0], pp[1], pp[2], 2.2, 15 + sink, 2.2, yaw, 0xb8221c, MAT_STONE)
      }
      palaceRoof(pf[0], y0 + sink + 14.5, pf[2], 36, 7.5, 6.2, yaw, 0xe29f22, 0xffc84a)
      // Recessed vermilion inner block + 3D perimeter colonnade + golden wraparound balconies
      rotBox(x, y0 + sink + 14, z, 96, 48, 46, yaw, 0xb0221a, MAT_MASONRY, false)
      for (let ix = -5; ix <= 5; ix++) for (const iz of [-26, 26]) {
        const cp = pt(ix * 9.5, y0 + sink + 14, iz)
        prism(cp[0], cp[1], cp[2], 1.15, 1.05, 46, 6, 0xc8281f, MAT_STONE)
      }
      for (const by of [23, 32, 41, 50, 58]) {
        rotBox(x, y0 + sink + by, z, 108, 2.2, 55, yaw, 0xe4aa34, MAT_METAL)
      }
      // Emerald-blue painted frieze + double-eave sweeping golden imperial roof + crest finials
      rotBox(x, y0 + sink + 59.2, z, 106, 2.4, 54, yaw, 0x246b64, MAT_ROOF)
      taperedBox(x, y0 + sink + 61, z, 120, 68, 96, 48, 7.2, yaw, 0xda981e, MAT_ROOF, false)
      palaceRoof(x, y0 + sink + 68.2, z, 100, 52, 20.5, yaw, 0xe5a524, 0xffca4e)
      endBldg()
    }

    // 8. 总统府 Presidential Office (True hollow "日"-shaped twin-courtyard Renaissance palace!)
    {
      const x = 26548, z = 30657, g = gAt(x, z), y0 = g - sink, yaw = 0.04
      const ca = C(yaw), sa = S(yaw)
      const pt = (ox, oy, oz) => [x + ox * ca - oz * sa, oy, z + ox * sa + oz * ca]
      reserve(x, z, 102)
      beginBldg(x, z, 44, 68, yaw, g, g + 66, 290)
      const redBrick = 0xa64234, whiteBand = 0xebe5da, slateRoof = 0x544a48
      // Outer N/S/E/W perimeter wings + central E-W crossbar wing leaving TWO open courtyards!
      for (const [ox, oz, w, d] of [
        [32, 0, 18, 130], [-32, 0, 18, 130], [0, -56, 82, 18], [0, 56, 82, 18], [0, 0, 64, 14]
      ]) {
        const wp = pt(ox, y0, oz)
        rotBox(wp[0], wp[1], wp[2], w, 25 + sink, d, yaw, redBrick, MAT_MASONRY, slateRoof)
        for (const wy of [8, 16, 23]) {
          rotBox(wp[0], wp[1] + sink + wy, wp[2], w + 1.2, 2.0, d + 1.2, yaw, whiteBand, MAT_STONE)
        }
      }
      // 4 Corner domed Renaissance pavilions
      for (const sx of [-32, 32]) for (const sz of [-56, 56]) {
        const pp = pt(sx, y0 + sink + 25, sz)
        rotBox(pp[0], pp[1], pp[2], 20, 6, 20, yaw, whiteBand, MAT_STONE, slateRoof)
        dome(pp[0], pp[1] + 6, pp[2], 8.5, 8.5, 6.2, 10, 4, 0x5c6a66, MAT_COPPER)
      }
      // East carriage portico + Iconic 64m central stepped tower w/ white pilasters & copper dome
      const ep = pt(43, y0, 0)
      rotBox(ep[0], ep[1], ep[2], 8, 16 + sink, 26, yaw, whiteBand, MAT_STONE, slateRoof)
      const tp = pt(30, y0 + sink + 25, 0)
      rotBox(tp[0], tp[1], tp[2], 18, 23, 18, yaw, redBrick, MAT_MASONRY, whiteBand)
      for (const wy of [8, 16, 22]) rotBox(tp[0], tp[1] + wy, tp[2], 19.4, 2.2, 19.4, yaw, whiteBand, MAT_STONE)
      prism(tp[0], tp[1] + 23, tp[2], 8.6, 7.8, 9.5, 8, whiteBand, MAT_STONE)
      dome(tp[0], tp[1] + 32.5, tp[2], 8.0, 8.0, 7.8, 12, 4, 0x566c62, MAT_COPPER)
      endBldg()
    }

    // 9. 台北车站商圈 (新光摩天大楼, 台北车站, 台北双星), 台北表演艺术中心 & 板桥百扬大楼
    {
      // Shin Kong Life Tower (244m rose-granite stepped skyscraper)
      const x = 26883, z = 29996, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 75)
      beginBldg(x, z, 25, 22, 0.05, g, g + 245, 320)
      box(x, y0, z, 64, 42 + sink, 52, 0xb5867e, MAT_MASONRY, 0x6e5450)
      chamferBox(x, y0 + sink + 42, z, 44, 38, 168, 4.5, 0.05, 0xb88880, MAT_MASONRY, 0x8e6862, 0.92)
      taperedBox(x, y0 + sink + 210, z, 36, 32, 12, 12, 34, 0.05, 0xc89990, MAT_METAL, 0xffe0a8)
      beacon(x, y0 + sink + 244, z, 2.8)
      endBldg()

      // Taipei Main Station (Ground arcade + recessed cream shaft + traditional hipped roof w/ skylight!)
      const mx = 27065, mz = 29802, mg = gAt(mx, mz), my0 = mg - sink
      reserve(mx, mz, 115)
      beginBldg(mx, mz, 76, 54, 0.05, mg, mg + 50, 280)
      rotBox(mx, my0, mz, 146, 9 + sink, 102, 0.05, 0x56524d, MAT_STONE, false)
      rotBox(mx, my0 + sink + 9, mz, 152, 23, 108, 0.05, 0xd8cfc2, MAT_MASONRY, false)
      taperedBox(mx, my0 + sink + 32, mz, 158, 114, 118, 72, 15, 0.05, 0x8e4c38, MAT_ROOF, 0x664036)
      rotBox(mx, my0 + sink + 46.5, mz, 62, 3.2, 24, 0.05, 0xe8eff5, MAT_GLASS, 0xdce6ee)
      endBldg()

      // Taipei Twin Towers (360m C1 & 280m D1 — shifted stacked glass cubes + glowing LED ribs!)
      if(!core)for (const [tx, tz, th] of [[26690, 29705, 360], [26775, 29718, 280]]) {
        const tg = gAt(tx, tz), ty0 = tg - sink
        reserve(tx, tz, 65)
        beginBldg(tx, tz, 24, 22, 0.08, tg, tg + th, 380)
        for (let k = 0; k < 4; k++) {
          const h0 = k * th * 0.25, sh = th * 0.25, sc = 1 - k * 0.07
          rotBox(tx + (k % 2 ? 2.5 : -2.5), ty0 + (k === 0 ? 0 : sink + h0), tz, 44 * sc, sh + (k === 0 ? sink : 0), 40 * sc, 0.08, 0x84aec9, MAT_GLASS, 0x526878)
          rotBox(tx + (k % 2 ? 2.5 : -2.5), ty0 + sink + h0 + sh - 1.5, tz, 44.6 * sc, 1.5, 40.6 * sc, 0.08, 0xbef2ff, MAT_EMIT_CYAN, false)
        }
        beacon(tx, ty0 + sink + th + 3, tz, 2.8)
        endBldg()
      }

      // Taipei Performing Arts Center (台北表演艺术中心 — iconic glass cube + giant silver sphere!)
      const ax = 27833, az = 25633, ag = gAt(ax, az), ay0 = ag - sink
      reserve(ax, az, 68)
      beginBldg(ax, az, 36, 36, 0.1, ag, ag + 68, 230)
      rotBox(ax, ay0, az, 54, 62 + sink, 54, 0.1, 0x8eaab8, MAT_GLASS, 0xbcc8d2)
      sphere(ax + 24, ay0 + sink + 34, az + 14, 25, 22, 12, 0xd8e0e6, MAT_METAL)
      rotBox(ax - 22, ay0 + sink + 20, az - 18, 32, 26, 28, -0.3, 0x728a98, MAT_GLASS, 0xc2ccd4)
      endBldg()

      // Banqiao Mega Tower (百扬大楼 220m bundled cylindrical lotus glass supertall!)
      const bx = 21903, bz = 33585, bg = gAt(bx, bz), by0 = bg - sink
      reserve(bx, bz, 68)
      beginBldg(bx, bz, 28, 28, 0, bg, bg + 220, 320)
      prism(bx, by0, bz, 26, 19, 208 + sink, 16, 0x79a2bc, MAT_GLASS, 0, 0.2, 1, 1, true, 0xc4dce8)
      prism(bx, by0 + sink + 208, bz, 19, 4, 14, 16, 0xbce6ff, MAT_EMIT_CYAN)
      beacon(bx, by0 + sink + 222, bz, 2.8)
      endBldg()
    }

    // 10. 美丽华摩天轮, 关渡红拱大桥, 大直斜拉桥 & 松山机场航站楼
    {
      const x = 31125, z = 25815, g = gAt(x, z), y0 = g - sink
      reserve(x, z, 88)
      beginBldg(x, z, 46, 36, 0, g, g + 102, 260)
      box(x, y0, z, 92, 32 + sink, 70, 0xc8cfd6, MAT_GLASS, 0x606b75)
      const cy = y0 + sink + 64, R = 36, segs = 20
      for (const dz of [-7, 7]) {
        beam([x - 22, y0 + sink + 30, z + dz], [x, cy, z + dz], 1.8, 0xdce4ec, MAT_METAL)
        beam([x + 22, y0 + sink + 30, z + dz], [x, cy, z + dz], 1.8, 0xdce4ec, MAT_METAL)
      }
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * PI * 2, a1 = ((i + 1) / segs) * PI * 2
        const p0 = [x + C(a0) * R, cy + S(a0) * R, z], p1 = [x + C(a1) * R, cy + S(a1) * R, z]
        beam(p0, p1, 1.35, 0x62ff9e, MAT_EMIT_GREEN)
        if (i % 2 === 0) beam([x, cy, z], p0, 0.55, 0x9effc4, MAT_EMIT_GREEN)
      }
      endBldg()

      // Guandu Crimson 3-Arch Steel Bridge across Tamsui River
      const pW = [20643, 21256], pE = [21177, 21123]
      const dx = pE[0] - pW[0], dz = pE[1] - pW[1], span = hypot(dx, dz)
      const dirX = dx / span, dirZ = dz / span, yaw = atan2(dirZ, dirX)
      const midX = (pW[0] + pE[0]) * 0.5, midZ = (pW[1] + pE[1]) * 0.5
      reserve(midX, midZ, 120)
      beginBldg(midX, midZ, span * 0.55, 16, -yaw, 22, 68, 360)
      rotBox(midX, 24, midZ, span + 140, 4.2, 24, -yaw, 0xc82622, MAT_METAL, 0x4b525a)
      const nX = -dirZ * 11, nZ = dirX * 11
      for (const [fA, fB, archH] of [[0.0, 0.25, 22], [0.25, 0.75, 44], [0.75, 1.0, 22]]) {
        for (let i = 0; i < 8; i++) {
          const u0 = i / 8, u1 = (i + 1) / 8
          const f0 = fA + (fB - fA) * u0, f1 = fA + (fB - fA) * u1
          const h0 = 24 + archH * S(u0 * PI), h1 = 24 + archH * S(u1 * PI)
          const x0 = pW[0] + dx * f0, z0 = pW[1] + dz * f0, x1 = pW[0] + dx * f1, z1 = pW[1] + dz * f1
          for (const sgn of [-1, 1]) {
            beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x1 + nX * sgn, h1, z1 + nZ * sgn], 2.4, 0xd42620, MAT_METAL)
            if (i > 0) beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x0 + nX * sgn, 26, z0 + nZ * sgn], 0.75, 0xe84840, MAT_CABLE)
          }
        }
      }
      endBldg()

      // Dazhi White Harp Angled-Pylon Bridge across Keelung River
      const dS = [29789, 26685], dN = [29900, 26297]
      const ddx = dN[0] - dS[0], ddz = dN[1] - dS[1], dSpan = hypot(ddx, ddz)
      const dYaw = atan2(ddz, ddx), dMidX = (dS[0] + dN[0]) * 0.5, dMidZ = (dS[1] + dN[1]) * 0.5
      reserve(dMidX, dMidZ, 95)
      beginBldg(dMidX, dMidZ, dSpan * 0.55, 16, -dYaw, 20, 96, 320)
      rotBox(dMidX, 22, dMidZ, dSpan + 110, 4.0, 24, -dYaw, 0xdce2e8, MAT_STONE, 0x505860)
      const px0 = dS[0] + ddx * 0.65, pz0 = dS[1] + ddz * 0.65
      const topP = [px0 + 18, 96, pz0 - 28]
      beam([px0 - 10, 6, pz0], topP, 3.6, 0xf2f6fa, MAT_METAL)
      for (let k = 1; k <= 8; k++) {
        const fk = 0.1 + k * 0.09
        const anc = [dS[0] + ddx * fk, 24, dS[1] + ddz * fk]
        const mastPt = [px0 - 10 + (topP[0] - (px0 - 10)) * (0.35 + k * 0.08), 6 + 90 * (0.35 + k * 0.08), pz0 + (topP[2] - pz0) * (0.35 + k * 0.08)]
        beam(mastPt, anc, 0.85, 0xe8eff5, MAT_CABLE)
      }
      endBldg()

      // Taipei Songshan Airport Terminal & Control Tower
      const tx = 30555, tz = 28025, tg = gAt(tx, tz), ty0 = tg - sink, tYaw = -82.81 * PI / 180 + PI / 2
      reserve(tx, tz, 280)
      beginBldg(tx, tz, 220, 45, tYaw, tg, tg + 52, 320)
      rotBox(tx, ty0, tz, 440, 24 + sink, 82, tYaw, 0x9ab0c2, MAT_GLASS, 0xd8e0e8)
      prism(tx + 90, ty0 + sink + 24, tz + 15, 7, 9, 28, 10, 0xdce3ea, MAT_STONE)
      prism(tx + 90, ty0 + sink + 46, tz + 15, 11, 10, 6, 10, 0x7cb8d8, MAT_GLASS)
      endBldg()
    }

    // 11. Fact-Aligned Taipei Urban Fabric (Satellite built-up cells + Real Parks + Avenue Zoning!)
    const ssX = 30624.5, ssZ = 27358.3, ssA = -82.81 * PI / 180
    const ssCA = C(ssA), ssSA = S(ssA)
    const tpCombatPads = [[25130, 24558], [29870, 26220], [24525, 27549], [27853, 28435]]

    const tpOccupied = (x, z, rad) => {
      if(core && inCore(x,z))return true
      const gh = ground(x, z)
      if (gh < 8.0 || gh > 78) return true
      // Exclude real major Taipei urban parks so greenery matches reality!
      if (x > 28620 && x < 29260 && z > 31320 && z < 32180) return true // 大安森林公园 Daan Forest Park
      if (x > 26760 && x < 27060 && z > 30220 && z < 30680) return true // 228 和平公园
      if (x > 25550 && x < 26100 && z > 32550 && z < 33050) return true // 青年公园 Youth Park
      const dx = x - ssX, dz = z - ssZ
      if (abs(dx * ssCA + dz * ssSA) < 580 && abs(-(dx * ssSA - dz * ssCA)) < 3100) return true
      for (const [cx, cz] of tpCombatPads) if (hypot(x - cx, z - cz) < 175) return true
      for (const [ex, ez, er] of exclusions) if (hypot(x - ex, z - ez) < er + rad) return true
      return false
    }

    const tpGlass = [0x6894ad, 0x5c8882, 0x7aa0b8, 0x67859c, 0x86a8bd, 0x54788f]
    const tpMasonry = [0xc8c0b4, 0xbab2a6, 0xd4cabe, 0xa8a29a, 0xbfb0a0, 0x9fa6ac]
    const tpRoof = [0x4c5862, 0x5d6872, 0x3e6b5c, 0x6e5448]

    function populateTaipeiZone(x0, z0, x1, z1, count, hMin, hMax, wMin, wMax, glassProb) {
      let placed = 0, tries = 0
      while (placed < count && tries < count * 6) {
        tries++
        const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0)
        const w = wMin + rand() * (wMax - wMin), d = wMin + rand() * (wMax - wMin)
        if (tpOccupied(x, z, max(w, d) * 0.62)) continue
        const g = gAt(x, z), y0 = g - sink
        const h = hMin + (rand() ** 1.45) * (hMax - hMin)
        const yaw = (rand() - 0.5) * 0.1
        beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 7, 85 + h * 0.85)
        if (rand() < glassProb) modernSkyscraper(x, y0, z, w, h, d, yaw, pick(tpGlass), pick(tpRoof), floor(rand() * 3))
        else artDecoTower(x, y0, z, w, h, d, yaw, pick(tpMasonry), 0x8b867e, false)
        endBldg()
        reserve(x, z, max(w, d) * 0.48)
        placed++
      }
    }

    // Light Xinyi & Banqiao CBD high-rise accents around real supertalls
    if(!core)populateTaipeiZone(30950, 29950, 32750, 32050, 105, 62, 185, 28, 46, 0.88)
    populateTaipeiZone(21300, 32850, 22450, 34250, 42, 58, 195, 28, 44, 0.80)

    // Real arterial boulevard zoning (11-22F commercial 大樓 along major avenues,
    // 4-7F tiled 公寓 w/ 騎樓 arcade + 頂樓鐵皮加蓋 + stainless water tanks inside lanes!)
    const ewAves = [28125, 28520, 29320, 30473, 30905, 31310] // Minquan, Minsheng, Nanjing, Zhongxiao, Ren'ai, Xinyi
    const nsAves = [27520, 28550, 29770, 30380]               // Zhongshan, Xinsheng, Fuxing, Dunhua
    const onMajorAve = (x, z) =>
      (x > 25600 && x < 33200 && z > 27400 && z < 32600) &&
      (ewAves.some(az => abs(z - az) < 95) || nsAves.some(ax => abs(x - ax) < 95))
    const inCBD = (x, z) =>
      (x > 30900 && x < 32800 && z > 29900 && z < 32100) ||
      (x > 26300 && x < 27600 && z > 29400 && z < 30400) ||
      (x > 21100 && x < 22600 && z > 32600 && z < 34400)

    const tileCols = [0xc9c3b8, 0xd8d2c6, 0xb9b2a6, 0xcfc6bb, 0xa9a49c, 0xbfb6aa, 0xd3cbbf, 0x9c9a94, 0xc2a898, 0xe0dcd2]
    const shedCols = [0x5a86ad, 0x4f7a9a, 0x6c8a7a, 0x8a9096, 0x3f6e8f, 0xa07a5c]
    for (let i = 0; i < TAIPEI_URBAN.length; i += 3) {
      const x = TAIPEI_URBAN[i], z = TAIPEI_URBAN[i + 1], cls = TAIPEI_URBAN[i + 2]
      const ave = onMajorAve(x, z), cbd = inCBD(x, z)
      const tall = cbd ? rand() < 0.55 : ave ? rand() < 0.42 : (cls === 2 && rand() < 0.12)
      const w = tall ? 28 + rand() * 14 : 34 + rand() * 30
      const d = tall ? 26 + rand() * 12 : 26 + rand() * 30
      if (tpOccupied(x, z, max(w, d) * 0.5)) continue
      const g = gAt(x, z), y0 = g - sink, yaw = (rand() - 0.5) * 0.08
      const fl = tall ? (cbd ? 18 + floor(rand() * 16) : 11 + floor(rand() * 11)) : cls === 2 ? 6 + floor(rand() * 5) : cls === 1 ? 4 + floor(rand() * 4) : 3 + floor(rand() * 3)
      const h = fl * 3.2
      const col = pick(tileCols)
      beginBldg(x, z, w * 0.5, d * 0.5, yaw, g, g + h + 4, 70 + h)
      if (tall) {
        const useGlass = cbd ? rand() < 0.72 : rand() < 0.45
        chamferBox(x, y0, z, w, d, h + sink, 3.2, yaw, useGlass ? pick(tpGlass) : col, useGlass ? MAT_GLASS : MAT_MASONRY, 0x5a6068, 0.96)
        rotBox(x, y0 + sink + h, z, w * 0.46, 5.2, d * 0.42, yaw, 0x8a9096, MAT_METAL, 0x4c5258)
      } else {
        // Authentic Taipei walk-up 公寓: dark ground-floor 騎樓 arcade + tiled shaft + rooftop 鐵皮加蓋 & water tank
        rotBox(x, y0, z, w, 3.6 + sink, d, yaw, 0x5f5a54, MAT_STONE, false)
        rotBox(x, y0 + sink + 3.6, z, w, h - 3.6, d, yaw, col, MAT_MASONRY, 0x7d7a74)
        if (rand() < 0.72) {
          const sw = w * (0.5 + rand() * 0.35), sd = d * (0.5 + rand() * 0.35)
          rotBox(x, y0 + sink + h, z, sw, 2.8, sd, yaw, 0xb4b6b2, MAT_METAL, false)
          taperedBox(x, y0 + sink + h + 2.8, z, sw, sd, sw, 0.8, 1.6, yaw, pick(shedCols), MAT_METAL)
        }
        if (rand() < 0.52) prism(x + w * 0.3, y0 + sink + h, z - d * 0.3, 1.3, 1.3, 2.2, 6, 0xdcdcd6, MAT_METAL)
      }
      endBldg()
    }
  }

  // ===========================================================================
  // SPATIAL HASH, COLLISION & 3-STAGE PROGRESSIVE BUILDING DESTRUCTION ENGINE
  // ===========================================================================
  const {verts,tiles,trees}=core ? appendCore(core,out,ground,beginBldg,endBldg)
    : {verts:new Float32Array(out)}
  // The software renderer needs the full custom vertex count. Split only GPU draws.
  if(regionId===4&&tiles){
    const fixed=tiles[0]
    let tile
    for(const b of buildings){
      if(b.vStart>=fixed.n*12)break
      // Keep the software prefix intact. Cull high-detail sites and bridges separately.
      const r=hypot(b.hw,b.hd)+8
      if(!tile||tile.deck!==!!b.deck||abs(tile.cx-b.x)>950||abs(tile.cz-b.z)>950){
        if(!tile)fixed.drawN=b.vStart/12
        tile={deck:!!b.deck,first:b.vStart/12,n:0,cx:b.x,cz:b.z,x0:b.x,x1:b.x,z0:b.z,z1:b.z,y:0,tall:false}
        tiles.push(tile)
      }
      tile.x0=min(tile.x0,b.x-r);tile.x1=max(tile.x1,b.x+r)
      tile.z0=min(tile.z0,b.z-r);tile.z1=max(tile.z1,b.z+r)
      if(!b.deck||b.topY-b.baseY>=56)tile.tall=true
      tile.y=max(tile.y,b.topY);tile.n=(b.vEnd/12)-tile.first
    }
  }
  out.length=0

  const CELL = 240
  const grid = new Map()
  const cellKey = (ix, iz) => (ix << 16) ^ iz
  for (const b of buildings) {
    const r = hypot(b.hw, b.hd)
    const x0 = floor((b.x - r) / CELL), x1 = floor((b.x + r) / CELL)
    const z0 = floor((b.z - r) / CELL), z1 = floor((b.z + r) / CELL)
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const k = cellKey(ix, iz)
        let list = grid.get(k)
        if (!list) { list = []; grid.set(k, list) }
        list.push(b)
      }
    }
  }

  const fires = []
  const craters = []
  const activeCollapses = new Set()
  const dirtyBuildings = new Set()

  function collidePlane(pos, radius = 6.5) {
    const px = pos[0], py = pos[1], pz = pos[2]
    const ix0 = floor((px - radius) / CELL), ix1 = floor((px + radius) / CELL)
    const iz0 = floor((pz - radius) / CELL), iz1 = floor((pz + radius) / CELL)
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = grid.get(cellKey(ix, iz))
        if (!list) continue
        for (let i = 0; i < list.length; i++) {
          const b = list[i]
          if (py - radius > b.curTopY || py + radius < b.baseY - 2) continue
          const dx = px - b.x, dz = pz - b.z
          const lx = dx * b.ca + dz * b.sa
          const lz = -dx * b.sa + dz * b.ca
          if (abs(lx) <= b.hw + radius && abs(lz) <= b.hd + radius) return b
        }
      }
    }
    return null
  }

  function hitSegment(p0, p1) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2]
    const minX = floor(min(p0[0], p1[0]) / CELL), maxX = floor(max(p0[0], p1[0]) / CELL)
    const minZ = floor(min(p0[2], p1[2]) / CELL), maxZ = floor(max(p0[2], p1[2]) / CELL)
    if ((maxX - minX + 1) * (maxZ - minZ + 1) > 64) {
      // Subdivide very long rays
      const mid = [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, (p0[2] + p1[2]) * 0.5]
      return hitSegment(p0, mid) || hitSegment(mid, p1)
    }
    let bestT = 1.0001, bestB = null
    for (let ix = minX; ix <= maxX; ix++) {
      for (let iz = minZ; iz <= maxZ; iz++) {
        const list = grid.get(cellKey(ix, iz))
        if (!list) continue
        for (let i = 0; i < list.length; i++) {
          const b = list[i]
          if (max(p0[1], p1[1]) < b.baseY || min(p0[1], p1[1]) > b.curTopY) continue
          // Transform ray origin & delta into building OBB local space
          const ox = (p0[0] - b.x) * b.ca + (p0[2] - b.z) * b.sa
          const oz = -(p0[0] - b.x) * b.sa + (p0[2] - b.z) * b.ca
          const rx = dx * b.ca + dz * b.sa
          const rz = -dx * b.sa + dz * b.ca
          let t0 = 0, t1 = bestT
          // X slab
          if (abs(rx) < 1e-6) { if (abs(ox) > b.hw) continue }
          else {
            let a = (-b.hw - ox) / rx, c = (b.hw - ox) / rx
            if (a > c) { const tmp = a; a = c; c = tmp }
            if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue
          }
          // Z slab
          if (abs(rz) < 1e-6) { if (abs(oz) > b.hd) continue }
          else {
            let a = (-b.hd - oz) / rz, c = (b.hd - oz) / rz
            if (a > c) { const tmp = a; a = c; c = tmp }
            if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue
          }
          // Y slab
          if (abs(dy) < 1e-6) { if (p0[1] < b.baseY || p0[1] > b.curTopY) continue }
          else {
            let a = (b.baseY - p0[1]) / dy, c = (b.curTopY - p0[1]) / dy
            if (a > c) { const tmp = a; a = c; c = tmp }
            if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue
          }
          if (t0 < bestT && t0 <= 1) {
            bestT = max(0, t0)
            bestB = b
          }
        }
      }
    }
    if (!bestB) return null
    return {
      b: bestB,
      t: bestT,
      pos: [p0[0] + dx * bestT, p0[1] + dy * bestT, p0[2] + dz * bestT]
    }
  }

  function damageBuilding(b, hitPos, power, gpu) {
    if (!b || !b.destructible || b.state === 3) return 'hit'
    // Copy just the modified building for reset, not the entire city.
    b.original ??= verts.slice(b.vStart,b.vEnd)
    dirtyBuildings.add(b)
    b.hp = max(0, b.hp - power)
    const ratio = b.hp / b.maxHp

    // Stage 1: Immediate localized facade scorching, shattered matte windows & impact denting
    const blastR = clampR(26 + power * 0.34, 24, 95)
    const r2 = blastR * blastR
    for (let i = b.vStart; i < b.vEnd; i += 12) {
      const vx = verts[i], vy = verts[i + 1], vz = verts[i + 2]
      const d2 = (vx - hitPos[0]) ** 2 + (vy - hitPos[1]) ** 2 + (vz - hitPos[2]) ** 2
      if (d2 < r2) {
        const k = 1 - Math.sqrt(d2) / blastR
        const charK = 0.45 + 0.48 * k
        verts[i + 8] = verts[i + 8] * (1 - charK) + 0.13 * charK
        verts[i + 9] = verts[i + 9] * (1 - charK) + 0.11 * charK
        verts[i + 10] = verts[i + 10] * (1 - charK) + 0.10 * charK
        // Break reflective glass / glowing neon into charred matte masonry rubble
        if (verts[i + 11] > 0.5 || verts[i + 11] < 0) verts[i + 11] = MAT_RUBBLE
      }
    }
    if (b.state < 1 && ratio < 0.96) b.state = 1

    // Stage 2: Persistent structural fire & rising black smoke column!
    if (ratio < 0.62 && !b.fire) {
      b.state = max(b.state, 2)
      b.fire = {
        b,
        pos: [
          b.x + (hitPos[0] - b.x) * 0.65,
          clampR(hitPos[1], b.baseY + 6, b.curTopY - 3),
          b.z + (hitPos[2] - b.z) * 0.65
        ],
        radius: clampR(max(b.hw, b.hd) * 0.65, 10, 32),
        intensity: 1.0,
        age: 0,
        life: 65,
        collapseDust: 0
      }
      fires.push(b.fire)
    } else if (b.fire) {
      b.fire.intensity = min(1.8, b.fire.intensity + 0.25)
      b.fire.age = max(0, b.fire.age - 4)
    }

    // Stage 3: Structural failure -> Animated pancake collapse into smoldering rubble mound!
    if (b.hp <= 0) {
      b.state = 3
      b.collapsing = true
      b.collapseT = 0
      activeCollapses.add(b)
      const crRad = clampR(max(b.hw, b.hd) * 1.65, 28, 92)
      craters.push({x: b.x, z: b.z, r: crRad, age: 0, life: 45})
      if (craters.length > 10) craters.shift()
      if (!b.fire) {
        b.fire = {b, pos: [b.x, b.baseY + 8, b.z], radius: clampR(max(b.hw, b.hd) * 0.85, 14, 38), intensity: 1.45, age: 0, life: 26, collapseDust: 1.0}
        fires.push(b.fire)
      } else {
        b.fire.pos = [b.x, b.baseY + 8, b.z]
        b.fire.intensity = 1.55
        b.fire.life = max(b.fire.age + 24, b.fire.life)
        b.fire.collapseDust = 1.0
      }
      gpu?.updateCitySlice?.(b.vStart, verts.subarray(b.vStart, b.vEnd))
      return 'collapse'
    }

    gpu?.updateCitySlice?.(b.vStart, verts.subarray(b.vStart, b.vEnd))
    return b.state >= 2 ? 'fire' : 'hit'
  }

  function damageRadius(pos, radius, power, gpu) {
    let collapsed = 0
    const ix0 = floor((pos[0] - radius) / CELL), ix1 = floor((pos[0] + radius) / CELL)
    const iz0 = floor((pos[2] - radius) / CELL), iz1 = floor((pos[2] + radius) / CELL)
    const seen = new Set()
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const list = grid.get(cellKey(ix, iz))
        if (!list) continue
        for (const b of list) {
          if (seen.has(b) || !b.destructible || b.state === 3) continue
          seen.add(b)
          const d = hypot(b.x - pos[0], b.z - pos[2]) - max(b.hw, b.hd)
          if (d < radius && pos[1] >= b.baseY - 35 && pos[1] <= b.curTopY + radius) {
            const falloff = 1 - max(0, d) / radius
            if (damageBuilding(b, pos, power * falloff, gpu) === 'collapse') collapsed++
          }
        }
      }
    }
    return collapsed
  }

  function update(dt, gpu) {
    if (dt <= 0) return
    for (const b of activeCollapses) {
      b.collapseT += dt
      const dur = clampR(1.35 + (b.topY - b.baseY) * 0.0045, 1.35, 3.1)
      const u = min(1, b.collapseT / dur)
      const e = u * u // gravity-accelerated pancake collapse!
      const origH = max(12, b.topY - b.baseY)
      const rubbleTop = b.baseY + min(14, 4.5 + origH * 0.055)
      b.curTopY = b.topY * (1 - e) + rubbleTop * e

      for (let i = b.vStart; i < b.vEnd; i += 12) {
        const bx = b.original[i - b.vStart], by = b.original[i - b.vStart + 1], bz = b.original[i - b.vStart + 2]
        const relY = max(0, by - b.baseY)
        const hHash = ((i * 2654435761) >>> 24) / 255
        const targetY = by < b.baseY ? by : b.baseY + 2.5 + hHash * min(11, 3.5 + origH * 0.05)
        const spread = 1 + e * 0.24 * (1 - relY / (origH + 10))
        verts[i] = b.x + (bx - b.x) * spread + relY * b.tiltX * sinCollapse(u)
        verts[i + 1] = by * (1 - e) + targetY * e
        verts[i + 2] = b.z + (bz - b.z) * spread + relY * b.tiltZ * sinCollapse(u)
        // Darken collapsing structure into dusty concrete rubble
        verts[i + 8] = b.original[i - b.vStart + 8] * (1 - 0.58 * u) + 0.22 * (0.58 * u)
        verts[i + 9] = b.original[i - b.vStart + 9] * (1 - 0.58 * u) + 0.20 * (0.58 * u)
        verts[i + 10] = b.original[i - b.vStart + 10] * (1 - 0.58 * u) + 0.18 * (0.58 * u)
        verts[i + 11] = MAT_RUBBLE
      }
      gpu?.updateCitySlice?.(b.vStart, verts.subarray(b.vStart, b.vEnd))
      if (u >= 1) activeCollapses.delete(b)
    }

    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]
      f.age += dt
      if (f.collapseDust > 0) f.collapseDust = max(0, f.collapseDust - dt * 0.14)
      if (f.b.collapsing || f.b.state === 3) {
        f.pos[1] = min(f.pos[1], f.b.curTopY + 2)
      }
      if (f.age >= f.life) {
        f.b.fire = null
        fires.splice(i, 1)
      }
    }

    for (let i = craters.length - 1; i >= 0; i--) {
      craters[i].age += dt
      if (craters[i].age >= craters[i].life) craters.splice(i, 1)
    }
  }

  function reset(gpu) {
    if (!dirtyBuildings.size && !fires.length && !craters.length) return
    for (const b of dirtyBuildings) {
      verts.set(b.original,b.vStart)
      b.original=null
      b.hp = b.maxHp
      b.curTopY = b.topY
      b.state = 0
      b.collapsing = false
      b.collapseT = 0
      b.fire = null
    }
    dirtyBuildings.clear()
    activeCollapses.clear()
    fires.length = 0
    craters.length = 0
    gpu?.setCity?.(verts)
  }

  return {
    verts,tiles,trees,
    buildings,
    fires,
    craters,
    collidePlane,
    hitSegment,
    damageBuilding,
    damageRadius,
    update,
    reset
  }
}

const clampR = (v, a, b) => min(b, max(a, v))
const sinCollapse = u => Math.sin(min(1, u * 1.35) * PI * 0.5)
