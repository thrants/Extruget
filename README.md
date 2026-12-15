<img src="public/icon.svg" width="96" alt="Logo Extruget">

# Extruget

**Ile naprawdę kosztuje Twój druk?**

Prosta aplikacja do prowadzenia domowej drukarni 3D: szpule filamentu, wydruki, koszty i sprzedaż. Działa w przeglądarce (także na telefonie), dane trzyma u Ciebie w jednym pliku bazy.

![Szpule: kształt oznacza materiał, obwódka pokazuje, ile zostało](docs/screenshots/spools-pl.png)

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
- Pokazuje, ile zostało na każdej szpuli. Ważenie szpuli poprawia stan.
- Zna popularne materiały: PLA (też Matte, Silk, CF), PETG (HF, CF), PET, TPU 95A/85A, ABS, ASA, PA/PA6/PA-CF, PC, PVA, HIPS. Każda rodzina ma swój kształt na ekranie (koło, kwadrat, trójkąt…), więc materiał widać bez czytania. Aplikacja podpowiada też, kiedy szpulę wysuszyć i na co uważać (np. PA i PVA chłoną wilgoć, ABS i ASA wydzielają opary).
- Prowadzi sprzedaż: koszt, pakowanie, wysyłka, zysk.

- Działa po polsku i po angielsku (każde konto wybiera swój język), kwoty w złotówkach, funtach, euro albo dolarach.
- Ma kilka kont: pierwsze konto jest administratorem i dodaje, usuwa albo resetuje hasła innym. Wszystkie konta widzą te same dane.

English version: [README.en.md](README.en.md).

## Windows: jeden plik, bez instalacji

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

## Instalacja w Dockerze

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

### Na Synology

Skopiuj folder np. do `/volume1/docker/extruget`. W Container Managerze wybierz Projekt → Utwórz, wskaż ten folder (wykryje `compose.yaml`) i uruchom. Albo przez SSH:

```sh
cd /volume1/docker/extruget && sudo docker compose up -d --build
```

### Dostęp spoza domu

Aplikacja ma logowanie, ale nie wystawiaj jej wprost do internetu. Bezpieczniej użyć VPN-a (np. Tailscale, WireGuard) i otwierać ją jak w domu. Jeśli VPN albo reverse proxy działa na tym samym komputerze, w `compose.yaml` ustaw port jako `"127.0.0.1:8787:8787"`, wtedy nikt z sieci lokalnej nie wejdzie bokiem.

Instalacja na telefonie jako aplikacja działa tylko przez HTTPS (np. Tailscale Serve albo reverse proxy z certyfikatem).

## Bez Dockera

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

### Budowanie extruget.exe

Na Windowsie z Node.js 24:

```sh
node build/build-exe.js
```

Wynik: `dist/extruget.exe` (ok. 90 MB, bo zawiera Node.js). Skrypt pobiera z npm narzędzie `postject`.

## Dane i kopie

- Baza: `data/extruget.db`, miniatury wydruków: `data/thumbs/`. Kopia tego folderu to kopia wszystkiego.
- W aplikacji: Ustawienia → Pobierz kopię (plik JSON z całą zawartością).
- Starsza baza z jedną drukarką też zadziała: przy starcie aplikacja doda drukarkę „Moja drukarka” z dotychczasowym poborem mocy i przypisze do niej stare wydruki.

## Pliki

- `server.js`: serwer, API i logowanie
- `lib/db.js`: baza, koszty, stan szpul, drukarki, sprzedaż, podsumowanie
- `lib/threemf.js`: odczyt `.gcode.3mf` (filamenty, gramy, czas, miniatura, model drukarki)
- `lib/match.js`: dopasowanie filamentu z pliku do szpuli
- `public/materials.js`: rodzaje filamentów, kształty, progi wilgoci i podpowiedzi
- `public/i18n.js`: tłumaczenia na angielski (kluczem jest polski tekst)
- `public/`: interfejs
- `build/build-exe.js`: budowanie `extruget.exe`

## Wsparcie

Extruget jest darmowy. Jeśli Ci pomógł, możesz postawić Thrants kawę:

<a href="https://buymeacoffee.com/thrants"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" height="50" alt="Buy Thrants a coffee"></a>

Albo zeskanuj telefonem:

<img src="docs/buymeacoffee-qr.png" width="160" alt="QR: buymeacoffee.com/thrants">

## Licencja

[MIT](LICENSE). Plik `extruget.exe` zawiera Node.js, który ma [własną licencję](https://github.com/nodejs/node/blob/main/LICENSE).

Projekt nie jest powiązany z Bambu Lab ani z OrcaSlicerem.
