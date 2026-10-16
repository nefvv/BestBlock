<script lang="ts">
  // Controller details (DSGVO Art. 13 (1) a). Add real name and postal address here if the site
  // becomes commercial; address lines are rendered only when present.
  const controller = {
    name: 'nefv',
    address: [] as string[],
    email: 'cdfsfasfasfwgfs@gmail.com'
  };
  const updated = { de: '16. Oktober 2026', en: 'October 16, 2026' };
</script>

<svelte:head>
  <title>Datenschutz / Privacy · BestBlock</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main>
  <h1>Datenschutzerklärung / Privacy Policy</h1>
  <p class="langs"><a href="#de">Deutsch</a> · <a href="#en">English</a></p>

  <!-- ───────────────────────── Deutsch ───────────────────────── -->
  <article id="de" lang="de">
    <h2>Datenschutzerklärung</h2>
    <p class="updated">Stand: {updated.de}</p>

    <h3>1. Verantwortlicher</h3>
    <p>
      {controller.name}<br />
      {#each controller.address as line}{line}<br />{/each}
      E-Mail: <a href="mailto:{controller.email}">{controller.email}</a>
    </p>

    <h3>2. Hosting und Server-Logfiles</h3>
    <p>
      Diese Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA gehostet.
      Beim Aufruf der Seite verarbeitet Vercel technisch notwendige Daten wie IP-Adresse, Datum und
      Uhrzeit, aufgerufene Seite, Browser-Typ und Referrer in Server-Logfiles. Das ist nötig, um die
      Website auszuliefern und sicher zu betreiben (Art. 6 Abs. 1 lit. f DSGVO). Die Logs werden nach
      kurzer Zeit automatisch gelöscht.
    </p>

    <h3>3. Abstimmungen (Voting)</h3>
    <p>
      Wenn du abstimmst, speichern wir, welche zwei Einträge verglichen wurden, welcher gewonnen hat,
      und einen SHA-256-Hashwert deiner IP-Adresse. Die IP-Adresse selbst wird nicht gespeichert. Der
      Hashwert dient dazu, Missbrauch (z.&nbsp;B. massenhafte automatisierte Stimmen) zu erkennen
      (Art. 6 Abs. 1 lit. f DSGVO). Die Daten liegen in einer Datenbank bei Supabase Inc. (USA).
    </p>

    <h3>4. Lokaler Speicher im Browser</h3>
    <p>
      Die Website speichert im <code>localStorage</code> deines Browsers nur die Anzahl deiner
      abgegebenen Stimmen, um die Rangliste freizuschalten. Dieser Wert verlässt deinen Browser nicht.
      Es werden keine Cookies, keine Analyse- oder Tracking-Tools und keine Werbung eingesetzt. Du
      kannst den Wert jederzeit über die Browser-Einstellungen löschen.
    </p>

    <h3>5. Bilder</h3>
    <p>
      Die Bilder der Einträge werden aus dem Speicher von Supabase Inc. geladen. Dabei erhält Supabase
      technisch bedingt deine IP-Adresse (Art. 6 Abs. 1 lit. f DSGVO).
    </p>

    <h3>6. Externe Links</h3>
    <p>
      Die Links zu TikTok, YouTube, GitHub, Discord, Ko-fi und dem Minecraft Wiki sind einfache Links.
      Erst wenn du sie anklickst, werden Daten an den jeweiligen Anbieter übertragen; dort gelten
      dessen Datenschutzbestimmungen.
    </p>

    <h3>7. Social-Media-Verwaltung (Postiz)</h3>
    <p>
      Ich betreibe für meine eigenen Social-Media-Konten eine selbst gehostete Instanz der Software
      Postiz auf einem privaten Server. Sie ist nicht öffentlich nutzbar. Darüber verbinde ich
      ausschließlich meine eigenen Konten bei YouTube (Google) und Instagram (Meta) per OAuth, um
      Beiträge zu planen und zu veröffentlichen. Dabei werden gespeichert: Zugriffstoken,
      Kanal-/Kontoname, Profilbild sowie die von mir erstellten Beiträge und Medien. Die Daten werden
      nicht an Dritte weitergegeben und nicht für Werbung verwendet. Der Zugriff auf den Server
      erfolgt über Cloudflare, Inc. (USA).
    </p>
    <p>
      Die Nutzung und Weitergabe von Informationen, die über Google-APIs empfangen werden, erfolgt
      gemäß der
      <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
      einschließlich der Anforderungen zur eingeschränkten Nutzung (Limited Use). Der Zugriff kann
      jederzeit unter
      <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>
      bzw. in den Instagram-Einstellungen unter „Apps und Websites“ widerrufen werden; die Daten werden
      dann gelöscht.
    </p>

    <h3>8. Übermittlung in die USA</h3>
    <p>
      Vercel, Supabase und Cloudflare haben ihren Sitz in den USA. Die Übermittlung erfolgt auf
      Grundlage des EU-US Data Privacy Framework bzw. von EU-Standardvertragsklauseln (Art. 45, 46
      DSGVO).
    </p>

    <h3>9. Deine Rechte</h3>
    <p>
      Du hast das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17),
      Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch
      (Art. 21 DSGVO). Wende dich dazu an die oben genannte E-Mail-Adresse. Außerdem kannst du dich bei
      einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO).
    </p>
  </article>

  <!-- ───────────────────────── English ───────────────────────── -->
  <article id="en" lang="en">
    <h2>Privacy Policy</h2>
    <p class="updated">Last updated: {updated.en}</p>

    <h3>1. Controller</h3>
    <p>
      {controller.name}<br />
      {#each controller.address as line}{line}<br />{/each}
      Email: <a href="mailto:{controller.email}">{controller.email}</a>
    </p>

    <h3>2. Hosting and server logs</h3>
    <p>
      This website is hosted by Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA. When you
      visit, Vercel processes technically necessary data such as your IP address, date and time,
      requested page, browser type and referrer in server logs. This is required to deliver and secure
      the website (Art. 6(1)(f) GDPR). Logs are deleted automatically after a short period.
    </p>

    <h3>3. Voting</h3>
    <p>
      When you vote, we store which two entries were compared, which one won, and a SHA-256 hash of
      your IP address. Your IP address itself is not stored. The hash is used to detect abuse such as
      mass automated voting (Art. 6(1)(f) GDPR). The data is kept in a database at Supabase Inc. (USA).
    </p>

    <h3>4. Local browser storage</h3>
    <p>
      The website stores only the number of votes you have cast in your browser's
      <code>localStorage</code>, to unlock the leaderboard. This value never leaves your browser. No
      cookies, analytics, tracking tools or ads are used. You can clear the value at any time in your
      browser settings.
    </p>

    <h3>5. Images</h3>
    <p>
      Entry images are loaded from Supabase Inc. storage, which technically receives your IP address
      (Art. 6(1)(f) GDPR).
    </p>

    <h3>6. External links</h3>
    <p>
      Links to TikTok, YouTube, GitHub, Discord, Ko-fi and the Minecraft Wiki are plain links. Data is
      only sent to those providers if you click them; their privacy policies then apply.
    </p>

    <h3>7. Social media management (Postiz)</h3>
    <p>
      I run a self-hosted instance of the Postiz software on a private server to manage my own social
      media accounts. It is not open to the public. I connect only my own YouTube (Google) and
      Instagram (Meta) accounts via OAuth to schedule and publish posts. The app stores access tokens,
      channel/account name, profile picture, and the posts and media I create. This data is not shared
      with third parties and is not used for advertising. Access to the server goes through
      Cloudflare, Inc. (USA).
    </p>
    <p>
      The use and transfer of information received from Google APIs adheres to the
      <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>,
      including the Limited Use requirements. Access can be revoked at any time at
      <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>
      or in Instagram settings under "Apps and websites"; the data is then deleted.
    </p>

    <h3>8. Transfers to the USA</h3>
    <p>
      Vercel, Supabase and Cloudflare are based in the USA. Transfers rely on the EU-US Data Privacy
      Framework or EU Standard Contractual Clauses (Art. 45, 46 GDPR).
    </p>

    <h3>9. Your rights</h3>
    <p>
      You have the right to access (Art. 15), rectification (Art. 16), erasure (Art. 17), restriction
      of processing (Art. 18), data portability (Art. 20) and to object (Art. 21 GDPR). Contact the
      email address above. You may also lodge a complaint with a data protection supervisory
      authority (Art. 77 GDPR).
    </p>
  </article>
</main>

<style>
  main {
    max-width: 760px;
    margin: 3rem auto;
    padding: 0 1rem;
    line-height: 1.65;
  }

  h1 { font-size: 2rem; margin: 0 0 0.25rem; letter-spacing: -0.02em; }
  h2 { font-size: 1.5rem; margin: 0 0 0.25rem; }
  h3 { font-size: 1.05rem; margin: 1.75rem 0 0.4rem; }
  p { margin: 0 0 0.75rem; color: #333; }

  .langs { color: #888; font-size: 0.9rem; margin-bottom: 2rem; }
  .updated { color: #888; font-size: 0.85rem; }

  article {
    background: #fff;
    border: 1px solid #e6e6e6;
    border-radius: 12px;
    padding: 1.75rem 1.5rem;
    margin-bottom: 2rem;
    scroll-margin-top: 80px;
  }

  a { color: #15803d; }
  code { font-size: 0.9em; background: #f0f0f0; padding: 0.1em 0.35em; border-radius: 4px; }

  @media (max-width: 480px) {
    main { margin: 2rem auto; }
    article { padding: 1.25rem 1rem; }
  }
</style>
