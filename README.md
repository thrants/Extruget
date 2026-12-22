<img src="public/icon.svg" width="96" alt="Logo Extruget">

# Extruget

[Polska wersja poniżej](#polski)

**Know what your prints really cost.**

A small web app for running a home 3D printing setup: filament spools, prints, costs and sales. It runs in the browser (phone included) and keeps all data on your own machine in a single database file.

![Spools: the shape shows the material, the ring shows how much is left](docs/screenshots/spools-en.png)

![Project: total cost, print time, failed prints and purchases](docs/screenshots/project-en.png)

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
- Groups prints into projects. A project adds up print cost and print time, shows failed prints separately, and lets you add purchases (screws, magnets) and your own hours.
- Shows how much is left on every spool. Weighing a spool corrects the amount. Empty spool weights are kept as a list (brand, plastic or cardboard), so it also works when you rewind filament onto another brand's spool.
- Keeps track of where your spools are (dryer, AMS, dry box, filament bag, open shelf) and how humid it is there. You type in the hygrometer readings.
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

[MIT with the Commons Clause](LICENSE). In short:

- You can use Extruget for free, also if you sell your prints.
- You can change it and share it for free, as long as you keep the license text.
- You can’t sell Extruget itself, a modified copy of it, or paid hosting or support for it.

The code is public, but because of the ban on selling this isn’t an “open source” license in the strict sense. Versions 1.0.0 and 1.0.1 were released under plain MIT and stay that way.

`extruget.exe` contains Node.js, which has [its own license](https://github.com/nodejs/node/blob/main/LICENSE).

This project is not affiliated with Bambu Lab or OrcaSlicer.

---

## Polski

**Ile naprawdę kosztuje Twój druk?**

Prosta aplikacja do prowadzenia domowej drukarni 3D: szpule filamentu, wydruki, koszty i sprzedaż. Działa w przeglądarce (także na telefonie), dane trzyma u Ciebie w jednym pliku bazy.

![Szpule: kształt oznacza materiał, obwódka pokazuje, ile zostało](docs/screenshots/spools-pl.png)

![Projekt: koszt razem, czas druku, nieudane wydruki i zakupy](docs/screenshots/project-pl.png)

![Podsumowanie: koszty miesiąc po miesiącu, drukarki i sprzedaż](docs/screenshots/summary-pl.png)

<p>
  <img src="docs/screenshots/phone-pl.png" width="280" alt="Ekran startowy na telefonie">
  <img src="docs/screenshots/phone-spools-pl.png" width="280" alt="Szpule na telefonie">
</p>

<sub>Dane na zrzutach są zmyślone.</sub>

Co umie:

- Wczytuje plik `.gcode.3mf` z Bambu Studio albo OrcaSlicera i sam odczytuje gramy każdego filamentu, czas druku, miniaturę i model drukarki. Potem dopasowuje filamenty z pliku do szpul, które masz na półce.
- Liczy koszt wydruku: filament według ceny szpuli plus prąd według poboru mocy drukarki, na której drukowałeś. Cena prądu ma datę, od której obowiązuje, więc podwyżka nie zmienia kosztu starszych wydruków.
- Obsługuje kilka drukarek. Każda ma swój pobór mocy i typ podajnika (AMS, AMS Lite, bez AMS), a listę wydruków i podsumowanie można filtrować po drukarce.
- Łączy wydruki w projekty. Projekt sumuje koszt i czas druku, osobno pokazuje nieudane wydruki, a Ty możesz dopisać zakupy (śruby, magnesy) i własne godziny.
- Pokazuje, ile zostało na każdej szpuli. Ważenie szpuli poprawia stan. Wagi pustych szpul są na liście (producent, plastikowa albo tekturowa), więc działa to też wtedy, gdy przewiniesz filament na szpulę innej firmy.
- Pamięta, gdzie leżą szpule (suszarka, AMS, pojemnik, worek na filamenty, na wierzchu) i jaka jest tam wilgotność. Odczyty z higrometru wpisujesz ręcznie.
- Zna popularne materiały: PLA (też Matte, Silk, CF), PETG (HF, CF), PET, TPU 95A/85A, ABS, ASA, PA/PA6/PA-CF, PC, PVA, HIPS. Każda rodzina ma swój kształt na ekranie (koło, kwadrat, trójkąt…), więc materiał widać bez czytania. Aplikacja podpowiada też, kiedy szpulę wysuszyć i na co uważać (np. PA i PVA chłoną wilgoć, ABS i ASA wydzielają opary).
- Prowadzi sprzedaż: koszt, pakowanie, wysyłka, zysk.
- Działa po polsku i po angielsku (każde konto wybiera swój język), kwoty w złotówkach, funtach, euro albo dolarach.
- Ma kilka kont: pierwsze konto jest administratorem i dodaje, usuwa albo resetuje hasła innym. Wszystkie konta widzą te same dane.

### Windows: jeden plik, bez instalacji

1. Na stronie projektu wejdź w **Releases** i pobierz `extruget.exe`.
2. Przenieś go do własnego folderu, np. `Dokumenty\Extruget`. Dane zapisują się obok niego, w folderze `extruget-data`.
3. Uruchom. Extruget otworzy się we własnym oknie. Zamknięcie okna wyłącza program po kilku sekundach.

Okno aplikacji korzysta z przeglądarki Edge, którą zwykle masz już w Windowsie. Jeśli jej nie ma, Extruget otworzy się w domyślnej przeglądarce. Gdy program działa, możesz też wejść w dowolnej przeglądarce na http://localhost:8787 (jeśli ten port jest zajęty, Extruget bierze następny wolny: 8788, 8789…).

Plik nie ma płatnego podpisu cyfrowego, więc Windows może pokazać „System Windows ochronił ten komputer”. Jeśli ufasz temu źródłu, kliknij „Więcej informacji” i „Uruchom mimo to”. Możesz też zbudować plik samodzielnie z tego kodu (niżej).

Antywirus też może się odezwać. Program to Node.js z dołożonym kodem aplikacji, bez podpisu, a takie pliki bywają oznaczane jako podejrzane. Nie wyłączaj antywirusa. Najpierw sprawdź, czy masz dokładnie ten plik, który jest w Releases. W PowerShellu, w folderze z programem, wpisz:

```powershell
Get-FileHash .\extruget.exe
```

Wynik ma być taki sam jak suma SHA-256 przy pliku na stronie wydania (wielkość liter nie ma znaczenia). Jeśli jest inny, usuń plik i pobierz go jeszcze raz. Jeśli się zgadza, a antywirus dalej blokuje program, daj znać w zakładce **Issues** i podaj nazwę antywirusa oraz alarmu. Możesz też użyć Dockera.

Ta wersja działa tylko na tym komputerze. Jeśli chcesz wchodzić też z telefonu, użyj Dockera.

Aktualizacja: zamknij okno programu, odczekaj 10 sekund i podmień `extruget.exe` na nowy. Folder `extruget-data` zostaw.

### Instalacja w Dockerze

Potrzebujesz komputera albo serwera z Dockerem (Linux, Windows z Docker Desktop, Synology z Container Managerem, Raspberry Pi 4/5).

1. Pobierz ten folder (`git clone` albo ZIP) i wejdź do niego.
2. Otwórz `compose.yaml` i ewentualnie zmień:
   - `TZ`: swoją strefę czasową, np. `Europe/London`;
   - port `8787`, jeśli jest zajęty (zmień tylko liczbę po lewej, np. `"8790:8787"`);
   - folder z plikami `.gcode.3mf` (opcjonalnie): odkomentuj linię z `/gcode` i wpisz swoją ścieżkę. Wtedy na ekranie startowym pojawi się przycisk „Z folderu z plikami”.
3. Uruchom:
   ```sh
   docker compose up -d --build
   ```
4. Otwórz `http://ADRES-KOMPUTERA:8787` (na tym samym komputerze: http://localhost:8787).
5. Przy pierwszym wejściu wybierz język i walutę i załóż konto (to konto zostaje administratorem). Potem dodaj drukarkę, szpule i pierwszy wydruk.

Aktualizacja: pobierz nową wersję kodu i powtórz `docker compose up -d --build`. Dane w folderze `data/` zostają.

#### Na Synology

Skopiuj folder np. do `/volume1/docker/extruget`. W Container Managerze wybierz Projekt → Utwórz, wskaż ten folder (wykryje `compose.yaml`) i uruchom. Albo przez SSH:

```sh
cd /volume1/docker/extruget && sudo docker compose up -d --build
```

#### Dostęp spoza domu

Aplikacja ma logowanie, ale nie wystawiaj jej wprost do internetu. Bezpieczniej użyć VPN-a (np. Tailscale, WireGuard) i otwierać ją jak w domu. Jeśli VPN albo reverse proxy działa na tym samym komputerze, w `compose.yaml` ustaw port jako `"127.0.0.1:8787:8787"`, wtedy nikt z sieci lokalnej nie wejdzie bokiem.

Instalacja na telefonie jako aplikacja działa tylko przez HTTPS (np. Tailscale Serve albo reverse proxy z certyfikatem).

### Bez Dockera

Wystarczy Node.js 24 lub nowszy, bez instalowania pakietów (baza to wbudowany SQLite):

```sh
node server.js
```

Zmienne środowiskowe:

| Zmienna | Domyślnie | Co robi |
|---|---|---|
| `PORT` | `8787` | port |
| `HOST` | `127.0.0.1` | `0.0.0.0` = dostęp z innych urządzeń w sieci |
| `DATA_DIR` | `./data` | gdzie leży baza i miniatury |
| `GCODE_DIR` | brak | folder z plikami `.gcode.3mf` do wyboru w aplikacji |

#### Budowanie extruget.exe

Na Windowsie z Node.js 24:

```sh
node build/build-exe.js
```

Wynik: `dist/extruget.exe` (ok. 90 MB, bo zawiera Node.js). Skrypt pobiera z npm narzędzie `postject`.

### Dane i kopie

- Baza: `data/extruget.db`, miniatury wydruków: `data/thumbs/`. Kopia tego folderu to kopia wszystkiego.
- W aplikacji: Ustawienia → Pobierz kopię (plik JSON z całą zawartością).
- Starsza baza z jedną drukarką też zadziała: przy starcie aplikacja doda drukarkę „Moja drukarka” z dotychczasowym poborem mocy i przypisze do niej stare wydruki.

### Pliki

- `server.js`: serwer, API i logowanie
- `lib/db.js`: baza, koszty, stan szpul, drukarki, sprzedaż, podsumowanie
- `lib/threemf.js`: odczyt `.gcode.3mf` (filamenty, gramy, czas, miniatura, model drukarki)
- `lib/match.js`: dopasowanie filamentu z pliku do szpuli
- `public/materials.js`: rodzaje filamentów, kształty, progi wilgoci i podpowiedzi
- `public/i18n.js`: tłumaczenia na angielski (kluczem jest polski tekst)
- `public/`: interfejs
- `build/build-exe.js`: budowanie `extruget.exe`

### Wsparcie

Extruget jest darmowy. Jeśli Ci pomógł, możesz postawić Thrants kawę:

<a href="https://buymeacoffee.com/thrants"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" height="50" alt="Buy Thrants a coffee"></a>

Albo zeskanuj telefonem:

<img src="docs/buymeacoffee-qr.png" width="160" alt="QR: buymeacoffee.com/thrants">

### Licencja

[MIT z dopiskiem Commons Clause](LICENSE). W skrócie:

- Możesz używać Extrugeta za darmo, także jeśli sprzedajesz wydruki.
- Możesz go zmieniać i udostępniać za darmo, o ile zostawisz tekst licencji.
- Nie możesz sprzedawać samego Extrugeta, jego przerobionej wersji ani płatnego hostingu czy wsparcia do niego.

Kod jest publiczny, ale przez zakaz sprzedaży nie jest to licencja „open source” w ścisłym znaczeniu. Wersje 1.0.0 i 1.0.1 wyszły na zwykłej licencji MIT i tak zostaje.

Wiążący jest angielski tekst w pliku [LICENSE](LICENSE).

Plik `extruget.exe` zawiera Node.js, który ma [własną licencję](https://github.com/nodejs/node/blob/main/LICENSE).

Projekt nie jest powiązany z Bambu Lab ani z OrcaSlicerem.
