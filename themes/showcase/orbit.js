// Orthographic graticule tilted relative to an elliptical transfer path.
// Draw once on a style change. No frame loop or network assets.
export function orbitalDrawing() {
  const rad = Math.PI / 180;
  const radius = 94;
  const point = (a, b) => [a.toFixed(2), b.toFixed(2)].join(',');
  const project = (longitude, latitude) => {
    const lat = latitude * rad,
      lon = longitude * rad,
      tilt = 24 * rad;
    const x = Math.cos(lat) * Math.sin(lon);
    const y = Math.sin(lat);
    const z = Math.cos(lat) * Math.cos(lon);
    return [
      x * radius,
      (z * Math.sin(tilt) - y * Math.cos(tilt)) * radius,
      z * Math.cos(tilt) + y * Math.sin(tilt),
    ];
  };
  function line(steps, sample) {
    let d = '',
      front = false;
    for (let i = 0; i <= steps; i++) {
      const [x, y, z] = sample(i / steps);
      if (z >= 0) d += (front ? 'L' : 'M') + point(x, y);
      front = z >= 0;
    }
    return d;
  }
  let grid = '',
    equator = '',
    ruler = '',
    stars = '';
  for (let i = -80; i < 90; i += 10) {
    const path = line(144, (t) => project(360 * t - 180, i));
    if (i === 0) equator = path;
    else grid += path;
  }
  for (let i = -180; i < 180; i += 12) grid += line(60, (t) => project(i, 180 * t - 90));
  for (let i = 0; i < 120; i++) {
    const a = i * 3 * rad;
    const length = i % 10 === 0 ? 7 : i % 5 === 0 ? 4 : 2;
    const c = Math.cos(a),
      s = Math.sin(a);
    ruler += 'M' + point(c * 105, s * 105) + 'L' + point(c * (105 + length), s * (105 + length));
  }
  for (let i = 0; i < 84; i++) {
    const x = 213 * Math.sin(81 * i + 82),
      y = 117 * Math.sin(121 * i + 14);
    if (Math.hypot(x, y) < 112) continue;
    stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 7 === 0 ? 1.05 : 0.55}"/>`;
  }
  return `<defs>
    <radialGradient id="sphere" cx=".72" cy=".8" r=".95">
      <stop stop-color="var(--juno-s0)"/>
      <stop offset=".54" stop-color="var(--juno-s1)"/>
      <stop offset=".91" stop-color="var(--juno-s2)"/>
      <stop offset="1" stop-color="var(--juno-active)" stop-opacity=".38"/>
    </radialGradient>
    <linearGradient id="orbit-ink" x1="0" y1="0" x2="0.65" y2="1">
      <stop stop-color="var(--juno-active)" />
      <stop offset=".8" stop-color="var(--juno-active)" stop-opacity=".35"/>
      <stop offset="1" stop-color="var(--juno-active)" stop-opacity=".1"/>
    </linearGradient>
  </defs>
  <g fill="var(--juno-label)" stroke="none">${stars}</g>
  <g stroke="var(--juno-label)" opacity=".6">
    <path d="M-223 -92v-12h12M223 92v12h-12M-223 92v12h12M223 -92v-12h-12"/>
    <path d="M-211 0H210M0 -125V125" opacity=".5" stroke-dasharray="2 5"/>
    <path d="${ruler}" stroke-width=".85"/>
  </g>
  <g transform="rotate(-22)">
    <ellipse rx="209" ry="40" stroke="var(--juno-active)" stroke-dasharray="3 4" stroke-opacity=".8"/>
    <circle r="94" fill="url(#sphere)" stroke="var(--juno-active)"/>
    <path d="${grid}" stroke="url(#orbit-ink)" stroke-width=".8"/>
    <path d="${equator}" stroke="var(--juno-active)" stroke-width="1"/>
    <path d="M-209 0A209 40 0 0 0 209 0" stroke="var(--juno-s0)" stroke-width="4.5"/>
    <path d="M-209 0A209 40 0 0 0 209 0" stroke="var(--juno-active)" stroke-width="1.65"/>
    <path d="M0 -123V119" stroke="var(--juno-label)" opacity=".65" stroke-dasharray="5 6"/>
    <g transform="translate(138 30) rotate(-10)">
      <circle r="15" stroke="var(--juno-active)" stroke-width=".9" fill="var(--juno-s0)"/>
      <path d="M-7 -7 10 0 -7 7 -4 0Z" fill="var(--juno-active)" stroke="none"/>
    </g>
    <g transform="translate(-147 28.5) rotate(22)" stroke="var(--juno-target)" stroke-width="1.7">
      <path d="M-6 0 0 -6 6 0 0 6Z" fill="var(--juno-s0)"/>
      <path d="M-5 9 -28 32h-36" stroke-width=".8"/>
    </g>
  </g>
  <g fill="var(--juno-label)" stroke="none" font-family="var(--juno-font-family-mono)" font-size="10" letter-spacing="1.4">
    <text x="-212" y="-88">JNO 01</text>
    <text x="212" y="93" text-anchor="end">LEO</text>
  </g>
  <g stroke="var(--juno-active)" stroke-width="1.2"><path d="M-165 -36h12m-6 -6v12M176 44h10m-5 -5v10"/></g>`;
}
