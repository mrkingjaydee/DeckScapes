# DeckScapes

Bring your Deck to life with immersive dynamic environments.

DeckScapes is a free, open-source Decky Loader plugin for Steam Deck. Its first environment, Winter Wonderland, brings animated winter effects to the Steam Gaming Mode interface.

![Winter Wonderland](screenshots/Main%20Showcase.jpg)

## Features

- Adjustable snowfall with dynamic snow accumulation on supported game covers.
- Screen frost with adjustable intensity.
- Christmas lights with four bulb types, multiple hanging styles, color palettes, lighting sequences and brightness controls.
- Effects pause during gameplay and resume when returning to the Steam interface.
- Settings accessible from the Decky quick access menu.

## Screenshots

<p align="center">
  <img src="screenshots/Cozy.jpg" width="49%" alt="Cozy Christmas">
  <img src="screenshots/Vintage.jpg" width="49%" alt="Vintage Christmas">
</p>
<p align="center">
  <img src="screenshots/Icy%20Blue.jpg" width="49%" alt="Icy Blue">
</p>

### Snow-covered Library

<p align="center">
  <img src="screenshots/Snow%20Library%201.jpg" width="49%" alt="Snow-covered Library">
  <img src="screenshots/Snow%20Library%202.jpg" width="49%" alt="Library Accumulation">
</p>

## Custom Interface Compatibility

DeckScapes is compatible with select CSS Loader themes and third-party interface customizations.

Compatibility may vary depending on the themes, plugins and customizations installed.

<p align="center">
  <img src="screenshots/Custom%201.jpg" width="49%" alt="Custom Interface 1">
  <img src="screenshots/Custom%202.jpg" width="49%" alt="Custom Interface 2">
</p>

## Installation

Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) first. Download the installable DeckScapes ZIP from this repository's Releases page. In Decky settings, enable Developer Mode if necessary, open the Developer menu and use Install Plugin from ZIP to select the archive.

Open DeckScapes from the Decky menu to configure Winter Wonderland.

## Development

The project uses the Decky plugin template, TypeScript and Rollup. With Node.js and pnpm 9 installed, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
```

`pnpm test` checks the TypeScript types. The frontend build is generated in `dist/`.

## Feedback

Report bugs or suggestions through this repository's Issues page. Please include your SteamOS version, relevant CSS Loader themes, and steps to reproduce the issue.

## License

BSD 3-Clause. See [LICENSE](LICENSE) for copyright notices and terms. Built using the Steam Deck Homebrew Decky plugin template.

The frontend includes code from [@decky/api](https://github.com/SteamDeckHomebrew/loader-api) under LGPL-2.1. The [license file](LICENSE) includes its terms, source location and rebuild instructions.
