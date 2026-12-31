// Draws the illustrated maps as SVG text. Every value from a map is escaped with esc() first.
const COL = ['#2447d6', '#c9341f', '#0b7a75', '#ad2579', '#9c5000', '#5a3bb5', '#47566b'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
// ---------- Pictures. Every icon is drawn inside a circle of radius 50 around 0,0
const p_ = (d, f = 'none', s = '', w = 3) =>
    `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`,
  c_ = (x, y, r, f, s = '', w = 3) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}"` : ''}/>`,
  t_ = (x, y, s, z = 16, f = '#fff') =>
    `<text x="${x}" y="${y}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${f}">${s}</text>`,
  ar = (x, y, X, Y, f = '#2b7bbb', w = 4) => {
    const a = Math.atan2(Y - y, X - x),
      h = w * 2.6,
      q = (b, l) => `${(X + Math.cos(a + b) * l).toFixed(1)} ${(Y + Math.sin(a + b) * l).toFixed(1)}`;
    return (
      p_(`M${x} ${y}L${X - Math.cos(a) * h * 0.6} ${Y - Math.sin(a) * h * 0.6}`, 'none', f, w) +
      p_(`M${X} ${Y}L${q(2.6, h)}L${q(-2.6, h)}Z`, f)
    );
  },
  sun = (x, y, r) =>
    `<g transform="translate(${x} ${y}) scale(${r / 30})">${p_(
      [...Array(12)]
        .map((_, i) => {
          const a = (i * Math.PI) / 6,
            b = a + 0.2,
            c = a - 0.2,
            P = (z, l) => `${(Math.cos(z) * l).toFixed(1)} ${(Math.sin(z) * l).toFixed(1)}`;
          return `M${P(c, 23)}L${P(a, 34)}L${P(b, 23)}Z`;
        })
        .join(''),
      '#f59e1b',
    )}${c_(0, 0, 21, '#ffc93c', '#e08a12', 2)}${p_('M-12-8A15 15 0 0 1-2-15', 'none', '#fff0b8', 3)}</g>`,
  cloud = (x, y, s, f = '#fff') =>
    `<g transform="translate(${x} ${y}) scale(${s})">${p_('M-26 14a14 14 0 0 1 1-28 19 19 0 0 1 36-5 15 15 0 0 1 14 33Z', f, '#6f8ba3', 2.5)}${p_('M-22 8a40 40 0 0 0 44 0', 'none', '#d5e2ec', 4)}</g>`,
  drop = (x, y, s, f = '#3da2e0') =>
    `<g transform="translate(${x} ${y}) scale(${s})">${p_('M0-16C9-3 12 3 12 8A12 12 0 0 1-12 8C-12 3-9-3 0-16Z', f, '#1c6fa8', 2)}${p_('M-6 8a6 6 0 0 0 4 6', 'none', '#d8f0ff', 2.5)}</g>`,
  stack = (x, y, s, n = 5) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${[...Array(n)]
      .map((_, i) => {
        const Y = (n - 1) * 5 - i * 10;
        return (
          p_(`M-22 ${Y}v6a22 7 0 0 0 44 0v-6Z`, '#2f8f35', '#1e6425', 1.5) +
          `<ellipse cy="${Y}" rx="22" ry="7" fill="#6cc24a" stroke="#1e6425" stroke-width="1.5"/>`
        );
      })
      .join('')}</g>`,
  leaf = (x, y, s, a, f = '#58a83c', d = '#2f6f28') =>
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${s})">${p_('M0 0C8-20 34-24 58-6 40 16 14 18 0 0Z', f, d, 2.2)}${p_('M0 0C8-20 34-24 58-6 38-6 16-4 0 0Z', '#ffffff2e')}${p_('M0 0C18-6 38-8 52-6M16-5l8-9M28-7l9-8M20-5l9 8M33-7l8 7', 'none', d, 1.6)}</g>`,
  man = (x, y, s, f) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${c_(0, -13, 8, '#e8b48c', '#7a4b2a', 1.5)}${p_('M-13 16C-13-2 13-2 13 16Z', f, '#2b2438', 1.5)}</g>`,
  tower = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${p_('M-32 32V-12h8v-8h9v8h9v-8h12v8h9v-8h9v8h8v44Z', '#a89d8a', '#574f42', 2)}${p_('M10 32V-12h5v-8h9v8h8v44Z', '#7f7564')}${p_('M-9 32V14a9 9 0 0 1 18 0v18Z', '#3a3228')}${p_('M-22-2v9M22-2v9', 'none', '#3a3228', 4)}${p_('M0-20v-20', 'none', '#3a3228', 2)}${p_('M0-40h7v12H0Z', '#2447a6')}${p_('M7-40h6v12H7Z', '#fff')}${p_('M13-40h7v12h-7Z', '#c9341f')}</g>`,
  co2 = (x, y, s) =>
    `<g transform="translate(${x} ${y}) scale(${s})">${c_(-24, 0, 15, '#d64533', '#8c2519', 2)}${c_(24, 0, 15, '#d64533', '#8c2519', 2)}${c_(0, 0, 20, '#4a4f57', '#23262b', 2)}${t_(-27, 5, 'O', 14)}${t_(27, 5, 'O', 14)}${t_(0, 6, 'C', 18)}</g>`,
  ground = 'M-46 16A50 50 0 0 0 46 16Z';
export const ICON = {
  sun: () => sun(0, 0, 40),
  water: () => drop(0, 2, 2.3) + t_(0, 24, 'H₂O', 19),
  co2: () => co2(0, 0, 1.05),
  chloroplast: () =>
    `<ellipse rx="42" ry="28" fill="#4c9f38" stroke="#26651f" stroke-width="3"/><ellipse rx="35" ry="21" fill="#cfe58f" stroke="#26651f" stroke-width="1.5"/>` +
    stack(-18, 2, 0.42, 4) +
    stack(1, -3, 0.42, 4) +
    stack(20, 3, 0.42, 4),
  pigment: () =>
    leaf(-30, 18, 1.15, -14) +
    ar(-34, -38, -8, -10, '#d23b2f') +
    ar(-14, -44, 6, -14, '#2a5fd0') +
    ar(12, -4, 38, -32, '#3fae3a'),
  lightstack: () => sun(-22, -24, 17) + ar(-12, -12, 2, 2, '#f59e1b') + stack(12, 12, 0.85),
  cycle: () =>
    p_('M-26-14A30 30 0 0 1 22-20', 'none', '#2b8a7a', 7) +
    p_('M29-6A30 30 0 0 1 8 28', 'none', '#2b7bbb', 7) +
    p_('M-8 29A30 30 0 0 1-30-2', 'none', '#58a83c', 7) +
    p_('M33-26L27-6 14-22Z', '#2b8a7a') +
    p_('M-6 32L10 18 14 36Z', '#2b7bbb') +
    p_('M-38 2L-22 2-31-14Z', '#58a83c'),
  sugar: () =>
    [
      [0, -22],
      [-14, 2],
      [14, 2],
      [-28, 26],
      [0, 26],
      [28, 26],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})">${p_('M-13-6L0-12 13-6 0 0Z', '#fff', '#9aa3ad', 1.5)}${p_('M-13-6V8L0 14V0Z', '#e8ecf0', '#9aa3ad', 1.5)}${p_('M13-6V8L0 14V0Z', '#cfd6dd', '#9aa3ad', 1.5)}</g>`,
      )
      .join(''),
  oxygen: () =>
    c_(-13, -2, 20, '#7cc4ee', '#2b7bbb') +
    c_(16, 12, 20, '#7cc4ee', '#2b7bbb') +
    t_(-13, 5, 'O', 20, '#12486e') +
    t_(16, 19, 'O', 20, '#12486e') +
    c_(18, -22, 6, '#cfeafc', '#2b7bbb', 2) +
    c_(30, -34, 4, '#cfeafc', '#2b7bbb', 2),
  lamp: () =>
    p_('M-22-8a22 22 0 1 1 34 18c-4 4-5 7-5 11h-14c0-4-1-7-5-11a22 22 0 0 1-10-18Z', '#ffd95a', '#b97a10') +
    p_('M-7 28H7M-5 35H5', 'none', '#5b6470', 5) +
    p_('M-36-10h-6M36-10h6M-28-34l-4-4M28-34l4-4', 'none', '#e08a12', 4),
  thermo: () =>
    p_('M-8-32a8 8 0 0 1 16 0V10a16 16 0 1 1-16 0Z', '#fff', '#5b6470') +
    c_(0, 23, 11, '#d9412f') +
    p_('M0 20V-14', 'none', '#d9412f', 7) +
    p_('M14-26h9M14-14h9M14-2h9', 'none', '#5b6470', 3),
  co2low: () => co2(-8, -12, 0.82) + ar(26, -6, 26, 34, '#c9341f', 7),
  evaporation: () =>
    sun(24, -26, 15) +
    p_(ground, '#3d97d3') +
    p_('M-40 20q8-7 16 0t16 0 16 0 16 0', 'none', '#d8f0ff', 3) +
    ar(-24, 10, -24, -24, '#4a9fd4') +
    ar(-4, 10, -4, -34, '#4a9fd4') +
    ar(16, 10, 16, -8, '#4a9fd4'),
  transpiration: () =>
    leaf(-32, 26, 1.2, -20) +
    drop(2, -22, 0.5) +
    drop(20, -32, 0.6) +
    drop(30, -12, 0.45) +
    ar(-20, -8, -20, -36, '#4a9fd4'),
  cloud: () => cloud(-4, -8, 1.1) + cloud(14, 14, 0.75, '#e6eef5'),
  rain: () =>
    cloud(0, -14, 1) +
    drop(-20, 16, 0.45) +
    drop(0, 24, 0.45) +
    p_('M20 10v16M13 14l14 8M27 14l-14 8', 'none', '#6fb4df', 3),
  river: () =>
    p_('M-46 14L-18-28 0-4 14-20 46 14A50 50 0 0 1-46 14Z', '#7fb069', '#3e6b34', 2) +
    p_('M-18-28L-26-16-18-12-10-17Z', '#fff') +
    p_('M-4 0C10 8-16 16 0 24 10 30 0 38 2 46H24C22 34 26 28 16 20 6 12 20 8 4 0Z', '#3d97d3'),
  soak: () =>
    p_('M-47-6H47A50 50 0 0 1-47-6Z', '#a9713f') +
    p_('M-47-6H47V2H-47Z', '#6aa84f') +
    drop(-18, -24, 0.6) +
    drop(16, -26, 0.6) +
    ar(-18, 8, -18, 34, '#8fd0f5') +
    ar(16, 8, 16, 34, '#8fd0f5'),
  aquifer: () =>
    p_('M-49-10H49V6H-50Z', '#b98250') +
    p_('M-50 6H50L45 22H-45Z', '#8a5a32') +
    p_('M-45 22H45A50 50 0 0 1-45 22Z', '#3d97d3') +
    p_('M-49-12H49', 'none', '#6aa84f', 7) +
    p_('M-28 30q7-6 14 0t14 0 14 0 14 0', 'none', '#d8f0ff', 3) +
    [-30, -6, 18, 34].map((x, i) => c_(x, 14 - (i % 2) * 14, 3, '#d9b48c')).join(''),
  stump: () =>
    p_('M-46 24A50 50 0 0 0 46 24Z', '#a9c77a') +
    p_('M-30 26C-22 18-20 4-20-4H6C6 6 10 18 18 26Z', '#8a5a32', '#54351c', 2) +
    `<ellipse cx="-7" cy="-4" rx="13" ry="6" fill="#e3bd8b" stroke="#54351c" stroke-width="2"/><ellipse cx="-7" cy="-4" rx="6" ry="2.5" fill="none" stroke="#a9713f" stroke-width="1.5"/>` +
    p_('M14-34L30 10', 'none', '#7a4b2a', 5) +
    p_('M8-36q14-8 22 0l-8 14q-6-8-14-14Z', '#b7c0c9', '#5b6470', 2),
  city: () =>
    p_('M-34 26V-10H-14V26Z', '#9aa7b5', '#46525f', 2) +
    p_('M-12 26V-32H12V26Z', '#b9c4cf', '#46525f', 2) +
    p_('M14 26V-4H34V26Z', '#8794a3', '#46525f', 2) +
    p_('M-6-22h4M4-22h4M-6-10h4M4-10h4M-6 2h4M4 2h4M-28 0h8M-28 10h8M20 6h8M20 16h8', 'none', '#ffe08a', 4) +
    p_('M-44 28H44', 'none', '#5b6470', 6),
  pump: () =>
    p_('M-48 12H48A50 50 0 0 1-48 12Z', '#a9713f') +
    p_('M-40 32H40A50 50 0 0 1-40 32Z', '#3d97d3') +
    p_('M0 40V-20H24V-8', 'none', '#5b6470', 9) +
    p_('M0-20L-28-30', 'none', '#c9341f', 7) +
    drop(24, 6, 0.5),
  pyramid: () =>
    p_('M0-38L12-14H-12Z', '#e0b53a', '#6b4b12', 2) +
    p_('M-14-10H14L25 10H-25Z', '#c98a4a', '#6b4b12', 2) +
    p_('M-27 14H27L38 34H-38Z', '#9c5a4a', '#6b4b12', 2) +
    t_(0, -18, '1', 13, '#3a2508') +
    t_(0, 5, '2', 14) +
    t_(0, 29, '3', 15),
  bread: () =>
    p_('M-38 6C-40-16-22-22 0-22S40-16 38 6C38 12-38 12-38 6Z', '#d99a4e', '#7a4b1a', 2.5) +
    p_('M-20-14l8 14M-2-17l8 16M16-14l8 13', 'none', '#f7dca6', 4) +
    c_(-14, 26, 11, '#f0c23b', '#8a6410', 2) +
    c_(6, 30, 11, '#f0c23b', '#8a6410', 2) +
    c_(24, 24, 11, '#f0c23b', '#8a6410', 2),
  ideas: () =>
    p_('M0 24C-12 14-28 14-40 18V-6C-28-10-12-10 0 0 12-10 28-10 40-6V18C28 14 12 14 0 24Z', '#fff', '#5b4630', 2.5) +
    p_('M0 0V24M-32 0q12-3 24 3M-32 8q12-3 24 3M32 0q-12-3-24 3M32 8q-12-3-24 3', 'none', '#a8957c', 2) +
    `<g transform="translate(0 -24) scale(.5)">${p_('M-16-4a16 16 0 1 1 25 13c-3 3-3 5-3 8H-6c0-3 0-5-3-8a16 16 0 0 1-7-13Z', '#ffd95a', '#b97a10', 4)}</g>`,
  assembly: () =>
    p_('M-38-10L0-34 38-10Z', '#e7dcc4', '#6b5a3a', 2) +
    p_('M-36-8H36V-2H-36Z', '#cdbf9f', '#6b5a3a', 2) +
    [-28, -10, 8, 22].map((x) => p_(`M${x}-2h7v24h-7Z`, '#f4ecd9', '#6b5a3a', 1.5)).join('') +
    p_('M-40 22H40V30H-40Z', '#cdbf9f', '#6b5a3a', 2),
  tower: () => tower(0, 4, 1.05),
  scroll: () =>
    p_('M-24-30H26V28H-24Z', '#fbf0d3', '#8a6a34', 2.5) +
    `<rect x="-32" y="-38" width="64" height="11" rx="5.5" fill="#e3c88f" stroke="#8a6a34" stroke-width="2"/><rect x="-32" y="24" width="64" height="11" rx="5.5" fill="#e3c88f" stroke="#8a6a34" stroke-width="2"/>` +
    p_('M-15-16H17M-15-7H17M-15 2H8', 'none', '#8a6a34', 3) +
    c_(12, 12, 7, '#b3261e'),
  crown: () =>
    `<g transform="rotate(-24)">${p_('M-32 16L-36-16-16 0 0-26 16 0 36-16 32 16Z', '#f0c23b', '#8a6410', 2.5)}${p_('M-32 16H32V25H-32Z', '#d9a520', '#8a6410', 2.5)}${c_(0, 6, 5, '#c9341f')}${c_(-18, 8, 4, '#2447a6')}${c_(18, 8, 4, '#2447a6')}</g>` +
    p_('M-40 38H40', 'none', '#8c8070', 4),
  storm: () => cloud(0, -12, 1.15, '#6d7280') + p_('M6 2L-12 24H0L-6 42 16 16H4L12 2Z', '#ffd23f', '#a8740c', 2),
  five: () =>
    man(-26, -4, 0.8, '#8a6f9c') +
    man(26, -4, 0.8, '#8a6f9c') +
    man(-14, 10, 0.9, '#4f6fa3') +
    man(14, 10, 0.9, '#4f6fa3') +
    man(0, 18, 1, '#9c2f2a'),
  hat: () =>
    p_('M-46 18C-30 12-26-32 0-32S30 12 46 18C24 8-24 8-46 18Z', '#2b2b3d', '#11111c', 2.5) +
    p_('M-40 15C-20 6 20 6 40 15', 'none', '#e0b53a', 3.5) +
    c_(0, -12, 9, '#2447a6') +
    c_(0, -12, 6, '#fff') +
    c_(0, -12, 3.2, '#c9341f'),
  people: () => man(-20, 6, 1.15, '#4f8f6a') + man(20, 6, 1.15, '#c9743a') + man(0, 14, 1.3, '#3f6fb0'),
  book: () => ICON.ideas(),
  flask: () =>
    p_('M-10-34H10M-7-34V-10L-30 28Q-32 34-26 34H26Q32 34 30 28L7-10V-34', '#eaf6fb', '#46606e') +
    p_('M-20 12L-30 28Q-32 34-26 34H26Q32 34 30 28L20 12Z', '#4fb58e') +
    c_(-6, 22, 4, '#d7f5e6') +
    c_(9, 26, 3, '#d7f5e6'),
  atom: () =>
    [0, 60, 120]
      .map((a) => `<ellipse rx="38" ry="14" fill="none" stroke="#3f6fb0" stroke-width="3" transform="rotate(${a})"/>`)
      .join('') +
    c_(0, 0, 9, '#d9412f') +
    c_(38, 0, 5, '#2b8a7a') +
    c_(-19, -33, 5, '#2b8a7a') +
    c_(-19, 33, 5, '#2b8a7a'),
  cell: () =>
    `<ellipse rx="42" ry="33" fill="#f7cfd6" stroke="#b04a63" stroke-width="3"/>` +
    c_(6, -2, 14, '#a55a9c', '#6b2f66', 2) +
    c_(8, -4, 5, '#5b2456') +
    c_(-22, 10, 5, '#e58a5a') +
    c_(-20, -12, 4, '#5aa9a0') +
    c_(26, 14, 4, '#e58a5a'),
  heart: () =>
    p_('M0 34C-44 4-34-30-14-28-4-27 0-18 0-14 0-18 4-27 14-28 34-30 44 4 0 34Z', '#d9412f', '#8c2519') +
    p_('M-24-10a10 10 0 0 1 9-10', 'none', '#ffc2b8', 4),
  globe: () =>
    c_(0, 0, 36, '#5bb0e0', '#1c6fa8') +
    p_(
      'M-26-18C-12-32 6-22 0-10S-14 0-20 6-34-6-26-18ZM8 0C22-6 32 4 26 16S10 28 8 18 0 4 8 0Z',
      '#6cb35a',
      '#3e7d34',
      1.5,
    ),
  gear: () =>
    p_(
      [...Array(8)]
        .map(
          (_, i) =>
            `M0 0L${[-0.2, 0.2].map((d) => `${(Math.cos(i * 0.785 + d) * 38).toFixed(1)} ${(Math.sin(i * 0.785 + d) * 38).toFixed(1)}`).join('L')}Z`,
        )
        .join(''),
      '#7c8896',
    ) +
    c_(0, 0, 27, '#9aa7b5', '#5b6470', 2) +
    c_(0, 0, 10, '#fff', '#5b6470', 2),
  clock: () => c_(0, 0, 35, '#fff', '#46525f', 5) + p_('M0-22V0L16 10', 'none', '#c9341f', 5) + c_(0, 0, 4, '#46525f'),
  up: () => ar(0, 36, 0, -36, '#3a8f45', 14),
  down: () => ar(0, -36, 0, 36, '#c9341f', 14),
  coin: () => c_(-8, 8, 24, '#e0a920', '#8a6410') + c_(8, -6, 24, '#f5cc4a', '#8a6410') + t_(8, 3, '₹', 27, '#7a560c'),
  flag: () =>
    p_('M-22 38V-36', 'none', '#5b4630', 5) +
    p_('M-20-34C-4-44 10-24 32-34V2C10 12-4-8-20 2Z', '#c9341f', '#7a1c10', 2),
  tree: () =>
    p_('M-6 38L-4 6H4L6 38Z', '#8a5a32', '#54351c', 2) +
    c_(-15, -4, 19, '#4c9f38') +
    c_(15, -4, 19, '#58a83c') +
    c_(0, -20, 21, '#6cc24a') +
    c_(9, -24, 3, '#d9412f') +
    c_(-14, -4, 3, '#d9412f') +
    c_(17, 2, 3, '#d9412f'),
  bolt: () => p_('M8-40L-24 6H-2L-10 40 24-8H2Z', '#ffd23f', '#a8740c'),
  star: () => p_('M0-38L11-13 38-11 17 7 24 34 0 19-24 34-17 7-38-11-11-13Z', '#ffd23f', '#b97a10'),
  question: () => t_(0, 20, '?', 58, '#5b6470'),
};
const MATCH = [
  [/evapor/, 'evaporation'],
  [/transpir/, 'transpiration'],
  [/infiltr|soak|seep/, 'soak'],
  [/over-?pump|\bwell\b|\bpump/, 'pump'],
  [/groundwater|aquifer/, 'aquifer'],
  [/runoff|river|stream/, 'river'],
  [/deforest|cutting/, 'stump'],
  [/concrete|city|urban|building|factory|industr/, 'city'],
  [/snow|rain|hail|precip/, 'rain'],
  [/cloud|condens/, 'cloud'],
  [/low carbon dioxide/, 'co2low'],
  [/carbon dioxide|co2|co₂/, 'co2'],
  [/light reaction|thylakoid|grana/, 'lightstack'],
  [/chloroplast/, 'chloroplast'],
  [/chlorophyll|pigment/, 'pigment'],
  [/cycle/, 'cycle'],
  [/glucose|sugar|starch|food/, 'sugar'],
  [/oxygen|\bgas/, 'oxygen'],
  [/temperature|heat/, 'thermo'],
  [/light level|lamp|bulb/, 'lamp'],
  [/sun|solar/, 'sun'],
  [/terror|storm|violence/, 'storm'],
  [/king|queen|monarch|emperor|royal/, 'crown'],
  [/enlighten|idea|philos/, 'ideas'],
  [/debt|bread|poverty/, 'bread'],
  [/estate|class|hierarch/, 'pyramid'],
  [/declaration|rights|law|treaty|constitution|act\b/, 'scroll'],
  [/directory|committee|council/, 'five'],
  [/assembly|parliament|government/, 'assembly'],
  [/bastille|fort|castle|prison/, 'tower'],
  [/coup|napoleon|army|war|battle|soldier/, 'hat'],
  [/cell\b|nucle|bacteria/, 'cell'],
  [/heart|blood/, 'heart'],
  [/acid|base|chemical|reaction|solution|salt/, 'flask'],
  [/atom|electron|molecul|ion\b/, 'atom'],
  [/energy|electric|current|voltage|power/, 'bolt'],
  [/machine|force|motion|work/, 'gear'],
  [/money|trade|tax|price|econom|market/, 'coin'],
  [/tree|forest|plant/, 'tree'],
  [/water|liquid/, 'water'],
  [/world|earth|global|country|climate/, 'globe'],
  [/people|social|population|society|group/, 'people'],
  [/time|date|year|century/, 'clock'],
  [/increase|more|rise|growth/, 'up'],
  [/decrease|less|fall|loss/, 'down'],
  [/nation|independ|revol/, 'flag'],
  [/book|learn|study|defin|mean/, 'book'],
];
export const iconOf = (n) =>
  ICON[n.icon]
    ? n.icon
    : (MATCH.find(([r]) => r.test(String(n.label).toLowerCase())) ||
        MATCH.find(([r]) => r.test(String(n.note || '').toLowerCase())) || [0, 'star'])[1];
// ---------- Colours and the labelled diagram for each chapter
const THEME = {
  photo: {
    bg: '#fbfdf3',
    glow: '#fff3b8',
    leaf: ['#6cbf45', '#2f6f28'],
    pal: ['#1f7385', '#357a2b', '#757000', '#a85414', '#7a4a86'],
  },
  water: {
    bg: '#f3faff',
    glow: '#d5efff',
    leaf: ['#56b3a4', '#1f6b66'],
    pal: ['#0f6fb0', '#5659b5', '#127a86', '#2f7d4b', '#9a5a1c'],
  },
  french: {
    bg: '#fffaf0',
    glow: '#ffe7c2',
    leaf: ['#b9a44c', '#6e5a1c'],
    pal: ['#9c2f2a', '#b0531a', '#7a6412', '#3e5c8f', '#6b3f7d'],
  },
  custom: { bg: '#fcfbff', glow: '#ebe4ff', leaf: ['#6cbf45', '#2f6f28'], pal: COL },
};
const th = (c) => THEME[c] || THEME.custom;
export const colr = (k, c) => {
  const l = th(c).pal;
  return l[k % l.length];
};
const lb = (x, y, s, a = 'middle', z = 20) =>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${z}" font-weight="600" fill="#22301f" class="halo">${s}</text>`;
const FEAT = {
  // drawn in a box 460 wide and 330 high around 0,0
  photo: () =>
    `<ellipse cx="0" cy="0" rx="200" ry="105" fill="#4c9f38" stroke="#26651f" stroke-width="4"/><ellipse cx="0" cy="0" rx="184" ry="90" fill="#7fc25a" stroke="#26651f" stroke-width="2"/><ellipse cx="0" cy="0" rx="172" ry="79" fill="#e3efae" stroke="#26651f" stroke-width="2"/>` +
    p_('M-105 10C-60 40-30-20 0 8S70 30 108 0', 'none', '#4c9f38', 7) +
    stack(-108, 4, 1.05, 6) +
    stack(-36, -12, 1.05, 6) +
    stack(38, 14, 1.05, 6) +
    stack(108, -8, 1.05, 6) +
    p_('M-108 40L-100 128M75-50L120-122', 'none', '#22301f', 2.5) +
    lb(-80, 150, 'Thylakoids: light reactions') +
    lb(110, -130, 'Stroma: Calvin cycle') +
    lb(150, 150, 'Chloroplast', 'middle', 24),
  water: () =>
    `<clipPath id="fcl"><rect x="-225" y="-150" width="450" height="290" rx="26"/></clipPath><g clip-path="url(#fcl)"><rect x="-225" y="-150" width="450" height="290" fill="#cfeafb"/>${p_('M20 60L90-70 130-20 160-60 230 40V140H20Z', '#8a9aa6')}${p_('M90-70L74-40 90-32 106-46Z', '#fff')}${p_('M160-60L148-42 160-36 174-42Z', '#fff')}${p_('M-20 60C60 20 150 30 230 20V140H-20Z', '#7fb069')}${p_('M-20 100C60 88 150 90 230 84V140H-20Z', '#a9713f')}${p_('M40 122C100 108 160 112 230 106V140H20Z', '#3d97d3')}${p_('M-230 56H0C10 80-10 110 0 140H-230Z', '#3d97d3')}${p_('M116 28C96 44 60 40 40 54S6 62-4 66', 'none', '#3d97d3', 10)}${p_('M-210 74q12-9 24 0t24 0 24 0 24 0 24 0', 'none', '#d8f0ff', 4)}</g>` +
    sun(-185, -108, 30) +
    cloud(0, -104, 1.3) +
    cloud(132, -108, 1.5, '#e3ebf2') +
    [108, 130, 152].map((x, i) => drop(x, -60 + (i % 2) * 14, 0.55)).join('') +
    ar(-150, 48, -150, -34, '#1c6fa8', 6) +
    ar(-118, 48, -118, -50, '#1c6fa8', 6) +
    lb(-126, -62, 'Evaporation') +
    lb(4, -52, 'Condensation') +
    lb(146, -14, 'Precipitation') +
    lb(72, 78, 'Runoff') +
    lb(142, 130, 'Groundwater'),
  french: () =>
    p_('M-205 20C-120-20-60 60 0 20S130-20 205 20', 'none', '#b0531a', 10) +
    [
      [-200, 18, '1789', 'Bastille falls', 'tower', -1],
      [-100, 12, '1792', 'Republic', 'flag', 1],
      [0, 20, '1793', 'King executed', 'crown', -1],
      [100, 2, '1794', 'Terror ends', 'storm', 1],
      [200, 18, '1799', 'Napoleon', 'hat', -1],
    ]
      .map(
        ([x, y, d, l, i, s]) =>
          c_(x, y, 9, '#fff', '#7a3a12', 4) +
          `<g transform="translate(${x} ${y + s * 62})">${c_(0, 0, 40, '#fff6e2', '#b0531a', 3)}<g transform="scale(.68)">${ICON[i]()}</g></g>` +
          lb(x, s < 0 ? y - 134 : y + 128, d, 'middle', 23) +
          lb(x, s < 0 ? y - 111 : y + 150, l, 'middle', 18),
      )
      .join(''),
};
// ---------- The illustrated map
const bz = (P, t) => {
  const u = 1 - t,
    f = (i) => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i],
    g = (i) => 3 * u * u * (P[1][i] - P[0][i]) + 6 * u * t * (P[2][i] - P[1][i]) + 3 * t * t * (P[3][i] - P[2][i]);
  return [f(0), f(1), Math.atan2(g(1), g(0))];
};
function vine(P, a, b, f, lv, L, seed = 1) {
  const n = 16,
    l = [],
    r = [],
    m = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      [x, y, g] = bz(P, t),
      w = ((a + (b - a) * t) / 2) * (1 + 0.09 * Math.sin(i * 1.7 + seed));
    l.push(`${(x - Math.sin(g) * w).toFixed(1)} ${(y + Math.cos(g) * w).toFixed(1)}`);
    r.unshift(`${(x + Math.sin(g) * w).toFixed(1)} ${(y - Math.cos(g) * w).toFixed(1)}`);
    m.push(`${(x + Math.sin(g) * w * 0.35).toFixed(1)} ${(y - Math.cos(g) * w * 0.35).toFixed(1)}`);
  }
  let o = '';
  for (let i = 0; i < lv; i++) {
    const t = (i + 0.75) / (lv + 0.5),
      [x, y, g] = bz(P, t),
      s = (i + seed) % 2 ? 1 : -1;
    o += leaf(
      x,
      y,
      0.55 + ((i * 7 + seed * 3) % 5) * 0.09,
      (g * 180) / Math.PI + s * (50 + ((i * 5 + seed) % 4) * 8),
      L[0],
      L[1],
    );
  }
  return (
    o +
    `<path d="M${l.join('L')}L${r.join('L')}Z" fill="${f}" stroke="${f}" stroke-width="2" stroke-linejoin="round"/>` +
    p_('M' + m.join('L'), 'none', '#ffffff66', Math.max(1.5, b * 0.18))
  );
}
const wrapT = (s, n) => {
  const o = [];
  for (const w of String(s).split(/\s+/)) {
    if (o.length && (o[o.length - 1] + ' ' + w).length <= n) o[o.length - 1] += ' ' + w;
    else o.push(w);
  }
  if (o.length > 2) {
    o[1] = o.slice(1).join(' ');
    o.length = 2;
  }
  return o.map((x) => (x.length > n + 5 ? x.slice(0, n + 3) + '…' : x));
};
export function scene(v, ch, mode, { sel = null, rec = null, tour = -1 } = {}) {
  const T = th(ch),
    L = T.leaf,
    ids = v.ideas,
    n = ids.length,
    h = Math.ceil(n / 2),
    feat = FEAT[ch],
    W = { wide: 1800, mid: 1050, one: 680 }[mode];
  let H,
    back = '',
    front = '',
    cx,
    cy,
    R;
  const G = ids.map(() => ['', '']),
    z = mode === 'one' ? 28 : mode === 'mid' ? 23 : 23,
    wr = mode === 'one' ? 13 : 14;
  const disc = (s, k, x, y, r, cap) => {
    const hd = rec && !(s.id in rec),
      mk = rec && rec[s.id],
      ls = hd ? [] : wrapT(s.label, wr),
      c = colr(k, ch);
    G[k][1] +=
      `<g class="nd${sel === s.id ? ' on' : ''}" role="button" tabindex="0" id="m${s.id}" data-a="node" data-v="${s.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" aria-label="${hd ? 'Hidden subtopic of ' + esc(ids[k].label) : esc(s.label)}"><circle class="ring" r="${r + 9}" fill="none"/><circle r="${r}" fill="#fff"/><circle r="${r}" fill="${c}" fill-opacity=".13" stroke="${c}" stroke-width="6"/><circle r="${r - 6}" fill="none" stroke="#fff" stroke-width="2.5"/><g transform="scale(${(r / 57).toFixed(2)})">${hd ? ICON.question() : ICON[iconOf(s)]()}</g>${ls.map((t, i) => `<text class="halo" y="${r + z + 3 + i * z * 1.02}" font-size="${z}" font-weight="700" text-anchor="middle" fill="#1f2a1c">${esc(t)}</text>`).join('')}${mk ? `<text class="halo" y="${r + z + 3 + ls.length * z * 1.02 - 1}" font-size="${z * 0.86}" font-weight="600" text-anchor="middle" fill="${mk === 1 ? '#1d6b2a' : '#a3271c'}">${mk === 1 ? 'Knew it' : 'Not yet'}</text>` : cap && ls.length === 1 && s.link ? `<text class="halo" y="${r + z * 1.95}" font-size="19" text-anchor="middle" fill="#4a5546">${esc(String(s.link).slice(0, 24))}</text>` : ''}</g>`;
  };
  const hub = (i, k, x, y) => {
    const f = z + 5,
      c = colr(k, ch),
      l = i.label.length > 22 ? i.label.slice(0, 21) + '…' : i.label,
      w = l.length * f * 0.56 + f * 2.5,
      hh = f * 1.75;
    G[k][1] +=
      `<g class="nd${sel === i.id ? ' on' : ''}" role="button" tabindex="0" id="m${i.id}" data-a="node" data-v="${i.id}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" aria-label="${k + 1}. ${esc(i.label)}"><rect class="ring" x="${-w / 2 - 7}" y="${-hh / 2 - 7}" width="${w + 14}" height="${hh + 14}" rx="${hh / 2 + 7}" fill="none"/><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="${hh / 2}" fill="#fff" stroke="${c}" stroke-width="5"/><circle cx="${-w / 2 + hh / 2}" r="${hh / 2 - 6}" fill="${c}"/><text x="${-w / 2 + hh / 2}" y="${f * 0.33}" font-size="${f * 0.92}" font-weight="700" text-anchor="middle" fill="#fff">${k + 1}</text><text x="${hh / 2 - 4}" y="${f * 0.34}" font-size="${f}" font-weight="700" text-anchor="middle" fill="#1f2a1c">${esc(l)}</text></g>`;
  };
  const br = (k, P, a, b, lv, sd) => (G[k][0] += vine(P, a, b, colr(k, ch), lv, L, sd));
  if (mode === 'wide') {
    cx = 900;
    R = 132;
    const big = Math.max(h, n - h),
      rows = big * 374;
    H = Math.max(1010, rows + 20);
    cy = feat ? H * 0.36 : H * 0.5;
    const OFF = {
      1: [[700, -14, 70]],
      2: [
        [680, -104],
        [680, 80],
      ],
      3: [
        [625, -120],
        [800, -4],
        [625, 80],
      ],
      4: [
        [625, -120],
        [800, -120],
        [625, 80],
        [800, 80],
      ],
    };
    ids.forEach((i, k) => {
      const rt = k < h,
        c = rt ? h : n - h,
        q = rt ? k : k - h,
        d = rt ? 1 : -1,
        y = (H / c) * (q + 0.5),
        hx = cx + d * 405;
      br(
        k,
        [
          [cx + d * 92, cy + (y - cy) * 0.12],
          [cx + d * 250, cy + (y - cy) * 0.1],
          [hx - d * 150, y],
          [hx, y],
        ],
        36,
        19,
        3,
        k + 1,
      );
      const m = i.subs.length,
        of = OFF[m] || i.subs.map((_, j) => [590 + (j % 3) * 110, j < 3 ? -108 : 72, 44]);
      i.subs.forEach((s, j) => {
        const [ox, oy, r = 56] = of[j] || [800, 72, 40],
          x = cx + d * ox,
          Y = y + oy;
        br(
          k,
          [
            [hx + d * 20, y],
            [hx + d * 110, y],
            [x - d * 90, y + oy * 0.55],
            [x, Y],
          ],
          15,
          8,
          m > 2 ? 1 : 2,
          k + j,
        );
        disc(s, k, x, Y, r, m < 5);
      });
      hub(i, k, hx, y);
    });
    if (feat) {
      back += vine(
        [
          [cx, cy + 100],
          [cx - 6, cy + 160],
          [cx + 8, cy + 190],
          [cx, H - 345],
        ],
        44,
        30,
        '#7a5a34',
        0,
        L,
      );
      front += `<g transform="translate(${cx} ${H - 180}) scale(1.08)">${feat()}</g>`;
    } else
      for (const d of [-1, -0.35, 0.35, 1])
        back += vine(
          [
            [cx, cy + 90],
            [cx + d * 20, cy + 260],
            [cx + d * 90, H - 170],
            [cx + d * 170, H - 30],
          ],
          26,
          5,
          '#7a5a34',
          0,
          L,
        );
    back +=
      vine(
        [
          [cx, cy - 110],
          [cx, cy - 150],
          [cx + 8, cy - 170],
          [cx + 4, cy - 196],
        ],
        14,
        8,
        L[1],
        0,
        L,
      ) +
      leaf(cx + 4, cy - 178, 1.7, -58, ...L) +
      leaf(cx + 2, cy - 172, 1.35, -140, ...L);
  } else {
    const one = mode === 'one';
    cx = W / 2;
    cy = one ? 165 : 185;
    R = one ? 120 : 130;
    const yy = [one ? 345 : 370, 370];
    const tr = [];
    ids.forEach((i, k) => {
      const sd = one ? 0 : k < h ? 0 : 1,
        d = sd ? -1 : 1,
        mx = one ? cx + 14 : cx + d * 265,
        per = one ? 3 : i.subs.length === 4 ? 2 : 3,
        rows = Math.ceil(i.subs.length / per),
        y = yy[sd],
        tx = one ? 34 : cx,
        r = one ? 70 : 57,
        sp = one ? 205 : 158,
        rh = one ? 222 : 190,
        hx = one ? Math.min(230, 60 + (i.label.length * 33 * 0.56 + 82) / 2) : mx;
      br(
        k,
        [
          [tx, y - 50],
          [tx, y],
          [hx - d * 110, y],
          [hx, y],
        ],
        one ? 17 : 24,
        12,
        one ? 0 : 1,
        k + 1,
      );
      i.subs.forEach((s, j) => {
        const ro = Math.floor(j / per),
          c = Math.min(per, i.subs.length - ro * per),
          x = mx + ((j % per) - (c - 1) / 2) * sp * (c === 2 && one ? 1.2 : 1),
          Y = y + (one ? 125 : 112) + ro * rh;
        br(
          k,
          [
            [hx, y],
            [hx + (x - hx) * 0.2, y + 60],
            [x, Y - 90],
            [x, Y],
          ],
          12,
          7,
          1,
          k + j,
        );
        disc(s, k, x, Y, r);
      });
      hub(i, k, hx, y);
      yy[sd] += (one ? 110 : 100) + rows * rh;
    });
    const end = Math.max(one ? yy[0] : yy[0], one ? 0 : yy[1]) - 30;
    H = end + (feat ? (one ? 520 : 540) : 90);
    back += one
      ? vine(
          [
            [cx - 70, cy + 70],
            [20, cy + 130],
            [34, cy + 150],
            [34, cy + 240],
          ],
          34,
          22,
          '#7a5a34',
          2,
          L,
        ) +
        vine(
          [
            [34, cy + 235],
            [26, end * 0.5],
            [42, end * 0.75],
            [34, end - 60],
          ],
          22,
          12,
          '#7a5a34',
          0,
          L,
        )
      : vine(
          [
            [cx, cy + 90],
            [cx - 10, end * 0.45],
            [cx + 12, end * 0.7],
            [cx, end + 10],
          ],
          46,
          24,
          '#7a5a34',
          0,
          L,
        );
    if (feat) front += `<g transform="translate(${cx} ${H - 250}) scale(${one ? 1.42 : 1.6})">${feat()}</g>`;
    back += leaf(cx + 8, cy - R + 6, 1, -62, ...L) + leaf(cx - 4, cy - R + 6, 0.8, -130, ...L);
  }
  const cor = [
    [0, 0, 35],
    [W, 0, 145],
    [0, H, -35],
    [W, H, -145],
  ]
    .map(([x, y, a]) =>
      [-34, 0, 34]
        .map((d, i) => leaf(x, y, mode === 'wide' ? 1.7 - 0.25 * Math.abs(i - 1) : 1.15, a + d, ...L))
        .join(''),
    )
    .join('');
  const ti = wrapT(v.title || '', 14),
    tz = Math.min(
      mode === 'wide' ? 56 : 48,
      (mode === 'wide' ? 330 : 290) / (Math.max(...ti.map((x) => x.length)) * 0.55),
    );
  const center = `<circle cx="${cx}" cy="${cy}" r="${R + 26}" fill="${T.glow}" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="${L[1]}" stroke-width="9"/><circle cx="${cx}" cy="${cy}" r="${R - 9}" fill="${T.glow}" stroke="${L[0]}" stroke-width="4"/><g transform="translate(${cx} ${cy - 34}) scale(1.35)">${ch === 'photo' ? sun(30, -32, 15) + PIC.photo : PIC[ch] || ICON.book()}</g>${ti.map((t, i) => `<text class="halo big" x="${cx}" y="${cy + 48 + (i + (ti.length > 1 ? 0 : 0.35)) * tz * 0.98}" font-size="${tz.toFixed(0)}" font-weight="700" text-anchor="middle" fill="#17301a">${esc(t)}</text>`).join('')}`;
  return `<svg viewBox="0 0 ${W} ${H.toFixed(0)}" class="scene" role="group" aria-label="Illustrated map of ${esc(v.title || '')}"><rect width="${W}" height="${H.toFixed(0)}" fill="${T.bg}"/>${cor}${back}${G.map((g, k) => `<g class="gr${tour >= 0 && tour !== k ? ' dim' : ''}">${g[0]}</g>`).join('')}${front}${center}${G.map((g, k) => `<g id="g${k}" class="gr${tour >= 0 && tour !== k ? ' dim' : ''}">${g[1]}</g>`).join('')}</svg>`;
}
// Small pictures for the middle of each chapter card
const PIC = {
    photo:
      '<path d="M-30 20C-34-14-8-34 32-32 34 8 12 32-22 26Z" fill="#3f9b3a"/><path d="M-30 20C-10 6 8-8 32-32 34 8 12 32-22 26Z" fill="#2c7a2b"/><path d="M-38 32C-20 12 0-6 20-20M-10 5l-2-16M2-5l16 2" stroke="#d9f2c4" stroke-width="3" fill="none" stroke-linecap="round"/>',
    water:
      '<path d="M-24 2a13 13 0 0 1 2-26 18 18 0 0 1 34-4 14 14 0 0 1 12 30Z" fill="#fff" stroke="#1c1a2b" stroke-width="2.5"/><path d="M-16 12c-5 8-6 14 0 14s5-6 0-14M2 16c-5 8-6 14 0 14s5-6 0-14M20 12c-5 8-6 14 0 14s5-6 0-14" fill="#1f7fd1"/>',
    french:
      '<path d="M-30 32V-14h8v-8h9v8h9v-8h9v8h9v-8h9v8h7v46Z" fill="#8c8577"/><path d="M8 32V-14h6v-8h9v8h7v46Z" fill="#6d675b"/><path d="M-8 32V16a8 8 0 0 1 16 0v16Z" fill="#1c1a2b"/><path d="M0-22v-18" stroke="#1c1a2b" stroke-width="2.5"/><path d="M0-40h8v12H0Z" fill="#2447d6"/><path d="M8-40h7v12H8Z" fill="#fff"/><path d="M15-40h8v12h-8Z" fill="#d33a2c"/>',
  },
  GR = { photo: ['#dff0c8', '#24361c'], water: ['#cfe9fb', '#173247'], french: ['#ffdccf', '#43241b'] };
export function mini(k, v) {
  const n = v.ideas.slice(0, 7),
    h = Math.ceil(n.length / 2),
    P = n.map((i, j) => {
      const R = j < h,
        c = R ? h : n.length - h,
        q = R ? j : j - h;
      return [i, R ? 275 : 65, c > 1 ? 34 + q * (132 / (c - 1)) : 100, colr(j, k)];
    });
  return `<svg viewBox="0 0 340 200" aria-hidden="true">${P.map(([, x, y, c]) => `<path d="M170 100C${x > 170 ? 205 : 135} 100 ${x > 170 ? 205 : 135} ${y} ${x} ${y}" stroke="${c}" stroke-width="5" fill="none"/>`).join('')}<circle cx="170" cy="100" r="40" fill="#fff"/><g transform="translate(170 100) scale(.78)">${PIC[k] || '<path d="M-24-30h36l14 14v46h-50Z" fill="#fff" stroke="#1c1a2b" stroke-width="3"/><path d="M-14-8h28M-14 4h28M-14 16h18" stroke="#2447d6" stroke-width="4"/>'}</g>${P.map(
    ([i, x, y, c]) => {
      const l = i.label.length > 14 ? i.label.slice(0, 13) + '…' : i.label;
      return `<rect x="${x - 59}" y="${y - 16}" width="118" height="32" rx="16" fill="${c}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="#fff">${esc(l)}</text>`;
    },
  ).join('')}</svg>`;
}
