import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { dokumentFreigeben, loadSchreiben } from "@/features/faelle/api";
import { alsPdfTeilen } from "@/features/faelle/export";
import { DOKUMENT_TEXT, type GeneratedDocument } from "@/features/faelle/typen";
import { KEIN_NETZ, istNetzfehler } from "@/lib/fehler";
import { datum } from "@/lib/format";
import {
  AppHeader,
  Blatt,
  Stempel,
  Message,
  Muted,
  PaperScrollScreen,
  PrimaryAction,
  SecondaryAction,
  Waiting,
} from "@/ui";
import { colors, fonts } from "@/theme";

/**
 * Die Vorschau auf ein erzeugtes Dokument — und die Stelle, an der es
 * freigegeben wird.
 *
 * Der Text steht hier vollständig und unverändert, so wie er in der Datenbank
 * liegt. Das ist der ganze Zweck des Bildschirms: freigeben kann nur, wer
 * gelesen hat, und gelesen werden kann nur, was auch so exportiert wird.
 * Die Typografie unterscheidet Überschriften und Belege. Alle Zeichen und
 * Zeilenumbrüche bleiben im selben auswählbaren Text erhalten.
 *
 * Die Reihenfolge ist bindend: erst lesen, dann freigeben, dann exportieren.
 * Der Exportknopf erscheint nicht vor der Freigabe — und `alsPdfTeilen` prüft
 * das noch einmal selbst, weil eine Datei, die einmal aus der App heraus ist,
 * nicht zurückgeholt werden kann.
 */
export default function SchreibenVorschau() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [dokument, setDokument] = useState<GeneratedDocument | null>(null);
  const [laedt, setLaedt] = useState(true);
  const [arbeitet, setArbeitet] = useState(false);
  const [meldung, setMeldung] = useState("");

  const laden = useCallback(async () => {
    try {
      setDokument(await loadSchreiben(id));
      setMeldung("");
    } catch (ausnahme) {
      setMeldung(istNetzfehler(ausnahme) ? KEIN_NETZ : "Dieses Dokument ist nicht verfügbar.");
    } finally {
      setLaedt(false);
    }
  }, [id]);

  useEffect(() => {
    void laden();
  }, [laden]);

  const freigeben = useCallback(async () => {
    setArbeitet(true);
    setMeldung("");
    try {
      await dokumentFreigeben(id);
      await laden();
    } catch (ausnahme) {
      setMeldung(ausnahme instanceof Error ? ausnahme.message : "Die Freigabe hat nicht geklappt.");
    } finally {
      setArbeitet(false);
    }
  }, [id, laden]);

  const exportieren = useCallback(async () => {
    if (!dokument) return;
    setArbeitet(true);
    setMeldung("");
    try {
      await alsPdfTeilen(dokument);
    } catch (ausnahme) {
      setMeldung(ausnahme instanceof Error ? ausnahme.message : "Der Export hat nicht geklappt.");
    } finally {
      setArbeitet(false);
    }
  }, [dokument]);

  if (laedt) return <Waiting />;

  if (!dokument) {
    return (
      <PaperScrollScreen>
        <AppHeader titel="Dokument" />
        <Message>{meldung || "Dieses Dokument ist nicht verfügbar."}</Message>
        <SecondaryAction label="Zurück" onPress={() => router.back()} />
      </PaperScrollScreen>
    );
  }

  return (
    <PaperScrollScreen>
      <AppHeader titel={dokument.kind === "bericht" ? "Bericht" : DOKUMENT_TEXT[dokument.kind]} />
      <View style={styles.kopf}>
        <Stempel
          text={dokument.veraltet ? "Historisch" : dokument.approved_at ? "Freigegeben" : "Entwurf"}
          offen={dokument.veraltet}
        />
        <Muted>{datum(dokument.created_at)}</Muted>
      </View>
      <View style={styles.info}>
        <Muted>
          {dokument.veraltet
            ? "Frühere Fassung. Bitte prüfen Sie die aktuelle Akte."
            : dokument.approved_at
              ? "Von Ihnen freigegeben am " + datum(dokument.approved_at)
              : "Lesen Sie den Entwurf vollständig. Am Ende können Sie den Text für den PDF-Export freigeben."}
        </Muted>
      </View>
      <Blatt>
        <Berichtstext text={dokument.body} />
      </Blatt>
      <View style={styles.aktion}>
        {dokument.veraltet ? (
          <Muted>
            Die Akte hat sich geändert oder eine neue Prüfung läuft. Diese Fassung bleibt lesbar.
            Erstellen und prüfen Sie einen aktuellen Bericht vor der Weitergabe.
          </Muted>
        ) : dokument.approved_at ? (
          <>
            <PrimaryAction
              label={arbeitet ? "Wird vorbereitet …" : "Als PDF weitergeben"}
              onPress={exportieren}
              disabled={arbeitet}
            />
            <Muted>Die Datei enthält genau diesen Text. Ersetzt keine Rechtsberatung.</Muted>
          </>
        ) : (
          <>
            <PrimaryAction
              label={arbeitet ? "Wird freigegeben …" : "Text freigeben"}
              onPress={freigeben}
              disabled={arbeitet}
            />
            <Muted>
              Mit der Freigabe bestätigen Sie den Text in dieser Fassung. Erst danach lässt er sich als
              PDF weitergeben.
            </Muted>
          </>
        )}
      </View>

      <Message>{meldung}</Message>

      <View style={styles.fuss}>
        <SecondaryAction label="Zurück zur Fallakte" onPress={() => router.back()} />
      </View>
    </PaperScrollScreen>
  );
}

// Nur vollständige Abschnittszeilen hervorheben. Das Dokument wird nicht neu erzeugt.
const abschnitte = new Set([
  "Bestätigte Tatsachen und Belegstellen",
  "Chronologie",
  "Berechnungen und Voraussetzungen",
  "Rechtliche Prüfpunkte",
  "Fehlende Unterlagen und Fragen für das anwaltliche Gespräch",
  "Verwendete Quellen",
  "Technische Prüfungen",
]);

export function Berichtstext({ text }: { text: string }) {
  return (
    <Text selectable style={styles.text}>
      {text.split(/(\n)/).map((zeile, i) => {
        const stil =
          i === 0
            ? styles.titel
            : abschnitte.has(zeile)
              ? styles.abschnitt
              : /^(Beleg:|Quellen:|Ergebnisformat:|https?:\/\/)/.test(zeile)
                ? styles.beleg
                : null;
        return stil ? (
          <Text key={i} style={stil}>
            {zeile}
          </Text>
        ) : (
          zeile
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  kopf: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
    paddingTop: 4,
  },
  info: { paddingTop: 14, paddingBottom: 9 },
  titel: { fontFamily: fonts.serifBold, fontSize: 23, lineHeight: 30, color: colors.ink },
  abschnitt: { fontFamily: fonts.serifBold, fontSize: 19, lineHeight: 26, color: colors.accentDark },
  beleg: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: colors.inkSoft },
  text: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 24, color: colors.ink },
  aktion: { paddingTop: 24, gap: 10 },
  fuss: { paddingTop: 20 },
});
