# Passage

Ein sicherer Passwort-Manager im Stil von **Proton Pass** – als mobile App (React + TypeScript + Vite + Capacitor) mit echter Ende-zu-Ende-Verschlüsselung. Alle Daten bleiben lokal auf dem Gerät.

## Features

- 🔐 **Ende-zu-Ende-Verschlüsselung** (AES-256-GCM, PBKDF2-SHA256 mit 310.000 Iterationen)
- 🗂 **Mehrere Tresore** mit je eigenem, verschlüsseltem Schlüssel
- 🔑 **Elementtypen**: Logins, sichere Notizen, E-Mail-Aliase, Kreditkarten
- ⭐ Favoriten, Suche und Filter nach Typ/Tresor
- 🎲 **Passwortgenerator** mit Stärkeanzeige und konfigurierbaren Optionen
- 📋 Kopieren mit automatischer Zwischenablage-Bereinigung
- 🔢 **PIN-Schnellentsperrung** (optional)
- ⏱ Auto-Lock bei Inaktivität
- 🌙 Light/Dark-Modus
- 📱 Native Projekte für **Android** und **iOS**

## Verschlüsselungsarchitektur

```
Master-Passwort ──PBKDF2(salt, 310k)──> Wrapping Key
                                          │
                      ┌───────────────────┼───────────────────┐
                      ▼                   ▼                   ▼
              Tresor-Key A        Tresor-Key B        Verifier
              (AES-256-GCM)       (AES-256-GCM)      (Integritätscheck)
                      │
              Elemente (JSON) ──AES-256-GCM──> ciphertext + IV
```

- Das Master-Passwort wird **nie** gespeichert.
- Jeder Tresor besitzt einen eigenen zufälligen 256-Bit-Schlüssel, der mit dem aus dem Passwort abgeleiteten Wrapping Key verschlüsselt wird.
- Elementinhalte (inkl. Titel, Favoritenstatus, Passwörter, Notizen) werden mit dem Tresor-Schlüssel verschlüsselt. Auf der Festplatte liegen nur `ciphertext` und `iv`.
- Die PIN entsperrt eine zusätzlich verschlüsselte Kopie des Wrapping Keys – das Master-Passwort bleibt weiterhin nötig, wenn die PIN deaktiviert ist.
- Beim Passwortwechsel werden alle Tresor-Schlüssel neu gewrappt; die Elemente selbst müssen nicht neu verschlüsselt werden.

## Entwicklung

```bash
npm install
npm run dev        # Dev-Server auf http://localhost:5173
npm run build      # Produktions-Build nach dist/
npm run preview    # Build lokal ansehen
```

### Tests

```bash
npm run smoke          # Krypto-Ende-zu-Ende-Test
npm run render-check   # Render-Test aller Screens
npm run typecheck      # TypeScript-Prüfung
```

### Mobile Build

```bash
npm run build
npm run cap:sync

npm run cap:android    # Android Studio öffnen
npm run cap:ios        # Xcode öffnen (macOS erforderlich)
```

Für iOS muss vor dem ersten Öffnen `pod install` im Ordner `ios/App` ausgeführt werden (nur auf macOS).

## Projektstruktur

```
src/
├── components/     UI-Bausteine, Item-Icons, App-Hülle
├── lib/            crypto, storage, vault, password, clipboard, items
├── screens/        Setup, Unlock, Home, Detail, Editor, Tresore, Einstellungen
├── store/          Zustand-Stores (Vault + Toast)
├── styles/         global.css (Design-Tokens, Light/Dark)
└── types/          Datenmodelle
android/, ios/      Capacitor-native Projekte
scripts/            Smoke-Tests
```

## Hinweis

Dies ist ein unabhängiges, privat genutztes Projekt, das von Proton Pass inspiriert ist. Es steht in keiner Verbindung zu Proton AG. Für den produktiven Einsatz mit echten Passwörtern sollten zusätzliche Maßnahmen wie ein sicherer Keychain/Keystore für die Schlüssel, biometrische Entsperrung und ein geregeltes Backup-Konzept geprüft werden.
