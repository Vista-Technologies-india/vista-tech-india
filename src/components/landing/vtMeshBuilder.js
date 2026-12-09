import { VT_NODES, VT_EMBLEM_BOUNDS, VT_SOURCE_SIZE } from '../../data/vtLogoGeometry'

/**
 * Builds a clean, seamless Delaunay triangle mesh anchored directly to the
 * 33 VT logo nodes plus 12 perimeter points so warping any VT node stretches
 * the original vista-logo.jpg texture smoothly without seams or duplicate layers.
 */
export function buildVTMesh() {
  const perimeter = [
    { u: -0.04, v: -0.04 },
    { u: 0.33, v: -0.04 },
    { u: 0.66, v: -0.04 },
    { u: 1.04, v: -0.04 },
    { u: 1.04, v: 0.48 },
    { u: 1.04, v: 1.0 },
    { u: 0.66, v: 1.0 },
    { u: 0.33, v: 1.0 },
    { u: -0.04, v: 1.0 },
    { u: -0.04, v: 0.48 },
    // Mid-gap anchor between V and T to keep center clean
    { u: 0.48, v: 0.08 },
    { u: 0.48, v: 0.96 },
  ]

  const vertices = [
    ...VT_NODES.map((n, idx) => ({
      id: idx,
      u: n.u,
      v: n.v,
      z: n.z,
      isNode: true,
    })),
    ...perimeter.map((p, idx) => ({
      id: VT_NODES.length + idx,
      u: p.u,
      v: p.v,
      z: 0,
      isNode: false,
    })),
  ]

  // Compute exact UV coordinates inside 1024x1024 vista-logo.jpg
  for (const vtx of vertices) {
    vtx.texU = (VT_EMBLEM_BOUNDS.x + vtx.u * VT_EMBLEM_BOUNDS.width) / VT_SOURCE_SIZE
    vtx.texV = (VT_EMBLEM_BOUNDS.y + vtx.v * VT_EMBLEM_BOUNDS.height) / VT_SOURCE_SIZE
  }

  // Bowyer-Watson Delaunay triangulation on 2D (u, v)
  const superTri = [
    { u: -4, v: -4, superIdx: -1 },
    { u: 6, v: -4, superIdx: -2 },
    { u: 0.5, v: 6, superIdx: -3 },
  ]
  const allPts = [...vertices, ...superTri]
  let triangles = [[vertices.length, vertices.length + 1, vertices.length + 2]]

  const inCircumcircle = (p, a, b, c) => {
    const ax = a.u - p.u
    const ay = a.v - p.v
    const bx = b.u - p.u
    const by = b.v - p.v
    const cx = c.u - p.u
    const cy = c.v - p.v

    const det =
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
      (bx * bx + by * by) * (ax * cy - cx * ay) +
      (cx * cx + cy * cy) * (ax * by - bx * ay)

    const orient = (b.u - a.u) * (c.v - a.v) - (b.v - a.v) * (c.u - a.u)
    return orient > 0 ? det > 1e-10 : det < -1e-10
  }

  for (let i = 0; i < vertices.length; i++) {
    const p = allPts[i]
    const bad = []
    const good = []

    for (const tri of triangles) {
      if (inCircumcircle(p, allPts[tri[0]], allPts[tri[1]], allPts[tri[2]])) {
        bad.push(tri)
      } else {
        good.push(tri)
      }
    }

    const edges = []
    for (const tri of bad) {
      const triEdges = [
        [tri[0], tri[1]],
        [tri[1], tri[2]],
        [tri[2], tri[0]],
      ]
      for (const [e0, e1] of triEdges) {
        const shared = bad.some(
          (other) =>
            other !== tri &&
            ((other.includes(e0) && other.includes(e1)))
        )
        if (!shared) edges.push([e0, e1])
      }
    }

    triangles = [...good, ...edges.map(([e0, e1]) => [e0, e1, i])]
  }

  const indices = []
  for (const tri of triangles) {
    if (tri[0] < vertices.length && tri[1] < vertices.length && tri[2] < vertices.length) {
      indices.push(tri[0], tri[1], tri[2])
    }
  }

  return {
    vertices,
    indices: new Uint16Array(indices),
  }
}

export function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Samples actual bright pixels from the loaded original vista-logo.jpg image
 * so scatter particles originate directly from the single original logo.
 */
export function sampleLogoParticles(img) {
  const sampleW = 180
  const sampleH = 120
  const off = document.createElement('canvas')
  off.width = sampleW
  off.height = sampleH
  const ctx = off.getContext('2d')
  if (!ctx) return []

  ctx.drawImage(
    img,
    VT_EMBLEM_BOUNDS.x,
    VT_EMBLEM_BOUNDS.y,
    VT_EMBLEM_BOUNDS.width,
    VT_EMBLEM_BOUNDS.height,
    0,
    0,
    sampleW,
    sampleH
  )

  const data = ctx.getImageData(0, 0, sampleW, sampleH).data
  const candidates = []

  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      const idx = (y * sampleW + x) * 4
      const luma = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114
      if (luma > 135) {
        candidates.push({
          u: x / (sampleW - 1),
          v: y / (sampleH - 1),
          luma: luma / 255,
        })
      }
    }
  }

  // Evenly thin candidates to ~260 crisp particles
  const maxParticles = 260
  const step = Math.max(1, candidates.length / maxParticles)
  const particles = []

  for (let i = 0; i < candidates.length && particles.length < maxParticles; i += step) {
    const c = candidates[Math.floor(i)]
    const seed = particles.length * 19 + 7
    const centerBias =
      Math.abs(c.u - 0.48) < 0.025
        ? particles.length % 2 === 0
          ? -1
          : 1
        : c.u < 0.48
          ? -1
          : 1

    particles.push({
      u: c.u,
      v: c.v,
      z: (seededRandom(seed) - 0.5) * 32,
      dirX: centerBias,
      speedMult: 0.68 + seededRandom(seed + 1) * 0.72,
      driftY: (seededRandom(seed + 2) - 0.5) * 0.3,
      delay: seededRandom(seed + 3) * 0.22,
      size: 2.2 + seededRandom(seed + 4) * 2.4,
      baseAlpha: 0.72 + c.luma * 0.28,
      phase: seededRandom(seed + 5) * Math.PI * 2,
      colorMode: particles.length % 3, // 0: cyan, 1: electric blue, 2: soft white
    })
  }

  return particles
}
