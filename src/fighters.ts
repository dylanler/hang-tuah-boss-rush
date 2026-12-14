import * as T from 'three'
import {
  PI,
  tau,
  type Vec,
  group,
  ball,
  jewel,
  box,
  torus,
  cyl,
  shape,
  form,
  sweep,
  surface,
  batch,
  metal,
  basic,
  bronze,
  gold,
  steel,
  iron,
  black,
  hide,
  skin,
  red,
  wine,
  fire,
  hot,
  shine,
  glow,
  shadow,
  random,
  v,
} from './art'

const obsidian = metal(0x393442, 0.63, 0.33),
  ash = metal(0x29232a, 0.24),
  cloth = metal(0x192032, 0.09, 0.72)
const thread = metal(0xe69839, 0.38, 0.5),
  ember = basic(2.65, 0.104, 0.009)
const signs = [-1, 1]
type Joint = T.Group

function scrolls(p: Joint, x: number, y: number, z: number, size: number, m: T.Material) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  for (const s of signs) {
    sweep(
      g,
      m,
      [
        [0, -0.85, 0],
        [s * 0.31, -0.42, 0],
        [s * 0.66, -0.32, 0],
        [s * 0.76, 0.03, 0],
        [s * 0.48, 0.23, 0],
        [s * 0.35, 0.01, 0.01],
        [s * 0.52, -0.09, 0.01],
      ],
      0.062,
      0.009,
    )
    sweep(
      g,
      m,
      [
        [s * 0.72, -0.46, 0],
        [s * 0.96, 0.1, 0],
        [s * 0.54, 0.61, 0],
        [s * 0.29, 0.8, 0],
        [0, 1.35, 0],
      ],
      0.064,
      0.004,
    )
    sweep(
      g,
      m,
      [
        [s * 0.19, -0.37, 0],
        [s * 0.21, 0.28, 0],
        [0, 0.73, 0],
      ],
      0.043,
      0.009,
    )
  }
  jewel(g, m, 0, 0, 0, 0.125, 0.44, 0.1)
}
function folded(p: Joint, y: number, w: number, d: number, h: number, m: T.Material, angle = 0) {
  const g = group(p, 0, y)
  g.rotation.z = angle
  form(
    g,
    m,
    [
      [-h * 0.5, w * 0.89, d * 0.9],
      [-h * 0.38, w, d],
      [h * 0.35, w, d],
      [h * 0.5, w * 0.9, d * 0.9],
    ],
    0,
    20,
  )
  return g
}
function warriorHead(p: Joint) {
  ball(p, skin, 0, 0.015, 0.01, 0.111, 0.145, 0.104)
  ball(p, black, 0, 0.061, -0.029, 0.128, 0.145, 0.119)
  ball(p, skin, 0, 0.006, 0.098, 0.023, 0.039, 0.031)
  for (const s of signs) {
    ball(p, skin, 0.105 * s, 0, 0, 0.023, 0.034, 0.021)
    sweep(
      p,
      black,
      [
        [s * 0.015, 0.032, 0.109],
        [s * 0.058, 0.043, 0.102],
        [s * 0.086, 0.041, 0.07],
      ],
      0.011,
      0.003,
    )
    ball(p, black, s * 0.042, 0.022, 0.105, 0.019, 0.005, 0.005)
    torus(p, gold, s * 0.116, -0.032, 0.011, 0.015, 0.004)
    for (let j = 0; j < 6; j++) {
      const x = s * (0.045 + j * 0.012),
        z = -0.12 + 0.014 * j
      sweep(
        p,
        black,
        [
          [x, 0.08, z * 0.7],
          [x * 1.09, -0.045, z],
          [x * 0.84, -0.153, z - 0.018],
          [x * 0.69, -0.235 + random() * 0.085, z - 0.054],
        ],
        0.029,
        0,
      )
    }
  }
  folded(p, 0.071, 0.142, 0.145, 0.074, black, -0.11)
  for (let j = 0; j < 3; j++) {
    folded(p, 0.079 + j * 0.022, 0.146 - j * 0.002, 0.146, 0.027, j === 1 ? bronze : cloth, 0.185)
    folded(p, 0.072 + j * 0.022, 0.148 - j * 0.002, 0.147, 0.006, gold, 0.185)
  }
  // The folded point of the tanjak.
  const rim: Vec[] = [
    [-0.134, 0.102, -0.054],
    [-0.087, 0.207, -0.075],
    [-0.148, 0.323, -0.041],
    [0.007, 0.238, 0.022],
    [0.128, 0.13, 0.052],
    [0.09, 0.084, 0.06],
  ]
  for (const s of signs) {
    shape(
      p,
      cloth,
      surface(5, 5, (u, t) => {
        const a = rim[Math.round(u * 5)]
        return [
          a[0] * t,
          0.098 + (a[1] - 0.098) * t,
          a[2] + s * (1 - t) * 0.118 + 0.011 * Math.sin(6 * u),
        ]
      }),
    )
    sweep(
      p,
      thread,
      rim.map(([x, y, z]) => [x, y, z + s * 0.002]),
      0.008,
      0.003,
    )
  }
  for (let i = 0; i < 4; i++) {
    sweep(
      p,
      i === 0 ? gold : bronze,
      [
        [0.107, 0.091, -0.088],
        [-0.013, 0.128 + i * 0.021, -0.134 + i * 0.014],
        [-0.1, 0.181 + i * 0.027, -0.083],
        [-0.141, 0.31, -0.043],
      ],
      0.004,
      0.0018,
    )
  }
  jewel(p, gold, -0.066, 0.122, -0.139, 0.031, 0.054, 0.018)
  jewel(p, red, -0.066, 0.122, -0.155, 0.016, 0.029, 0.012)
}
function demonHead(p: Joint) {
  ball(p, black, 0, 0.01, 0.015, 0.145, 0.172, 0.139)
  form(
    p,
    obsidian,
    [
      [-0.023, 0.163, 0.148],
      [0.115, 0.155, 0.151],
      [0.18, 0.108, 0.102],
      [0.247, 0.001, 0.001],
    ],
    0.07,
  )
  for (const s of signs) {
    const cheek = group(p, 0.1 * s, -0.041, 0.105)
    cheek.rotation.z = -s * 0.31
    jewel(cheek, bronze, 0, 0, 0, 0.068, 0.123, 0.049)
    jewel(cheek, iron, 0, -0.012, 0.008, 0.063, 0.12, 0.053)
    // Eye slit and the engraved brow above it.
    const eye = ball(p, fire, 0.061 * s, 0.004, 0.151, 0.055, 0.017, 0.016)
    eye.rotation.z = 0.34 * s
    ball(p, hot, 0.052 * s, 0.004, 0.165, 0.031, 0.008, 0.006).rotation.z = 0.34 * s
    sweep(
      p,
      bronze,
      [
        [0, 0.02, 0.173],
        [s * 0.091, 0.049, 0.167],
        [s * 0.159, 0.089, 0.119],
        [s * 0.201, 0.175, 0.069],
      ],
      0.031,
      0,
    )
    sweep(
      p,
      gold,
      [
        [0.016 * s, 0.043, 0.184],
        [s * 0.098, 0.066, 0.161],
        [s * 0.174, 0.127, 0.095],
      ],
      0.008,
      0.002,
    )
    sweep(
      p,
      bronze,
      [
        [s * 0.081, -0.113, 0.096],
        [s * 0.124, -0.052, 0.159],
        [s * 0.156, 0.031, 0.181],
      ],
      0.029,
      0,
    )
    sweep(
      p,
      gold,
      [
        [s * 0.067, -0.039, 0.153],
        [s * 0.068, -0.084, 0.19],
        [s * 0.044, -0.134, 0.182],
      ],
      0.021,
      0.001,
    )
    for (let i = 0; i < 3; i++) {
      const x = s * (0.011 + i * 0.018)
      cyl(p, bronze, x, -0.064, 0.161, 0.001, 0.042 - i * 0.005, 0.012, 5)
      cyl(p, steel, x, -0.102, 0.155, 0.012, 0.034, 0.001, 5)
    }
    for (let i = 0; i < 3; i++) {
      const h = group(p, s * (0.106 + i * 0.016), -0.109 - i * 0.043, 0.01)
      h.rotation.z = s * 0.27
      jewel(h, obsidian, 0, 0, 0, 0.068, 0.108, 0.104)
    }
    // Gilded sweeping horns, smaller secondary crest.
    sweep(
      p,
      obsidian,
      [
        [s * 0.098, 0.097, 0],
        [s * 0.223, 0.143, -0.015],
        [s * 0.315, 0.241, -0.057],
        [s * 0.349, 0.36, -0.093],
        [s * 0.334, 0.448, -0.05],
      ],
      0.084,
      0,
      10,
      16,
    )
    sweep(
      p,
      bronze,
      [
        [s * 0.121, 0.078, 0.04],
        [s * 0.238, 0.134, 0.033],
        [s * 0.313, 0.217, -0.022],
        [s * 0.344, 0.348, -0.073],
        [s * 0.334, 0.448, -0.05],
      ],
      0.026,
      0.001,
    )
    for (let j = 0; j < 4; j++) {
      const b = torus(
        p,
        bronze,
        s * (0.165 + j * 0.034),
        0.12 + j * 0.026,
        -j * 0.014,
        0.074 - j * 0.009,
        0.009,
      )
      b.rotation.set(0, PI / 2, 0.43 + j * 0.14)
    }
    sweep(
      p,
      bronze,
      [
        [s * 0.064, 0.111, -0.041],
        [s * 0.129, 0.224, -0.089],
        [s * 0.153, 0.334, -0.115],
      ],
      0.05,
      0,
    )
    sweep(
      p,
      ember,
      [
        [s * 0.016, 0.061, 0.162],
        [s * 0.063, 0.129, 0.144],
        [s * 0.052, 0.179, 0.104],
      ],
      0.007,
      0.003,
    )
  }
  jewel(p, bronze, 0, 0.061, 0.151, 0.049, 0.145, 0.043)
  jewel(p, gold, 0, 0.174, 0.13, 0.061, 0.156, 0.036)
  jewel(p, fire, 0, 0.153, 0.172, 0.021, 0.071, 0.012)
  jewel(p, obsidian, 0, -0.133, 0.12, 0.08, 0.103, 0.049)
  jewel(p, bronze, 0, -0.153, 0.154, 0.036, 0.094, 0.024)
  jewel(p, ember, 0, -0.14, 0.18, 0.009, 0.047, 0.009)
}
function chest(p: Joint, big: boolean) {
  const k = big ? 1.32 : 1
  const core = group(p)
  core.scale.set(k, 1, k)
  form(
    core,
    big ? ash : cloth,
    [
      [-0.04, 0.136, 0.103],
      [0.07, 0.164, 0.117],
      [0.19, 0.148, 0.111],
      [0.267, 0.162, 0.116],
      [0.398, 0.211, 0.132],
      [0.505, 0.224, 0.132],
      [0.568, 0.199, 0.094],
      [0.61, 0.08, 0.084],
    ],
    0.048,
  )
  cyl(core, big ? black : skin, 0, 0.617, 0, 0.076, 0.125, 0.082)
  for (let j = 0; j < 4; j++) {
    const w = 0.166 + j * 0.009,
      y = 0.171 + j * 0.045
    folded(core, y, w, w * 0.73, 0.08, big ? iron : hide)
    folded(core, y - 0.03, w * 1.016, w * 0.74, 0.012, bronze)
  }
  for (const s of signs) {
    for (let j = 0; j < 3; j++) {
      const a = group(core, 0.113 * s, 0.359 + 0.057 * j, 0.055)
      a.rotation.z = s * (0.33 - j * 0.046)
      ball(a, big ? obsidian : iron, 0, 0, 0, 0.122, 0.079, 0.103)
      sweep(
        a,
        bronze,
        [
          [-s * 0.101, -0.043, 0.021],
          [-s * 0.038, -0.057, 0.072],
          [s * 0.052, -0.052, 0.069],
          [s * 0.114, -0.024, 0.023],
        ],
        0.011,
        0.006,
      )
      if (big && j !== 0) {
        sweep(
          a,
          ember,
          [
            [s * 0.022, -0.014, 0.102],
            [s * 0.044, -0.02, 0.095],
            [s * 0.056, 0.018, 0.093],
            [s * 0.085, 0.014, 0.076],
          ],
          0.004,
          0.002,
        )
      }
      if (big)
        sweep(
          a,
          ember,
          [
            [-s * 0.09, -0.025, 0.061],
            [-s * 0.048, -0.052, 0.08],
            [s * 0.012, -0.028, 0.098],
            [s * 0.048, -0.044, 0.081],
            [s * 0.107, -0.016, 0.049],
          ],
          0.007,
          0.002,
        )
    }
    sweep(
      core,
      bronze,
      [
        [s * 0.23, 0.511, 0],
        [s * 0.143, 0.559, -0.09],
        [s * 0.118, 0.48, -0.138],
        [s * 0.102, 0.341, -0.118],
        [s * 0.125, 0.177, -0.077],
      ],
      0.034,
      0.017,
    )
    sweep(
      core,
      gold,
      [
        [s * 0.23, 0.511, 0],
        [s * 0.146, 0.56, -0.116],
        [s * 0.102, 0.484, -0.159],
        [s * 0.09, 0.334, -0.131],
        [s * 0.125, 0.177, -0.093],
      ],
      0.006,
      0.004,
    )
    for (let j = 0; j < 3; j++) {
      jewel(core, gold, s * (0.095 + 0.006 * j), 0.365 + 0.032 * j, -0.158, 0.009, 0.014, 0.005)
    }
  }
  if (big) {
    for (const s of signs) {
      sweep(
        core,
        bronze,
        [
          [0, 0.316, 0.15],
          [s * 0.104, 0.449, 0.165],
          [s * 0.179, 0.513, 0.136],
          [s * 0.212, 0.616, 0.044],
        ],
        0.017,
        0.007,
      )
      sweep(
        core,
        fire,
        [
          [0, 0.346, 0.164],
          [s * 0.06, 0.406, 0.166],
          [s * 0.083, 0.462, 0.17],
          [s * 0.153, 0.496, 0.154],
        ],
        0.009,
        0.002,
      )
      for (let i = 0; i < 4; i++) {
        sweep(
          core,
          ember,
          [
            [0, 0.345 - i * 0.043, 0.135],
            [s * 0.061, 0.301 - i * 0.038, 0.134],
            [s * 0.115, 0.315 - i * 0.038, 0.104],
          ],
          0.004,
          0.0015,
        )
      }
    }
    jewel(core, bronze, 0, 0.451, 0.169, 0.096, 0.147, 0.053)
    jewel(core, black, 0, 0.451, 0.192, 0.079, 0.116, 0.053)
    jewel(core, fire, 0, 0.451, 0.218, 0.045, 0.093, 0.033)
    jewel(core, hot, 0, 0.451, 0.235, 0.022, 0.059, 0.021)
    folded(core, 0.562, 0.196, 0.137, 0.069, wine)
  } else {
    scrolls(core, 0, 0.42, -0.142, 0.091, thread)
    // Embroidered selvedge across the back of the tunic.
    for (const s of signs) {
      sweep(
        core,
        thread,
        [
          [s * 0.119, 0.323, -0.113],
          [s * 0.054, 0.313, -0.145],
          [0, 0.264, -0.144],
        ],
        0.007,
        0.003,
      )
      sweep(
        core,
        thread,
        [
          [s * 0.132, 0.307, -0.086],
          [s * 0.069, 0.279, -0.13],
          [0, 0.218, -0.141],
        ],
        0.005,
        0.004,
      )
      for (let j = 0; j < 5; j++)
        jewel(
          core,
          gold,
          s * (0.009 + 0.016 * j),
          0.255 + 0.012 * j,
          -0.143 + j * 0.001,
          0.006,
          0.009,
          0.006,
        )
    }
    sweep(
      core,
      red,
      [
        [-0.213, 0.551, 0.02],
        [-0.11, 0.533, -0.132],
        [0.011, 0.486, -0.168],
        [0.17, 0.502, -0.121],
        [0.223, 0.549, 0.024],
      ],
      0.053,
      0.038,
    )
    folded(core, 0.594, 0.135, 0.129, 0.085, red, -0.06)
    folded(core, 0.568, 0.165, 0.141, 0.053, wine, 0.06)
    folded(core, 0.6, 0.142, 0.143, 0.017, red, 0.14)
  }
}
function skirt(p: Joint, big: boolean) {
  const k = big ? 1.38 : 1
  const g = group(p)
  g.scale.set(k, 1, k)
  form(
    g,
    big ? wine : cloth,
    [
      [-0.25, 0.298, 0.201],
      [-0.21, 0.302, 0.205],
      [-0.135, 0.265, 0.185],
      [0.023, 0.192, 0.141],
      [0.087, 0.164, 0.122],
    ],
    0.118,
    44,
  )
  for (let j = 0; j < 3; j++)
    folded(
      g,
      0.047 + j * 0.034,
      0.195 - j * 0.007,
      0.15 - j * 0.004,
      0.047,
      j === 1 ? red : wine,
      0.061 - j * 0.036,
    )
  folded(g, 0.141, 0.18, 0.139, 0.052, black)
  folded(g, 0.153, 0.181, 0.14, 0.012, thread)
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14
    const t = group(g)
    t.rotation.y = a
    jewel(t, gold, 0, 0.134, 0.146 + 0.037 * Math.abs(Math.sin(a)), 0.026, 0.028, 0.009)
    if (j % 2 === 0) {
      const top = group(t, 0, 0.043, 0.136 + 0.06 * Math.abs(Math.sin(a)))
      top.rotation.x = -0.33
      const length = (j % 7 === 0 ? 0.46 : 0.3) + random() * 0.056
      for (let i = 0; i < 3; i++) {
        const y = (-(i + 0.8) * length) / 3
        const slat = group(top, 0, y, 0.008 * i)
        jewel(slat, bronze, 0, 0, 0, 0.096, length * 0.386, 0.027)
        jewel(slat, big ? iron : cloth, 0, 0.011, 0.002, 0.091, length * 0.368, 0.031)
        if (big) jewel(slat, ember, 0, 0.008, 0.034, 0.009, 0.042, 0.004)
      }
      if (!big) scrolls(top, 0, -0.19, 0.056, 0.087, thread)
    }
  }
  jewel(g, gold, 0, 0.113, 0.174, 0.071, 0.084, 0.027)
  jewel(g, big ? fire : red, 0, 0.114, 0.2, 0.032, 0.047, 0.017)
  if (!big) {
    const belt = group(g, -0.128, 0.111, -0.106)
    belt.rotation.z = -0.96
    cyl(belt, hide, 0, -0.28, 0, 0.029, 0.59, 0.043)
    for (const y of [-0.58, -0.49, -0.076, -0.031, 0])
      cyl(belt, bronze, 0, y, 0, y < -0.1 ? 0.036 : 0.047, 0.023)
  }
}
function arm(p: Joint, s: number, big: boolean) {
  const upper = group(p)
  upper.scale.setScalar(big ? 1.32 : 1)
  form(
    upper,
    big ? ash : cloth,
    [
      [-0.258, 0.076],
      [-0.233, 0.085],
      [-0.161, 0.103],
      [-0.013, 0.092],
      [0.057, 0.07],
    ],
    0.084,
  )
  folded(upper, -0.199, 0.091, 0.092, 0.026, bronze)
  folded(upper, -0.226, 0.088, 0.087, 0.021, wine)
  const shoulder = group(upper, 0.037 * s, 0.015)
  shoulder.rotation.z = -s * 0.16
  for (let j = 0; j < 3; j++) {
    const r = (big ? 0.168 : 0.129) - j * 0.012,
      y = -0.055 + j * 0.044
    form(
      shoulder,
      big ? obsidian : iron,
      [
        [y - 0.032, r * 0.8, r * 0.82],
        [y - 0.01, r, r * 0.95],
        [y + 0.036, r * 0.87, r * 0.86],
        [y + 0.073, r * 0.4, r * 0.4],
        [y + 0.084, 0, 0],
      ],
      0.047,
      16,
    )
    folded(shoulder, y - 0.012, r * 1.013, r * 0.978, 0.016, bronze)
    if (big) folded(shoulder, y + 0.003, r, r * 0.974, 0.008, ember)
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9
      jewel(shoulder, gold, Math.sin(a) * r, y - 0.009, Math.cos(a) * r * 0.978, 0.009, 0.014, 0.009)
    }
  }
  if (big) {
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.81,
        x = Math.cos(a) * s,
        z = Math.sin(a)
      sweep(
        shoulder,
        obsidian,
        [
          [x * 0.051, 0.041, z * 0.063],
          [x * 0.145, 0.112, z * 0.102],
          [x * 0.214, 0.213 - i * 0.009, z * 0.164],
        ],
        0.052,
        0,
      )
      sweep(
        shoulder,
        bronze,
        [
          [x * 0.078, 0.051, z * 0.08 + 0.023],
          [x * 0.154, 0.113, z * 0.103 + 0.017],
          [x * 0.214, 0.213 - i * 0.009, z * 0.164],
        ],
        0.012,
        0.001,
      )
    }
    sweep(
      shoulder,
      bronze,
      [
        [0, 0.073, 0],
        [s * 0.04, 0.193, -0.042],
        [s * 0.101, 0.303, -0.121],
      ],
      0.052,
      0,
    )
    scrolls(shoulder, 0, 0.008, 0.162, 0.068, gold)
  } else {
    scrolls(shoulder, 0, 0.001, -0.129, 0.054, gold)
  }
}
function gauntlet(p: Joint, big: boolean) {
  const g = group(p)
  g.scale.setScalar(big ? 1.29 : 1)
  ball(g, big ? ash : skin, 0, -0.105, 0, 0.066, 0.193, 0.065)
  ball(g, iron, 0, 0, -0.015, 0.086, 0.086, 0.088)
  form(
    g,
    big ? iron : hide,
    [
      [-0.266, 0.044],
      [-0.232, 0.064],
      [-0.14, 0.074],
      [-0.055, 0.091],
      [-0.031, 0.083],
    ],
    0.03,
  )
  for (const y of [-0.24, -0.215, -0.096, -0.06]) {
    const r = 0.063 + (0.25 + y) * 0.151
    folded(g, y, r, r, 0.019, bronze)
  }
  if (big) {
    for (const s of signs) {
      sweep(
        g,
        ember,
        [
          [s * 0.062, -0.061, 0.066],
          [s * 0.036, -0.099, 0.075],
          [s * 0.047, -0.141, 0.064],
          [s * 0.014, -0.178, 0.071],
          [s * 0.016, -0.22, 0.068],
        ],
        0.006,
        0.002,
      )
      sweep(
        g,
        bronze,
        [
          [0, -0.083, 0.101],
          [s * 0.031, -0.157, 0.076],
          [0, -0.202, 0.071],
        ],
        0.007,
        0.003,
      )
    }
  }
  for (const s of signs) {
    jewel(g, bronze, s * 0.064, -0.134, 0, 0.029, 0.154, 0.069)
    jewel(g, obsidian, s * 0.077, -0.129, 0, 0.023, 0.145, 0.059)
    jewel(g, big ? fire : gold, s * 0.095, -0.126, 0, 0.008, 0.081, 0.016)
  }
  const m = big ? iron : skin
  ball(g, m, 0, -0.303, 0, 0.068, 0.082, 0.069)
  for (let j = 0; j < 4; j++) ball(g, m, 0, -0.263 - j * 0.024, 0.046, 0.052, 0.016, 0.035)
  ball(g, m, 0, -0.292, 0.054, 0.061, 0.028, 0.024).rotation.z = 0.58
}
function thigh(p: Joint, big: boolean) {
  form(
    p,
    big ? ash : cloth,
    [
      [-0.438, 0.064, 0.061],
      [-0.358, 0.104],
      [-0.311, 0.135],
      [-0.286, 0.143],
      [-0.242, 0.127],
      [-0.116, 0.132],
      [-0.034, 0.111],
      [0.062, 0.095],
    ],
    0.1,
    28,
  )
  folded(p, -0.316, 0.132, 0.132, 0.03, wine)
  folded(p, -0.34, 0.117, 0.117, 0.016, bronze)
}
function boot(p: Joint, big: boolean) {
  ball(p, black, 0, -0.018, 0, 0.101, 0.111, 0.093)
  form(
    p,
    big ? iron : hide,
    [
      [-0.409, 0.073],
      [-0.333, 0.078],
      [-0.207, 0.084],
      [-0.127, 0.104],
      [-0.031, 0.094],
    ],
    0.047,
  )
  for (const y of [-0.32, -0.288, -0.119, -0.081])
    folded(p, y, y < -0.2 ? 0.084 : 0.111, y < -0.2 ? 0.084 : 0.111, 0.023, bronze)
  jewel(p, bronze, 0, -0.163, 0.083, 0.088, 0.213, 0.034)
  jewel(p, iron, 0, -0.163, 0.092, 0.077, 0.204, 0.041)
  jewel(p, big ? fire : gold, 0, -0.127, 0.126, 0.014, 0.107, 0.012)
  jewel(p, bronze, 0, -0.003, 0.081, 0.108, 0.128, 0.051)
  jewel(p, obsidian, 0, -0.011, 0.099, 0.102, 0.122, 0.059)
  const foot = group(p, 0, -0.39, 0.053)
  foot.name = 'foot'
  ball(foot, black, 0, 0, 0.009, 0.096, 0.079, 0.163)
  ball(foot, big ? steel : hide, 0, -0.017, 0.081, 0.104, 0.062, 0.112)
  ball(foot, black, 0, -0.051, 0.009, 0.103, 0.036, 0.186)
  for (let i = 0; i < 3; i++)
    box(foot, bronze, 0, 0.036 - i * 0.01, 0.061 + i * 0.039, 0.172, 0.022, 0.025).rotation.x = 0.2
}
function keris(p: Joint) {
  cyl(p, hide, 0, 0, 0, 0.024, 0.31, 0.031)
  sweep(
    p,
    bronze,
    [
      [0, -0.089, 0],
      [0, -0.167, 0.014],
      [-0.028, -0.213, 0.043],
      [-0.054, -0.18, 0.067],
    ],
    0.037,
    0.013,
  )
  for (const y of [0.093, 0.108, 0.122]) cyl(p, gold, 0, y, 0, 0.044, 0.013, 0.049)
  jewel(p, bronze, 0.028, 0.151, 0, 0.152, 0.052, 0.041)
  for (const s of signs)
    sweep(
      p,
      gold,
      [
        [0.007, 0.127, 0],
        [s * 0.066, 0.133, 0],
        [s * 0.123, 0.193, 0],
        [s * 0.105, 0.202, 0],
      ],
      0.024,
      0.001,
    )
  const blade = (t: number) => Math.sin(t * 9 * PI) * 0.024 * (1 - t) ** 0.64
  const width = (t: number) => 0.042 * (1 - t) ** 0.52 + 0.047 * Math.exp(-t * 24)
  for (const s of signs) {
    shape(
      p,
      s > 0 ? shine : hot,
      surface(2, 80, (u, t) => [
        blade(t) + (2 * u - 1) * width(t),
        0.16 + t * 0.94,
        s * Math.sin(PI * u) * 0.014 * (1 - t),
      ]),
    )
    shape(
      p,
      bronze,
      surface(2, 80, (u, t) => [
        blade(t) + (2 * u - 1) * width(t) * 0.38,
        0.16 + t * 0.89,
        s * 0.015 * (1 - t),
      ]),
    )
  }
}
function mace(p: Joint) {
  cyl(p, iron, 0, 0.387, 0, 0.043, 1.398, 0.054)
  for (let j = 0; j < 21; j++) {
    const y = j * 0.06 - 0.293
    cyl(p, j % 4 === 0 ? gold : bronze, 0, y, 0, 0.05 + (0.015 * j) / 21, 0.017)
  }
  jewel(p, bronze, 0, -0.324, 0, 0.082, 0.131, 0.082)
  for (const y of [0.29, 0.63, 0.768, 1.27]) {
    cyl(p, bronze, 0, y, 0, 0.083, 0.109, 0.076)
    cyl(p, fire, 0, y, 0, 0.086, 0.027)
  }
  form(
    p,
    fire,
    [
      [0.768, 0.07],
      [0.91, 0.243],
      [1.144, 0.244],
      [1.293, 0.11],
    ],
    0.09,
    12,
  )
  for (let j = 0; j < 9; j++) {
    const t = group(p)
    t.rotation.y = (j * tau) / 9
    for (let i = 0; i < 3; i++) {
      const plate = group(t, 0, 0.862 + i * 0.17, i === 1 ? 0.221 : 0.171)
      plate.rotation.x = (1 - i) * 0.55
      const shard = shape(plate, obsidian, new T.DodecahedronGeometry(1))
      shard.scale.set(0.078 + random() * 0.016, 0.121, 0.084)
      shard.rotation.z = random() * 0.32
      if (i === 1 || j % 2 === 0) {
        cyl(plate, bronze, 0, 0, 0.062, 0.083, 0.026, 0.075, 8).rotation.x = PI / 2
        cyl(plate, iron, 0, 0, 0.139, 0.079, 0.162, 0.001, 7).rotation.x = PI / 2
      }
      if (i === 1) {
        sweep(
          plate,
          ember,
          [
            [0.044, -0.024, 0.09],
            [0.011, -0.03, 0.161],
            [0.028, -0.017, 0.179],
            [0, -0.008, 0.195],
          ],
          0.008,
          0.002,
        )
      }
      sweep(
        plate,
        fire,
        [
          [-0.072, -0.058, 0.016],
          [-0.024, -0.058, 0.06],
          [0.01, -0.097, 0.04],
          [0.064, -0.072, 0.031],
        ],
        0.011,
        0.003,
      )
    }
  }
  for (const y of [0.788, 1.265]) {
    cyl(p, bronze, 0, y, 0, 0.184, 0.074, 0.174, 10)
    cyl(p, iron, 0, y, 0, 0.186, 0.043, 0.177, 10)
  }
  jewel(p, iron, 0, 1.32, 0, 0.139, 0.208, 0.139)
}

export type Pose =
  | 'idle'
  | 'slash'
  | 'roll'
  | 'parry'
  | 'balas'
  | 'mend'
  | 'ultimate'
  | 'hurt'
  | 'dead'
  | 'slam'
  | 'sweep'
  | 'rage'
  | 'stagger'
  | 'runes'
export interface Motion {
  pose: Pose
  t: number
  hit: number
  combo: number
  stride: number
  speed: number
  side: number
  phase: number
}
const up = v(0, 1, 0),
  tempQuat = new T.Quaternion(),
  dir = new T.Vector3()
const arc = (x: number) => Math.sin(PI * Math.min(1, Math.max(0, x)))
const ease = (x: number) => T.MathUtils.smoothstep(x, 0, 1)
export class Fighter {
  root: Joint
  body: Joint
  torso: Joint
  neck: Joint
  hand: Joint
  weapon: Joint
  tip: Joint
  core: Joint
  arms: Joint[] = []
  legs: Joint[] = []
  elbows: Joint[] = []
  knees: Joint[] = []
  feet: T.Mesh[] = []
  scarf: T.Mesh[] = []
  aura: T.Sprite[] = []
  lamp: T.PointLight
  constructor(
    parent: T.Scene,
    readonly big: boolean,
  ) {
    const root = (this.root = group(parent)),
      q = big ? 2.2 : 1
    root.scale.setScalar(q)
    shadow(root, 2.45, 1.63)
    const body = (this.body = group(root, 0, 0.8))
    const torso = (this.torso = group(body))
    chest(torso, big)
    batch(torso)
    this.core = group(torso, 0, 0.44, 0.321)
    this.neck = group(torso, 0, 0.751, 0.041)
    if (big) {
      demonHead(this.neck)
      batch(this.neck)
      for (const s of signs) glow(this.neck, s * 0.056, 0.008, 0.172, 0.235, 0xff3003, 0.78)
      this.aura.push(glow(torso, 0, 0.451, 0.32, 0.51, 0xff3603, 0.57))
    } else {
      warriorHead(this.neck)
      batch(this.neck)
    }
    const cloth = group(body)
    skirt(cloth, big)
    batch(cloth)
    for (const s of signs) {
      const leg = group(body, s * (big ? 0.171 : 0.134), 0, 0)
      const w = big ? 1.21 : 1
      const upper = group(leg)
      thigh(upper, big)
      batch(upper)
      upper.scale.set(w, 1, w)
      const knee = group(leg, 0, -0.39, 0)
      boot(knee, big)
      const footRig = knee.getObjectByName('foot')!
      knee.remove(footRig)
      batch(knee)
      knee.add(batch(footRig as Joint))
      knee.scale.set(w, 1, w)
      this.legs.push(leg)
      this.knees.push(knee)
      this.feet.push(shadow(root, 0.74, 0.83))
      const shoulder = group(torso, s * (big ? 0.326 : 0.224), 0.492, 0.01)
      arm(shoulder, s, big)
      batch(shoulder)
      const elbow = group(shoulder, 0, big ? -0.309 : -0.265, 0)
      gauntlet(elbow, big)
      batch(elbow)
      this.arms.push(shoulder)
      this.elbows.push(elbow)
      const tail = shape(
        torso,
        big ? wine : red,
        surface(30, 4, () => [0, 0, 0]),
      )
      tail.frustumCulled = false
      tail.castShadow = true
      this.scarf.push(tail)
    }
    this.hand = group(this.elbows[big ? 1 : 0], 0, big ? -0.393 : -0.312, 0.036)
    const weapon = (this.weapon = group(root))
    if (big) mace(weapon)
    else keris(weapon)
    batch(weapon)
    this.tip = group(weapon, 0, big ? 1.04 : 1.1, 0)
    if (big) {
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6
        this.aura.push(
          glow(weapon, 0.277 * Math.sin(a), 1.033, 0.277 * Math.cos(a), 0.882, 0xff3500, 0.42),
        )
      }
    } else {
      for (let i = 0; i < 6; i++)
        this.aura.push(glow(weapon, 0, 0.19 + i * 0.163, 0, 0.474, 0xffad00, 0.43))
      glow(weapon, 0, 1.092, 0, 0.12, 0xffe899, 0.9)
    }
    this.lamp = new T.PointLight(big ? 0xff4207 : 0xffb32b, big ? 12 : 1.25, big ? 5 : 2.26, 2)
    weapon.add(this.lamp)
    this.lamp.position.set(0, big ? 1.01 : 0.59, 0.12)
  }
  pose({ pose, t, hit, combo, speed, stride, side, phase }: Motion, time: number) {
    const b = this.big,
      breath = Math.sin(time * (b ? 2.34 : 2.9)),
      walk = Math.sin(stride) * speed
    const { body, torso, neck, arms, legs, elbows, knees, weapon } = this
    let lift = 0,
      bend = 0,
      twist = 0,
      lean = 0
    let ax = b ? 0.21 : 0.38,
      az = b ? 0.39 : 0.49,
      el = b ? -0.67 : -0.46
    let dx = b ? 0.93 : -0.87,
      dy = b ? -0.153 + 0.028 * breath : 0.22 + 0.03 * breath,
      dz = b ? 0.083 : -0.26
    let power = 0
    const resting = [ax, az, el, dx, dy, dz]
    if (pose === 'slash' || pose === 'ultimate') {
      const finisher = pose === 'ultimate',
        cross = combo === 1 ? -1 : 1
      const wind = ease(t / (hit - 0.12)),
        release = ease((t - hit + 0.151) / 0.302),
        back = ease((t - 0.68) / 0.32)
      const swing = wind - 2 * release + back
      twist = -cross * swing * 0.96
      const swipe = (release - 0.5) * 2.74 * cross
      lift = arc(t) * (finisher ? 0.13 : -0.086)
      ax = -1.29 * arc(t * 1.1)
      az = 0.16 + cross * swing * 0.51
      el = -0.29 - 0.55 * Math.abs(swing)
      bend = 0.34 * arc(t)
      dx = Math.sin(swipe)
      dz = Math.cos(swipe)
      dy = combo === 2 ? 1.3 * swing : cross * swing * 0.51
      if (finisher) {
        twist = -(tau * ease((t - 0.13) * 1.81))
        dx = -Math.cos(twist)
        dy = 0.08
        dz = Math.sin(twist)
        ax = -0.68
        az = 1.34
        power = arc(t) * 4
      }
    } else if (pose === 'balas') {
      // Drop under the mace, then uncoil into a rising diagonal cut.
      const draw = ease(t / 0.23)
      const cut = ease((t - hit + 0.2) / 0.4)
      const finish = ease((t - 0.65) / 0.35)
      const sweep = draw - 2 * cut + finish
      twist = -1.18 * sweep
      bend = 0.53 * (draw - cut)
      lean = -0.27 * arc(t)
      lift = -0.28 * (draw - cut) + 0.12 * (cut - finish)
      ax = -1.48 + sweep * 0.92
      az = 0.36 + sweep * 0.48
      el = -0.22 - 0.52 * Math.abs(sweep)
      dx = -0.91 * sweep
      dy = -0.86 * sweep + 0.13
      dz = 1.12 - 0.79 * Math.abs(sweep)
      power = 5 * arc(t)
    } else if (pose === 'mend') {
      const bow = arc(t)
      lift = -0.17 * bow
      bend = 0.31 * bow
      twist = -0.34 * bow
      ax = -0.21
      az = -0.52
      el = -1.87
      dx = 0
      dy = 1
      dz = 0.08
      power = 2 * bow
    } else if (pose === 'roll') {
      const spin = ease(t)
      body.rotation.x = spin * tau
      lift = -0.24 * arc(t) + 0.176 * arc(t) ** 8
      bend = 0.6 * arc(t)
      ax = -1
      az = 0.41
      el = -1.06
    } else if (pose === 'parry') {
      const e = arc(t) ** 0.45
      twist = -0.57 * e
      ax = -0.32
      az = -0.34
      el = -1.88
      dx = 0.51
      dy = 0.93
      dz = 0.1
      power = e
    } else if (pose === 'slam' || pose === 'sweep' || pose === 'runes') {
      const sweep = pose === 'sweep',
        magic = pose === 'runes'
      const wind = ease(t / (hit - 0.145)),
        release = ease((t - hit + (sweep ? 0.137 : 0.155)) / (sweep ? 0.252 : 0.192)),
        back = ease((t - 0.77) / 0.23)
      const cock = wind - release,
        low = release - back
      power = 2 * wind * (1 - back)
      twist = (sweep ? 1.19 : 0.57) * (cock - low)
      bend = -0.19 * cock + 0.45 * low
      ax = (sweep ? -0.37 : -2.44) * cock - 0.95 * low
      az = 0.4 + 0.57 * cock - 0.74 * low
      el = -0.71 - 0.24 * cock + 0.45 * low
      dx = 0.93 - 0.66 * cock - 1.02 * low
      dy = -0.19 + 1.2 * cock + 0.081 * low
      dz = 0.24 - 0.41 * cock + 0.84 * low
      if (sweep) {
        dx = 0.93 - 1.9 * low
        dy = -0.19 + 0.278 * cock + 0.22 * low
        dz = 0.27 + arc(release)
        az = 1.37 * cock - 0.62 * low + 0.35
      }
      lift = 0.047 * cock - 0.126 * low
      if (magic) power *= 1.52
    } else if (pose === 'rage') {
      const f = arc(t) ** 0.66
      power = 4 * f
      ax = -2.45 * f
      az = 1.1
      el = -0.46
      dy = f
      dz = 0.03
      bend = -0.274 * f
      lift = -0.058 * f
    } else if (pose === 'hurt' || pose === 'stagger') {
      const f = arc(t) ** 0.47
      bend = (b ? 0.55 : -0.31) * f
      lean = -0.21 * f
      lift = -(b ? 0.252 : 0.131) * f
      ax = 0.28
      el = -0.27
      twist = 0.32 * f
    } else if (pose === 'dead') {
      const f = ease(t)
      bend = 0.29 * f
      lean = -0.34 * f
      lift = -0.556 * f
      body.rotation.x = -PI * 0.51 * f
      dy = 0.02
    }
    if (pose !== 'dead' && pose !== 'roll') {
      body.rotation.x = 0
      const blend = ease(t / 0.14) * ease((1 - t) / 0.21)
      ;[ax, az, el, dx, dy, dz] = [ax, az, el, dx, dy, dz].map((x, i) =>
        T.MathUtils.lerp(resting[i], x, blend),
      )
    }
    body.position.y = (b ? 0.779 : 0.781) + lift + 0.009 * breath + 0.033 * Math.abs(walk)
    torso.rotation.set(
      (b ? 0.21 : 0.136) + bend + speed * 0.09,
      (b ? -0.078 : 0.351) + twist + walk * 0.182,
      lean - 0.058 * side,
    )
    neck.rotation.set(
      -torso.rotation.x * 0.51 + 0.04 * breath,
      pose === 'ultimate' ? -0.24 : -torso.rotation.y * 0.74,
      0,
    )
    for (let i = 0; i < 2; i++) {
      const s = signs[i]
      const step = s * walk
      const fold = pose === 'roll' ? 1.32 * arc(t) : 0
      const knee = Math.max(0.09, 0.444 + step * 0.47 + fold - lift * 2.19)
      legs[i].rotation.set(
        -knee * 0.62 + 0.22 * s * (1 - speed) - step * 0.77,
        0.127 * s,
        s * (0.395 - 0.096 * speed) + side * step * 0.5,
      )
      knees[i].rotation.set(knee, 0, 0.046 * s)
      knees[i].getObjectByName('foot')!.rotation.set(-knee - legs[i].rotation.x, 0, -legs[i].rotation.z)
      const foot = this.root.worldToLocal(knees[i].localToWorld(v(0, -0.414, 0.038)))
      this.feet[i].position.set(foot.x, 0.019, foot.z)
      if (i === (b ? 1 : 0)) {
        arms[i].rotation.set(ax + walk * 0.24, -s * 0.27, s * (az + 0.023 * breath), 'ZXY')
        elbows[i].rotation.set(el - 0.043 * breath, 0, 0.045 * s)
      } else {
        arms[i].rotation.set(
          (b ? 0.05 : -0.53) + walk * 0.39 - bend * 0.87,
          b ? 0.24 : -0.24,
          s * (b ? 0.64 : 1.06) + 0.03 * breath,
          'ZXY',
        )
        elbows[i].rotation.set((b ? -0.72 : -1.36) + walk * 0.23, 0, -s * 0.265)
        if (pose === 'rage') arms[i].rotation.set(ax, 0, -1.18)
      }
      const tail = this.scarf[i],
        pos = tail.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 31) / 30,
          d = Math.floor(j / 31) / 4 - 0.5
        const wave = Math.sin(7.5 * u - time * 4 + i * 2) * u
        const width = (b ? 0.323 : 0.151) * (1 - u * 0.39)
        const length = (i === 1 ? 0.771 : 1.044) * u
        if (b)
          pos.setXYZ(
            j,
            0.183 * s + width * d + wave * 0.089 + s * u * 0.142,
            0.56 - u * 1.062 + u * u * (0.039 * wave + 0.04 * Math.sin(76 * d)),
            -0.114 - u * 0.287 + 0.113 * wave - 0.032 * Math.cos(16 * d),
          )
        else
          pos.setXYZ(
            j,
            0.098 + length * 0.746 + d * 0.042 + u * u * 0.07 * Math.sin(17 * d),
            0.59 + d * width - 0.336 * length + 0.134 * wave + 0.071 * u * i,
            -0.107 - 0.68 * length + 0.084 * wave + 0.024 * Math.cos(d * 8),
          )
      }
      pos.needsUpdate = true
      tail.geometry.computeVertexNormals()
    }
    weapon.position.copy(this.root.worldToLocal(this.hand.getWorldPosition(dir)))
    weapon.quaternion.setFromUnitVectors(up, dir.set(dx, dy, dz).normalize())
    if (pose === 'roll' || pose === 'dead')
      weapon.quaternion.premultiply(tempQuat.setFromAxisAngle(dir.set(1, 0, 0), body.rotation.x))
    if (b && phase === 2) power += 0.84
    this.aura.forEach(
      (o, i) => (o.material.opacity = 0.405 + 0.045 * Math.sin(time * 8 + i) + power * 0.21),
    )
    this.lamp.intensity = (b ? 10 : 1.1) * (1 + 0.054 * Math.sin(time * 24) + power * (b ? 1.2 : 0.68))
  }
}
