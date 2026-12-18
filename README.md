# Discord Join Announcer

Ein Discord-Bot mit dem Slash-Command `/joindiscord`.

## Einrichtung

1. Installiere Node.js 18.17 oder neuer.
2. Installiere die Pakete mit `npm install`.
3. Lege beim Hoster die Umgebungsvariable `DISCORD_TOKEN` mit dem Bot-Token an. Teile diesen Token niemals mit anderen.
4. Lade den Bot über den Discord Developer Portal OAuth2 URL Generator mit den Scopes `bot` und `applications.commands` ein.
5. Gib dem Bot im Zielkanal die Berechtigungen:
   - Kanal ansehen
   - Nachrichten senden
   - @everyone, @here und alle Rollen erwähnen
6. Starte den Bot mit `npm start`.

## Verwendung

Verwende auf dem Discord-Server:

`/joindiscord code:DEIN_EINLADUNGSCODE`

Du kannst einen Einladungscode wie `abc123` oder einen vollständigen Link wie `https://discord.gg/abc123` eingeben.

Der Bot veröffentlicht eine Nachricht mit einer `@everyone`-Erwähnung und dem Einladungslink. Der Slash-Command wird beim Start für jeden Server registriert, auf dem der Bot ist.

## Schutz

- Nur Mitglieder mit der Berechtigung „Server verwalten“ können den Befehl ausführen.
- Pro Server gilt eine Abklingzeit von fünf Minuten.
- Der Bot versendet keine privaten Nachrichten.
