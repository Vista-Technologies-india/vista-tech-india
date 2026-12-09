/**
 * Exact VT network geometry extracted 1:1 from the original attached
 * Vista Technologies logo (src/assets/vista-logo.jpg, 1024x1024).
 *
 * Emblem pixel bounds in source image:
 *   minX: 194, maxX: 881 (width ~687)
 *   minY: 179, maxY: 632 (height ~453)
 *
 * Normalized coordinates (nx, ny) are mapped to [-0.5, 0.5] around the
 * bounding-box center so the 3D projection scales crisply at any size.
 */

export const VT_SOURCE_SIZE = 1024

export const VT_EMBLEM_BOUNDS = {
  // Padded slightly around [194..881, 179..632] so outer nodes & glow never clip
  x: 172,
  y: 162,
  width: 732,
  height: 492,
}

const RAW_NODES = [
  // { id, x, y, r, z (3D depth), role }
  { id: 0, x: 211, y: 196, r: 16, z: 38, tier: 'primary' },   // V top-left outer
  { id: 1, x: 555, y: 196, r: 14, z: 32, tier: 'primary' },   // V/T top bridge
  { id: 2, x: 338, y: 194, r: 13, z: 24, tier: 'primary' },   // V top-left inner
  { id: 3, x: 867, y: 197, r: 13, z: 40, tier: 'primary' },   // T top-right outer
  { id: 4, x: 661, y: 271, r: 13, z: 26, tier: 'primary' },   // T stem top-left
  { id: 5, x: 736, y: 271, r: 13, z: 30, tier: 'primary' },   // T stem top-right
  { id: 6, x: 400, y: 312, r: 13, z: 14, tier: 'primary' },   // V upper-mid inner
  { id: 7, x: 283, y: 330, r: 13, z: 28, tier: 'primary' },   // V upper-mid outer
  { id: 8, x: 450, y: 406, r: 13, z: 34, tier: 'primary' },   // V center junction
  { id: 9, x: 407, y: 551, r: 13, z: 24, tier: 'primary' },   // V lower-left
  { id: 10, x: 661, y: 197, r: 12, z: 22, tier: 'primary' },  // T top bar mid-left
  { id: 11, x: 841, y: 271, r: 12, z: 30, tier: 'primary' },  // T top bar bottom-right
  { id: 12, x: 518, y: 275, r: 12, z: 18, tier: 'primary' },  // T left wing corner
  { id: 13, x: 661, y: 494, r: 12, z: 16, tier: 'primary' },  // T stem lower-left
  { id: 14, x: 519, y: 535, r: 12, z: 26, tier: 'primary' },  // V lower-right
  { id: 15, x: 661, y: 616, r: 12, z: 32, tier: 'primary' },  // T base left
  { id: 16, x: 736, y: 615, r: 12, z: 36, tier: 'primary' },  // T base right
  { id: 17, x: 660, y: 377, r: 11, z: 10, tier: 'secondary' },// T stem mid-left
  { id: 18, x: 735, y: 409, r: 11, z: 22, tier: 'secondary' },// T stem mid-right
  { id: 19, x: 357, y: 465, r: 10, z: 18, tier: 'secondary' },// V mid-lower outer
  { id: 20, x: 611, y: 349, r: 9, z: -12, tier: 'secondary' },// V right-arm upper-mid
  { id: 21, x: 446, y: 623, r: 9, z: 30, tier: 'secondary' }, // V tip left
  { id: 22, x: 475, y: 623, r: 9, z: 30, tier: 'secondary' }, // V tip right
  { id: 23, x: 571, y: 433, r: 8, z: -14, tier: 'secondary' },// V right-arm lower-mid
  { id: 24, x: 735, y: 498, r: 8, z: 18, tier: 'secondary' }, // T stem lower-right
  { id: 25, x: 759, y: 197, r: 7, z: 12, tier: 'detail' },    // T top bar mid-right
  { id: 26, x: 307, y: 273, r: 7, z: -22, tier: 'detail' },   // V upper-left interior bead
  { id: 27, x: 592, y: 272, r: 7, z: -18, tier: 'detail' },   // T left bar mid bead
  { id: 28, x: 382, y: 370, r: 6, z: -26, tier: 'detail' },   // V mid interior bead
  { id: 29, x: 434, y: 376, r: 5, z: -16, tier: 'detail' },   // V inner edge bead
  { id: 30, x: 694, y: 332, r: 4.5, z: -24, tier: 'detail' }, // T upper stem interior bead
  { id: 31, x: 574, y: 234, r: 4, z: -20, tier: 'detail' },   // T left-wing diagonal bead
  { id: 32, x: 711, y: 536, r: 4, z: -22, tier: 'detail' },   // T lower stem interior bead
]

export const VT_NODES = RAW_NODES.map((node) => ({
  ...node,
  // Normalized within [0..1] of VT_EMBLEM_BOUNDS
  u: (node.x - VT_EMBLEM_BOUNDS.x) / VT_EMBLEM_BOUNDS.width,
  v: (node.y - VT_EMBLEM_BOUNDS.y) / VT_EMBLEM_BOUNDS.height,
  // Relative radius scaled against emblem width
  nr: node.r / VT_EMBLEM_BOUNDS.width,
}))

export const VT_EDGES = [
  // V left & upper mesh
  [0, 2], [0, 7], [0, 26],
  [2, 6], [2, 26],
  [26, 7], [26, 6],
  [7, 6], [7, 19], [7, 28],
  [6, 28], [6, 29],
  [29, 8],
  [28, 8], [28, 19],
  [19, 8], [19, 9],
  [8, 9], [8, 14],
  [9, 14], [9, 21],
  [14, 21], [14, 22], [21, 22],
  // V right diagonal arm (connecting into T junction)
  [8, 12], [12, 1], [1, 31], [31, 27], [12, 27], [27, 4],
  [14, 23], [23, 20], [20, 4],
  // T top crossbar
  [1, 10], [10, 25], [25, 3],
  [10, 4], [10, 5],
  [25, 5], [3, 5], [3, 11],
  [4, 5], [5, 11],
  // T vertical stem
  [4, 17], [5, 18], [5, 30], [30, 17],
  [17, 18], [17, 13], [13, 18], [18, 24],
  [13, 15], [15, 18], [15, 32], [32, 24],
  [24, 16], [15, 16],
]
