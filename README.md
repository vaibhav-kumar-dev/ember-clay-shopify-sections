# Ember & Clay: custom Shopify sections

Four sections and a snippet for a Shopify 2.0 theme, written in Liquid with full theme editor settings. They drop into Dawn or any Online Store 2.0 theme.

**Live preview:** https://vaibhav-kumar-dev.github.io/ember-clay-shopify-sections/

The preview is rendered from the real `.liquid` files with [LiquidJS](https://liquidjs.com) and made-up products, so what you see is what the sections output. In the preview the cart is pretend; on a store the sections use Shopify's AJAX Cart API.

> Ember & Clay, its products and prices are made up for this demo.

![Bundle builder](screenshots/bundle-builder.png)

## The sections

| File | What it does |
| --- | --- |
| `sections/ec-bundle-builder.liquid` | Shoppers pick pieces from a collection and see the saving grow by tier (2 pieces 10%, 3 pieces 15%, all editable). Sold-out pieces cannot be picked, there is a maximum per set, and one button adds the whole set to the cart. Each line carries the property `_bundle` so an automatic discount or a Shopify Function can find it. |
| `sections/ec-shoppable-scene.liquid` | One photo with product hotspots. Each hotspot is a block with a product and a position in percent, so it stays on the right spot at every screen size. Popovers have price and add to cart, close with Escape, and are keyboard friendly. |
| `sections/ec-announcement.liquid` | Sale bar with a live countdown. It hides itself when the sale ends, and stays closed for the visit once the shopper closes it. |
| `sections/ec-faq.liquid` | FAQ accordion built on `<details>`, so it works without JavaScript, plus FAQPage structured data for Google. |
| `snippets/ec-free-shipping-bar.liquid` | Free shipping progress from the cart total. It updates live after items are added. |

![Shoppable scene](screenshots/shoppable-scene.png)

## How it fits a theme

- Every class starts with `ec-`, and text uses the theme's fonts and colours, so nothing clashes with Dawn or other themes.
- Scripts are small, have no libraries, and re-run on `shopify:section:load`, so the theme editor preview works.
- After adding to the cart, the sections fire an `ec:cart` event with the new cart. The theme's cart drawer or cart count can listen for it.
- `templates/index.json` shows the sections placed on a home page.

## Install

1. Copy `sections/`, `snippets/` and `assets/` into your theme (or push with `shopify theme push`).
2. In the theme editor, add the sections from "Add section".
3. For the bundle saving, create an automatic discount in Shopify with the same tiers.

## Checks

```bash
npm install
npm run check     # Liquid parses, schema JSON is valid, every setting is used, scripts parse
npm run preview   # renders the sections into docs/ for GitHub Pages
```

![FAQ](screenshots/faq.png)

Built by Vaibhav Kumar.
