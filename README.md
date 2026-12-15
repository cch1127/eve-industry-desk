# EVE Industry Desk

An EVE Online industry app for Windows. It prices manufacturing, reactions and invention at all five trade hubs (Jita, Amarr, Dodixie, Rens, Hek), and monitors all your characters through EVE SSO: skills, blueprints, assets, jobs, market orders, contracts, planetary industry and wallet.

## Automatic updates through GitHub

Once the code is on GitHub, you install the app once and it keeps itself up to date.

1. **One-time setup:** install Git from https://git-scm.com/download/win, then double-click **setup-github.bat**. It opens github.com/new: make an **empty public** repository (no README), paste its URL back into the window, and the code uploads. Public matters: installed copies read updates from your repository's Releases without a password.
2. **Publish a version:** double-click **release.bat** and type a new version number (for example 1.2.1). GitHub builds the installer on its own machines (the Actions tab shows progress, about 5 minutes) and publishes it under Releases.
3. **Install once:** download **EVE-Industry-Desk-Setup.exe** from the Releases page and run it. From then on the app checks for updates at startup and every 4 hours, downloads them in the background, and shows "Restart to update" in the header. Closing the app also installs a downloaded update. You can check by hand from the Build tab's sidebar ("Check for updates").

To ship a change later: edit the files (or let Claude update them), then run release.bat again.

## Install or update (recommended)

1. Install **Node.js LTS** from https://nodejs.org (one time).
2. Double-click **install-or-update.bat**.
   - The first run downloads the build tools (about 150 MB) into `node_modules`.
   - It builds the installer, closes the app if it's running, installs it silently and starts it.
   - You get Start menu and desktop shortcuts. The app installs to `%LOCALAPPDATA%\Programs\eve-industry-desk`.
3. Whenever the source files change, run **install-or-update.bat** again. Your pilots, saved jobs and settings are kept.

Windows may say "Windows protected your PC" for an unsigned installer: click **More info**, then **Run anyway**.

### Other scripts

- **build.bat** builds a single portable `EVE Industry Desk.exe` in `release` (no install).
- **build-installer.bat** builds the portable exe and `EVE Industry Desk Setup.exe` without installing.
- **run-dev.bat** runs the app straight from these files, for quick edits.

## Tabs

| Tab | What it does |
|---|---|
| Build | Profit for one product at every hub, materials, build-or-buy for components, invention with decryptors, add to plan |
| Scanner | Ranks everything you can build by ISK/hour, with 30-day trade volume |
| Arbitrage | Hauling deals between hubs after shipping, collateral and every fee, sized by volume and cargo |
| Plan | Per-hub shopping lists with m³ and courier cost, stock targets, and what each pilot should build next |
| Hub prices | Any item's prices across the five hubs |
| Assets | Everything your pilots (and corporation) own, where it is, and its value |
| Orders | Market orders with undercut/outbid checks at their own station, plus contracts |
| Trading | Real results from your wallet: sales, purchases, fees, profit per item, and real profit per build (30 days) |
| Planets | Colonies, extractor timers, factories, storage, and PI product profit |
| Skills | Skills by group, training queue, skills worth training, comparison across pilots |
| Mining | 30-day mining ledger by pilot, system and ore (ore vs refined value), corp moon drill ledgers |
| LP store | Best ISK per LP for every corporation you have points with |
| Fits | Price and build-or-buy saved fittings and pasted doctrines; shopping lists |
| Corp | Structure fuel, timers and services; moon extraction schedule; ore buyback quotes |
| Losses | Ship losses and kills with ISK values and zKillboard links |
| Tools | Market cost calculator (every cost to get an item to market) and reprocess-or-sell |
| Pilot | Logins, permissions, net worth per pilot, job slots, alerts (Windows, Discord, ntfy, Pushover), jobs, blueprints |
| Logs | Everything the app did, with Copy logs for troubleshooting |

## EVE login setup

Create an application at https://developers.eveonline.com/applications with:

- Callback URL: `http://localhost:8642/callback`
- Scopes: on the **Pilot** tab, tick the features you want; the app shows the exact scope list with a Copy button. Add all of them to your CCP application, then log in as each character. If your CCP application is missing a ticked scope, EVE refuses the login.

All available scopes, by feature:

- Required: `esi-skills.read_skills.v1 esi-characters.read_blueprints.v1 esi-industry.read_character_jobs.v1 esi-assets.read_assets.v1 esi-wallet.read_character_wallet.v1 esi-characters.read_standings.v1`
- Structure names: `esi-universe.read_structures.v1`
- Market orders: `esi-markets.read_character_orders.v1`
- Structure markets: `esi-markets.structure_markets.v1`
- Skill queue: `esi-skills.read_skillqueue.v1`
- Planetary industry: `esi-planets.manage_planets.v1`
- Contracts: `esi-contracts.read_character_contracts.v1`
- Mining ledger: `esi-industry.read_character_mining.v1`
- Corp moon mining: `esi-industry.read_corporation_mining.v1` (needs the Accountant role; extractions need Station Manager or Director)
- Loyalty points: `esi-characters.read_loyalty.v1`
- Saved fittings: `esi-fittings.read_fittings.v1`
- Ship losses: `esi-killmails.read_killmails.v1`
- Corp structures: `esi-corporations.read_structures.v1` (needs the Station Manager role)
- Corporation: `esi-assets.read_corporation_assets.v1 esi-industry.read_corporation_jobs.v1 esi-corporations.read_blueprints.v1 esi-markets.read_corporation_orders.v1` (corp data also needs the matching roles in game, such as Director)

Paste the Client ID into the Pilot tab. To build it in so nobody has to paste it, open `index.html`, find `const BUILTIN_CLIENT_ID='';`, put your Client ID between the quotes, and rebuild. A Client ID is not a secret (the login uses PKCE).

## Files

| File | What it is |
|---|---|
| `index.html` | The interface and all calculations |
| `main.js` | Window, networking, EVE login window, static data download, notifications, tray |
| `preload.js` | Safe bridge between the window and disk/network |
| `package.json` | App name, version, build and installer settings |
| `icon.ico`, `icon.png` | App icon |

## Where data lives

`%USERPROFILE%\.eve-industry-desk` holds cached static data, prices, saved jobs, the plan, settings, login tokens and `app.log`. Delete that folder to reset the app. Uninstalling keeps it.

## Data sources

CCP static data from sde.evetech.net (blueprints, names, groups, volumes, reprocessing, PI schematics; checked for updates twice a day), CCP ESI (prices, cost indices, market history and order books, pilot and corporation data), Fuzzwork Market (hub prices, with ESI as a fallback).
