# Discord Join Announcer

Ein schlanker Discord-Bot mit genau einem Slash-Command: `/joindiscord`.

## Einrichtung

1. Installiere die Pakete mit `npm install`.
2. Setze die Umgebungsvariable `DISCORD_TOKEN` mit dem Token deines Bots.
3. Lade den Bot auf deinen Discord-Server ein. Er benötigt mindestens:
   - Anwendungen/Befehle verwenden
   - Nachrichten senden
4. Starte den Bot mit `npm start`.

## Verwendung

Verwende:

`/joindiscord code:DEIN_EINLADUNGSCODE`

Du kannst einen Einladungscode wie `abc123` oder einen vollständigen Discord-Einladungslink angeben. Der Bot veröffentlicht dann eine Nachricht mit `@everyone` und dem Einladungslink.

## Schutz

- Der Befehl ist nur für Mitglieder mit „Server verwalten“ verfügbar.
- Pro Server gilt eine Abklingzeit von fünf Minuten.
- Der Bot verwendet nur den angegebenen Einladungscode und versendet keine privaten Nachrichten.
