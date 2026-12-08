# Power Automate: LEDA-Statusänderungen an Teams und Outlook

1. Neuer automatisierter Cloud Flow → Trigger **When an HTTP request is received**. Das Schema aus `event-schema.json` einfügen. Lizenz für Premium-Trigger prüfen.
2. Gegen Duplikate absichern: SharePoint-Liste `LEDA-Status-Ereignisse` anlegen mit Textspalte `EventId` (eindeutig), Status/Felder. Vor Versand EventId suchen; existiert sie, Flow beenden. Bitte Nebenläufigkeit (Concurrency control = 1) aktivieren und Zustellzustände protokollieren.
3. `Compose` Betreff: `LEDA Systemmonitor | @{triggerBody()?['service']} | @{triggerBody()?['newStatus']}`. Anzeigenamen/Hotelnamen durch Mapping der service/hotel-IDs auflösen.
4. Optional: autorisierten InnoGPT-Agenten per verfügbarer API aufrufen (keine Endpunkte erfinden). Rückgabe kann den Nachrichtentext ersetzen; Fehler → direkt generierter Standardtext.
5. **Office 365 Outlook → Send an email (V2)**. Empfänger: autorisierte E-Mail-Adressen (du definierst sie im Flow). Betreff Compose. Body mit `oldStatus`, `newStatus`, `time`, `note`, `dashboardUrl`.
6. **Microsoft Teams → Post a message in a chat or channel**; Team `LEDA Hotelmanagement`, Kanal `Systemstörungen` (bei dir ggf. anders). Nachricht mit identischen Feldern und Dashboard-Link.
7. Zustellergebnisse speichern. Eine erfolgte Teilsendung darf beim Retry nicht doppelt ausgelöst werden. Realistische Pilot-Lösung: zwei zusätzliche Spalten `EmailSent`, `TeamsSent`; vor jeder Aktion prüfen.
8. Speichern. HTTP POST URL in Netlify-Umgebungsvariable `LEDA_FLOW_URL` hinterlegen, Code nie in GitHub/HTML. Neu deployen.
9. Test: Manuelles System von Grün → Gelb → Rot → Grün umschalten; pro Wechsel jeweils genau eine E-Mail und eine Teams-Nachricht prüfen. Danach Live-Funktion in Netlify mit statusgeänderten Testdaten kontrollieren.

**Hinweis:** `When an HTTP request is received` ist in vielen Power-Automate-Umgebungen eine Premium-Funktion. Falls keine Berechtigung vorliegt, alternativ einen regulären geplanten Flow nutzen, der einen geschützten Netlify-Endpunkt abfragt (ebenfalls jeweilige Connector-/Lizenzprüfung nötig). Das hier ist eine **Bauanleitung**, keine exportierte/importierbare Power-Automate-Flow-Datei.
