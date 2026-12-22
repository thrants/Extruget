// Tłumaczenia. Kluczem jest polski tekst z kodu, wartością — angielski.
// {nazwa} to miejsce na wartość, np. T('Zapisano {id}', { id: 'P001' }).
// Brakujące tłumaczenie: pokazuje się polski tekst, a klucz trafia do I18N.missing (do sprawdzania).
(function (root) {
  'use strict';
  const EN = {
    // ogólne i nawigacja
    'Start': 'Home', 'Wydruki': 'Prints', 'Dodaj': 'Add', 'Szpule': 'Spools', 'Sprzedaż': 'Sales', 'Podsumowanie': 'Summary', 'Ustawienia': 'Settings',
    'Anuluj': 'Cancel', 'Zapisz': 'Save', 'Usuń': 'Delete', 'Edytuj': 'Edit', 'edytuj': 'edit', 'Zamknij': 'Close', 'Zmień': 'Change', 'Brak': 'None',
    'Na pewno?': 'Are you sure?', 'Na start': 'Go home', 'Coś poszło nie tak:': 'Something went wrong:', 'Błąd {n}': 'Error {n}',
    'Zapisano': 'Saved', 'Usunięto': 'Deleted', 'Zapisano {id}': 'Saved {id}', 'Dodano {id}': 'Added {id}', 'wróć': 'back', 'wszystkie': 'all',
    'Nazwa': 'Name', 'Data': 'Date', 'Notatka': 'Note', 'opcjonalnie': 'optional', 'Czas': 'Time', 'Plik': 'File', 'Plik:': 'File:', 'Inne': 'Other',
    'Prąd': 'Electricity', 'Cena': 'Price', 'Cena ({c})': 'Price ({c})', 'Drukarka': 'Printer', 'Drukarki': 'Printers', '…': '…',

    // logowanie i pierwsze uruchomienie
    'Pierwsze uruchomienie — załóż swoje konto.': 'First run — create your account.', 'Zaloguj się': 'Sign in',
    'Hasło': 'Password', '(min. 6 znaków)': '(min. 6 characters)', 'Załóż konto': 'Create account', 'Zaloguj': 'Sign in', 'Waluta': 'Currency',
    'To konto będzie administratorem: dodaje i usuwa konta innych osób.': 'This account will be the administrator: it adds and removes other people’s accounts.',

    // start
    'Krok 1:': 'Step 1:', 'Krok 2:': 'Step 2:',
    'dodaj swoją drukarkę (albo kilka). Od jej poboru mocy liczę koszt prądu każdego wydruku.': 'add your printer (or several). Its power draw is used to work out the electricity cost of every print.',
    'dodaj szpule, które masz na półce — wtedy wydruki same odejmą zużyty filament.': 'add the spools you have on the shelf — prints will then deduct the filament they use.',
    'Dodaj drukarkę': 'Add printer', 'Dodaj szpulę': 'Add spool', 'Dodaj wydruk': 'Add print',
    'Upuść tu plik .gcode.3mf z Bambu Studio albo kliknij, żeby wybrać': 'Drop a .gcode.3mf file from Bambu Studio here, or click to choose one',
    'Upuść plik .gcode.3mf': 'Drop a .gcode.3mf file', 'albo kliknij, żeby wybrać': 'or click to choose one',
    'Z folderu z plikami': 'From the files folder', 'Wpisz ręcznie': 'Enter manually', 'Ostatnie wydruki': 'Recent prints', 'Filamenty': 'Filaments',
    '{n} kończy się': '{n} running low', 'Puste szpule ({n})': 'Empty spools ({n})',
    'Czytam {name}…': 'Reading {name}…', 'Czytam plik…': 'Reading file…', 'Pliki z folderu': 'Files in the folder', 'Najnowsze .gcode.3mf': 'Newest .gcode.3mf files', 'Brak plików': 'No files',

    // sortowanie i szpule na liście
    'Ostatnio używane': 'Recently used', 'Kolor': 'Colour', 'Zostało': 'Remaining', 'Materiał': 'Material', 'Producent': 'Brand',
    'pusta': 'empty', 'wysusz?': 'dry it?', 'zostało {g} g': '{g} g left', 'z pliku': 'from file',
    'leży otwarta {n} dni': 'left open for {n} days', '{loc}: {rh}% (dla {fam} do {max}%)': '{loc}: {rh}% ({fam} needs ≤ {max}%)',

    // nowy wydruk
    'Nowy wydruk': 'New print', 'Edycja {id}': 'Editing {id}', 'będzie {id}': 'will be {id}', 'Nazwa projektu': 'Project name',
    'np. Pojemnik na baterie': 'e.g. Battery box', '(wycofana)': '(retired)', 'prąd {x}/h': 'electricity {x}/h', 'bez drukarki — liczę {w} W': 'no printer — using {w} W',
    'Plik pocięty dla:': 'File sliced for:', 'dysza {n} mm': '{n} mm nozzle', 'nie masz takiej drukarki na liście.': 'that printer isn’t on your list.', 'Dodaj ją': 'Add it',
    'Plik ma {n} tacek — każda zapisze się jako osobny wydruk. Odznacz tacki, których nie drukowałeś.': 'The file has {n} plates — each one is saved as a separate print. Untick the plates you didn’t print.',
    'tacka {n}': 'plate {n}', 'Tacka {n}': 'Plate {n}', 'Podgląd tacki': 'Plate preview', 'Nazwa wydruku': 'Print name',
    'Czas (h)': 'Time (h)', 'Warstwa (mm)': 'Layer (mm)', 'Sztuk na tacce': 'Pieces on the plate', 'Udany': 'Success', 'Nieudany': 'Failed',
    'filament {f} + prąd {e}': 'filament {f} + electricity {e}',
    '{name} nie ma AMS — kilka filamentów oznacza ręczną zmianę w trakcie druku.': '{name} has no AMS — several filaments mean swapping them by hand during the print.',
    'Przerwał na {p}% — tyle filamentu i czasu liczę': 'Stopped at {p}% — that much filament and time is counted', 'Co się stało': 'What happened',
    '— powód —': '— reason —', 'Odkleiło się od stołu': 'Came off the bed', 'Spaghetti / przesunięcie': 'Spaghetti / layer shift', 'Nitkowanie': 'Stringing',
    'Bąbelki, trzaski (wilgoć)': 'Bubbles, popping (moisture)', 'Zapchana dysza / brak podawania': 'Clogged nozzle / no extrusion', 'Problem z AMS': 'AMS problem',
    'Przerwany ręcznie': 'Cancelled by hand', 'Nitkowanie i bąbelki to najczęściej wilgoć. Po zapisie wysusz:': 'Stringing and bubbles usually mean moisture. After saving, dry:',
    'Sprzedane od razu': 'Sold straight away', 'Komu': 'Buyer', 'Kanał': 'Channel',
    'Zysk: {x} (bez pakowania i wysyłki — dopiszesz w Sprzedaży)': 'Profit: {x} (without packaging and shipping — add them in Sales)',
    'Razem {x}': 'Total {x}', 'Usuń wydruk': 'Delete print', 'Zapisz zmiany': 'Save changes', 'Zapisz {n} wydruki': 'Save {n} prints', 'Zapisz wydruk': 'Save print',
    'Usunąć wydruk {id}? Tego nie da się cofnąć.': 'Delete print {id}? This can’t be undone.',
    'wybierz szpulę': 'choose a spool', 'zostanie {g}': '{g} will be left', 'Gramy': 'Grams', 'Usuń filament': 'Remove filament',
    'inna szpula…': 'another spool…', 'wybierz szpulę…': 'choose a spool…', 'pewne': 'sure', 'wybierz': 'choose', 'brak tego koloru': 'colour not found',
    'za mało': 'not enough', 'inny materiał': 'other material', 'brak szpuli': 'no spool', 'wybrane': 'chosen',
    'Zaznacz co najmniej jedną tackę': 'Tick at least one plate', 'Wybierz szpulę dla każdego filamentu': 'Choose a spool for every filament',

    // lista i szczegóły wydruków
    'Nic nie pasuje': 'Nothing matches', '{a} z {b}': '{a} of {b}', 'Szukaj nazwy albo P123': 'Search name or P123', 'Wszystkie': 'All', 'Udane': 'Successful',
    'Nieudane': 'Failed', 'Niesprzedane': 'Unsold', 'Każda drukarka': 'Every printer', 'udany': 'success', 'nieudany': 'failed', 'Sprzedaj': 'Sell',
    'Warstwa': 'Layer', 'Sztuk': 'Pieces', 'sprzedane {n}': '{n} sold', 'Powód': 'Reason', 'Koszt {x}': 'Cost {x}', 'nieznana szpula': 'unknown spool',

    // szpule
    '{n} w użyciu · {g} na półce': '{n} in use · {g} on the shelf', 'Gdzie leżą i jak sucho': 'Storage and humidity', 'miejsce': 'location',
    '{n} szpula': '{n} spool', '{n} szpule': '{n} spools', '{n} szpul': '{n} spools', 'odczyt {d}': 'read {d}', 'dawno, sprawdź': 'a while ago, check it', 'bez osłony': 'unprotected', 'brak odczytu': 'no reading',
    'wymień silica gel': 'replace silica gel', 'Wpisz %': 'Enter %', 'Do ilu % wilgotności można trzymać:': 'Maximum storage humidity:',
    'Silica gel do wymiany od {p}%.': 'Replace silica gel from {p}%.', 'Kształt = materiał': 'Shape = material', 'Ukośne prążki = filament z włóknem (CF/GF).': 'Diagonal stripes = fibre-filled filament (CF/GF).',
    'wilgotność': 'humidity', 'Odczyt z higrometru (%)': 'Hygrometer reading (%)', 'Nowe miejsce': 'New location', 'np. Pojemnik 2': 'e.g. Dry box 2', 'Rodzaj': 'Type',
    'Suszarka': 'Dryer', 'Komora AMS': 'AMS', 'Pojemnik': 'Dry box', 'Na wierzchu': 'Open air',
    'z {g}': 'of {g}', 'Warto wysuszyć:': 'Worth drying:', 'Po ważeniu poprawione o {g} g': 'Corrected by {g} g after weighing',
    'Zważ szpulę': 'Weigh spool', 'Suszona dziś': 'Dried today', 'Kup jeszcze raz': 'Buy again', 'Nie jest pusta': 'Not empty', 'Pusta': 'Empty',
    'Gdzie leży': 'Location', '— nie wiem —': '— unknown —', 'Kupiona': 'Bought', 'Suszona': 'Dried', 'suszenie {d}, trzymać do {rh}%': 'dry at {d}, store at ≤ {rh}%',
    'Ostatnio': 'Last used', 'jeszcze nie używana': 'not used yet', 'Historia ({n})': 'History ({n})', 'Jeszcze nic': 'Nothing yet',
    'Zapisano suszenie': 'Drying saved', 'Doda nową szpulę: {name}, {brand}, {g}.': 'Adds a new spool: {name}, {brand}, {g}.',
    'Połóż szpulę z filamentem na wadze. Aplikacja odejmie wagę pustej szpuli i poprawi stan.': 'Put the spool with filament on the scale. The app subtracts the empty spool weight and corrects the amount left.',
    'Waga ze szpulą (g)': 'Weight with spool (g)', 'zważ pustą': 'weigh an empty one',
    'Zostało {a} (aplikacja liczyła {b})': '{a} left (the app calculated {b})', 'Wpisz obie wagi': 'Enter both weights', 'Stan poprawiony': 'Amount corrected',
    'Nowa szpula': 'New spool', 'np. Bambu Lab': 'e.g. Bambu Lab', 'Wykończenie': 'Finish', 'Nazwa koloru': 'Colour name', 'np. Jade White': 'e.g. Jade White',
    'Kolor — wybierz najbliższy albo dokładny': 'Colour — pick the closest or an exact one', 'Dokładny kolor': 'Exact colour', 'Waga netto': 'Net weight',
    'Ile sztuk': 'How many', 'Sklep': 'Shop', 'Tak będzie wyglądać': 'Preview', 'Kształt = materiał: {m} to {shape}': 'Shape = material: {m} is a {shape}',
    'prążki = z włóknem': 'stripes = fibre-filled', 'Suszenie {d} · trzymać do {rh}% wilgotności': 'Dry at {d} · store at ≤ {rh}% humidity', 'Podaj producenta': 'Enter the brand',
    'Czarny': 'Black', 'Biały': 'White', 'Szary': 'Grey', 'Czerwony': 'Red', 'Pomarańczowy': 'Orange', 'Żółty': 'Yellow', 'Zielony': 'Green', 'Miętowy': 'Mint',
    'Niebieski': 'Blue', 'Granatowy': 'Navy', 'Błękitny': 'Light blue', 'Fioletowy': 'Purple', 'Różowy': 'Pink', 'Brązowy': 'Brown', 'Beżowy': 'Beige',
    'Złoty': 'Gold', 'Srebrny': 'Silver', 'Gradient': 'Gradient',

    // puste szpule i miejsca
    'nie podano': 'not specified', 'plastikowa': 'plastic', 'tekturowa': 'cardboard', 'rodzaj nie podany': 'type not specified', 'Worek na filamenty': 'Filament bag',
    'Pusta szpula': 'Empty spool', 'pusta szpula': 'empty spool', 'Puste szpule': 'Empty spools', 'wybierzesz przy ważeniu': 'chosen when you weigh it', 'Dodasz je tutaj albo przy ważeniu szpuli.': 'Add them here or when you weigh a spool.',
    'Producent pustej szpuli': 'Empty spool brand', 'Dopisek (niekonieczny)': 'Note (optional)', 'np. mała 250 g': 'e.g. small 250 g',
    'Edytuj pustą szpulę': 'Edit empty spool', 'Nowa pusta szpula': 'New empty spool', 'nowa pusta szpula…': 'new empty spool…', 'Waga pustej szpuli (g)': 'Empty spool weight (g)',
    'Wybrana przy: {x}.': 'Used by {x}.', 'Nowa waga zadziała od następnego ważenia, obecnych stanów nie zmieni.': 'The new weight applies from the next weighing. Current amounts don’t change.',
    'Usunąć pustą szpulę „{name}”? Stany filamentów się nie zmienią.': 'Delete the empty spool “{name}”? Filament amounts don’t change.',
    'Na jakiej szpuli jest nawinięty': 'Which spool is it wound on', 'Inni producenci': 'Other brands',
    'Zmieniasz zapamiętaną wagę: {name}, było {g}.': 'You’re changing the saved weight: {name}, was {g}.',
    'Miejsca przechowywania': 'Storage locations', 'Nie ma żadnego miejsca': 'No locations yet', 'Edytuj miejsce': 'Edit location', 'Usunąć „{name}”?': 'Delete “{name}”?',
    'Leży tu {x}. Przenieś do': 'It holds {x}. Move to', 'Szpule zostaną, zniknie tylko miejsce i jego odczyty wilgotności. Tego nie da się cofnąć.': 'The spools stay. Only the location and its humidity readings are deleted. This can’t be undone.',
    'Zniknie miejsce i jego odczyty wilgotności. Tego nie da się cofnąć.': 'The location and its humidity readings are deleted. This can’t be undone.',

    // projekty
    'Projekt': 'Project', 'Projekty': 'Projects', 'Wszystkie wydruki': 'All prints', 'jeszcze pusty': 'still empty', '{n} nieud.': '{n} failed', 'Nowy projekt': 'New project',
    'W toku': 'In progress', 'w toku': 'in progress', 'Skończone': 'Finished', 'skończony': 'finished', 'Skończony': 'Mark finished', 'Wznów': 'Reopen',
    'Nie masz teraz projektu w toku. Załóż nowy i zaznacz wydruki, które do niego należą, także te sprzed miesięcy.': 'You have no project in progress. Create one and tick the prints that belong to it, even ones from months ago.',
    'Dodaj wydruki do projektu': 'Add prints to the project', 'np. Szuflada kuchenna': 'e.g. Kitchen drawer', 'Które wydruki?': 'Which prints?', 'Załóż ({x})': 'Create ({x})', 'Załóż pusty': 'Create empty',
    'teraz w: {name}': 'now in: {name}', 'Razem wydane': 'Total spent', 'druk {a} + zakupy {b}': 'printing {a} + purchases {b}', 'filament i prąd': 'filament and electricity',
    'Twój czas': 'Your time', 'projektowanie, montaż itd.': 'design, assembly etc.', 'dopisz niżej, jeśli chcesz': 'add it below if you like', 'W tym nieudane': 'Of which failed', 'wszystko wyszło': 'everything worked',
    'dodaj wydruki': 'add prints', 'Wyjmij z projektu': 'Remove from project', 'Jeszcze nic. Dodaj wydruki z listy albo wybierz ten projekt przy zapisywaniu nowego.': 'Nothing yet. Add prints from the list, or pick this project when you save a new one.',
    'Zakupy i Twój czas': 'Purchases and your time', 'dopisz': 'add', 'Np. śruby {x} albo projektowanie 2 h. Kwoty doliczą się do sumy projektu.': 'E.g. screws {x} or 2 h of design work. Amounts are added to the project total.',
    '{id} wyjęty z projektu, wydruk został': '{id} removed from the project, the print stays', 'Usunąć ten wpis z projektu?': 'Delete this entry from the project?', 'Usuń projekt': 'Delete project',
    'Usunąć projekt „{name}”? Wydruki zostaną na liście, znikną tylko zakupy i czas dopisane do projektu.': 'Delete the project “{name}”? The prints stay on the list. Only the purchases and time added to the project are deleted.',
    'Projekt usunięty': 'Project deleted', 'Zakup albo Twój czas': 'Purchase or your time', 'Co?': 'What?', 'np. śruby M3 albo projektowanie': 'e.g. M3 screws or design work', 'Kwota ({c})': 'Amount ({c})',
    'Czas: godziny': 'Time: hours', 'minuty': 'minutes', '(podpowiedziany)': '(suggested)', 'bez projektu': 'no project', 'nowy projekt…': 'new project…', 'Nazwa nowego projektu': 'New project name',
    'Podaj nazwę nowego projektu': 'Enter a name for the new project', '{n} wydruk': '{n} print',

    // sprzedaż
    '{n} zamówień · przychód {r} · zysk {p}': '{n} orders · revenue {r} · profit {p}', 'Nowa sprzedaż': 'New sale', '1 wydruk': '1 print', '{n} wydruki': '{n} prints',
    'koszt druku {x}': 'print cost {x}', 'pakowanie {x}': 'packaging {x}', 'wysyłka {x}': 'shipping {x}', 'z nieudanymi': 'incl. failed', 'zysk {x}': 'profit {x}', 'zysk': 'profit',
    'Jeszcze nic nie sprzedano': 'Nothing sold yet', 'Koszt druku {a} + pakowanie i wysyłka {b} =': 'Print cost {a} + packaging and shipping {b} =',
    'za {n} szt.': 'for {n} pcs', 'sztuk z {n}': 'pieces of {n}', 'Wybierz wydruki z listy poniżej — możesz dodać kilka tacek jako jeden produkt.': 'Pick prints from the list below — you can add several plates as one product.',
    '{a} z {b} na stanie': '{a} of {b} in stock', 'już sprzedany': 'already sold', 'Osobiście': 'In person', 'Pakowanie ({c})': 'Packaging ({c})', 'Wysyłka ({c})': 'Shipping ({c})',
    'Doliczaj nieudane próby': 'Include failed attempts', 'Pokaże też nieudane wydruki — ich koszt wejdzie w koszt tej sprzedaży.': 'Also shows failed prints — their cost is added to this sale.',
    'Zapisz sprzedaż': 'Save sale', 'Co sprzedajesz': 'What you’re selling', 'Szukaj wydruku…': 'Search prints…', 'Podaj cenę': 'Enter the price',
    'Zapisano sprzedaż': 'Sale saved', 'Usunąć sprzedaż {id}? Wydruki zostaną.': 'Delete sale {id}? The prints stay.',

    // podsumowanie
    'bez drukarki': 'no printer', 'Wszystkie drukarki': 'All printers', '{n} udanych': '{n} successful', 'Czas druku': 'Print time', '{kg} kg filamentu': '{kg} kg of filament',
    'Koszt druku': 'Print cost', 'prąd {e} · nieudane {f}': 'electricity {e} · failed {f}', '(wszystkie drukarki)': '(all printers)', 'zysk {p} · {n} zamówień': 'profit {p} · {n} orders',
    'Koszt druku miesięcznie': 'Monthly print cost', 'udane': 'successful', 'nieudane': 'failed', 'tabela': 'table', 'Miesiąc': 'Month', 'Koszt razem': 'Total cost',
    'Kończą się — do kupienia': 'Running low — to buy', 'Wszystkiego jest dość': 'Plenty of everything', 'Ostatnie sprzedaże': 'Recent sales',
    '{n} wydruków': '{n} prints', 'brak wydruków': 'no prints', 'udane {a} · nieudane {b}': 'successful {a} · failed {b}',

    // ustawienia, konta, drukarki
    'domyślna': 'default', 'wycofana': 'retired', 'Ustaw domyślną': 'Make default',
    'Nie ma jeszcze drukarek. Dodaj tę, na której drukujesz — koszt prądu liczę z jej poboru mocy.': 'No printers yet. Add the one you print on — electricity cost is based on its power draw.',
    'Język i waluta': 'Language and currency', 'Język (Twoje konto)': 'Language (your account)', 'Waluta (wszyscy)': 'Currency (everyone)', 'Język': 'Language',
    'Zmiana waluty nie przelicza wpisanych cen — zmienia tylko oznaczenie.': 'Changing the currency doesn’t convert saved prices — only the symbol changes.',
    'Podpowiedzi': 'Hints', 'Cena prądu': 'Electricity price', 'Nowa cena': 'New price', 'teraz': 'now', 'od początku': 'from the start', 'Popraw': 'Correct',
    'Każdy wydruk liczy się po cenie z dnia druku. Nowa cena nie zmienia starszych wydruków.': 'Each print uses the price from the day it was printed. A new price doesn’t change older prints.',
    'Popraw cenę prądu': 'Correct electricity price', 'Nowa cena prądu': 'New electricity price', 'Obowiązuje od': 'Valid from',
    'Poprawka przeliczy wydruki z tego okresu. Jeśli cena się po prostu zmieniła, dodaj nową cenę.': 'A correction recalculates prints from this period. If the price simply changed, add a new price instead.',
    'Wydruki sprzed tej daty zostają przy starej cenie.': 'Prints before this date keep the old price.',
    'Od tego dnia jest już cena. Użyj przycisku „Popraw”.': 'There is already a price from that day. Use the “Correct” button.',
    'Podaj datę, od której obowiązuje cena': 'Enter the date the price is valid from', 'Podaj cenę prądu': 'Enter the electricity price', 'Pierwszej ceny nie można usunąć, można ją poprawić': 'The first price can’t be deleted, only corrected', 'Prąd ({c} za kWh)': 'Electricity ({c} per kWh)', '„Kończy się” poniżej (%)': '“Running low” below (%)', 'Wymień silica gel od (%)': 'Replace silica gel from (%)',
    'Konta': 'Accounts', 'to Ty': 'you', 'administrator': 'administrator', 'od {d}': 'since {d}', 'Zarządzaj': 'Manage', 'Dodaj konto': 'Add account', 'Zmień hasło': 'Change password',
    'Wyloguj': 'Sign out', 'Konta dodaje i usuwa administrator.': 'The administrator adds and removes accounts.', 'Kopia danych': 'Backup',
    'Pobiera wszystkie dane (szpule, wydruki, sprzedaż) w jednym pliku JSON.': 'Downloads all data (spools, prints, sales) as one JSON file.', 'Pobierz kopię': 'Download backup',
    'Nowe konto': 'New account', 'Administrator (może dodawać i usuwać konta)': 'Administrator (can add and remove accounts)',
    'Wszystkie konta widzą i zmieniają te same dane: szpule, wydruki, sprzedaż.': 'All accounts see and edit the same data: spools, prints, sales.',
    'Dodano konto': 'Account added', 'Nowe hasło dla tej osoby': 'New password for this person', 'zostaw puste, żeby nie zmieniać': 'leave empty to keep it', 'Usuń konto': 'Delete account',
    'Usunąć konto {name}? Dane (szpule, wydruki) zostaną.': 'Delete the account {name}? The data (spools, prints) stays.',
    'Obecne hasło': 'Current password', 'Nowe hasło': 'New password', 'Hasło zmienione': 'Password changed',
    'Edycja drukarki': 'Edit printer', 'Nowa drukarka': 'New printer', 'Nazwa (jak ją nazywasz)': 'Name (what you call it)', 'np. A1 w garażu': 'e.g. A1 in the garage',
    'np. Bambu Lab A1': 'e.g. Bambu Lab A1', 'Średni pobór w czasie druku (W)': 'Average power while printing (W)', 'Podajnik filamentu': 'Filament feeder',
    'bez AMS': 'no AMS', 'inny podajnik': 'other feeder',
    'Pobór najlepiej zmierzyć gniazdkiem z licznikiem (średnia z całego wydruku). Zwykle 80–150 W przy PLA, więcej przy gorącym stole (ABS, PC).': 'Best measured with a plug-in power meter (average over a whole print). Usually 80–150 W for PLA, more with a hot bed (ABS, PC).',
    'np. dysza 0.6': 'e.g. 0.6 nozzle', 'Wycofana (nie pokazuj przy nowych wydrukach)': 'Retired (hide for new prints)', 'Zapisano drukarkę': 'Printer saved',
    'Dodano drukarkę': 'Printer added', 'Usunięto drukarkę': 'Printer deleted',

    // komunikaty z serwera
    'Brak danych': 'No data', 'Brak miniatury': 'No thumbnail', 'Brak nagłówka aplikacji': 'Missing app header', 'Folder z plikami nie jest ustawiony': 'The files folder isn’t set up',
    'Konto już istnieje — zaloguj się': 'An account already exists — sign in', 'Nie ma takiego konta': 'No such account', 'Nie ma takiego pliku': 'No such file',
    'Nie ma takiego wydruku': 'No such print', 'Nie ma takiej drukarki': 'No such printer', 'Nie ma takiej funkcji': 'No such function', 'Nie ma takiej szpuli': 'No such spool',
    'Nie możesz odebrać sobie uprawnień administratora': 'You can’t remove your own administrator rights', 'Nie możesz usunąć własnego konta': 'You can’t delete your own account',
    'Niepoprawne dane': 'Invalid data', 'Nieznany język': 'Unknown language', 'Nowe hasło: min. 6 znaków': 'New password: min. 6 characters',
    'Obecne hasło się nie zgadza': 'Current password is wrong', 'Plik nie zawiera pociętych tacek': 'The file has no sliced plates',
    'Pobór mocy w watach: liczba większa od zera': 'Power in watts: a number above zero', 'Podaj nazwę drukarki': 'Enter the printer name',
    'Podaj nazwę i hasło (min. 6 znaków)': 'Enter a name and password (min. 6 characters)', 'Podaj nazwę miejsca': 'Enter the location name', 'Podaj nazwę wydruku': 'Enter the print name',
    'Takie konto już jest': 'That account already exists', 'Ten wydruk jest w sprzedaży — najpierw usuń go ze sprzedaży': 'This print is part of a sale — remove it from the sale first',
    'To nie jest plik .3mf (brak struktury ZIP)': 'This isn’t a .3mf file (no ZIP structure)', 'Tylko administrator może dodawać konta': 'Only the administrator can add accounts',
    'Tylko administrator może zmieniać konta': 'Only the administrator can change accounts', 'Uszkodzony plik ZIP': 'Damaged ZIP file',
    'Uzupełnij producenta, materiał, wagę i cenę': 'Fill in the brand, material, weight and price',
    'W pliku nie ma danych z cięcia. Wyeksportuj go w Bambu Studio jako „Export plate sliced file” (.gcode.3mf).': 'The file has no slicing data. Export it from Bambu Studio with “Export plate sliced file” (.gcode.3mf).',
    'Waga ze szpulą jest mniejsza niż pustej szpuli': 'The weight with spool is lower than the empty spool', 'Wilgotność 0–100%': 'Humidity 0–100%',
    'Wybierz co najmniej jeden wydruk': 'Choose at least one print', 'Zła nazwa albo hasło': 'Wrong name or password', 'Plik jest za duży': 'The file is too big', 'Błąd serwera': 'Server error',
    'Wpisz wagę ze szpulą': 'Enter the weight with spool', 'Wpisz wagę pustej szpuli': 'Enter the empty spool weight', 'Podaj producenta pustej szpuli': 'Enter the empty spool brand',
    'Nie ma już takiej pustej szpuli, wybierz inną': 'That empty spool no longer exists, choose another', 'Nie ma takiej pustej szpuli': 'No such empty spool',
    'Taka pusta szpula już jest na liście. Wybierz ją albo dodaj dopisek.': 'That empty spool is already on the list. Choose it or add a note.',
    'Nie ma takiego miejsca': 'No such location', 'Miejsce o tej nazwie już jest': 'A location with that name already exists', 'Nie ma miejsca, do którego mają trafić szpule': 'The location to move the spools to doesn’t exist',
    'Nie ma takiego projektu': 'No such project', 'Podaj nazwę projektu': 'Enter the project name', 'Wpisz, co to było': 'Enter what it was', 'Podaj kwotę albo czas': 'Enter an amount or a time',
    'Nie ma szpuli {id}': 'No spool {id}', 'Nie ma wydruku {id}': 'No print {id}', 'Nieobsługiwana kompresja ({m}) w {name}': 'Unsupported compression ({m}) in {name}',
    'Ta drukarka ma {n} wydruków — zamiast usuwać, oznacz ją jako wycofaną': 'This printer has {n} prints — mark it as retired instead of deleting it',
  };

  const missing = new Set();
  const fill = (s, p) => (p ? s.replace(/\{(\w+)\}/g, (m, k) => (p[k] ?? m)) : s);
  function t(lang, key, p) {
    if (lang !== 'en') return fill(key, p);
    if (!(key in EN)) missing.add(key);
    return fill(EN[key] ?? key, p);
  }
  // Komunikaty z serwera przychodzą po polsku, także z wartościami w środku ("Nie ma szpuli F012").
  const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  const patterns = Object.keys(EN).filter((k) => /\{\w+\}/.test(k)).map((k) => {
    const names = [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    return [new RegExp('^' + k.split(/\{\w+\}/).map(esc).join('(.+?)') + '$'), k, names];
  });
  function error(lang, msg) {
    if (lang !== 'en') return msg;
    if (msg in EN) return EN[msg];
    for (const [re, k, names] of patterns) {
      const m = re.exec(msg);
      if (m) return fill(EN[k], Object.fromEntries(names.map((n, i) => [n, m[i + 1]])));
    }
    return msg;
  }

  const api = { EN, t, error, missing };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.I18N = api;
})(typeof self !== 'undefined' ? self : this);
