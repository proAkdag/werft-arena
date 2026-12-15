# Werft-Arena · App

Mehrspieler-Spiele für die Klasse (2–8 Geräte) und Alleine üben gegen Bots. Als Home-Bildschirm-App (PWA) für iPad, Tablet und Smartphone.

**Diese App enthält keine personenbezogenen Daten und kennt kein Konto.** Wer einen Raum eröffnet, zeigt einen QR-Code; die anderen scannen ihn und halten ihre Antwort vor die Kamera des Raums. Danach sprechen die Geräte direkt im selben WLAN miteinander (WebRTC), ohne Server. Name, Einstellungen und Sterne aus dem Üben bleiben im Speicher des eigenen Geräts. Kein Tracking, kein CDN; nach dem ersten Öffnen läuft alles offline.

Eine Ausnahme gibt es nur auf ausdrücklichen Knopfdruck: Der Netz-Check in den Einstellungen fragt einen öffentlichen STUN-Server (Google) nach der eigenen Netzadresse. Beim Spielen geschieht das nie.

## Installieren und aktualisieren

Safari → Seite öffnen → Teilen → „Zum Home-Bildschirm“. Eine neue Fassung lädt die App im Hintergrund, wenn Netz da ist; übernommen wird sie erst mit „Aktualisieren“ im Hinweis oben.

## Autor

Abdurrahman Akdag ([@proAkdag](https://github.com/proAkdag)), Lehrer.

## Mit Hilfe von KI gebaut

Die Werft-Arena ist mit Hilfe von KI entstanden: Code, Texte und Prüfungen wurden im Dialog mit Claude (Anthropic, über Claude Code) geschrieben; Bilder stammen von Codex (OpenAI) und aus Blender, die Töne aus der eigenen Medienwerkstatt. Was die Arena können soll, wie sie sich verhält und was veröffentlicht wird, entscheidet der Autor.

## Lizenz

PolyForm Noncommercial 1.0.0, siehe `LICENSE`. Fremde Bausteine behalten ihre eigene Lizenz, siehe `DRITTE.md`.
