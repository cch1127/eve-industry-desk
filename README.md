# EVE Industry Desk

An EVE Online industry app for Windows. It prices manufacturing, reactions and invention at all five trade hubs (Jita, Amarr, Dodixie, Rens, Hek), and monitors all your characters through EVE SSO: skills, blueprints, assets, jobs, market orders, contracts, planetary industry and wallet.

## Install

Download **EVE-Industry-Desk-Setup.exe** from the [latest release](../../releases/latest) and run it. Windows may say "Windows protected your PC" because the installer isn't signed: click **More info**, then **Run anyway**.

The app updates itself: it checks for new versions at startup and every 4 hours, downloads them in the background and shows **Restart to update** in the header (closing the app also installs a waiting update). The Build tab's side panel has **Check for updates**.

## Publishing a new version

Raise `version` in `package.json` and push to `main`, then run the **Release** workflow from the Actions tab (or push a tag such as `v1.2.1`). GitHub builds the installer and publishes the release; installed copies pick it up automatically.

## Running from source

Needs Node.js LTS. `npm install`, then `npm start` to run, or `npm run build:installer` to build the installer into `release/`.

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

The app ships with a shared CCP application built in (Client ID `52246f037f5d4c129bf21ed7560c6526`), so users just click **Log in with EVE Online** on the Pilot tab. The login uses PKCE, so there is no secret in the app; each person's tokens stay on their own PC.

The shared application (managed at https://developers.eveonline.com/applications) must keep:

- Callback URL: `http://localhost:8642/callback`
- Every scope below ticked. If a user turns on a feature whose scope the application lacks, EVE refuses the login.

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

To use a different CCP application, change `BUILTIN_CLIENT_ID` in `index.html`. A Client ID is not a secret.

## Files

| File | What it is |
|---|---|
| `index.html` | The interface and all calculations |
| `main.js` | Window, networking, EVE login window, static data download, notifications, tray |
| `preload.js` | Safe bridge between the window and disk/network |
| `package.json` | App name, version, build and installer settings |
| `.github/workflows/release.yml` | Builds the installer and publishes releases |
| `icon.ico`, `icon.png` | App icon |

## Where data lives

`%USERPROFILE%\.eve-industry-desk` holds cached static data, prices, saved jobs, the plan, settings, login tokens and `app.log`. Delete that folder to reset the app. Uninstalling keeps it.

## Data sources

CCP static data from sde.evetech.net (blueprints, names, groups, volumes, reprocessing, PI schematics; checked for updates twice a day), CCP ESI (prices, cost indices, market history and order books, pilot and corporation data), Fuzzwork Market (hub prices, with ESI as a fallback).
