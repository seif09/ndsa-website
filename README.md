# NDSA · Schulwebsite

`index.html` per Doppelklick öffnen. Die HTML-Seiten funktionieren ohne Installation. Das Onlineformular für Bewerbungen benötigt Internetzugang.

| Inhalt | Datei |
| --- | --- |
| Startseite und Elternlinks | index.html |
| Schulprofil und Schulbereiche | ueber-uns.html |
| Anmeldung, Bewerbungsfragen und FAQ | anmeldung.html |
| Schulleben | schulleben.html |
| Kontakt und Kontaktformular | kontakt.html |
| Farben und Layout | styles.css |
| Formularverhalten | kontakt.js |

Die Seiteninhalte stehen in den jeweiligen HTML-Dateien. Kopfzeile und Navigation werden zentral in `header.js` gepflegt, die Fußzeile in `footer.js`. Die Gestaltung beider Bereiche liegt in `site-layout.css`. Beide Bereiche benötigen JavaScript und funktionieren auch in der lokalen Vorschau per Doppelklick.

Das Kontaktformular öffnet eine E-Mail im lokalen E-Mail-Programm. Die Website selbst speichert und versendet keine Daten. Die Empfängeradresse in kontakt.html beim Attribut data-recipient und in den sichtbaren Kontaktdaten pflegen.


Neue Schulberichte als Artikelseiten anlegen und von schulleben.html aus verlinken. Freigegebene Bilder lokal unter assets ablegen und mit Alternativtext versehen.

Der Navigationsbutton „Jetzt anmelden“ öffnet das NDSA-Onlineformular in einem neuen Tab.
