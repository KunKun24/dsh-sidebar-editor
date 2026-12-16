# dsh-sidebar-editor · Sidebar editor

[**简体中文**](README.md) · [English](README.en.md)

[![version](https://img.shields.io/badge/version-0.5.1-blue)](CHANGELOG.md)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![dsh](https://img.shields.io/badge/DSH-%E2%89%A50.2.0--rc.2-8b5cf6)](https://github.com/KunKun24/dsh-sidebar-editor)
[![downloads](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/KunKun24/dsh-plugin-stats/main/badges/dsh-sidebar-editor.json)](https://github.com/KunKun24/dsh-plugin-stats)

Too many entries in the left sidebar? Add one item to the More menu and switch the ones you do not need back off.

![侧栏编辑器演示](assets/demo-0.3.0.gif)

> A DeepSeek Harness (DSH) plugin. Requires DSH 0.2.0-rc.2 or newer.

## What it does

DSH only has two sidebar states today: pinned entries stay in the rail, and everything else piles into More. This plugin adds a third one — **an entry disappears from the rail but is still reachable from More**, so nothing gets lost.

The entry lives in the menu you already know: open More and the last row is **Edit sidebar…**.

## Features

- **Groups + drag to reorder**: tag each row as Common / Plugins / System / Agent to section the panel, then grab a row and drop it where you want it; both are kept across reloads
- **Hide in one tap**: one switch per entry; turn it off and the row leaves the sidebar immediately
- **Hidden is not removed**: hidden entries stay listed under a "Hidden" section in More and still open their panel
- **Survives reloads**: switches are stored in the browser `localStorage`, so they persist across reloads and workspaces
- **Easy to undo**: "Show all" restores everything, or flip a single entry back on
- **Does not touch official data**: adds one CSS rule and one menu row; no plugin registration is modified
- **Filter box** to find an entry instantly, and **export / import** of the hidden list as JSON
- **Update badge**: on open, compares against the latest GitHub Release and shows `vX.Y.Z available` (silent when offline)
- **Fails soft**: if the menu structure changes, the injection is skipped silently and hiding still works

## Install

### Option 1: release tarball (recommended)

```bash
dsh plugin --profile web add https://github.com/KunKun24/dsh-sidebar-editor/releases/download/v0.2.1/dsh-sidebar-editor-0.2.1.tgz
```

### Option 2: local source

```bash
dsh plugin --profile web add link:/path/to/dsh-sidebar-editor
```

Reload the page, open More at the bottom of the sidebar, and the new **Edit sidebar…** row appears.

## Usage

1. Click **More** at the bottom of the sidebar
2. Click **Edit sidebar…**
3. Switch off the entries you do not want — they leave the rail and show up under "Hidden" in More
4. Bring one back from the dialog, or click **Show all**

## Configuration

Nothing to configure and no config file. Everything lives in the dialog, with state kept in browser `localStorage`:

| Key | Content |
| --- | --- |
| `dsh-sidebar-editor:hidden` | JSON array of hidden entry labels |

State is per browser and per device; click **Show all** to clear it.

## Limitations

- Entries are detected in the browser from button `aria-label`s: since DSH 0.3.0 the sidebar row itself (`panelEntry > button.panelRow`) is read, with the old pin-button text as fallback (English pin labels included). If DSH restructures that markup, hiding stops working but nothing else breaks
- Only the visible rows are hidden; plugin registrations are untouched, and stale switches disappear from the dialog automatically
- The More menu is rendered by a built-in DSH plugin with no extension point, so **Edit sidebar…** is injected from the browser side; a menu redesign simply skips the injection
- Tested on DSH 0.2.0-rc.2 → 0.3.0

## Data and privacy

- No network calls, no model calls
- Only reads and writes this browser's `localStorage`; nothing is uploaded
- No host-side logic and no HTTP routes

## Version and author

- Version `0.1.0`, see [CHANGELOG.md](CHANGELOG.md)
- Author: 困困 · GitHub [@KunKun24](https://github.com/KunKun24) · Telegram [@sad1881](https://t.me/sad1881)
- License: [MIT](LICENSE)
- Built with AIGC assistance, reviewed and verified by hand on a real instance
