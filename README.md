# Playpanzer in VS Code

1. Node.js ab Version 22.13 installieren.
2. Ordner in VS Code öffnen (Datei > Ordner öffnen).
3. Terminal öffnen und `npm install` eingeben.
4. Für Neon: `.env.example` in `.env` umbenennen, `#` vor DATABASE_URL entfernen und die Adresse eintragen.
   Ohne `.env` wird lokal in `playpanzer.db` gespeichert.
5. F5 drücken (oder `npm start`) und http://localhost:3000 öffnen.

Zum Veröffentlichen: Commit und Push über die Quellcodeverwaltung in VS Code.
