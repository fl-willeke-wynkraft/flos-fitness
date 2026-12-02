# Flos Fitness

Statische Fitness-PWA auf GitHub Pages. Training, Satz-Timer, Fortschritt, Laufen und Fahrrad.

## Sicherheit und Datenschutz

- Das Repository und die ausgelieferte Website sind öffentlich. Besucher können ihren eigenen lokalen Trainingsspeicher nutzen; sie haben dadurch keine Schreibrechte im Repository.
- Die Gerätesperre ist ein lokaler Sichtschutz, keine serverseitige Authentifizierung oder Verschlüsselung des Trainingsspeichers. Die Passphrase wird lokal per PBKDF2-SHA-256 (600.000 Iterationen, zufälliger Salt) geprüft. Keine gemeinsamen Login-Schlüssel im aktuellen Frontend. Historische Commits bleiben bestehen.
- Trainingseinträge werden im Browser in localStorage gespeichert. Initialwerte und frühere Referenzwerte im Quellcode sind öffentlich. Veröffentliche keine vertraulichen Trainingsdaten oder Anmeldedaten im Repository.
- Die App enthält keinen Synchronisierungsserver und keine eingebundenen Drittanbieter-Skripte. Andere Seiten desselben Origins können prinzipiell auf denselben Origin-Speicher zugreifen.
- JSON-Exporte enthalten unverschlüsselte persönliche Daten. Sicher aufbewahren. Import validiert die Struktur und verlangt Bestätigung vor dem Überschreiben.
- Bei Gerätewechsel oder vor dem Löschen von Browserdaten ein Backup exportieren.
- Für echte private Zugriffssteuerung braucht die App geschütztes Hosting mit serverseitig überprüfter Authentifizierung.

## Lokal starten

```bash
python3 -m http.server 8080
```

http://localhost:8080

## Tests

```bash
node --test tests/*.test.cjs
```
