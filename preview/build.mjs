// Renders the real .liquid sections with LiquidJS and sample products, and
// writes a static preview to docs/ for GitHub Pages. Shopify-only filters
// (money, image_url, image_tag, asset_url, ...) get small stand-ins here.
import { Liquid, Tag } from "liquidjs";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- sample products (made up) ---------- */
const GLAZE = {
  "tide-mug": ["mug", "#2d4f9e", "Tide mug", 2800],
  "moss-mug": ["mug", "#6f977f", "Moss mug", 2800],
  "ash-mug": ["mug", "#b4b0a6", "Ash mug", 2600],
  "harbor-bowl": ["bowl", "#1f3c88", "Harbor bowl", 3400],
  "fern-bowl": ["bowl", "#58856a", "Fern bowl", 3400],
  "dune-plate": ["plate", "#d6cbb5", "Dune plate", 3000],
  "night-plate": ["plate", "#2b2d31", "Night plate", 3000],
  "reed-vase": ["vase", "#9fc0ad", "Reed vase", 4800],
};

function art(kind, glaze) {
  const speck = Array.from({ length: 26 }, (_, i) => `<circle cx="${70 + ((i * 47) % 160)}" cy="${120 + ((i * 31) % 120)}" r="${1 + (i % 3) * 0.6}" fill="#000" opacity=".18"/>`).join("");
  const shape = {
    mug: `<rect x="70" y="105" width="130" height="135" rx="22" fill="${glaze}"/><path d="M200 135 q48 0 48 38 t-48 38" fill="none" stroke="${glaze}" stroke-width="16" stroke-linecap="round"/><ellipse cx="135" cy="107" rx="65" ry="12" fill="#000" opacity=".18"/>`,
    bowl: `<path d="M50 140 h200 a100 92 0 0 1 -200 0z" fill="${glaze}"/><ellipse cx="150" cy="140" rx="100" ry="16" fill="#000" opacity=".2"/><rect x="118" y="228" width="64" height="12" rx="4" fill="${glaze}"/>`,
    plate: `<ellipse cx="150" cy="170" rx="120" ry="58" fill="${glaze}"/><ellipse cx="150" cy="166" rx="78" ry="34" fill="#fff" opacity=".18"/><ellipse cx="150" cy="166" rx="78" ry="34" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="2"/>`,
    vase: `<path d="M120 70 h60 v20 q-6 18 10 40 q40 52 18 100 q-10 22 -58 22 q-48 0 -58 -22 q-22 -48 18 -100 q16 -22 10 -40z" fill="${glaze}"/><ellipse cx="150" cy="72" rx="30" ry="6" fill="#000" opacity=".2"/>`,
  }[kind];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#f3f1ec"/><ellipse cx="150" cy="258" rx="110" ry="14" fill="#000" opacity=".08"/>${shape}<g>${kind === "plate" ? "" : speck}</g></svg>`;
}

const products = Object.entries(GLAZE).map(([handle, [kind, glaze, title, price]], i) => ({
  id: 9000 + i,
  handle,
  title,
  url: "#" + handle,
  featured_image: { src: `assets/products/${handle}.svg`, alt: `${title}, handmade stoneware`, width: 600, height: 600 },
  selected_or_first_available_variant: { id: 41000 + i, price, available: handle !== "reed-vase" },
  _art: art(kind, glaze),
}));
const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));

/* ---------- Liquid engine with Shopify stand-ins ---------- */
const engine = new Liquid({ root: [join(ROOT, "sections")], partials: [join(ROOT, "snippets")], extname: ".liquid" });
class SkipBlock extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid);
    let t;
    while ((t = remain.shift())) if (t.name === "end" + token.name) return;
    throw new Error(`${token.name} not closed`);
  }
  *render() { return ""; }
}
["schema", "stylesheet", "javascript"].forEach((name) => engine.registerTag(name, SkipBlock));
const named = (args) => Object.fromEntries(args.filter(Array.isArray));
engine.registerFilter("money", (cents) => "$" + (Number(cents || 0) / 100).toFixed(2));
engine.registerFilter("money_without_trailing_zeros", (cents) => "$" + String(Number(cents || 0) / 100).replace(/\.00$/, ""));
engine.registerFilter("image_url", (img) => (typeof img === "string" ? img : img?.src || ""));
engine.registerFilter("image_tag", (url, ...args) => {
  const o = named(args);
  return `<img src="${esc(url)}" alt="${esc(o.alt ?? "")}"${o.class ? ` class="${esc(o.class)}"` : ""}${o.loading ? ` loading="${esc(o.loading)}"` : ""}>`;
});
engine.registerFilter("asset_url", (name) => "assets/" + name);
engine.registerFilter("stylesheet_tag", () => ""); // the preview page links the stylesheet once
engine.registerFilter("placeholder_svg_tag", (_n, cls) => `<svg class="${esc(cls)}" viewBox="0 0 16 9"><rect width="16" height="9" fill="#ddd"/></svg>`);

const globals = { cart: { total_price: 0, item_count: 0 }, routes: { cart_add_url: "/cart/add", root_url: "/" } };
const block = (id, type, settings) => ({ id, type, settings, shopify_attributes: "" });

const sections = [
  ["ec-announcement", { id: "announce", settings: { message: "Winter kiln sale: 20% off everything", ends_at: "2026-12-24T23:59:00-06:00", link: "#bundle", link_label: "Build a set", background: "#1f3c88", text_color: "#ffffff" }, blocks: [] }],
  ["ec-shoppable-scene", { id: "scene", settings: { heading: "Set the table", text: "Tap a dot to see the piece and add it.", image: { src: "assets/scene.svg", alt: "A table set with a mug, a bowl, a plate and a vase" } },
    blocks: [block("s1", "hotspot", { product: byHandle["tide-mug"], x: 22, y: 58 }), block("s2", "hotspot", { product: byHandle["harbor-bowl"], x: 45, y: 66 }),
             block("s3", "hotspot", { product: byHandle["dune-plate"], x: 65, y: 77 }), block("s4", "hotspot", { product: byHandle["reed-vase"], x: 82, y: 40 })] }],
  ["ec-bundle-builder", { id: "bundle", settings: { heading: "Build a starter set", text: "Mix and match any pieces. The more you pick, the more you save.", collection: { products },
    limit: 8, max_pieces: 4, tier1_qty: 2, tier1_pct: 10, tier2_qty: 3, tier2_pct: 15, bundle_name: "starter-set", button_label: "Add set to cart", show_shipping: true, free_shipping_cents: 7500, accent: "#1f3c88" }, blocks: [] }],
  ["ec-faq", { id: "faq", settings: { heading: "Good to know", text: "Everything is thrown by hand in small batches.", open_first: true, schema: true }, blocks: [
    block("q1", "question", { question: "Is it dishwasher safe?", answer: "<p>Yes. Every piece is fired to 1,240°C and is safe in the dishwasher and the microwave.</p>" }),
    block("q2", "question", { question: "Why does my mug look a little different from the photo?", answer: "<p>Each glaze moves in the kiln, so no two pieces match exactly. That is the point of handmade.</p>" }),
    block("q3", "question", { question: "How does the set saving work?", answer: "<p>Pick two or more pieces in the set builder. The saving is applied automatically at checkout.</p>" }),
    block("q4", "question", { question: "Do you ship outside the US?", answer: "<p>We ship to Canada and the UK. Orders over $75 ship free in the US.</p>" }),
  ] }],
];

const rendered = {};
for (const [name, section] of sections) {
  rendered[name] = await engine.renderFile(name, { section }, { globals });
}

/* ---------- write the preview ---------- */
mkdirSync(join(OUT, "assets/products"), { recursive: true });
mkdirSync(join(OUT, "assets/fonts"), { recursive: true });
for (const p of products) writeFileSync(join(OUT, "assets/products", p.handle + ".svg"), p._art);
cpSync(join(ROOT, "assets"), join(OUT, "assets"), { recursive: true });
for (const w of [400, 600, 700]) {
  cpSync(join(ROOT, `node_modules/@fontsource/assistant/files/assistant-latin-${w}-normal.woff2`), join(OUT, `assets/fonts/assistant-${w}.woff2`));
}
cpSync(join(ROOT, "node_modules/@fontsource/assistant/LICENSE"), join(OUT, "assets/fonts/OFL-assistant.txt"));
writeFileSync(join(OUT, "assets/scene.svg"), readFileSync(join(ROOT, "preview/scene.svg")));
const page = readFileSync(join(ROOT, "preview/page.html"), "utf8").replace(/\{\{ *(\S+) *\}\}/g, (_, k) => rendered[k] ?? "");
writeFileSync(join(OUT, "index.html"), page);
console.log("wrote docs/index.html with", Object.keys(rendered).length, "sections");
