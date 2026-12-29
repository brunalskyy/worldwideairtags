/* Draws every journey in data.js on one map. Nothing to edit here:
   add a journey to data.js (and its place to PLACES) and it shows up by itself. */
function drawMap(el, devices) {
  const E = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const trips = devices.flatMap(d => d.journeys.map((j, i) => ({ ...j, id: d.id, dev: d.name, n: d.journeys.length - i })))
    .filter(t => PLACES[t.from] && PLACES[t.to]);
  if (!trips.length) { el.hidden = true; return; }
  // far away places are pulled in, so Europe doesn't end up squashed into one dot
  const home = PLACES["London, UK"], sq = v => Math.sign(v) * Math.abs(v) ** .55;
  const pts = {};
  trips.forEach(t => [t.from, t.to].forEach(k => { const p = PLACES[k]; pts[p.name] ??= { name: p.name, x: sq(p.lon - home.lon), y: -sq(p.lat - home.lat) * .55, at: false }; }));
  const W = Math.min(760, el.clientWidth || 760), P = Object.values(pts), pad = Math.min(80, W * .13);
  const x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), u = Math.min(60, (W - 2 * pad) / Math.max(.1, x1 - x0));
  const off = (W - (x1 - x0) * u) / 2;
  P.forEach(p => { p.X = off + (p.x - x0) * u; p.Y = p.y * u; });
  // trips between the same two places sit above each other instead of on top
  const used = {}; let top = 1e9;
  const arcs = trips.slice().reverse().map(t => {
    const a = pts[PLACES[t.from].name], b = pts[PLACES[t.to].name], key = [a.name, b.name].sort().join(), k = used[key] = (used[key] ?? -1) + 1;
    const d = Math.hypot(b.X - a.X, b.Y - a.Y), h = Math.max(26, d * .42) + k * Math.max(24, d * .16), mx = (a.X + b.X) / 2, my = (a.Y + b.Y) / 2 - h;
    top = Math.min(top, (a.Y + b.Y) / 4 + my / 2);
    return { t, path: `M${a.X.toFixed(1)} ${a.Y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.X.toFixed(1)} ${b.Y.toFixed(1)}` };
  });
  // names: below the dot, one row further down when two would touch
  const rows = []; let bottom = 0;
  P.sort((a, b) => a.X - b.X).forEach(p => {
    const w = p.name.length * 8.4 + 10, l = Math.max(2, Math.min(W - w - 2, p.X - w / 2)); let y = p.Y + 32;
    while (rows.some(r => l < r.r && l + w > r.l && Math.abs(r.y - y) < 20)) y += 20;
    rows.push({ l, r: l + w, y }); p.tx = l + w / 2; p.ty = y; bottom = Math.max(bottom, y);
  });
  const y0 = top - 16, H = bottom + 14 - y0, col = { moving: "#4b8df8", done: "#34c759", back: "#ff9f0a" };
  el.innerHTML = `<svg viewBox="0 ${y0.toFixed(1)} ${W} ${H.toFixed(1)}" fill="none" role="img" aria-label="Map of every journey">
    ${P.filter(p => p.ty > p.Y + 40).map(p => `<path d="M${p.X} ${p.Y + 10}V${p.ty - 15}" stroke="#39414c"/>`).join("")}
    ${arcs.map(({ t, path }) => `<a href="trackers.html#${E(t.id)}/${t.n}"><title>${E(t.dev + ": " + t.name + " (" + t.statusText + ")")}</title>
      <path d="${path}" stroke="transparent" stroke-width="18"/>
      <path class="${t.status === "moving" ? "arc" : "arc still"}" d="${path}" stroke="${col[t.status]}" stroke-width="2.5" stroke-linecap="round"/>
      ${t.status === "moving" ? `<circle r="5" fill="#fff"><animateMotion dur="6s" repeatCount="indefinite" path="${path}"/></circle>` : ""}</a>`).join("")}
    ${P.map(p => { const h = p.name === home.name; return `${h ? `<circle cx="${p.X}" cy="${p.Y}" r="14" stroke="#34c759" stroke-opacity=".4" stroke-width="1.5"/>` : ""}<circle cx="${p.X}" cy="${p.Y}" r="${h ? 7 : 5.5}" fill="${h ? "#34c759" : "#f5f7fa"}"/>
      <text x="${p.tx}" y="${p.ty}" fill="${h ? "#fff" : "#a4acb7"}" font-size="15" font-weight="${h ? 700 : 500}" text-anchor="middle">${E(p.name)}</text>`; }).join("")}
  </svg><div class="key">${[["moving", "On the move"], ["done", "Arrived"], ["back", "Sent back"]].filter(([k]) => trips.some(t => t.status === k)).map(([k, n]) => `<span><i style="background:${col[k]}"></i>${n}</span>`).join("")}</div>`;
}
