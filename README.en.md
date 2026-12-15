<img src="public/icon.svg" width="96" alt="Logo Extruget">

# Extruget

**Know what your prints really cost.**

A small web app for running a home 3D printing setup: filament spools, prints, costs and sales. It runs in the browser (phone included) and keeps all data on your own machine in a single database file.

![Spools: the shape shows the material, the ring shows how much is left](docs/screenshots/spools-en.png)

![Summary: monthly costs, printers and sales](docs/screenshots/summary-en.png)

<p>
  <img src="docs/screenshots/phone-en.png" width="280" alt="Home screen on a phone">
  <img src="docs/screenshots/phone-spools-en.png" width="280" alt="Spools on a phone">
</p>

<sub>The data in the screenshots is made up.</sub>

What it does:

- Reads `.gcode.3mf` files from Bambu Studio or OrcaSlicer: grams per filament, print time, thumbnail and printer model. It then matches each filament in the file to a spool on your shelf.
- Works out the cost of each print: filament from the spool price, plus electricity from the power draw of the printer you used. Each electricity price has a start date, so a price change doesn’t alter the cost of older prints.
- Supports several printers, each with its own power draw and feeder (AMS, AMS Lite, none). The print list and the summary can be filtered by printer.
- Shows how much is left on every spool. Weighing a spool corrects the amount.
- Knows the common materials: PLA (also Matte, Silk, CF), PETG (HF, CF), PET, TPU 95A/85A, ABS, ASA, PA/PA6/PA-CF, PC, PVA, HIPS. Each family has its own shape on screen (circle, square, triangle…), so you can tell materials apart at a glance. It also tells you when a spool needs drying and what to watch out for (PA and PVA soak up moisture, ABS and ASA give off fumes).
- Tracks sales: cost, packaging, shipping, profit.
- English and Polish (each account picks its own language). Prices in GBP, PLN, EUR or USD.
- Several accounts: the first one is the administrator and can add or remove others and reset their passwords. All accounts share the same data.

## Windows: one file, nothing to install

1. Open **Releases** on the project page and download `extruget.exe`.
2. Move it to a folder of its own, e.g. `Documents\Extruget`. Your data is saved next to it, in the `extruget-data` folder.
3. Run it. Extruget opens in its own window. Closing the window stops the program after a few seconds.

The app window uses Microsoft Edge, which Windows normally comes with. Without Edge, Extruget opens in your default browser. While it’s running you can also open http://localhost:8787 in any browser (if that port is taken, Extruget uses the next free one: 8788, 8789…).

The file has no paid digital signature, so Windows may show “Windows protected your PC”. If you trust this source, click “More info” and “Run anyway”. You can also build the file yourself from this code (see below).

Your antivirus may complain too. The program is Node.js with the app’s code added, and it isn’t signed; files like that are sometimes flagged as suspicious. Don’t turn your antivirus off. First check that you have exactly the file published in Releases. In PowerShell, in the program’s folder, run:

```powershell
Get-FileHash .\extruget.exe
```

The result should match the SHA-256 checksum next to the file on the release page (upper or lower case doesn’t matter). If it doesn’t, delete the file and download it again. If it matches and your antivirus still blocks the program, please open an **issue** with the name of the antivirus and of the alert. You can also use Docker instead.

This version only works on that computer. To open Extruget from your phone too, use Docker.

To update: close the Extruget window, wait 10 seconds and replace `extruget.exe` with the new one. Keep the `extruget-data` folder.

## Install with Docker

You need a computer or server with Docker (Linux, Windows with Docker Desktop, Synology with Container Manager, Raspberry Pi 4/5).

1. Download this folder (`git clone` or ZIP) and open it.
2. Edit `compose.yaml` if needed:
   - `TZ`: your time zone, e.g. `Europe/London`;
   - port `8787`, if it's taken (change only the number on the left, e.g. `"8790:8787"`);
   - folder with `.gcode.3mf` files (optional): uncomment the `/gcode` line and put in your path. A “From the files folder” button then appears on the home screen.
3. Start it:
   ```sh
   docker compose up -d --build
   ```
4. Open `http://YOUR-COMPUTER:8787` (on the same machine: http://localhost:8787).
5. On first visit pick a language and currency and create an account (it becomes the administrator). Then add a printer, your spools and the first print.

To update: get the new code and run `docker compose up -d --build` again. Your data in `data/` stays.

### On Synology

Copy the folder to e.g. `/volume1/docker/extruget`. In Container Manager choose Project → Create, point it at the folder (it finds `compose.yaml`) and start it. Or over SSH:

```sh
cd /volume1/docker/extruget && sudo docker compose up -d --build
```

### Access from outside your home

The app has sign-in, but don't expose it straight to the internet. Use a VPN instead (e.g. Tailscale, WireGuard) and open it as if you were at home. If the VPN or a reverse proxy runs on the same machine, set the port in `compose.yaml` to `"127.0.0.1:8787:8787"` so nobody on the local network can get in around it.

Installing it on a phone as an app only works over HTTPS (e.g. Tailscale Serve or a reverse proxy with a certificate).

## Without Docker

Node.js 24 or newer is enough, no packages to install (the database is Node's built-in SQLite):

```sh
node server.js
```

Environment variables:

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `8787` | port |
| `HOST` | `127.0.0.1` | `0.0.0.0` = reachable from other devices on the network |
| `DATA_DIR` | `./data` | where the database and thumbnails live |
| `GCODE_DIR` | none | folder of `.gcode.3mf` files to pick from in the app |

### Building extruget.exe

On Windows with Node.js 24:

```sh
node build/build-exe.js
```

Result: `dist/extruget.exe` (about 90 MB, because it contains Node.js). The script downloads the `postject` tool from npm.

## Data and backups

- Database: `data/extruget.db`, print thumbnails: `data/thumbs/`. A copy of that folder is a full backup.
- In the app: Settings → Download backup (one JSON file with everything).

## Files

- `server.js`: server, API and sign-in
- `lib/db.js`: database, costs, spool levels, printers, sales, summary
- `lib/threemf.js`: reads `.gcode.3mf` (filaments, grams, time, thumbnail, printer model)
- `lib/match.js`: matches filaments in the file to spools
- `public/materials.js`: filament types, shapes, humidity limits and tips
- `public/i18n.js`: English translations (the key is the Polish text)
- `public/`: user interface
- `build/build-exe.js`: builds `extruget.exe`

## Support

Extruget is free. If it helped you, you can buy Thrants a coffee:

<a href="https://buymeacoffee.com/thrants"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" height="50" alt="Buy Thrants a coffee"></a>

Or scan this with your phone:

<img src="docs/buymeacoffee-qr.png" width="160" alt="QR: buymeacoffee.com/thrants">

## License

[MIT](LICENSE). `extruget.exe` contains Node.js, which has [its own license](https://github.com/nodejs/node/blob/main/LICENSE).

This project is not affiliated with Bambu Lab or OrcaSlicer.
