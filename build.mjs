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

// Icônes en trait : Thunderbird les lit dans des variables --icon-*. Un thème ne
// peut pas les colorer par CSS, la couleur est donc écrite dans chaque SVG, qui
// suit lui-même le mode clair ou sombre.
const OUTLINE = JSON.parse(readFileSync("src/outline.json"));

const TAB_ICONS = [
  "address-book", "archive", "calendar", "chat", "draft", "folder", "folder-filter", "folder-rss",
  "inbox", "mail", "mail-secure", "newsletter", "outbox", "rss", "search", "sent", "settings", "spam", "tasks",
  "template", "trash",
];

const ATTENDEE_ICONS = {
  '.role-icon[attendeerole="OPT-PARTICIPANT"]': "person_add",
  '.role-icon[attendeerole="NON-PARTICIPANT"]': "visibility",
  '.role-icon[attendeerole="CHAIR"]': "manage_accounts",
  ".usertype-icon": "badge",
  '.usertype-icon[usertype="GROUP"]': "group",
  '.usertype-icon[usertype="RESOURCE"]': "inventory_2",
  '.usertype-icon[usertype="ROOM"]': "meeting_room",
};

// Ces dessins n'occupent que le centre du cadre : on le resserre.
const TIGHT = /^(chevron_.*|keyboard_arrow_.*|close|sync|check|add)$/;

// Des fichiers et non des URL data: : la fenêtre de rédaction bloque ces dernières.
function outlineUrl(files, file, size, role, light, dark) {
  const name = `outline/${file}-${size}-${role}.svg`;
  if (!files[name]) {
    const path = readFileSync(`src/outline/${file}.svg`, "utf8").match(/ d="([^"]+)"/)[1];
    files[name] = strToU8(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${TIGHT.test(file) ? "140 -820 680 680" : "40 -920 880 880"}">` +
      `<style>path{fill:${light[role]}}@media(prefers-color-scheme:dark){path{fill:${dark[role]}}}</style>` +
      `<path d="${path}"/></svg>`
    );
  }
  return `url("${name}")`;
}

function outlineCss(files, light, dark) {
  const url = (file, size, role) => outlineUrl(files, file, size, role, light, dark);
  const vars = (names, role) =>
    names.map(n => {
      const [file, size] = OUTLINE[n];
      return `    --icon-${n}: ${url(file, size, role)};`;
    }).join("\n");
  const save = `    --icon-download: ${url("save", 16, "onPrimary")};`;
  const folder = (selector, file) => `    ${selector} > .container > .icon { --md-folder: ${url(file, 16, "onSurfaceVariant")}; }`;
  // Le type <image> fixe l'adresse complète du fichier ici, dans le thème. Sans lui,
  // elle serait cherchée à côté de la feuille de Thunderbird qui utilise l'icône.
  const typed = Object.keys(OUTLINE).map(n =>
    `@property --icon-${n} { syntax: "<image>"; inherits: true; initial-value: linear-gradient(#0000, #0000); }`
  ).join("\n");
  return `
${typed}
@media not (prefers-contrast) {
  :root:root:root {
${vars(Object.keys(OUTLINE), "onSurfaceVariant")}
  }
  :is(#button-save, #saveButton) { --icon-download: ${url("save", 16, "onSurfaceVariant")}; }
  /* Boutons colorés */
  :is(.button-primary, .primary, #button-send, #button-saveandclose):not([disabled]) {
${vars(["add", "new-mail", "new-contact", "new-event", "new-task", "sent", "check", "pencil"], "onPrimary")}
  }
  #button-saveandclose:not([disabled]) {
${save}
  }
  #booksPaneCreateContact { --books-pane-icon-new: var(--icon-add); }
  #folderPaneWriteMessage {
${vars(["add", "new-mail", "pencil"], "onPrimaryContainer")}
  }
  :is(#detailsDeleteButton, panel-item[action="remove"]) {
${vars(["trash"], "error")}
  }
  /* Rendez-vous et tâches : un peu d'air entre l'icône et le texte. */
  #button-attendees { --icon-address-book: ${url("group_add", 16, "onSurfaceVariant")}; }
  .cal-event-toolbarbutton .toolbarbutton-icon {
    box-sizing: border-box;
    padding: 1px;
  }
  /* Onglets : Thunderbird y met une image, on affiche la nôtre à la place. */
${TAB_ICONS.map(n => `  .tab-icon-image[src$="/${n}.svg"] { content: var(--icon-${n}); }`).join("\n")}
  /* Accueil du compte */
  #accountLogo {
    background: currentColor !important;
    mask: ${url("mail", 16, "onSurfaceVariant")} center / contain no-repeat;
  }
${[["none", "folder"], ["rss", "rss_feed"], ["nntp", "language"]]
  .map(([t, f]) => `  #accountLogo[type="${t}"] { mask-image: ${url(f, 16, "onSurfaceVariant")}; }`).join("\n")}
  /* Participants : rôle et type de personne. */
  :is(.role-icon, .usertype-icon) {
    object-position: -300px 0 !important;
    background-color: var(--md-on-surface-variant);
    mask: var(--md-attendee, ${url("person", 16, "onSurfaceVariant")}) center / contain no-repeat;
  }
${Object.entries(ATTENDEE_ICONS).map(([s, f]) => `  ${s} { --md-attendee: ${url(f, 16, "onSurfaceVariant")}; }`).join("\n")}
  /* Colonne Priorité : la couleur y signale l'état, on garde le dessin d'origine. */
  .calendar-task-tree {
    --icon-priority: url("chrome://messenger/skin/icons/new/compact/priority.svg");
  }
  /* Dossiers : un masque conserve les couleurs choisies par l'utilisateur. */
  #folderTree li:not([data-server-type="rss"], [data-is-busy="true"], [data-has-error="true"]) > .container > .icon {
    object-position: -100px 0;
    background-color: var(--icon-color, var(--folder-color-folder));
    mask: var(--md-folder) center / contain no-repeat;
  }
  #folderTree {
${folder("li", "folder")}
${folder("li[data-server-type]", "mail")}
${folder('li[data-server-secure="true"]', "account_circle")}
${folder('li[data-server-type="none"]', "folder")}
${folder('li[data-server-type="nntp"]', "language")}
${folder('li[data-server-type="nntp"] li', "newspaper")}
${[["archive", "archive"], ["drafts", "edit_document"], ["inbox", "inbox"], ["junk", "local_fire_department"],
    ["outbox", "outbox"], ["sent", "send"], ["templates", "file_copy"], ["trash", "delete"], ["virtual", "folder_managed"],
  ].map(([t, f]) => folder(`li[data-folder-type="${t}"]`, f)).join("\n")}
${folder("li[data-tag-key]", "sell")}
  }
}
`;
}

function build(seed, name) {
  const light = palette(seed, false);
  const dark = palette(seed, true);
  const tokens = ROLES.map(
    r => `  --md-${kebab(r)}: light-dark(${light[r]}, ${dark[r]});`
  ).join("\n");
  const files = {};
  const css =
    `/* Généré par build.mjs, couleur source ${seed}. Modifier src/theme.css. */\n` +
    `:root {\n${tokens}\n}\n\n` +
    readFileSync("src/theme.css", "utf8") +
    outlineCss(files, light, dark);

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

  Object.assign(files, {
    "manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
    "theme.css": strToU8(css),
    "icon.svg": strToU8(icon),
    "LICENSE": new Uint8Array(readFileSync("LICENSE")),
  });
  for (const f of ["figtree-latin.woff2", "figtree-latin-ext.woff2", "LICENSE.txt"]) {
    files[`fonts/${f}`] = new Uint8Array(readFileSync(`src/fonts/${f}`));
  }
  files["outline/LICENSE.txt"] = new Uint8Array(readFileSync("src/outline/LICENSE.txt"));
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
