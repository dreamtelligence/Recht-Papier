import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";

import { useNutzerId } from "@/features/auth/session";
import { createCase, MAX_DOKUMENT_BYTES } from "@/features/faelle/api";
import {
  Message,
  Muted,
  PaperScrollScreen,
  PrimaryAction,
  TextArea,
  Anlage,
  AppHeader,
  Blattkopf,
} from "@/ui";

const ERLAUBTE_TYPEN = ["application/pdf"];

/**
 * Der erste Schritt einer Fallakte: Schilderung und Anschreiben zusammen.
 *
 * Der Upload steht bewusst direkt neben dem Textfeld und nicht in einem
 * späteren Schritt: er macht sichtbar, welche Unterlage gebraucht wird, statt
 * den irreführenden Eindruck zu erzeugen, Dokumente ließen sich "auch später"
 * ergänzen. "Fall anlegen" wird erst mit beidem aktiv (Entscheidung
 * `b6d7fd95`).
 */
export default function NeuerFall() {
  const router = useRouter();
  const nutzerId = useNutzerId();

  const [schilderung, setSchilderung] = useState("");
  const [anlage, setAnlage] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const [meldung, setMeldung] = useState("");

  const kannAnlegen = schilderung.trim().length >= 8 && anlage !== null && !beschaeftigt;

  const dokumentWaehlen = useCallback(async () => {
    let ergebnis: DocumentPicker.DocumentPickerResult;
    try {
      ergebnis = await DocumentPicker.getDocumentAsync({
        type: ERLAUBTE_TYPEN,
        copyToCacheDirectory: true,
      });
    } catch {
      // Der Picker wirft, wenn eine iCloud-Datei nicht verfügbar ist oder der
      // Anbieter abbricht. Ohne diesen Zweig war das eine unbehandelte
      // Rejection: der Nutzer tippt, nichts passiert, nichts erklärt es.
      setMeldung("Die Datei ließ sich nicht öffnen. Bitte erneut versuchen.");
      return;
    }
    if (ergebnis.canceled) return;

    const datei = ergebnis.assets[0];
    if (!datei) return;
    if (datei.size && datei.size > MAX_DOKUMENT_BYTES) {
      setMeldung("Das Dokument darf höchstens 20 MB groß sein.");
      return;
    }
    setMeldung("");
    setAnlage(datei);
  }, []);

  const anlegen = useCallback(async () => {
    if (!kannAnlegen || !anlage) return;
    setBeschaeftigt(true);
    setMeldung("");
    try {
      const angelegt = await createCase(nutzerId, schilderung, anlage);
      // Erst das Modal schließen, dann die Akte öffnen. Ein `replace` würde die
      // Akte in der Modal-Präsentation stehen lassen — sie gehört aber in den
      // normalen Stapel, mit Zurück zur Übersicht.
      router.back();
      router.push(`/fall/${angelegt.id}`);
    } catch {
      setMeldung(
        "Der Fall konnte nicht vollständig gespeichert werden. Bitte vor einem neuen Versuch die Fallübersicht auf eine erhaltene Akte prüfen.",
      );
    } finally {
      setBeschaeftigt(false);
    }
  }, [anlage, kannAnlegen, nutzerId, router, schilderung]);

  return (
    <PaperScrollScreen>
      <AppHeader titel="Neue Fallakte" schliessen />
      <Blattkopf
        motiv="mappe"
        titel="Worum geht es?"
        hinweis="Diese Demo ist für fiktive Fälle einer ordentlichen Kündigung durch den Arbeitgeber gedacht."
      />
      <View style={styles.formular}>
        <TextArea
          label="Was ist passiert?"
          value={schilderung}
          onChangeText={setSchilderung}
          placeholder="Ich habe gestern eine Kündigung erhalten …"
          editable={!beschaeftigt}
          hinweis={schilderung.trim().length < 8 ? "Bitte mindestens 8 Zeichen eingeben." : undefined}
        />

        <View style={{ gap: 9 }}>
          <Anlage
            titel={anlage?.name ?? "Kündigung hinzufügen"}
            hinweis={anlage ? "Andere Datei wählen" : "PDF auswählen"}
            neu={!anlage}
            disabled={beschaeftigt}
            onPress={dokumentWaehlen}
          />
          <Muted>
            PDF mit markierbarem Text, bis 20 MB. Fotos und Scans lassen sich hier nicht auswerten.
          </Muted>
        </View>

        <PrimaryAction
          label={beschaeftigt ? "Wird gespeichert …" : "Fall anlegen"}
          onPress={anlegen}
          disabled={!kannAnlegen}
        />

        <Message>{meldung}</Message>
      </View>
    </PaperScrollScreen>
  );
}

const styles = StyleSheet.create({
  formular: { gap: 21 },
});
