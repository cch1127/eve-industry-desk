# Patch notes

## 1.0.9

- **Skills shows every skill in EVE**, not just trained ones. Untrained skills appear greyed out with empty level boxes and "not trained", and each group shows how many you've trained (for example "3 of 12 trained"). A new dropdown switches between All skills, Trained and Not trained; search works with all three.

## 1.0.8

- **Stock targets can count hangars only.** Plan > Stock targets now has three ways to count: listed in sell orders, in hangars, or both. Hangar counts can cover every station or just one station you pick (for example only what's in your Jita hangar). You can change how an existing target counts from the new Count column, and low-stock alerts say which one fell short.

## 1.0.7

- **Notifications page** (sidebar > Pilot > Notifications). All alerts moved here from the Pilot page: what to alert on (jobs, undercuts, PI extractors, stock, corp structures, ship losses), Windows notifications and the system tray option, phone push (ntfy, Pushover), Discord webhooks, the daily summary and test buttons. Home and Settings link straight to it.

## 1.0.6

- **Home uses fixed-size blocks.** Every detail card is the same size (420 × 290) and every tile is the same size, laid out in a regular grid that leaves empty space at the end of a row instead of stretching. Long cards scroll inside their block.

## 1.0.5

- **100% by default.** The interface now starts at 100% on every screen. "Auto (fit to screen)" is still in Settings > Interface size, and Ctrl 0 goes back to 100%.
- **Home cards line up cleanly.** Cards are placed into real columns, which removes the stray corner marks under shorter cards and re-flows them when you resize the window.

## 1.0.4

- **Settings page** (sidebar > App > Settings) with everything in one place: theme (with colour swatches), interface size, compact sidebar, start page, version and update check, patch notes, refresh prices, re-download static data, open the data folder, and Uninstall (moved here from the Pilot page). The theme picker moved out of the header.
- **Scales to any screen.** Interface size "Auto" picks a size for your screen and window and adjusts as you resize it: smaller on small laptops, larger on 1440p and 4K. You can also pick 80%–200% yourself, or use Ctrl + / Ctrl − (Ctrl 0 goes back to Auto). Every page was checked at 1024×768, 1280×720, 1366×768, 1920×1080, 2560×1440 and 3840×2160.
- Fixed an error when opening Planets before EVE's static data had finished downloading.

## 1.0.3

- **Home fills the screen.** Detail cards now stack tightly in columns instead of leaving gaps beside taller cards, Home uses the full window width, the tiles stretch across the row, and the net worth chart is larger.

## 1.0.2

- **New Home page.** The app now opens on an overview of all your pilots: total net worth with 24-hour and 7-day change and a 30-day chart, tiles for jobs ready, jobs running, idle slots, orders, undercuts, stopped PI extractors, empty skill queues and corp structure alerts, plus detail cards for industry, market, planets, skills, mining, corp and losses. Every tile and card opens the matching page.
- **Choose your start page.** "Open on startup" at the bottom of Home picks which page the app opens on.
- Without any pilots logged in, Home shows a welcome screen with a login button and shortcuts.

## 1.0.1

- **Uninstall wipes everything.** Uninstalling from Windows (Settings > Apps) now also deletes all pilots and login tokens, settings, saved jobs, plans, alerts and webhooks, cached prices and static data, and logs. Updates never delete anything.
- **Uninstall button in the app.** Pilot tab > Uninstall > "Uninstall and delete everything" (asks twice before it does anything).
- **Patch notes.** Each release now lists what changed, and the Build tab's side panel has a "What's new" link under the version number. After an update the app tells you it was updated.

## 1.0.0

First release.

- Build profit at all five trade hubs (Jita, Amarr, Dodixie, Rens, Hek) with every build modifier: skills (including T2 science skills), implants, structures, rigs scaled by security, facility tax and SCC.
- Find a build system: cheapest cost index near you, with job cost and profit per system.
- Scanner, Arbitrage (sized from real order books), Plan, Hub prices, Orders with undercut checks, Trading, Planets, Skills, Mining, LP store, Fits, Corp, Losses, Tools (market cost calculator, price list) and Logs.
- One-click EVE login for all your characters, with net worth per pilot and in total.
- Alerts to Windows, Discord, ntfy and Pushover, plus a daily summary.
- Grouped sidebar, seven themes, and automatic updates.
