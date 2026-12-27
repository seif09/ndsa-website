# NDSA-Redaktion

1. Im Website-Ordner unter `admin` auf `start-staff-preview.cmd` doppelklicken. Python 3 muss installiert sein. Alternativ `python -B server.py` im Ordner `admin` ausführen. Das Fenster geöffnet lassen.
2. [Website pflegen](http://127.0.0.1:8765/admin/) auf demselben Rechner öffnen und **Beiträge bearbeiten** wählen.
3. Einen bestehenden Beitrag auswählen oder **Neuer Beitrag** wählen. Titel, Datum, Kategorie, Kurztext und Beitragstext eingeben. Fotos sind optional und werden in die erzeugte Artikelseite eingebettet.

| Aktion | Ergebnis |
| --- | --- |
| Als Entwurf speichern | Speichert den Text in `posts.json`. Der Beitrag verschwindet aus den Übersichten. Bei einem neuen Entwurf gibt es keine Artikelseite. Eine bereits veröffentlichte Artikelseite bleibt in ihrer letzten veröffentlichten Fassung bestehen. |
| Veröffentlichen | Erstellt oder aktualisiert die Artikelseite und fügt den Beitrag den Übersichten hinzu. Die Startseite zeigt die drei neuesten veröffentlichten Beiträge. |
| Deaktivieren | Entfernt den Beitrag aus den Übersichten. Die letzte veröffentlichte Artikelseite bleibt über ihre direkte URL erreichbar. |
| Beitrag löschen | Entfernt den Beitrag aus den lokalen Daten und löscht eine vorhandene Artikelseite. |

## SiteGround

Öffnen oder aktualisieren Sie zuerst die lokale Vorschau. Laden Sie dann die öffentlichen Website-Dateien außerhalb von `admin` hoch. Das Hochladen ersetzt vorhandene Dateien. Bereits online vorhandene Seiten, die im Editor unter **In SiteGround separat löschen** aufgeführt sind, müssen zusätzlich im SiteGround-Dateimanager entfernt werden. Der Ordner `admin` einschließlich der Beitragsdaten und Entwürfe bleibt lokal.

Unter **Anmeldung bearbeiten** öffnet **Automatisch nach Zeitraum** die Bewerbung je Stufe vom Beginn bis einschließlich Ende nach Ortszeit in Alexandria. Ohne Zeitraum bleibt sie geschlossen. Für einen Zeitraum sind Beginn, Ende, Gespräch / Einstufung und ein HTTPS-Bewerbungslink erforderlich. **Manuell geschlossen** schließt die Bewerbung auch während des Zeitraums und behält die Eingaben. Stellen Sie für die nächste Bewerbungsrunde wieder auf **Automatisch nach Zeitraum** um. Der Startseitenhinweis lässt sich unabhängig davon ein- und ausblenden.

Nach dem Speichern die Vorschau prüfen und `index.html` und `anmeldung.html` zu SiteGround hochladen. Bei der ersten Bereitstellung auch `admissions.js` und `header.js` hochladen. Für die Start- und Endtermine ist kein erneuter Upload nötig. Eine manuelle Schließung wird auf der öffentlichen Website nach dem Hochladen wirksam. Falls auch das externe Formular keine Einreichungen mehr annehmen soll, schließen Sie es zusätzlich in SchoolEverywhere.

Verwenden Sie für einen Probelauf, dessen Dateien nicht auf die Website gelangen sollen, eine separate Kopie des Website-Ordners.
