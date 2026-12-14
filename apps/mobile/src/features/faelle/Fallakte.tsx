import { TerminationInput } from "@/features/faelle/TerminationInput";
import { useCallback, useState } from "react";
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { dokumentAdresse, dokumentErstellen, faktBestaetigen } from "@/features/faelle/api";
import { aktenstand } from "@/features/faelle/aktenstand";
import { Belege, Pruefblatt } from "@/features/faelle/Pruefblatt";
import { useFall } from "@/features/faelle/hooks";
import {
  DOKUMENT_TEXT,
  RECHTSGEBIET_TEXT,
  STATUS_TEXT,
  type GeneratedDocument,
} from "@/features/faelle/typen";
import { fallEinordnen } from "@/features/legal/client";
import { datum, dateigroesse } from "@/lib/format";
import {
  AppHeader,
  Body,
  Message,
  Muted,
  PaperScrollScreen,
  PrimaryAction,
  SecondaryAction,
  Anlage,
  Falz,
  Stempel,
  Vermerk,
  Title,
  Waiting,
} from "@/ui";
import { colors, fonts } from "@/theme";

export default function Fallakte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { fall: daten, fehler, laedt, aktualisiert, aktualisieren } = useFall(id);

  const [bearbeiten, setBearbeiten] = useState<boolean | null>(null);
  const [ordnetEin, setOrdnetEin] = useState(false);
  const [meldung, setMeldung] = useState("");
  const [schreibtFakt, setSchreibtFakt] = useState<string | null>(null);
  // Welcher Dokumenttyp gerade erstellt wird — nicht nur *dass* einer läuft.
  // Sonst behaupten beide Knöpfe gleichzeitig, sie seien an der Arbeit.
  const [erstelltDokument, setErstelltDokument] = useState<GeneratedDocument["kind"] | null>(null);

  const einordnen = useCallback(async () => {
    setOrdnetEin(true);
    setMeldung("");
    try {
      await fallEinordnen(id);
      await aktualisieren();
    } catch (ausnahme) {
      setMeldung(
        ausnahme instanceof Error
          ? ausnahme.message
          : "Die Einordnung hat nicht geklappt. Bitte später erneut versuchen.",
      );
      // Auch der Fehlerfall lädt neu: die Edge Function hat den Status
      // inzwischen auf `fehlgeschlagen` gesetzt, und die Akte soll das zeigen
      // statt weiter "Entwurf" zu behaupten.
      await aktualisieren();
    } finally {
      setOrdnetEin(false);
    }
  }, [aktualisieren, id]);

  /**
   * Eine Angabe bestätigen oder die Bestätigung zurücknehmen.
   *
   * Danach wird die Akte neu geladen, und zwar vollständig: die Bestätigung
   * zählt `input_revision` hoch, wodurch eine vorliegende Analyse veraltet.
   * Würde hier nur die eine Zeile umgeschaltet, stünde die Einordnung weiter
   * da, als gälte sie noch.
   */
  const bestaetigen = useCallback(
    async (faktId: string, bestaetigt: boolean) => {
      setSchreibtFakt(faktId);
      setMeldung("");
      try {
        await faktBestaetigen(faktId, bestaetigt);
        await aktualisieren();
      } catch {
        setMeldung("Die Angabe ließ sich nicht ändern. Bitte erneut versuchen.");
      } finally {
        setSchreibtFakt(null);
      }
    },
    [aktualisieren],
  );

  const erstellen = useCallback(
    async (kind: GeneratedDocument["kind"]) => {
      setErstelltDokument(kind);
      setMeldung("");
      try {
        await dokumentErstellen(id, kind);
        await aktualisieren();
      } catch (ausnahme) {
        setMeldung(
          ausnahme instanceof Error
            ? ausnahme.message
            : "Das Dokument lässt sich gerade nicht erstellen.",
        );
      } finally {
        setErstelltDokument(null);
      }
    },
    [aktualisieren, id],
  );

  const oeffnen = useCallback(async (pfad: string) => {
    await Linking.openURL(await dokumentAdresse(pfad));
  }, []);

  if (laedt) return <Waiting />;

  if (!daten) {
    return (
      <PaperScrollScreen>
        <AppHeader titel="Fallakte" />
        <Message>{fehler || "Diese Fallakte ist nicht verfügbar."}</Message>
        <SecondaryAction label="Zur Übersicht" onPress={() => router.replace("/")} />
      </PaperScrollScreen>
    );
  }

  const { fall, dokumente, fakten, analyse, quellen, fristen, schreiben } = daten;

  const { laeuft, unterbrochen, veraltet, neuPruefen, ergebnis, offen, anzahl, bericht } =
    aktenstand(daten);
  const gesperrt = !!fehler || aktualisiert || ordnetEin || !!erstelltDokument || !!schreibtFakt;
  const unlesbar = dokumente.some(
    (d) => d.processing_error || !d.extracted_text?.trim() || !d.extracted_pages?.length,
  );
  const eingabeNoetig = !fall.termination_input || unlesbar;
  const BerichtAktion = offen.length ? SecondaryAction : PrimaryAction;
  const neuerBericht = offen.length ? "Bericht mit offenen Fragen erstellen" : "Bericht erstellen";
  const berichtLabel = bericht
    ? bericht.approved_at
      ? "Bericht ansehen"
      : "Entwurf ansehen"
    : neuerBericht;
  const alt = unterbrochen || veraltet || fall.status === "fehlgeschlagen";
  const status = fehler
    ? "Stand unklar"
    : laeuft
      ? "In Prüfung"
      : unterbrochen
        ? "Unterbrochen"
        : veraltet
          ? "Geändert"
          : offen.length
            ? "Klärung nötig"
            : unlesbar
              ? "PDF prüfen"
              : STATUS_TEXT[fall.status];
  const bearbeitenStart = () => {
    setMeldung("");
    setBearbeiten(true);
  };
  const berichtOeffnen = (d: GeneratedDocument) => router.push(`/schreiben/${d.id}`);

  // Ein eigener Bearbeitungsschritt trennt ungespeicherte Eingaben von den
  // Ergebnissen der letzten Revision. Der Bericht ist erst in der gespeicherten Akte erreichbar.
  if (bearbeiten ?? (fall.status === "entwurf" && !fall.termination_input && !fehler)) {
    return (
      <TerminationInput
        key={id}
        caseId={id}
        input={fall.termination_input}
        documents={dokumente}
        onSaved={aktualisieren}
        schliessen={() => setBearbeiten(false)}
        oeffnen={oeffnen}
        fragen={offen}
      />
    );
  }

  return (
    <PaperScrollScreen
      refreshControl={
        <RefreshControl refreshing={aktualisiert} onRefresh={aktualisieren} tintColor={colors.accent} />
      }
    >
      <AppHeader titel="Fallakte" />
      <View style={styles.kopf}>
        <View style={styles.zeilenkopf}>
          <Stempel text={status} offen={!!fehler || alt || offen.length > 0 || unlesbar} />
          <Muted>{datum(fall.created_at)}</Muted>
        </View>
        <Title>{fall.title}</Title>
        <Muted>
          {fall.legal_area ? (RECHTSGEBIET_TEXT[fall.legal_area] ?? fall.legal_area) + "   ·   " : ""}
          {anzahl} {anzahl === 1 ? "bestätigte Angabe" : "bestätigte Angaben"}
        </Muted>
      </View>

      {fehler ? (
        <Vermerk>
          Aktualisierung fehlgeschlagen. Ziehen Sie die Akte zum erneuten Laden nach unten. Angaben
          können veraltet sein.
        </Vermerk>
      ) : null}
      {unlesbar ? (
        <Vermerk>
          Mindestens ein Dokument wurde noch nicht vollständig gelesen. Öffnen Sie die Angaben, um es
          erneut zu versuchen.
        </Vermerk>
      ) : null}
      {laeuft ? (
        <Vermerk>Die Prüfung läuft im Hintergrund. Sie können die Akte später erneut öffnen.</Vermerk>
      ) : null}
      {veraltet && !laeuft ? (
        <Vermerk>
          Die Angaben haben sich geändert. Für aktuelle Ergebnisse ist eine neue Prüfung nötig.
        </Vermerk>
      ) : null}
      {analyse && !analyse.released && !laeuft ? (
        <Vermerk>
          Die technische Prüfung ist fehlgeschlagen. Aus diesem Ergebnis kann kein Bericht entstehen.
        </Vermerk>
      ) : null}
      <Message>
        {meldung ||
          fall.analysis_error ||
          (unterbrochen ? "Die letzte Prüfung wurde unterbrochen. Bitte starten Sie sie erneut." : "")}
      </Message>
      {ergebnis ? <Pruefblatt ergebnis={ergebnis} fristen={fristen} /> : null}
      {analyse?.released && !analyse.structured_result && !neuPruefen && !laeuft && analyse.answer ? (
        <Body>{analyse.answer}</Body>
      ) : null}

      <View style={styles.aktion}>
        {offen.length || eingabeNoetig ? (
          <PrimaryAction
            label={offen.length ? "Offene Angaben prüfen" : "Angaben prüfen"}
            onPress={bearbeitenStart}
            disabled={gesperrt || laeuft}
          />
        ) : neuPruefen || ordnetEin ? (
          <>
            <PrimaryAction
              label={ordnetEin ? "Wird geprüft …" : alt ? "Erneut prüfen" : "Fall prüfen"}
              onPress={einordnen}
              disabled={gesperrt}
            />
            <Muted>
              Die Prüfung verwendet den pseudonymisierten Sachverhalt und kann einige Minuten dauern.
            </Muted>
          </>
        ) : null}
        {ergebnis && anzahl > 0 && !eingabeNoetig ? (
          <BerichtAktion
            label={erstelltDokument ? "Wird erstellt …" : berichtLabel}
            disabled={gesperrt}
            onPress={() => (bericht ? berichtOeffnen(bericht) : erstellen("bericht"))}
          />
        ) : null}
        {ergebnis && !anzahl ? (
          <Muted>Für einen Bericht bestätigen Sie bitte zuerst mindestens eine Angabe.</Muted>
        ) : null}
      </View>

      {!(eingabeNoetig || offen.length || laeuft) ? (
        <Pressable
          accessibilityRole="button"
          disabled={gesperrt}
          onPress={bearbeitenStart}
          style={({ pressed }) => [styles.bearbeiten, pressed && styles.gedrueckt]}
        >
          <Text style={styles.aktionText}>Angaben und Belege prüfen</Text>
          <Text style={styles.pfeil}>›</Text>
        </Pressable>
      ) : null}
      {ergebnis ? <Belege ergebnis={ergebnis} quellen={quellen} /> : null}
      {fall.description.trim() !== fall.title.trim() ? (
        <Falz titel="Ihre Schilderung">
          <Body>{fall.description}</Body>
        </Falz>
      ) : null}
      <Falz titel={"Dokumente · " + dokumente.length} anfangsOffen={unlesbar}>
        {dokumente.length ? (
          dokumente.map((d) => (
            <Anlage
              key={d.id}
              titel={d.file_name}
              hinweis={[
                dateigroesse(d.byte_size),
                d.processing_error
                  ? "Lesefehler"
                  : !d.processed_at
                    ? "Lesen ausstehend"
                    : "Original öffnen",
              ]
                .filter(Boolean)
                .join(" · ")}
              onPress={() =>
                void oeffnen(d.storage_path).catch(() =>
                  setMeldung("Das Dokument lässt sich gerade nicht öffnen."),
                )
              }
            />
          ))
        ) : (
          <Muted>Keine Dokumente hinterlegt.</Muted>
        )}
      </Falz>

      {fakten.length ? (
        <Falz titel={"Ergänzende Angaben · " + fakten.length}>
          <Muted>Jede Änderung erfordert eine neue Prüfung.</Muted>
          {fakten.map((f) => (
            <Pressable
              key={f.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: f.confirmed, disabled: gesperrt || laeuft }}
              disabled={gesperrt || laeuft}
              onPress={() => bestaetigen(f.id, !f.confirmed)}
              style={styles.eintrag}
            >
              <Body>{f.statement}</Body>
              {f.occurred_on ? <Muted>{datum(f.occurred_on)}</Muted> : null}
              <Text style={styles.link}>{f.confirmed ? "✓ Bestätigt" : "Bestätigen"}</Text>
            </Pressable>
          ))}
        </Falz>
      ) : null}
      {schreiben.length ? (
        <Falz titel={"Berichte und Schreiben · " + schreiben.length}>
          {schreiben.map((d) => {
            const historisch = d.veraltet || d.input_revision !== fall.input_revision || laeuft;
            return (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                onPress={() => berichtOeffnen(d)}
                style={styles.eintrag}
              >
                <Text style={styles.aktionText}>{DOKUMENT_TEXT[d.kind]} ›</Text>
                <Muted>
                  {datum(d.created_at)} ·{" "}
                  {historisch
                    ? "Historische Fassung"
                    : d.approved_at
                      ? "Freigegeben am " + datum(d.approved_at)
                      : "Entwurf"}
                </Muted>
              </Pressable>
            );
          })}
          {bericht && anzahl > 0 && !eingabeNoetig ? (
            <SecondaryAction
              label={erstelltDokument ? "Wird erstellt …" : "Neuen Bericht erstellen"}
              onPress={() => erstellen("bericht")}
              disabled={gesperrt}
            />
          ) : null}
        </Falz>
      ) : null}
      <View style={styles.fuss}>
        <Muted>Ersetzt keine Rechtsberatung.</Muted>
      </View>
    </PaperScrollScreen>
  );
}
const styles = StyleSheet.create({
  kopf: { paddingVertical: 6, gap: 9, marginBottom: 8 },
  zeilenkopf: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
    paddingBottom: 3,
  },
  aktion: { paddingVertical: 14, gap: 10 },
  bearbeiten: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.falz,
  },
  aktionText: { fontFamily: fonts.serif, fontSize: 17, color: colors.accentDark, flexShrink: 1 },
  pfeil: { fontSize: 25, color: colors.accentDark },
  gedrueckt: { opacity: 0.55 },
  eintrag: { gap: 6, paddingVertical: 8, minHeight: 44 },
  link: { fontSize: 14, color: colors.accentDark, textDecorationLine: "underline" },
  fuss: { paddingTop: 22, alignItems: "center" },
});
