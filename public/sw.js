// Service worker trackera: wymagany do instalacji jako aplikacja.
// Nic nie zapisuje offline — dane zawsze idą prosto z serwera.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
    '<body style="background:#16171a;color:#e6e7ea;font:16px system-ui;padding:40px;text-align:center">' +
    '<h2>Brak połączenia z serwerem · No connection</h2><p>Sprawdź, czy komputer z trackerem jest włączony i czy masz do niego dostęp (sieć / VPN).</p><p>Check that the computer running the tracker is on and reachable (network / VPN).</p>' +
    '<button onclick="location.reload()" style="font:inherit;padding:10px 18px">Spróbuj ponownie · Retry</button>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
