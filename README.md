# Material 3 for Thunderbird

A light and dark Material Design 3 theme for Thunderbird 153 (ESR) and later.

![Calendar, blue variant in dark mode](screenshots/blue-dark-calendar.png)

| | |
| --- | --- |
| ![Mail, purple variant in light mode](screenshots/purple-light-mail.png) | ![Mail, green variant in dark mode](screenshots/green-dark-mail.png) |
| ![Calendar, coral variant in light mode](screenshots/coral-light-calendar.png) | ![Mail, blue variant in dark mode](screenshots/blue-dark-mail.png) |
| ![Writing a message, blue variant in dark mode](screenshots/blue-dark-compose.png) | ![Creating an event, purple variant in light mode](screenshots/purple-light-event.png) |

## Features

- Four ready-made colors: blue, green, purple and coral.
- Your own color: one source color generates the whole light and dark palette.
- Rounded, spaced surfaces for folders, messages, tabs, menus and dialogs.
- Matching windows for writing messages and for creating events and tasks.
- Address book, tasks, chat, filters and folder properties in the same style.
- Month and multiweek calendar views with rounded day cells instead of a grid.
- Filled Material Symbols icons in the spaces toolbar, rounded outline icons
  everywhere else. Custom folder colors are kept.
- Figtree as the interface font.

## Install

1. Download one of the `.xpi` files from the
   [latest release](https://github.com/thehautfil/thunderbird-material3/releases/latest).
2. In Thunderbird, open ☰ → Add-ons and Themes.
3. Click the gear icon → Install Add-on From File, then pick the `.xpi`.
4. In the Themes section, enable "Material 3 – …".

The theme follows your system's light or dark mode. If an update does not show
up, restart Thunderbird.

| File | Color |
| --- | --- |
| `material3-blue.xpi` | Blue |
| `material3-green.xpi` | Green |
| `material3-purple.xpi` | Purple |
| `material3-coral.xpi` | Coral |

## Change the color

You need Node.js. Pick any source color:

    npm install
    node build.mjs "#00658E" Ocean     # creates dist/material3-ocean.xpi
    node build.mjs                     # rebuilds the 4 variants (empties dist/ first)

Shapes, spacing and components are set in `src/theme.css`, and the spaces
toolbar icons are in `src/icons/`. The outline icons are in `src/outline/`, and
`src/outline.json` maps each Thunderbird icon to a file and a size.

## Good to know

- The theme relies on `theme_experiment`, which targets Thunderbird's internal
  styles. A major update can break parts of it.
- The theme does not apply in high contrast mode.
- Message content, global search results, the Settings and Account Settings
  tabs and the Add-ons page keep their original look: Thunderbird does not let
  themes style them.

## License

© 2026 thehautfil. The theme's code is released under the
[Mozilla Public License 2.0](LICENSE): you can use it anywhere, and if you
distribute modified versions of these files, you share those changes under the
same license. The bundled font and icons keep their own licenses, listed below.

## Credits

- Font: [Figtree](https://github.com/erikdkennedy/figtree), SIL OFL 1.1
  (`src/fonts/LICENSE.txt`).
- Icons: [Material Symbols](https://github.com/google/material-design-icons) by
  Google, Apache 2.0 (`src/icons/LICENSE.txt`).
