# EVE Industry Desk

An EVE Online industry app for Windows. It prices manufacturing, reactions and invention at all five trade hubs (Jita, Amarr, Dodixie, Rens, Hek), and monitors all your characters through EVE SSO: skills, blueprints, assets, jobs, market orders, contracts, planetary industry and wallet.

## Install

Download **EVE-Industry-Desk-Setup.exe** from the [latest release](../../releases/latest) and run it, then open the **Pilots** page and click **Log in with EVE Online** for each character. Windows may say "Windows protected your PC" because the installer isn't signed: click **More info**, then **Run anyway**.

The app updates itself: it checks for new versions at startup and every 4 hours, downloads them in the background and shows **Restart to update** in the header (closing the app also installs a waiting update). **Settings** has **Check for updates**.

## Uninstall

Uninstall from Windows (Settings > Apps), or use **Settings > Uninstall and delete everything** in the app. Either way, everything the app stored on your PC is deleted: pilots and login tokens, settings, saved jobs, cached data and logs. Updates never delete anything.

See [CHANGELOG.md](CHANGELOG.md) for patch notes.

## Running from source

Needs Node.js LTS. `npm install`, then `npm start` to run, or `npm run build:installer` to build the installer into `release/`.

## Tabs

| Tab | What it does |
|---|---|
| Home | Overview of all pilots: net worth, jobs, orders, planets, skills |
| Timeline | Everything coming up: jobs, planets, skills, moon chunks, orders, contracts, fuel |
| Build | Profit for one product at every hub, materials, build-or-buy for components, invention with decryptors, add to plan |
| What to build | Ranks everything you can build by ISK/hour, with 30-day trade volume |
| Hauling / arbitrage | Hauling deals between hubs after shipping, collateral and every fee, sized by volume and cargo |
| Production plan | Per-hub shopping lists with m³ and courier cost, stock targets, and what each pilot should build next |
| Hub prices | Any item's prices across the five hubs, plus a price watchlist with alerts |
| Assets | Everything your pilots (and corporation) own, where it is, and its value |
| Orders | Market orders with undercut/outbid checks at their own station, plus contracts |
| Income and expenses | Every wallet entry across all pilots, totals by type, profit over time |
| Trading | Real results from your wallet: sales, purchases, fees, profit per item, real profit per build |
| Planets | Colonies, extractor timers, factories, storage, and PI product profit |
| Skills | Every skill by group, training queue, skill plan with training times, comparison across pilots |
| Mining | 30-day mining ledger by pilot, system and ore (ore vs refined value), corp moon drill ledgers |
| LP store | Best ISK per LP for every corporation you have points with |
| Fittings | Price and build-or-buy saved fittings and pasted doctrines; shopping lists |
| Corp | Structure fuel, timers and services; moon extraction schedule |
| Kills and losses | Ship losses and kills with ISK values and zKillboard links |
| Tools | Price list, market cost calculator, reprocess or sell, research and copying, cargo appraisal, buyback quote, moon scan value |
| Pilots | Logins, permissions, net worth per pilot, job slots, jobs, blueprints |
| Mail | Read each pilot's EVE mail (read-only) |
| Notifications | Alerts to Windows, your phone (ntfy, Pushover) and Discord, plus a daily summary |
| Settings | Theme, interface size, start page, updates, data, backup and restore, uninstall |
| Logs | Everything the app did, with Copy logs for troubleshooting |

## Files

| File | What it is |
|---|---|
| `index.html` | Page layout only |
| `styles/` | `base.css` (colours, controls), `layout.css` (every page), `themes.css` |
| `src/app.js` | Startup: wires the pages together |
| `src/core/` | Shared pieces: settings, logging, file helpers, static data, backup |
| `src/market/` | Prices, history, watchlist, favourites |
| `src/build/` | Build calculator: costs, invention, build or buy |
| `src/pilots/` | EVE login, syncing pilots and corporations |
| `src/alerts/` | Notifications, Discord/ntfy/Pushover, daily summary, sounds |
| `src/pages/` | One file per page (Home, Timeline, Orders, Mail...) |
| `src/tools/` | The Tools page tabs (price list, reprocessing, HyperNet...) |
| `src/ui/` | Search boxes, quick search, icons |
| `main.js` | Window, networking, EVE login window, static data download, notifications, tray |
| `preload.js` | Safe bridge between the window and disk/network |
| `package.json` | App name, version, build and installer settings |
| `icon.ico`, `icon.png` | App icon |

Scripts load in the order listed at the bottom of `index.html`.

## Where data lives

`%USERPROFILE%\.eve-industry-desk` holds cached static data, prices, saved jobs, the plan, settings, login tokens and `app.log`. Delete that folder to reset the app. Uninstalling deletes it.

## Data sources

CCP static data from sde.evetech.net (blueprints, names, groups, volumes, reprocessing, PI schematics; checked for updates twice a day), CCP ESI (prices, cost indices, market history and order books, pilot and corporation data), Fuzzwork Market (hub prices, with ESI as a fallback).
