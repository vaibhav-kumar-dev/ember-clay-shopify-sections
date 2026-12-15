// Checks every section and snippet: the Liquid parses, the {% schema %} is
// valid JSON with the keys the theme editor needs, and the scripts parse.
import { Liquid, Tag } from "liquidjs";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const engine = new Liquid();
class Skip extends Tag {
  constructor(t, remain, l) { super(t, remain, l); let x; while ((x = remain.shift())) if (x.name === "end" + t.name) return; throw new Error(t.name + " not closed"); }
  *render() { return ""; }
}
["schema", "stylesheet", "javascript"].forEach((n) => engine.registerTag(n, Skip));

let passed = 0;
const fail = (msg) => { console.error("FAIL " + msg); process.exit(1); };
const ok = (msg) => { passed++; console.log("ok   " + msg); };
const NEEDS_ID = new Set(["text", "textarea", "richtext", "collection", "product", "image_picker", "range", "color", "checkbox", "url", "number", "select"]);

for (const dir of ["sections", "snippets"]) {
  for (const file of readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(".liquid"))) {
    const src = readFileSync(join(ROOT, dir, file), "utf8");
    try { engine.parse(src); } catch (e) { fail(`${file}: ${e.message}`); }
    ok(`${file} parses`);
    if (dir !== "sections") continue;

    const m = src.match(/{%\s*schema\s*%}([\s\S]*?){%\s*endschema\s*%}/);
    if (!m) fail(`${file}: no schema`);
    let schema;
    try { schema = JSON.parse(m[1]); } catch (e) { fail(`${file}: schema is not valid JSON (${e.message})`); }
    if (!schema.name || schema.name.length > 25) fail(`${file}: schema name missing or longer than 25 characters`);
    if (!schema.presets?.length) fail(`${file}: no presets, so it cannot be added in the theme editor`);
    const checkSettings = (settings, where) => {
      const ids = new Set();
      for (const s of settings || []) {
        if (!s.type) fail(`${where}: a setting has no type`);
        if (!NEEDS_ID.has(s.type)) continue;
        if (!s.id || !s.label) fail(`${where}: ${s.type} setting needs id and label`);
        if (ids.has(s.id)) fail(`${where}: duplicate setting id ${s.id}`);
        ids.add(s.id);
        if (s.type === "range") {
          if ([s.min, s.max, s.step, s.default].some((v) => typeof v !== "number")) fail(`${where}: range ${s.id} needs min, max, step and default`);
          if (s.default < s.min || s.default > s.max) fail(`${where}: range ${s.id} default is out of range`);
          if ((s.max - s.min) / s.step > 101) fail(`${where}: range ${s.id} has more than 101 steps`);
        }
        if (s.id && !new RegExp(`(section|block)\\.settings\\.${s.id}\\b`).test(src)) fail(`${where}: setting ${s.id} is never used`);
      }
    };
    checkSettings(schema.settings, file);
    for (const b of schema.blocks || []) {
      if (!b.type || !b.name) fail(`${file}: a block needs type and name`);
      checkSettings(b.settings, `${file} block ${b.type}`);
    }
    ok(`${file} schema is valid`);
  }
}

for (const file of readdirSync(join(ROOT, "assets")).filter((f) => f.endsWith(".js"))) {
  try { new Function(readFileSync(join(ROOT, "assets", file), "utf8")); } catch (e) { fail(`${file}: ${e.message}`); }
  ok(`${file} parses`);
}

const tpl = JSON.parse(readFileSync(join(ROOT, "templates/index.json"), "utf8"));
for (const id of tpl.order) {
  const type = tpl.sections[id]?.type;
  if (!type) fail(`templates/index.json: ${id} has no section`);
  readFileSync(join(ROOT, "sections", type + ".liquid"));
}
ok("templates/index.json points at real sections");
console.log(`\n${passed} checks passed`);
