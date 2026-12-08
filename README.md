# LEDA Systemmonitor V7 – Adyen entfernt

- „Apaleo Pay (Adyen)“ vollständig aus der Benutzeroberfläche entfernt.
- Adyen-Live-Abfrage aus der Serverfunktion entfernt. Damit erzeugt die Zeitplanung auch keine neuen Adyen-Statusbenachrichtigungen.
- Alle übrigen Einstellungen aus V6 inklusive Booking.com manuell, Lightspeed Restaurant live und Admin-Fix bleiben bestehen.
- Veröffentlichung: Inhalt dieses Projektordners ins bestehende GitHub-Repository übernehmen, committen und Netlify-Deploy für `delightful-pika-4c4193` kontrollieren.

# LEDA Systemmonitor V5 – Netlify + Teams + Outlook

## Geändert
- Websites: 5 Domains **in einer einzigen Kachel**, mit Einzelstatus.
- Buchungsmaschinen: 3 `/buchen`-Seiten **in einer einzigen Kachel**, mit Einzelstatus pro Hotel.
- HRS nur manuell; Standard Grün „Betriebsbereit“; nur Admin kann ändern.
- Keine große Hinweisbox oberhalb der Kennzahlen.
- Live-Systeme nicht manuell veränderbar; Snackautomaten und efsta nicht enthalten.
- Manuelle Änderungen zentral in Netlify Blobs; andere Nutzer sehen sie durch 30-Sekunden-Abgleich.
- Neue Netlify Scheduled Function `monitor-schedule` prüft Live-Daten alle 5 Minuten auch ohne offenen Browser; erste Prüfung setzt nur die Ausgangsbasis.
- Bei Statuswechseln speichert `notify.mjs` Ereignisse und kann sie per HTTPS an Power Automate übergeben.

## Einrichtung Schritt für Schritt
1. ZIP entpacken und ALLE enthaltenen Dateien in ein privates GitHub-Repository laden; in Netlify im vorhandenen Projekt `dashing-tartufo-21274d` mit diesem Repository verbinden und deployen.
2. Netlify: **Environment variables** → `LEDA_EDIT_KEY` = langes, nur dir bekanntes Passwort (mind. 12 Zeichen). Deploy erneut auslösen.
3. Teams: bisherige Teams-App weiterhin nutzbar, weil dieselbe Netlify-URL verwendet wird.
4. Test: in einem Browser Administrator anmelden → manuelles System auf Gelb stellen; in privatem Browserfenster prüfen, dass dies spätestens nach 30 Sekunden sichtbar ist.
5. Power Automate: neuen **Automatisierten Cloud-Flow** mit Trigger **When an HTTP request is received** anlegen. Dieser Trigger bzw. die HTTP-Funktionen können **Power Automate Premium** erfordern. JSON-Schema `power-automate/event-schema.json` verwenden.
6. Aktionen im Flow: a) eventId auf Duplikate prüfen (z.B. SharePoint-Liste mit eindeutigem ID-Schlüssel), b) optional InnoGPT über eine **tatsächlich verfügbare, autorisierte Schnittstelle** zur Textaufbereitung ansteuern, c) Office 365 Outlook → **Send an email (V2)**, d) Microsoft Teams → **Post a message in a chat or channel**, e) Zustellstatus protokollieren.
7. Power-Automate-Flow speichern und die automatisch erzeugte **HTTP POST URL** kopieren. In Netlify als **geheime Umgebungsvariable `LEDA_FLOW_URL`** (Scope Functions) hinterlegen, nie im HTML/GitHub eintragen, dann erneut deployen.
8. Optional `LEDA_DASHBOARD_URL` = `https://dashing-tartufo-21274d.netlify.app/`.
9. In Netlify unter Functions prüfen, ob `monitor-schedule` ausgeführt wird. Bei manueller Statusänderung Ereignisversand im Flow-Laufverlauf und Teams/Outlook kontrollieren.

## Sicherheits- und Betriebshinweise
- Die automatisch generierte Power-Automate-HTTP-URL ist ein Geheimnis. Niemals veröffentlichen. Wenn möglich tenantbasierte HTTP-Trigger-Authentifizierung verwenden; der direkte Service-Aufruf muss dafür separat passend authentifiziert werden.
- Bei **unverändertem Status** geht keine neue Meldung raus. Bei jedem tatsächlichen Wechsel inkl. Entwarnung wird ein Ereignis gesendet. Wechsel von/zu Unbekannt wird ebenfalls gemeldet, aber ausdrücklich nicht als bestätigter Ausfall bezeichnet.
- Live-Anbieterstatus ist nicht gleich der lokalen Verbindung des Hotels. HTTP-Erreichbarkeit von `/buchen` ist kein Buchungstest.
- InnoGPT ist **optional**. Es existiert hier noch keine bestätigte InnoGPT-API-Verbindung; der Power-Automate-Flow kann Nachrichten ohne InnoGPT direkt versenden.
- `LEDA_FLOW_URL` nicht gesetzt → Ereignisse werden gespeichert, aber **keine Mails/Teams-Nachrichten verschickt**. Fehlgeschlagene Zustellungen werden gespeichert, nicht automatisch wiederholt; produktiv braucht man einen Retry-/Outbox-Prozess und saubere Deduplizierung.
- Bei parallelen Änderungen oder mehreren Trigger-Läufen ist keine transaktionale Exactly-once-Garantie implementiert. Diese Version ist für Pilotbetrieb, vor produktiven Alarmversand Last-/Fehlertests durchführen.
- Teams bietet **keinen Zugriffsschutz** für eine öffentliche Netlify-URL. Individuelle Zugriffsbeschränkung erfordert z.B. Microsoft Entra ID.
- Webhook-Ziel, Teams-Kanal, Outlook-Absender, Empfänger und Premium-Lizenzen müssen in deiner Microsoft-365-Umgebung eingerichtet werden. Das kann diese ZIP nicht automatisch übernehmen.

## Workflow-Felder
`eventId`, `source`, `service`, `hotel`, `oldStatus`, `newStatus`, `time`, `note`, `dashboardUrl`.
`oldStatus` und `newStatus`: `ok` = Grün, `warn` = Gelb, `down` = Rot, `unknown` = Unbekannt.


## Administrator-Fix (08.12.2026)
- Der Admin-Verbindungstest (`action: verify`) prüft jetzt den Bearbeitungscode, bevor eine Netlify-Blobs-Verbindung aufgebaut wird. Dadurch kann ein noch nicht korrekt angebundener Speicher die Anmeldung nicht mehr verdecken.
- Die Anmeldemaske zeigt jetzt die tatsächliche Server-Fehlermeldung.
- Unbedingt auf dem **aktuellen** Netlify-Projekt `delightful-pika-4c4193` deployen (ältere README-Schritte zur früheren Domain ignorieren).
- `LEDA_EDIT_KEY` als Netlify-Umgebungsvariable mit **mindestens 12 Zeichen** setzen; Scope muss Functions umfassen und Kontext Production. Nach Änderungen einen neuen Deploy starten.
- `LEDA_DASHBOARD_URL` optional auf `https://delightful-pika-4c4193.netlify.app/` setzen.
- Falls nach erfolgreicher Anmeldung die Statusspeicherung scheitert, `manual`-Function-Logs prüfen: der Speicherschritt ist ein eigener Test.


## V6 – Booking.com & Lightspeed
- Booking.com ist ausschließlich manuell; kein automatischer Backend-Abruf und keine automatische Live-Benachrichtigung für diesen Anbieter. Die manuelle Statusänderung wird wie andere manuelle Anbieter zentral gespeichert.
- Lightspeed: offizielle Statusquelle `https://status.lightspeedhq.com/` und `https://status.lightspeedhq.com/api/v2/summary.json`. Live-Abfrage berücksichtigt nur die übergeordneten Lightspeed Restaurant-Produktfamilien K/G/L/O (nicht Retail/E-Commerce). Damit kann weiterhin eine andere Restaurant-Serie die Gesamtanzeige beeinflussen. Bei bekannter tatsächlich genutzter Restaurant-Serie sollte der Filter weiter eingegrenzt werden.
- Die bestehende Admin-Reparatur ist enthalten. Aktualisierung über das vorhandene GitHub-Repository und Netlify-Deployment.
