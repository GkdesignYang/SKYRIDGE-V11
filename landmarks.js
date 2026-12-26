// Procedural & hand-crafted 3D Shanghai skyline, iconic landmarks, bridges, and urban fabric.
// Built as a standalone world-space Float32Array (12 floats/vertex: px,py,pz, u,v, nx,ny,nz, r,g,b, mat)
// so engine.wasm's buf(5) vertex budget (99.7% full) is never modified.
const {cos: C, sin: S, PI, hypot, abs, max, min} = Math

const MAT_GLASS = 0.737   // Procedural glass curtain-wall skyscraper shader in gpu.js
const MAT_MASONRY = 0.437 // Procedural concrete/stone residential & historic facade shader
const MAT_METAL = 0.86
const MAT_ROOF = 0.35
const MAT_STONE = 0.38
const MAT_CABLE = 0.82
const MAT_EMIT_GOLD = -2.0
const MAT_EMIT_CYAN = -1.9
const MAT_EMIT_WARM = -1.8
const MAT_EMIT_RED = -2.5

export function buildRegionCity(regionId, ground) {
  if (regionId !== 2) return null

  const out = []
  const pushV = (x, y, z, nx, ny, nz, r, g, b, m) => {
    out.push(x, y, z, 0, 0, nx, ny, nz, r, g, b, m)
  }
  const rgb = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]
  const gAt = (x, z) => max(8.5, ground(x, z))
  const sink = 6.0 // bury foundations slightly so nothing floats on riverbanks/slopes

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

  // Open-bottom rotated box (saves 17% tris for buildings); baseY = bottom, topY = top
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
    quad(q00, q10, q11, q01, roofHex ?? hex, roofHex != null ? MAT_ROOF : mat)
  }

  function box(cx, baseY, cz, w, h, d, hex, mat = MAT_STONE, roofHex = null) {
    rotBox(cx, baseY, cz, w, h, d, 0, hex, mat, roofHex)
  }

  // Tapered & optionally twisted N-sided prism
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

  // Connect two arbitrary 3D rings (used for Shanghai Tower helical profile)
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

  // Thin 3D beam/strut between arbitrary 3D points (for bridge cables, Pearl legs, arch hangers)
  function beam(p0, p1, halfW, hex, mat = MAT_CABLE) {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2]
    let sx = -dz, sz = dx
    const sl = hypot(sx, sz)
    if (sl < 1e-3) { sx = 1; sz = 0 } else { sx /= sl; sz /= sl }
    const wx = sx * halfW, wz = sz * halfW
    quad(
      [p0[0] - wx, p0[1], p0[2] - wz],
      [p0[0] + wx, p0[1], p0[2] + wz],
      [p1[0] + wx, p1[1], p1[2] + wz],
      [p1[0] - wx, p1[1], p1[2] - wz],
      hex, mat
    )
    // Cross plane so thin cables remain visible from orthogonal angles
    quad(
      [p0[0], p0[1] - halfW, p0[2]],
      [p0[0], p0[1] + halfW, p0[2]],
      [p1[0], p1[1] + halfW, p1[2]],
      [p1[0], p1[1] - halfW, p1[2]],
      hex, mat
    )
  }

  function beacon(x, y, z, r = 3.2, hex = 0xff281c) {
    box(x, y, z, r, r, r, hex, MAT_EMIT_RED)
  }

  const exclusions = []
  const reserve = (x, z, r) => exclusions.push([x, z, r])

  // =========================================================================
  // 1. 上海中心大厦 Shanghai Tower (632 m) — Helical twisting rounded triangle
  // =========================================================================
  {
    const x = 17436, z = 24730, y0 = gAt(x, z) - sink
    reserve(x, z, 115)
    // Podium base
    prism(x, y0, z, 60, 56, 36, 12, 0x8ea4b8, MAT_GLASS, 0, 0, 1, 1, true, 0x526475)
    const segs = 18, levels = 14
    const rings = []
    for (let k = 0; k <= levels; k++) {
      const f = k / levels
      const h = y0 + 28 + f * 598
      const baseR = 45 * (1 - 0.44 * f)
      const twist = f * (120 * PI / 180)
      const ring = []
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * PI * 2
        // Rounded triangle profile + signature recessed spiral V-notch at a == 0
        const notch = i === 0 ? 0.85 : 1.0
        const rad = baseR * (1 + 0.14 * C(3 * a)) * notch
        const slant = f > 0.9 ? 16 * S(a + 0.4) : 0
        ring.push([x + C(a + twist) * rad, h + slant, z + S(a + twist) * rad])
      }
      rings.push(ring)
    }
    loftRings(rings, 0x88b4cc, MAT_GLASS, true, 0x455a6e)
    // Glowing helical crown accent ring & rooftop parapet
    prism(x, y0 + 610, z, 28, 25, 18, 12, 0xd8f3ff, MAT_EMIT_CYAN, 2.0, 2.1, 1, 1, false)
    beacon(x + 12, y0 + 642, z, 4.2)
    beacon(x - 12, y0 + 634, z, 4.2)
  }

  // =========================================================================
  // 2. 上海环球金融中心 SWFC “开瓶器” (492 m) — Hollow trapezoidal aperture!
  // =========================================================================
  {
    const x = 17646, z = 24597, y0 = gAt(x, z) - sink
    const yaw = 0.28, ca = C(yaw), sa = S(yaw)
    const pt = (lx, ly, lz) => [x + lx * ca - lz * sa, y0 + ly, z + lx * sa + lz * ca]
    reserve(x, z, 110)
    // Lower tapered glass body with signature diagonal chamfered faces (0..412m)
    const hLow = 412, w0 = 31, d0 = 31, w1 = 29, d1 = 11.5
    const b0 = pt(-w0, 0, -d0), b1 = pt(w0, 0, -d0), b2 = pt(w0, 0, d0), b3 = pt(-w0, 0, d0)
    const m0 = pt(-w1, hLow, -d1), m1 = pt(w1, hLow, -d1), m2 = pt(w1, hLow, d1), m3 = pt(-w1, hLow, d1)
    quad(b0, b1, m1, m0, 0x628fb3, MAT_GLASS)
    quad(b1, b2, m2, m1, 0x739fc2, MAT_GLASS)
    quad(b2, b3, m3, m2, 0x628fb3, MAT_GLASS)
    quad(b3, b0, m0, m3, 0x739fc2, MAT_GLASS)
    quad(m0, m1, m2, m3, 0x45586b, MAT_ROOF)
    // Left & right structural legs flanking the hollow trapezoidal aperture (412..474m)
    const dxCol = 21.5
    rotBox(x - dxCol * ca, y0 + hLow, z - dxCol * sa, 13.5, 64, 21.5, yaw, 0x5c8ab0, MAT_GLASS, 0x485b6e)
    rotBox(x + dxCol * ca, y0 + hLow, z + dxCol * sa, 13.5, 64, 21.5, yaw, 0x5c8ab0, MAT_GLASS, 0x485b6e)
    // Top skybridge / chisel beam closing the aperture (474..492m)
    rotBox(x, y0 + 474, z, 57, 18, 17, yaw, 0x8db2cf, MAT_GLASS, 0xc8d8e6)
    // Glowing inner aperture light strips (east/west visible!)
    rotBox(x, y0 + 412.5, z, 30, 3.2, 22, yaw, 0x9deeff, MAT_EMIT_CYAN)
    rotBox(x, y0 + 471.5, z, 30, 3.2, 18, yaw, 0x9deeff, MAT_EMIT_CYAN)
    beacon(x + 25 * ca, y0 + 492, z + 25 * sa, 3.8)
    beacon(x - 25 * ca, y0 + 492, z - 25 * sa, 3.8)
  }

  // =========================================================================
  // 3. 金茂大厦 Jin Mao Tower (421 m) — 8-tier stepped pagoda setbacks + spire
  // =========================================================================
  {
    const x = 17455, z = 24530, y0 = gAt(x, z) - sink
    reserve(x, z, 100)
    const tiers = [
      [0, 68, 50], [68, 56, 45], [124, 48, 40], [172, 42, 35.5],
      [214, 38, 31], [252, 33, 26.5], [285, 29, 22.5], [314, 26, 18.5],
    ]
    for (const [ty, th, tw] of tiers) {
      box(x, y0 + ty, z, tw, th, tw, 0x7b9ab2, MAT_GLASS, 0xc4d0d9)
      box(x, y0 + ty, z, tw * 1.07, th * 0.96, tw * 0.56, 0x95aebf, MAT_GLASS, 0xc9d4dc)
      box(x, y0 + ty, z, tw * 0.56, th * 0.96, tw * 1.07, 0x95aebf, MAT_GLASS, 0xc9d4dc)
      box(x, y0 + ty + th - 2.4, z, tw * 1.09, 2.4, tw * 1.09, 0xc8d4dd, MAT_METAL)
    }
    // Iconic tapered pagoda crown & spire (340..421m)
    prism(x, y0 + 340, z, 15, 7.5, 42, 8, 0xbecbd6, MAT_METAL, PI / 8, PI / 8)
    prism(x, y0 + 382, z, 5.5, 1.0, 39, 8, 0xe4eef4, MAT_METAL)
    box(x, y0 + 379, z, 11, 4, 11, 0xfff0b8, MAT_EMIT_GOLD)
    beacon(x, y0 + 421, z, 3.8)
  }

  // =========================================================================
  // 4. 东方明珠广播电视塔 Oriental Pearl Tower (468 m)
  // =========================================================================
  {
    const x = 16884, z = 24042, y0 = gAt(x, z) - sink
    reserve(x, z, 115)
    // Circular podium
    prism(x, y0, z, 52, 46, 22, 16, 0x929da6, MAT_STONE, 0, 0, 1, 1, true, 0xb8c2ca)
    // 3 diagonal angled struts converging on lower sphere + 3 vertical shafts to upper sphere
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + 0.35
      const rLeg = 38, rShaft = 14.5
      beam([x + C(a) * rLeg, y0 + 8, z + S(a) * rLeg], [x + C(a) * 14, y0 + 98, z + S(a) * 14], 4.4, 0xd8dee4, MAT_STONE)
      prism(x + C(a) * rShaft, y0 + 18, z + S(a) * rShaft, 4.6, 4.2, 245, 10, 0xd4dbe2, MAT_STONE)
      // 3 mid-height small spheres on each vertical shaft
      for (const my of [155, 186, 217]) {
        sphere(x + C(a) * rShaft, y0 + my, z + S(a) * rShaft, 6.2, 10, 6, 0xd85589, MAT_METAL)
      }
    }
    // Core central elevator cylinder
    prism(x, y0 + 18, z, 6.8, 5.8, 336, 12, 0xcbd2da, MAT_STONE)
    // Lower Large Magenta-Pink Sphere (r=25m @ 98m) + glowing equatorial ring
    sphere(x, y0 + 98, z, 25, 18, 10, 0xd94b82, MAT_METAL)
    prism(x, y0 + 95.5, z, 26.6, 26.6, 5, 18, 0xffd56a, MAT_EMIT_GOLD, 0, 0, 1, 1, false)
    // Upper Large Sphere (r=22.5m @ 263m) + cyan/gold ring
    sphere(x, y0 + 263, z, 22.5, 18, 10, 0xd94b82, MAT_METAL)
    prism(x, y0 + 261, z, 24.0, 24.0, 4.2, 18, 0x8ef5ff, MAT_EMIT_CYAN, 0, 0, 1, 1, false)
    // Space Capsule Sphere (r=8.2m @ 350m)
    sphere(x, y0 + 350, z, 8.2, 12, 8, 0xe86499, MAT_METAL)
    // Tall red/white TV antenna mast (358..468m)
    prism(x, y0 + 358, z, 4.2, 2.4, 52, 8, 0xeef2f5, MAT_METAL)
    prism(x, y0 + 410, z, 2.4, 1.3, 30, 8, 0xdc3c34, MAT_METAL)
    prism(x, y0 + 440, z, 1.3, 0.7, 28, 8, 0xffffff, MAT_METAL)
    beacon(x, y0 + 468, z, 4.2)
  }

  // =========================================================================
  // 5. 陆家嘴 & 北外滩核心高楼群
  // =========================================================================
  // IFC Twin Towers (260m & 250m)
  {
    const x1 = 17046, z1 = 24375, x2 = 17138, z2 = 24432
    reserve(x1, z1, 75); reserve(x2, z2, 75)
    for (const [x, z, h, y] of [[x1, z1, 260, 0.4], [x2, z2, 250, -0.35]]) {
      const y0 = gAt(x, z) - sink
      prism(x, y0, z, 29, 25, h, 8, 0x8aa8c2, MAT_GLASS, y, y + 0.12, 1.25, 0.85, true, 0xb8cddb)
      prism(x, y0 + h - 8, z, 26, 22, 7, 8, 0xbcecff, MAT_EMIT_CYAN, y + 0.12, y + 0.12, 1.22, 0.82, false)
      beacon(x, y0 + h + 4, z, 2.6)
    }
  }
  // BOC Tower (226m)
  {
    const x = 17189, z = 24264, y0 = gAt(x, z) - sink
    reserve(x, z, 70)
    rotBox(x, y0, z, 38, 212, 34, 0.2, 0x9b706c, MAT_MASONRY, 0x5c6a78)
    rotBox(x, y0 + 18, z, 40, 178, 16, 0.2, 0x6f94b0, MAT_GLASS)
    beacon(x, y0 + 226, z, 2.6)
  }
  // Bocom Financial Twin Towers (265m)
  {
    const x = 17360, z = 24197, y0 = gAt(x, z) - sink
    reserve(x, z, 85)
    rotBox(x - 24, y0, z, 28, 265, 36, 0.15, 0x6d92b0, MAT_GLASS, 0x99b3c4)
    rotBox(x + 24, y0, z + 10, 28, 232, 34, 0.15, 0x7da0bd, MAT_GLASS, 0x99b3c4)
    rotBox(x, y0 + 185, z + 5, 30, 12, 22, 0.15, 0xa2b9c9, MAT_GLASS)
    beacon(x - 24, y0 + 266, z, 2.6)
  }
  // Sinar Mas Plaza 白玉兰广场 (320m)
  {
    const x = 16789, z = 22900, y0 = gAt(x, z) - sink
    reserve(x, z, 85)
    prism(x, y0, z, 36, 22, 306, 12, 0x7ca2be, MAT_GLASS, 0, 0.25, 1.12, 0.92, true, 0xb8d4e8)
    prism(x, y0 + 298, z, 23.5, 19, 14, 12, 0xd8f4ff, MAT_EMIT_CYAN, 0.25, 0.25, 1.12, 0.92, false)
    beacon(x, y0 + 320, z, 3.2)
  }
  // North Bund Raffles Twin Towers (263m)
  for (const [x, z, h] of [[17427, 22766, 263], [17535, 22802, 263]]) {
    const y0 = gAt(x, z) - sink
    reserve(x, z, 65)
    rotBox(x, y0, z, 34, h, 30, -0.22, 0x7999b3, MAT_GLASS, 0xb2c8d8)
    rotBox(x, y0 + h - 5, z, 35, 5, 31, -0.22, 0xffe6a6, MAT_EMIT_WARM)
    beacon(x, y0 + h + 3, z, 2.4)
  }

  // =========================================================================
  // 6. 外滩万国建筑群 The Bund West Bank
  // =========================================================================
  // 和平饭店 Peace Hotel (77m) with iconic oxidized green copper pyramid roof
  {
    const x = 15950, z = 24009, y0 = gAt(x, z) - sink
    reserve(x, z, 72)
    box(x, y0, z, 54, 48, 42, 0xc8b99e, MAT_MASONRY, 0x8f826c)
    box(x, y0 + 48, z, 26, 14, 24, 0xd4c6ab, MAT_MASONRY)
    prism(x, y0 + 62, z, 16, 1.2, 17, 4, 0x3b8c74, 0.62, PI / 4, PI / 4)
  }
  // 江海关大楼 Customs House (79m) with golden illuminated clock faces
  {
    const x = 15945, z = 24364, y0 = gAt(x, z) - sink
    reserve(x, z, 72)
    box(x, y0, z, 52, 42, 46, 0xcdc1ab, MAT_MASONRY, 0x8a806f)
    box(x, y0 + 42, z, 18, 30, 18, 0xd8cdb8, MAT_MASONRY, 0x7a7368)
    // 4 golden clock faces
    for (const [dx, dz, w, d] of [[0, -9.4, 7.2, 1.2], [0, 9.4, 7.2, 1.2], [-9.4, 0, 1.2, 7.2], [9.4, 0, 1.2, 7.2]]) {
      box(x + dx, y0 + 57, z + dz, w, 7.2, d, 0xffe490, MAT_EMIT_GOLD)
    }
    prism(x, y0 + 72, z, 12, 1.5, 11, 4, 0x867c6a, MAT_STONE, PI / 4, PI / 4)
  }
  // 12 Historic Bund Waterfront Buildings along west bank
  const bundList = [
    [15948, 23845, 42, 44, 58, 0xcab89e], [15942, 23920, 44, 50, 56, 0xbfa98e],
    [15945, 24105, 46, 46, 62, 0xd2c4ac], [15940, 24200, 46, 54, 62, 0xc4b59e],
    [15938, 24285, 44, 42, 56, 0xcfbca0], [15942, 24455, 48, 52, 60, 0xbfa88b],
    [15948, 24545, 50, 46, 60, 0xd6cab3], [15960, 24635, 48, 48, 58, 0xc1ae95],
    [15975, 24725, 46, 44, 56, 0xccb99f], [15998, 24815, 44, 50, 54, 0xd0c2ab],
    [16028, 24910, 46, 48, 56, 0xbba88f], [16060, 25010, 48, 56, 58, 0xc8b89f],
  ]
  for (let i = 0; i < bundList.length; i++) {
    const [bx, bz, bw, bh, bd, col] = bundList[i]
    const y0 = gAt(bx, bz) - sink
    reserve(bx, bz, 55)
    box(bx, y0, bz, bw, bh, bd, col, MAT_MASONRY, 0x7a7162)
    if (i % 3 === 0) prism(bx, y0 + bh, bz, 11, 2, 13, 8, 0x507d6d, 0.58)
  }
  // 外滩金融中心 BFC (180m twin towers)
  for (const [bx, bz] of [[16998, 25395], [16915, 25445]]) {
    const y0 = gAt(bx, bz) - sink
    reserve(bx, bz, 65)
    box(bx, y0, bz, 34, 180, 32, 0x9b866d, MAT_GLASS, 0x4c453c)
    beacon(bx, y0 + 181, bz, 2.2)
  }

  // =========================================================================
  // 7. 浦西核心地标 (Nanjing Rd, People's Square, Jing'an, Xujiahui)
  // =========================================================================
  // 世茂国际广场 Shimao Intl Plaza (333m w/ twin white spires)
  {
    const x = 14590, z = 24619, y0 = gAt(x, z) - sink
    reserve(x, z, 75)
    box(x, y0, z, 42, 248, 36, 0x8eaac2, MAT_GLASS, 0xc8d8e4)
    prism(x - 10, y0 + 248, z, 3.2, 0.6, 85, 6, 0xf2f7fb, MAT_METAL)
    prism(x + 10, y0 + 248, z, 3.2, 0.6, 85, 6, 0xf2f7fb, MAT_METAL)
    beacon(x - 10, y0 + 333, z, 3.0); beacon(x + 10, y0 + 333, z, 3.0)
  }
  // 明天广场 Tomorrow Square (285m w/ 45° rotated upper glass cube)
  {
    const x = 14161, z = 24818, y0 = gAt(x, z) - sink
    reserve(x, z, 70)
    box(x, y0, z, 36, 152, 36, 0x7c9cb8, MAT_GLASS, 0x5c7185)
    rotBox(x, y0 + 152, z, 32, 92, 32, PI / 4, 0x94b6d0, MAT_GLASS, 0xd8e4ed)
    prism(x, y0 + 244, z, 16, 1, 41, 4, 0xe4eff6, MAT_METAL, PI / 4, PI / 4)
    beacon(x, y0 + 285, z, 2.8)
  }
  // 恒隆广场 Plaza 66 (288m & 228m), 会德丰 (270m), 港汇恒隆双塔 (262m)
  for (const [tx, tz, th, tw, col] of [
    [12571, 25284, 288, 36, 0x87a4bd], [12640, 25238, 228, 32, 0x9ab3c7],
    [11952, 25861, 270, 35, 0x728fa8],
    [10912, 28980, 262, 34, 0x82a1ba], [10992, 29020, 262, 34, 0x82a1ba],
  ]) {
    const y0 = gAt(tx, tz) - sink
    reserve(tx, tz, 65)
    box(tx, y0, tz, tw, th, tw, col, MAT_GLASS, 0xcad6e0)
    box(tx, y0 + th - 6, tz, tw + 1.5, 6, tw + 1.5, 0xffe49c, MAT_EMIT_WARM)
    beacon(tx, y0 + th + 3, tz, 2.6)
  }
  // 上海体育场 Shanghai Stadium (70m saddle ring)
  {
    const x = 11428, z = 30273, y0 = gAt(x, z) - sink
    reserve(x, z, 165)
    prism(x, y0, z, 132, 142, 42, 24, 0xd4dce3, MAT_MASONRY, 0, 0, 1, 1, false)
    prism(x, y0 + 42, z, 148, 128, 18, 24, 0xf2f6f9, MAT_ROOF, 0, 0, 1, 1, false)
  }

  // =========================================================================
  // 8. 世博园区地标 (China Art Museum & Mercedes-Benz Arena)
  // =========================================================================
  // 中华艺术宫 / 中国馆 China Art Museum (69m inverted stepped crimson Dougong crown!)
  {
    const x = 16380, z = 30085, y0 = gAt(x, z) - sink
    reserve(x, z, 120)
    // 4 massive crimson support columns
    for (const dx of [-34, 34]) for (const dz of [-34, 34]) {
      box(x + dx, y0, z + dz, 18, 36, 18, 0xa8221e, MAT_STONE)
    }
    // 5 inverted outward-stepping crimson Dougong roof tiers
    for (let i = 0; i < 5; i++) {
      const w = 88 + i * 16, ty = y0 + 30 + i * 8
      box(x, ty, z, w, 7.2, w, i % 2 ? 0xc82b24 : 0xa61e1a, 0.56, 0x8f1a16)
    }
  }
  // 梅赛德斯-奔驰文化中心 Mercedes-Benz Arena (45m silver UFO dome)
  {
    const x = 16256, z = 29641, y0 = gAt(x, z) - sink
    reserve(x, z, 110)
    prism(x, y0, z, 62, 82, 22, 20, 0x8aa0b2, MAT_GLASS, 0, 0, 1, 1, false)
    prism(x, y0 + 22, z, 86, 38, 23, 20, 0xd4dde5, MAT_METAL, 0, 0, 1, 1, true, 0xe8eff5)
  }

  // =========================================================================
  // 9. 黄浦江三大标志性大桥 (Nanpu, Yangpu, Lupu)
  // =========================================================================
  function cableStayedBridge(pW, pE, pylonH, deckH, deckW, aFrame = false) {
    const dx = pE[0] - pW[0], dz = pE[1] - pW[1], span = hypot(dx, dz)
    const dirX = dx / span, dirZ = dz / span
    const yaw = Math.atan2(dirZ, dirX)
    const ext = 240
    const midX = (pW[0] + pE[0]) * 0.5, midZ = (pW[1] + pE[1]) * 0.5
    // Elevated bridge road deck
    rotBox(midX, deckH, midZ, span + ext * 2, 5.5, deckW, yaw, 0x76808a, MAT_STONE, 0x4b525a)
    // Two bridge pylons + fan of steel stay cables
    for (const [px, pz] of [pW, pE]) {
      reserve(px, pz, 85)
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
      // Stay cables fanning down to deck
      for (const sgn of [-1, 1]) {
        for (let k = 1; k <= 7; k++) {
          const anchorDist = k * (span * 0.068)
          const topY = pylonH - (7 - k) * 9.5
          beam(
            [px, topY, pz],
            [px + dirX * anchorDist * sgn, deckH + 4, pz + dirZ * anchorDist * sgn],
            0.95, 0xdfe8f0, MAT_CABLE
          )
        }
      }
    }
  }
  cableStayedBridge([16618, 27358], [17170, 27635], 150, 52, 26, false) // 南浦大桥
  cableStayedBridge([20674, 21923], [21188, 22389], 208, 54, 28, true)  // 杨浦大桥

  // 卢浦大桥 Lupu Bridge (100m parabolic twin steel arch!)
  {
    const pW = [14550, 29410], pE = [14970, 29606]
    const dx = pE[0] - pW[0], dz = pE[1] - pW[1], span = hypot(dx, dz)
    const dirX = dx / span, dirZ = dz / span
    const yaw = Math.atan2(dirZ, dirX), midX = (pW[0] + pE[0]) * 0.5, midZ = (pW[1] + pE[1]) * 0.5
    rotBox(midX, 46, midZ, span + 320, 5.2, 26, yaw, 0x707b85, MAT_STONE, 0x485058)
    const nX = -dirZ * 14, nZ = dirX * 14
    const segs = 12
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs, f1 = (i + 1) / segs
      const h0 = 10 + 96 * 4 * f0 * (1 - f0), h1 = 10 + 96 * 4 * f1 * (1 - f1)
      const x0 = pW[0] + dx * f0, z0 = pW[1] + dz * f0
      const x1 = pW[0] + dx * f1, z1 = pW[1] + dz * f1
      for (const sgn of [-1, 1]) {
        beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x1 + nX * sgn, h1, z1 + nZ * sgn], 3.4, 0xd8e0e6, MAT_METAL)
        if (i > 0 && h0 > 48) {
          beam([x0 + nX * sgn, h0, z0 + nZ * sgn], [x0 + nX * sgn, 49, z0 + nZ * sgn], 0.9, 0xd4dde5, MAT_CABLE)
        }
      }
    }
  }

  // =========================================================================
  // 10. 浦东国际机场 T1/T2 双翼航站楼 + H 型卫星厅 & 上海迪士尼城堡
  // =========================================================================
  {
    const px = 45943, pz = 34041, y0 = gAt(px, pz) - sink, yaw = -16.6 * PI / 180
    const ca = C(yaw), sa = S(yaw)
    const put = (lx, lz, w, h, d, col, mat, roof) =>
      rotBox(px + lx * ca - lz * sa, y0, pz + lx * sa + lz * ca, w, h, d, yaw, col, mat, roof)
    // T1 & T2 parallel gull-wing concourses
    put(-280, -340, 82, 34, 1180, 0x8ea6ba, MAT_GLASS, 0xdce4ea)
    put(160, -340, 86, 36, 1220, 0x8ea6ba, MAT_GLASS, 0xdce4ea)
    // Central main halls
    put(-60, -340, 380, 26, 220, 0x7c97ae, MAT_GLASS, 0xcfd9e2)
    // Iconic H-shaped Satellite Concourse (S1/S2)
    put(-280, 920, 62, 28, 720, 0x8da4b8, MAT_GLASS, 0xdce4ea)
    put(160, 920, 62, 28, 720, 0x8da4b8, MAT_GLASS, 0xdce4ea)
    put(-60, 920, 440, 26, 95, 0x8da4b8, MAT_GLASS, 0xdce4ea)
  }
  // 上海迪士尼奇幻童话城堡 (60m)
  {
    const x = 31899, z = 34651, y0 = gAt(x, z) - sink
    reserve(x, z, 95)
    box(x, y0, z, 46, 30, 42, 0xe8dcc8, MAT_MASONRY, 0xcdbca2)
    prism(x, y0 + 28, z, 11, 0.8, 34, 8, 0x3b6cb2, 0.62)
    for (const [dx, dz, r, h] of [[-19, -15, 6, 22], [19, -15, 6, 22], [-19, 15, 6, 20], [19, 15, 6, 20]]) {
      prism(x + dx, y0, z + dz, r, r, 24, 8, 0xe4d7c1, MAT_MASONRY)
      prism(x + dx, y0 + 24, z + dz, r + 1.2, 0.5, h, 8, 0x4174bd, 0.62)
    }
  }

  // =========================================================================
  // 11. Dense Procedural 3D Shanghai Urban Fabric (~1,200+ Ground Buildings)
  // =========================================================================
  let seed = 20261226
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  const pick = arr => arr[Math.floor(rand() * arr.length)]

  const glassColors = [0x6f94b2, 0x7e9eb8, 0x5c7c96, 0x8aa8bf, 0x678399, 0x95aec2, 0x4f6d85]
  const masonryColors = [0xc2bcb2, 0xb5afa5, 0xa89f93, 0xd0c6b5, 0x9ea3a8, 0xb8a391, 0x95999e]
  const roofColors = [0x4c5660, 0x5b646e, 0x424a52, 0x666d74]

  // Keep Pudong Runway 16L/34R & Shanghai combat pads clear
  const pdX = 47677.8, pdZ = 34632.7, pdA = -16.6 * PI / 180
  const pdCA = C(pdA), pdSA = S(pdA)
  const combatPads = [[26928, 13464], [29784, 15232], [28016, 15368], [25296, 14688]]

  const occupied = (x, z, rad) => {
    if (ground(x, z) < 7.5) return true
    const dx = x - pdX, dz = z - pdZ
    const across = dx * pdCA + dz * pdSA
    const along = -(dx * pdSA - dz * pdCA)
    if (abs(across) < 720 && abs(along) < 2050) return true
    for (const [cx, cz] of combatPads) {
      if (hypot(x - cx, z - cz) < 220) return true
    }
    for (const [ex, ez, er] of exclusions) {
      if (hypot(x - ex, z - ez) < er + rad) return true
    }
    return false
  }

  function populateRect(x0, z0, x1, z1, count, hMin, hMax, wMin, wMax, glassProb, allowSetback = true) {
    let placed = 0, tries = 0
    while (placed < count && tries < count * 5) {
      tries++
      const x = x0 + rand() * (x1 - x0)
      const z = z0 + rand() * (z1 - z0)
      const w = wMin + rand() * (wMax - wMin)
      const d = wMin + rand() * (wMax - wMin)
      if (occupied(x, z, max(w, d) * 0.6)) continue
      const y0 = gAt(x, z) - sink
      const h = hMin + (rand() ** 1.45) * (hMax - hMin)
      const isGlass = rand() < glassProb
      const col = isGlass ? pick(glassColors) : pick(masonryColors)
      const mat = isGlass ? MAT_GLASS : MAT_MASONRY
      const yaw = (rand() - 0.5) * 0.55
      rotBox(x, y0, z, w, h, d, yaw, col, mat, pick(roofColors))
      if (allowSetback && h > 95 && rand() < 0.45) {
        rotBox(x, y0 + h, z, w * 0.68, h * (0.14 + rand() * 0.16), d * 0.68, yaw, col, mat, pick(roofColors))
      }
      placed++
    }
  }

  // Lujiazui CBD dense tall glass skyscrapers
  populateRect(16650, 23600, 18550, 25650, 130, 72, 225, 28, 52, 0.88, true)
  // Puxi Core: Bund rear, Nanjing Rd, People's Square, Jing'an
  populateRect(11400, 22400, 15850, 26800, 360, 34, 185, 26, 54, 0.52, true)
  // North Bund / Hongkou / Yangpu
  populateRect(16150, 20500, 21400, 23450, 200, 32, 155, 26, 52, 0.54, true)
  // Pudong Century Ave / Expo / Qiantan / Zhangjiang
  populateRect(16200, 25700, 24200, 31200, 300, 28, 135, 28, 56, 0.44, true)
  // Xujiahui / South Puxi
  populateRect(9900, 27000, 15500, 31400, 180, 30, 130, 28, 54, 0.42, false)
  // Waigaoqiao / Baoshan / Pudong North Coast (Shanghai combat theater urban backdrop!)
  populateRect(23200, 13100, 30800, 19800, 140, 22, 78, 30, 62, 0.30, false)

  return new Float32Array(out)
}
