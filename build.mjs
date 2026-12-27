// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Génère le thème : une couleur source -> palette MD3 clair/sombre -> dist/*.xpi
//   node build.mjs                        les 4 variantes ci-dessous
//   node build.mjs "#00658E" Ocean        une variante à votre couleur
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { zipSync, strToU8 } from "fflate";
import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeTonalSpot,
} from "@material/material-color-utilities";

const VERSION = JSON.parse(readFileSync("package.json")).version;

const PRESETS = [
  ["#6750A4", "Purple"],
  ["#0B57D0", "Blue"],
  ["#386A20", "Green"],
  ["#9C4146", "Coral"],
];

const ROLES = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer",
  "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
  "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer",
  "error", "onError", "errorContainer", "onErrorContainer",
  "surface", "onSurface", "onSurfaceVariant",
  "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer",
  "surfaceContainerHigh", "surfaceContainerHighest",
  "outline", "outlineVariant",
];

function palette(seed, dark) {
  const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed)), dark, 0);
  return Object.fromEntries(ROLES.map(r => [r, hexFromArgb(scheme[r])]));
}

const kebab = s => s.replace(/[A-Z]/g, c => "-" + c.toLowerCase());

// Clés officielles de l'API theme : elles colorent ce que la feuille ne cible pas.
const themeColors = c => ({
  frame: c.surfaceContainer,
  frame_inactive: c.surfaceContainer,
  tab_background_text: c.onSurfaceVariant,
  tab_text: c.onSecondaryContainer,
  tab_selected: c.secondaryContainer,
  tab_line: c.primary,
  toolbar: c.surfaceContainer,
  toolbar_text: c.onSurface,
  toolbar_top_separator: c.surfaceContainer,
  toolbar_bottom_separator: c.surfaceContainer,
  toolbar_field: c.surfaceContainerHighest,
  toolbar_field_text: c.onSurface,
  toolbar_field_border: c.surfaceContainerHighest,
  toolbar_field_focus: c.surfaceContainerHighest,
  toolbar_field_text_focus: c.onSurface,
  toolbar_field_border_focus: c.primary,
  icons: c.onSurfaceVariant,
  icons_attention: c.primary,
  popup: c.surfaceContainer,
  popup_text: c.onSurface,
  popup_border: c.surfaceContainer,
  popup_highlight: c.secondaryContainer,
  popup_highlight_text: c.onSecondaryContainer,
  sidebar: c.surfaceContainer,
  sidebar_text: c.onSurface,
  sidebar_border: c.surfaceContainer,
  sidebar_highlight: c.secondaryContainer,
  sidebar_highlight_text: c.onSecondaryContainer,
});

function build(seed, name) {
  const light = palette(seed, false);
  const dark = palette(seed, true);
  const tokens = ROLES.map(
    r => `  --md-${kebab(r)}: light-dark(${light[r]}, ${dark[r]});`
  ).join("\n");
  const css =
    `/* Généré par build.mjs, couleur source ${seed}. Modifier src/theme.css. */\n` +
    `:root {\n${tokens}\n}\n\n` +
    readFileSync("src/theme.css", "utf8");

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const manifest = {
    manifest_version: 3,
    name: `Material 3 – ${name}`,
    version: VERSION,
    description: "Material Design 3 theme, light and dark.",
    browser_specific_settings: {
      gecko: { id: `material3-${slug}@theme.local`, strict_min_version: "153.0" },
    },
    icons: { 64: "icon.svg" },
    theme_experiment: { stylesheet: "theme.css" },
    theme: { colors: themeColors(light) },
    dark_theme: { colors: themeColors(dark) },
  };
  const icon =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="18" fill="${light.primaryContainer}"/>` +
    `<rect x="13" y="19" width="38" height="27" rx="6" fill="${light.primary}"/>` +
    `<path d="m17 25 15 10 15-10" fill="none" stroke="${light.onPrimary}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const files = {
    "manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
    "theme.css": strToU8(css),
    "icon.svg": strToU8(icon),
    "LICENSE": new Uint8Array(readFileSync("LICENSE")),
  };
  for (const f of ["figtree-latin.woff2", "figtree-latin-ext.woff2", "LICENSE.txt"]) {
    files[`fonts/${f}`] = new Uint8Array(readFileSync(`src/fonts/${f}`));
  }
  for (const f of readdirSync("src/icons")) {
    files[`icons/${f}`] = new Uint8Array(readFileSync(`src/icons/${f}`));
  }
  const out = `dist/material3-${slug}.xpi`;
  writeFileSync(out, zipSync(files));
  console.log(`${out}  (${seed})`);
}

const [seed, name = "Custom"] = process.argv.slice(2);
if (seed && !/^#[0-9a-f]{6}$/i.test(seed)) {
  console.error('Expected a color in "#RRGGBB" format.');
  process.exit(1);
}
if (!seed) rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
for (const [s, n] of seed ? [[seed, name]] : PRESETS) build(s, n);
