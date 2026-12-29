// makes updates.json (what the email updates read) from data.js.  Run: node build-updates.js
const fs = require("fs");
const { DEVICES, PLACES } = new Function(fs.readFileSync(__dirname + "/data.js", "utf8") + ";return { DEVICES, PLACES }")();
const out = DEVICES.flatMap(d => d.journeys.flatMap(j => j.updates.map(u => ({
  key: d.id + "|" + u.date, id: d.id, name: d.name, trip: j.name, date: u.date, title: u.title, text: u.text,
  img: u.img || "", major: u.major ?? (u.type === "hl" || u.type === "bad") }))));
for (const j of DEVICES.flatMap(d => d.journeys)) for (const p of [j.from, j.to])
  if (!PLACES[p]) throw new Error(`"${p}" is not in PLACES in data.js, so "${j.name}" would be missing from the map`);
if (new Set(out.map(u => u.key)).size !== out.length) throw new Error("Two updates on one tracker have the same date and time");
fs.writeFileSync(__dirname + "/updates.json", JSON.stringify(out, null, 1) + "\n");
console.log(out.length + " updates");
