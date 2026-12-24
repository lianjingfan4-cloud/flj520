// Approximate heliocentric planetary ephemeris (JPL/Standish elements).
// Coordinates: heliocentric ecliptic J2000, AU; then converted to equatorial
// J2000 and mapped to Three.js Y-up coordinates (x, z_eq, y_eq).
//
// Accuracy: arcminute-level for the inner planets over 1800–2050; suitable for
// a visual simulation, not for navigation. For high precision use JPL Horizons.

export const AU_M = 149597870700;
export const LY_M = 9.4607304725808e15;
export const C_M_S = 299792458;
export const OBLIQUITY_DEG = 23.4392911;

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

// a (AU), e, I (deg), L (deg), long.peri (deg), long.node (deg)
// and their rates per Julian century.
export const PLANETS = {
  Mercury: {
    name: "水星", a: 0.38709927, e: 0.20563593, I: 7.00497902,
    L: 252.25032350, peri: 77.45779628, node: 48.33076593,
    da: 0.00000037, de: 0.00001906, dI: -0.00594749,
    dL: 149472.67411175, dperi: 0.16047689, dnode: -0.12534081,
    color: 0x9a8f86, radius: 2440, orbit: 0.387,
  },
  Venus: {
    name: "金星", a: 0.72333566, e: 0.00677672, I: 3.39467605,
    L: 181.97909950, peri: 131.60246718, node: 76.67984255,
    da: 0.00000390, de: -0.00004107, dI: -0.00078890,
    dL: 58517.81538729, dperi: 0.00268329, dnode: -0.27769418,
    color: 0xd9b37a, radius: 6052, orbit: 0.723,
  },
  Earth: {
    name: "地球", a: 1.00000261, e: 0.01671123, I: -0.00001531,
    L: 100.46457166, peri: 102.93768193, node: 0.0,
    da: 0.00000562, de: -0.00004392, dI: -0.01294668,
    dL: 35999.37244981, dperi: 0.32327364, dnode: 0.0,
    color: 0x4d9de0, radius: 6371, orbit: 1.0,
  },
  Mars: {
    name: "火星", a: 1.52371034, e: 0.09339410, I: 1.84969142,
    L: -4.55343205, peri: -23.94362959, node: 49.55953891,
    da: 0.00001847, de: 0.00007882, dI: -0.00813131,
    dL: 19140.30268499, dperi: 0.44441088, dnode: -0.29257343,
    color: 0xc65b3c, radius: 3390, orbit: 1.524,
  },
  Jupiter: {
    name: "木星", a: 5.20288700, e: 0.04838624, I: 1.30439695,
    L: 34.39644051, peri: 14.72847983, node: 100.47390909,
    da: -0.00011607, de: -0.00013253, dI: -0.00183714,
    dL: 3034.74612775, dperi: 0.21252668, dnode: 0.20469106,
    color: 0xd6b18a, radius: 69911, orbit: 5.203,
  },
  Saturn: {
    name: "土星", a: 9.53667594, e: 0.05386179, I: 2.48599187,
    L: 49.95424423, peri: 92.59887831, node: 113.66242448,
    da: -0.00125060, de: -0.00050991, dI: 0.00193609,
    dL: 1222.49362201, dperi: -0.41897216, dnode: -0.28867794,
    color: 0xe1c98d, radius: 58232, orbit: 9.537,
  },
  Uranus: {
    name: "天王星", a: 19.18916464, e: 0.04725744, I: 0.77263783,
    L: 313.23810451, peri: 170.95427630, node: 74.01692503,
    da: -0.00196176, de: -0.00004397, dI: -0.00242939,
    dL: 428.48202785, dperi: 0.40805281, dnode: 0.04240589,
    color: 0x9bd7e0, radius: 25362, orbit: 19.19,
  },
  Neptune: {
    name: "海王星", a: 30.06992276, e: 0.00859048, I: 1.77004347,
    L: -55.12002969, peri: 44.96476227, node: 131.78422574,
    da: 0.00026291, de: 0.00005105, dI: 0.00035372,
    dL: 218.45945325, dperi: -0.32241464, dnode: -0.00508664,
    color: 0x4f7dd9, radius: 24622, orbit: 30.07,
  },
  Pluto: {
    name: "冥王星", a: 39.48211675, e: 0.24882730, I: 17.14001206,
    L: 238.92903833, peri: 224.06891629, node: 110.30393684,
    da: -0.00031596, de: 0.00005170, dI: 0.00004818,
    dL: 145.20780515, dperi: -0.04062942, dnode: -0.01183482,
    color: 0xb8a99b, radius: 1188, orbit: 39.48,
  },
};

export const DESTINATIONS = {
  Mars: { label: "火星", kind: "planet", body: "Mars" },
  Jupiter: { label: "木星", kind: "planet", body: "Jupiter" },
  Saturn: { label: "土星", kind: "planet", body: "Saturn" },
  Pluto: { label: "冥王星", kind: "planet", body: "Pluto" },
  AlphaCentauri: { label: "南门二 / α Centauri", kind: "star", body: "南门二 A α Cen A", distance_ly: 4.37 },
  TRAPPIST1: { label: "TRAPPIST-1（示意）", kind: "star", body: "TRAPPIST-1", distance_ly: 40.7 },
};

export function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

export function centuriesSinceJ2000(date) {
  return (julianDate(date) - 2451545.0) / 36525.0;
}

export function solveKepler(M, e) {
  // M in radians, e dimensionless. Returns eccentric anomaly E.
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let i = 0; i < 8; i++) {
    const f = E - e * Math.sin(E) - M;
    const fp = 1 - e * Math.cos(E);
    const d = f / fp;
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

export function elementsAt(name, date) {
  const p = PLANETS[name];
  const T = centuriesSinceJ2000(date);
  return {
    a: p.a + p.da * T,
    e: p.e + p.de * T,
    I: p.I + p.dI * T,
    L: p.L + p.dL * T,
    peri: p.peri + p.dperi * T,
    node: p.node + p.dnode * T,
  };
}

// Heliocentric ecliptic J2000 position in AU.
export function planetEcliptic(name, date) {
  const el = elementsAt(name, date);
  const M = ((el.L - el.peri) % 360 + 360) % 360 * D2R;
  const E = solveKepler(M, el.e);
  const xv = el.a * (Math.cos(E) - el.e);
  const yv = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const w = el.peri * D2R;
  const om = el.node * D2R;
  const inc = el.I * D2R;
  const cw = Math.cos(w), sw = Math.sin(w);
  const co = Math.cos(om), so = Math.sin(om);
  const ci = Math.cos(inc), si = Math.sin(inc);
  const x = (cw * co - sw * so * ci) * xv + (-sw * co - cw * so * ci) * yv;
  const y = (cw * so + sw * co * ci) * xv + (-sw * so + cw * co * ci) * yv;
  const z = (sw * si) * xv + (cw * si) * yv;
  return { x, y, z, r: Math.hypot(x, y, z) };
}

// Ecliptic -> equatorial J2000.
export function eclipticToEquatorial(v) {
  const eps = OBLIQUITY_DEG * D2R;
  return {
    x: v.x,
    y: v.y * Math.cos(eps) - v.z * Math.sin(eps),
    z: v.y * Math.sin(eps) + v.z * Math.cos(eps),
  };
}

// Three.js Y-up mapping: equatorial (X, Y, Z) -> (X, Z, Y).
export function equatorialToThree(v) {
  return { x: v.x, y: v.z, z: v.y };
}

export function planetPosition(name, date, scaleAU = 30) {
  const ecl = planetEcliptic(name, date);
  const eq = eclipticToEquatorial(ecl);
  const p = equatorialToThree(eq);
  return {
    ecl,
    eq,
    x: p.x * scaleAU,
    y: p.y * scaleAU,
    z: p.z * scaleAU,
    rAU: ecl.r,
  };
}

export function allPlanetPositions(date, scaleAU = 30) {
  const out = {};
  for (const name of Object.keys(PLANETS)) out[name] = planetPosition(name, date, scaleAU);
  return out;
}

export function distanceAU(a, b) {
  const pa = a.ecl || a;
  const pb = b.ecl || b;
  return Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z);
}

export function raDecToThree(raDeg, decDeg, distLy, scale = 30) {
  const ra = raDeg * D2R;
  const dec = decDeg * D2R;
  const x = distLy * Math.cos(dec) * Math.cos(ra);
  const y = distLy * Math.cos(dec) * Math.sin(ra);
  const z = distLy * Math.sin(dec);
  // equatorial -> Three.js Y-up
  return { x: x * scale, y: z * scale, z: y * scale, distLy };
}

export function skyDirection(raDeg, decDeg, radius = 1200) {
  const ra = raDeg * D2R;
  const dec = decDeg * D2R;
  return {
    x: radius * Math.cos(dec) * Math.cos(ra),
    y: radius * Math.sin(dec),
    z: radius * Math.cos(dec) * Math.sin(ra),
  };
}

export function formatDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, seconds);
  const year = 365.25 * 86400;
  if (s > 5 * year) return `${(s / year).toFixed(0)} 年`;
  if (s > 2 * year) return `${(s / year).toFixed(1)} 年`;
  if (s > 86400) return `${(s / 86400).toFixed(1)} 天`;
  if (s > 3600) return `${(s / 3600).toFixed(1)} 小时`;
  return `${s.toFixed(0)} 秒`;
}
