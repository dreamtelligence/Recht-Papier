import { useEffect, useRef, useState } from "react";

const repo = "https://github.com/dreamtelligence/Recht-Papier";
const preview = "/portfolio/vorschau/";
const screens = [
  {
    file: "anmeldung.jpg",
    title: "Ankommen",
    label: "Der Einstieg in die App",
    text: "Ein Code per E-Mail öffnet den Zugang zu den eigenen Fallakten. Für die Demo auf dieser Seite ist keine Anmeldung nötig.",
    alt: "Illustration eines versiegelten Briefs über dem E-Mail-Feld",
  },
  {
    file: "aufnahme.jpg",
    title: "Fall aufnehmen",
    label: "Das Anliegen in eigenen Worten",
    text: "Stimmt der Termin in der Kündigung? Diese Frage und das Schreiben als PDF genügen, um die Beispielakte anzulegen.",
    alt: "Formular mit einer Frage zum Kündigungstermin und angehängter PDF-Datei",
  },
  {
    file: "fallakte.jpg",
    title: "Dokumente ordnen",
    label: "Unterlagen und Bearbeitungsstand",
    text: "Die Schilderung und das Original liegen in einer Akte. Sie trägt den Stempel „Entwurf“, bis die Prüfung beginnt.",
    alt: "Fallakte im Entwurf mit aufgeklappter Schilderung und PDF der Kündigung",
  },
  {
    file: "belege.jpg",
    title: "Angaben bestätigen",
    label: "Angaben am Original prüfen",
    text: "Zu jeder Angabe stehen die Seite und das Zitat aus dem Schreiben. Im Beispiel sind alle elf Angaben mit dem Original abgeglichen und bestätigt.",
    alt: "Prüfliste mit Originalzitaten und elf bestätigten Angaben",
  },
  {
    file: "rechenweg.jpg",
    title: "Einordnung verstehen",
    label: "Rechenwege und offene Fragen",
    text: "Ein Tipp auf „Wie berechnet?“ zeigt, von welchem Datum die App ausgeht, welche Voraussetzungen bestätigt wurden und welche Quellen sie verwendet.",
    alt: "Aufgeklappter Rechenweg mit Ausgangsdatum und Quellen",
  },
  {
    file: "bericht.jpg",
    title: "Bericht mitnehmen",
    label: "Vorschau und PDF-Export",
    text: "Der Entwurf fasst die Belege, Termine und offenen Fragen für das Gespräch zusammen. Wer den Text geprüft und bestätigt hat, kann ihn als PDF exportieren.",
    alt: "Erste Seite des Berichtsentwurfs mit Angaben und Belegstellen",
  },
];

const extraScreens = [
  {
    file: "rueckfrage.jpg",
    title: "Ein Datum fehlt",
    text: "Die App fragt nach dem Tag, an dem das Schreiben ankam. Die Frist bleibt offen.",
  },
  {
    file: "widerspruch.jpg",
    title: "Zwei Belege widersprechen sich",
    text: "Die Akte markiert den Widerspruch und fordert zum Abgleich mit den Originalen auf.",
  },
  {
    file: "geaendert.jpg",
    title: "Eine Angabe ändert sich",
    text: "Nach dem Speichern verschwinden die alten Termine. Die Akte bietet eine neue Prüfung an.",
  },
];

export default function ProductStory() {
  const [screenIndex, setScreenIndex] = useState(0);
  const balloonRef = useRef<HTMLDivElement>(null);
  const screen = screens[screenIndex];

  useEffect(() => {
    // Die Abschnitte stehen erst nach dem ersten Rendern als Sprungziele bereit.
    const ziel = window.location.hash.slice(1);
    if (ziel) document.getElementById(ziel)?.scrollIntoView();
  }, []);

  useEffect(() => {
    const balloon = balloonRef.current;
    if (!balloon) return;

    const updateProgress = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      const progress = range > 0
        ? Math.min(1, Math.max(0, window.scrollY / range))
        : 1;
      balloon.style.setProperty("--balloon-hidden", `${(1 - progress) * 100}%`);
    };
    const observer = new ResizeObserver(updateProgress);
    observer.observe(document.body);
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return (
    <>
      <section className="product-hero" aria-labelledby="headline">
        <div className="hero-copy">
          <p className="eyebrow">UI·UX / FRONTEND / FULL STACK</p>
          <h1 id="headline">
            Recht verstehen.<br />
            <em>Besser reagieren.</em>
          </h1>
          <p className="hero-description">
            Recht &amp; Papier bündelt Schreiben, Belege und offene Fragen in
            einer mobilen Fallakte. Daraus entsteht ein Bericht für das erste
            Gespräch mit einer Anwältin oder einem Anwalt.
          </p>
          <div className="hero-actions">
            <a className="button" href="#ios-app">
              App ansehen <span aria-hidden="true">↗</span>
            </a>
            <a href="#technische-demo">Demo ausprobieren →</a>
          </div>
          <p className="project-note">
            <span
              className="status-dot"
              aria-hidden="true"
            />Prototyp in Entwicklung · Keine Rechtsberatung
          </p>
        </div>
        <div className="hero-visual">
          <div className="balloon-mark" ref={balloonRef} aria-hidden="true">
            <img
              className="balloon-outline"
              src="/portfolio/balloon.png"
              alt=""
              loading="lazy"
              width="260"
              height="360"
            />
            <img
              className="balloon-progress"
              src="/portfolio/balloon.png"
              alt=""
              loading="lazy"
              width="260"
              height="360"
            />
          </div>
          <figure className="hero-capture">
            <a
              href="/portfolio/native/00-startseite.png"
              target="_blank"
              rel="noreferrer"
              aria-label="Startbildschirm in voller Größe öffnen"
            >
              <img
                src="/portfolio/native/00-startseite.png"
                alt="Startansicht mit Papiertextur, Ballonillustration und Fall-beginnen-Aktion"
                width="863"
                height="1822"
                fetchPriority="high"
              />
            </a>
            <figcaption>RECHT &amp; PAPIER / STARTANSICHT</figcaption>
          </figure>
          <span className="capture-label">01 — Der erste Eindruck.</span>
        </div>
      </section>
      <dl className="project-facts">
        <div>
          <dt>Mein Beitrag</dt>
          <dd>Produktkonzept · UI/UX · Mobile · Backend</dd>
        </div>
        <div>
          <dt>Technologien</dt>
          <dd>Expo · React Native · TypeScript · Supabase · Python</dd>
        </div>
        <div>
          <dt>Öffentliche Demo</dt>
          <dd>Drei fiktive Fälle · ohne Anmeldung</dd>
        </div>
      </dl>

      <section
        id="produkt"
        className="story-section product-overview"
        aria-labelledby="product-heading"
      >
        <div className="section-intro">
          <p className="eyebrow">01 / ENTWICKLUNGSSTAND · DEZEMBER 2026</p>
          <h2 id="product-heading">Was die App schon kann.</h2>
          <p>
            Wann kam die Kündigung an? Fehlt diese Angabe oder nennen zwei
            Belege verschiedene Tage, fragt die App nach und lässt die Frist offen.
          </p>
        </div>
        <div className="project-status">
          <article className="status-column implemented">
            <p className="status-label">Umgesetzt</p>
            <h3>Vom PDF zum Bericht</h3>
            <p>
              Nutzer können eine private Akte anlegen, Angaben am Original
              prüfen und den bestätigten Bericht als PDF exportieren.
            </p>
          </article>
          <article className="status-column">
            <p className="status-label">Technisch getestet</p>
            <h3>Ein erster Falltyp</h3>
            <p>
              Der Fristvergleich unterstützt bisher die ordentliche Kündigung
              durch den Arbeitgeber aus Sicht der Beschäftigten. Die App
              benötigt PDFs mit markierbarem Text.
            </p>
          </article>
          <article className="status-column">
            <p className="status-label">Noch offen</p>
            <h3>Vor dem Start</h3>
            <p>
              Die App ist noch nicht öffentlich verfügbar. Die juristische
              Prüfung, Tests auf echten Geräten und die Freigabe für den
              App Store stehen aus.
            </p>
          </article>
        </div>
      </section>

      <section
        id="ios-app"
        className="story-section native-story"
        aria-labelledby="native-heading"
      >
        <div className="section-top">
          <div>
            <p className="eyebrow">02 / DIE ANWENDUNG</p>
            <h2 id="native-heading">
              Ein Fall in sechs Schritten.
            </h2>
          </div>
          <p className="section-caption">
            Die Browser-Vorschau zeigt an einem fiktiven Fall, wie die App
            durch die einzelnen Schritte führt.
          </p>
        </div>
        <div className="native-walkthrough">
          <div
            className="native-steps"
            role="group"
            aria-label="Schritt in der App-Vorschau auswählen"
          >
            {screens.map((item, index) => (
              <button
                key={item.file}
                type="button"
                aria-pressed={index === screenIndex}
                aria-controls="native-preview"
                onClick={() => setScreenIndex(index)}
              >
                <span className="step-index">0{index + 1}</span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.label}</small>
                </span>
                <span aria-hidden="true">
                  {index === screenIndex ? "↗" : "+"}
                </span>
              </button>
            ))}
            <div
              className="native-description"
              id="native-description"
              aria-live="polite"
            >
              <p>{screen.text}</p>
              {screen.file === "bericht.jpg" && (
                <a href="/portfolio/dev-01-report.pdf" target="_blank" rel="noreferrer">
                  Beispielbericht als PDF öffnen ↗
                </a>
              )}
            </div>
          </div>
          <figure
            className="native-preview"
            id="native-preview"
            aria-describedby="native-description"
          >
            <a
              href={preview + screen.file}
              target="_blank"
              rel="noreferrer"
              aria-label={`${screen.title}: Vorschau vergrößern`}
            >
              <img
                key={screen.file}
                src={preview + screen.file}
                alt={`${screen.title} – ${screen.alt}`}
                width="780"
                height="1560"
                loading="lazy"
              />
            </a>
            <figcaption>
              <span>0{screenIndex + 1} / 0{screens.length} · {screen.title}</span>
              <a
                href={preview + screen.file}
                target="_blank"
                rel="noreferrer"
              >
                Bild vergrößern ↗
              </a>
            </figcaption>
          </figure>
        </div>
        <details className="more-captures">
          <summary>Was passiert bei fehlenden, widersprüchlichen oder geänderten Angaben?</summary>
          <div className="extra-captures">
            {extraScreens.map((item) => (
              <figure key={item.file}>
                <a
                  href={preview + item.file}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={preview + item.file}
                    alt={item.title}
                    width="780"
                    height="1560"
                    loading="lazy"
                  />
                </a>
                <figcaption>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </details>
        <p className="capture-note">
          App-Vorschau vom 14. Dezember 2026 ·{" "}
          <a href={`${repo}/tree/main/docs/portfolio/native`}>
            Frühere Aufnahmen aus dem iOS-Simulator mit PDF-Export ↗
          </a>
        </p>
      </section>

      <section
        id="gestaltung"
        className="story-section design-story"
        aria-labelledby="design-heading"
      >
        <div className="section-intro">
          <p className="eyebrow">03 / UI·UX & FRONTEND</p>
          <h2 id="design-heading">
            Wie eine Akte auf Papier.
          </h2>
          <p>
            Feine Linien trennen die Einträge. Kleine Tuschezeichnungen
            kennzeichnen die Ansichten. Ein Stempel zeigt, ob die Akte
            ausgewertet ist oder noch Fragen offen sind.
          </p>
          <div
            className="design-palette"
            aria-label="Bestehende App-Farbpalette"
          >
            <span>
              <i className="paper-swatch" />Papier
            </span>
            <span>
              <i className="ink-swatch" />Tinte
            </span>
            <span>
              <i className="accent-swatch" />Blaugrau
            </span>
          </div>
          <p className="type-specimen">
            Aa{" "}
            <span>
              Source Serif 4<br />lokal eingebunden
            </span>
          </p>
        </div>
        <div className="design-decisions">
          <article>
            <span>01</span>
            <div>
              <h3>Das Original bleibt griffbereit</h3>
              <p>
                Neben jeder Angabe stehen Seite und Zitat. So lässt sich
                ein Datum direkt beim Abhaken mit dem Schreiben vergleichen.
              </p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h3>Speichern bleibt in Reichweite</h3>
              <p>
                Beim Scrollen bleibt unten sichtbar, wie viele Angaben
                bestätigt sind und ob noch Änderungen gespeichert werden müssen.
              </p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h3>Erst der Termin, dann die Details</h3>
              <p>
                Die Akte zeigt zuerst die Termine oder die wichtigste Rückfrage.
                Rechenwege und Quellen lassen sich einzeln aufklappen.
              </p>
            </div>
          </article>
        </div>
      </section>

      <section
        id="architektur"
        className="story-section engineering-story"
        aria-labelledby="engineering-heading"
      >
        <div className="section-top">
          <div>
            <p className="eyebrow">04 / ENTWICKLUNGSARBEIT</p>
            <h2 id="engineering-heading">
              Die Technik hinter der App.
            </h2>
          </div>
          <a className="source-link" href={repo}>
            Öffentlichen Quellcode ansehen ↗
          </a>
        </div>
        <div className="contribution-grid">
          <article>
            <span>Frontend & Mobile</span>
            <h3>Oberfläche und Navigation</h3>
            <p>
              Gemeinsame React-Native-Komponenten halten die Formulare
              einheitlich. Die App warnt vor ungespeicherten Änderungen und
              lädt den Stand laufender Analysen nach.
            </p>
            <a href={`${repo}/tree/main/apps/mobile/src`}>
              UI und Client-Code ↗
            </a>
          </article>
          <article>
            <span>Backend & Datenmodell</span>
            <h3>Private Fallakten speichern</h3>
            <p>
              Supabase trennt die Akten nach Konto. Der Server vergleicht
              vor dem PDF-Export die Version des Berichts mit dem aktuellen
              Stand der Akte.
            </p>
            <a href={`${repo}/tree/main/supabase`}>
              Datenmodell und Edge Functions ↗
            </a>
          </article>
          <article>
            <span>Berechnung & Qualität</span>
            <h3>Fristen nachvollziehbar berechnen</h3>
            <p>
              Die Python-Engine liefert versionierte Quellen. Feste Regeln
              berechnen Termine aus bestätigten Angaben. Ein gemeinsames
              JSON-Schema legt das Ergebnisformat fest.
            </p>
            <a href={`${repo}/tree/main/packages/shared`}>
              Vertrag und Berechnungsregeln ↗
            </a>
          </article>
        </div>
        <div className="architecture-path">
          <div>
            <span>01 / CLIENT</span>
            <strong>Native App</strong>
            <p>Aufnahme · Dokumente · Bestätigung</p>
          </div>
          <span className="path-arrow" aria-hidden="true">→</span>
          <div>
            <span>02 / PRIVATE FALLAKTE</span>
            <strong>Supabase</strong>
            <p>Auth · Storage · Revision · Auftrag</p>
          </div>
          <span className="path-arrow" aria-hidden="true">→</span>
          <div>
            <span>03 / QUELLEN & PRÜFUNG</span>
            <strong>Python / Modal + Edge</strong>
            <p>Normbestand · Belege · Code-Regeln</p>
          </div>
          <span className="path-arrow" aria-hidden="true">→</span>
          <div>
            <span>04 / ERGEBNIS</span>
            <strong>Bericht & PDF</strong>
            <p>Tatsachen · Rechenweg · offene Fragen</p>
          </div>
        </div>
        <a
          className="architecture-document"
          href="/portfolio/architecture.html"
        >
          Architektur und Tests im Detail →
        </a>
      </section>
    </>
  );
}
