# MediaFire — Batch Download Selected Files

[🇧🇷 Português](README.md) · [🇬🇧 English](README.en.md) · [🇷🇺 Русский](README.ru.md)

[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-userscript-2b6cb0?logo=tampermonkey)](https://www.tampermonkey.net/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/xkhalahari/mediafire-batch-download?style=social)](https://github.com/xkhalahari/mediafire-batch-download/stargazers)

A [Tampermonkey](https://www.tampermonkey.net/) userscript (also works with Violentmonkey) that lists **every file in a MediaFire folder**, lets you check the ones you want, and downloads them one by one with a configurable delay, filter, and progress log.

## Features

- Reads the folder contents through MediaFire's own internal API (paginated — no need to scroll the whole folder)
- Checkboxes with **All / None / Invert** buttons and a filename filter
- Resolves the direct download link for each selected file and downloads them sequentially
- Configurable delay between downloads (default: 2.5 s)
- Optional **Include subfolders** (up to 4 levels deep)
- **Stop** button, collapsible panel, and a per-file result log

## Installation

**[👉 One-click install via Tampermonkey](https://raw.githubusercontent.com/xkhalahari/mediafire-batch-download/main/mediafire-baixar-selecionados.user.js)** (Tampermonkey detects the `.user.js` URL and opens the install screen; or follow the manual steps below)

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser
2. Open Tampermonkey → **Dashboard → Create a new script**
3. Paste the contents of [`mediafire-baixar-selecionados.user.js`](mediafire-baixar-selecionados.user.js) and save (`Ctrl+S`)
4. Open a MediaFire folder (`https://www.mediafire.com/folder/...`)

## Usage

1. A panel appears in the bottom-right corner listing the folder's files
2. Select the files you want and click **⬇ Baixar selecionados** ("Download selected")
3. Follow progress and any errors in the panel's log

## ⚠️ Browser permissions (important)

Chromium-based browsers (Chrome, Edge, Brave) block multiple automatic downloads by default. Allow them for MediaFire:

- **Settings → Privacy and security → Site settings → Automatic downloads → Allowed** (add `www.mediafire.com`)
- Also allow **Pop-ups** for `www.mediafire.com` (only used as a fallback when the direct link isn't present in the file page HTML)

## Limitations

- It does not create a ZIP of your selection: files are downloaded individually in sequence
- Password-protected files or private links without an active login may fail
- Use responsibly to avoid MediaFire rate limiting

## License

MIT — use and modify freely.
