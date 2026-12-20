# Passage

Passage ist ein eigenständiger, an Proton Pass orientierter Passwort-Manager als lokaler MVP.

## Funktionen

- Login-Einträge anlegen, bearbeiten, suchen und löschen
- Passwortgenerator mit Länge und Zeichenarten
- Vault mit Master-Passphrase sperren und entsperren
- Lokale Verschlüsselung mit PBKDF2 und AES-GCM
- Proton-Pass-orientierte Oberfläche mit Vault-Navigation

## Start

Voraussetzung: Node.js 18 oder neuer.

```bash
npm start
```

Danach `http://127.0.0.1:8080` im Browser öffnen. Der Server bindet ausschließlich an `127.0.0.1`.

## Tests

```bash
npm test
```

## Sicherheit und Umfang

- Der Vault wird lokal im Browser gespeichert; Klartext-Passwörter werden nicht persistent abgelegt.
- Die Master-Passphrase muss mindestens 12 Zeichen haben und wird nicht gespeichert.
- Browser-Daten löschen oder einen anderen Browser verwenden entfernt den lokalen Zugriff auf den Vault.
- Dies ist ein MVP ohne Sync, Browser-Erweiterung, Import/Export oder Security-Audit und nicht für produktiven Einsatz ohne weitere Sicherheitsprüfung vorgesehen.
