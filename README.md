# Movistar Plus+ Enhancer

A Firefox extension that improves the web player at [ver.movistarplus.es](https://ver.movistarplus.es/):

- **Maximum quality.** The site caps adaptive streaming at about 2.5 Mbps (576p) even when 1080p is available; the extension lifts that cap.
- **Skip intro.** Jumps over the segments Movistar itself marks as skippable (opening credits, cold opens) when playback enters them. Seeking into the middle of one on purpose is left alone.
- **Next episode at the end credits.** When the closing credits start and there is a next episode, a 5-second countdown appears and then plays it. **Cancel** or **Esc** stops it.
- **Keyboard shortcuts:** <kbd>Space</kbd> pause/play · <kbd>←</kbd> <kbd>→</kbd> −10 s / +10 s · <kbd>F</kbd> fullscreen · <kbd>M</kbd> mute · <kbd>S</kbd> cycle subtitles · <kbd>A</kbd> cycle audio language.
- **Remembers** volume, audio language and subtitles between episodes and channels.

Each feature can be turned on or off from the toolbar button; changes apply at once to open tabs. The interface is in Spanish, like the service.

[Leer en español](README.es.md)

## Install

Works in **Firefox** and **Zen** (and other Firefox-based browsers), version 140 or later.

1. Download `movistar-plus-enhancer-<version>.xpi` from the [latest release](https://github.com/Jorc0/movistar-plus-enhancer/releases/latest).
2. Open it with the browser (or drag it onto a browser window) and accept.

The file is signed by Mozilla and the extension **updates itself**: the browser checks this repository's [update manifest](https://jorc0.github.io/movistar-plus-enhancer/updates.json) and installs new releases automatically. It is distributed only here, not on addons.mozilla.org.

## Privacy

The extension collects nothing and sends nothing anywhere: no analytics, no telemetry, no network requests of its own. Your switches are kept in the browser's `storage.sync` area and the remembered volume, audio and subtitle choices in `storage.local`; both stay in your browser (the browser's own sync may copy `storage.sync` to your other devices). It only runs on `ver.movistarplus.es`.

## Development

Load it temporarily from `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → `manifest.json`.

```sh
bun test                              # logic tests
npx web-ext@8 lint --self-hosted      # lint the package
node herramientas/publicar.mjs        # maintainer: sign on AMO (unlisted), GitHub release, docs/updates.json
```

## Disclaimer

This is an independent project. It is not affiliated with, endorsed by or sponsored by Movistar, Movistar Plus+ or Telefónica. All trademarks belong to their owners.

## License

[MIT](LICENSE)
