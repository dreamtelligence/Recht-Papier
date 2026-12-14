import { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { useRouter } from "expo-router";
import { rechtNachschlagen, type RechtAntwort } from "@/features/legal/client";
import {
  AppHeader,
  Blattkopf,
  SecondaryAction,
  Body,
  Label,
  Message,
  Muted,
  PaperScrollScreen,
  PrimaryAction,
  Section,
  TextArea,
} from "@/ui";
import { colors, fonts, radius } from "@/theme";

/**
 * Recht nachschlagen — Gesetze und Urteile fragen, ohne einen Fall anzulegen.
 *
 * Das ist ausdrücklich **keine** Fallberatung. Hier wird allgemeines Recht
 * beantwortet, so wie ein Kommentar es beantwortet: mit Fundstelle und
 * Rechtsstand. Wer seinen eigenen Sachverhalt schildern will, legt einen Fall
 * an — dort wird der Text pseudonymisiert und in die Akte geschrieben.
 *
 * Die Trennung ist keine Formalie. Eine individuelle rechtliche Einschätzung
 * ist reguliert, eine belegte Auskunft über die Rechtslage ist es nicht. Der
 * Bildschirm sagt das auch, statt es nur zu meinen.
 */
export default function Nachschlagen() {
  const router = useRouter();
  const [frage, setFrage] = useState("");
  const [antwort, setAntwort] = useState<RechtAntwort | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");

  const kannFragen = frage.trim().length >= 5 && !laeuft;

  const fragen = useCallback(async () => {
    if (!kannFragen) return;
    setLaeuft(true);
    setFehler("");
    setAntwort(null);
    try {
      setAntwort(await rechtNachschlagen(frage));
    } catch {
      setFehler("Das Nachschlagen hat nicht geklappt. Bitte später erneut versuchen.");
    } finally {
      setLaeuft(false);
    }
  }, [frage, kannFragen]);

  return (
    <PaperScrollScreen>
      <AppHeader titel="Nachschlagen" />
      <Blattkopf
        motiv="buecher"
        titel="Recht nachschlagen"
        hinweis="Hier können Sie eine allgemeine Rechtsfrage stellen. Lassen Sie persönliche Daten bitte weg."
      />

      <TextArea
        label="Ihre Rechtsfrage"
        value={frage}
        onChangeText={setFrage}
        placeholder="Zum Beispiel: Wie lang ist die Kündigungsfrist nach zehn Jahren im Betrieb?"
        hinweis={
          frage.length > 0 && frage.trim().length < 5
            ? "Geben Sie mindestens fünf Zeichen ein."
            : undefined
        }
      />

      <View style={styles.aktion}>
        <PrimaryAction
          label={laeuft ? "Wird geprüft …" : "Nachschlagen"}
          onPress={fragen}
          disabled={!kannFragen}
        />
      </View>

      <Message>{fehler}</Message>
      {!laeuft && !antwort ? (
        <View style={styles.eigenerFall}>
          <Muted>Es geht um Ihr eigenes Schreiben?</Muted>
          <SecondaryAction label="Fallakte anlegen" onPress={() => router.push("/fall/neu")} />
        </View>
      ) : null}

      {laeuft ? (
        <View style={styles.warten}>
          <ActivityIndicator color={colors.accent} />
          <Muted>Beim ersten Mal dauert es länger — die Rechtsdatenbank fährt erst hoch.</Muted>
        </View>
      ) : null}

      {antwort ? <Ergebnis antwort={antwort} /> : null}
    </PaperScrollScreen>
  );
}

function Ergebnis({ antwort }: { antwort: RechtAntwort }) {
  // Die Invariante aus `architecture:recht-und-papier-core`: rechtliche
  // Aussagen nur aus dem geprüften Quellenbestand. Beanstandet der Audit die
  // Antwort, wird das gezeigt statt verschwiegen — eine unbelegte Aussage
  // darf nicht aussehen wie eine belegte.
  const beanstandet = !antwort.released;

  return (
    <>
      {beanstandet ? (
        <View style={styles.warnung}>
          <Text style={styles.warnungText}>
            Die Antwort hat die technische Quellenprüfung nicht bestanden und wird deshalb nicht
            angezeigt. Bitte später erneut versuchen.
          </Text>
        </View>
      ) : null}

      {antwort.released ? (
        <Section titel="Antwort">
          <Body>{antwort.answer}</Body>
        </Section>
      ) : null}

      <Section
        titel={`Rechtsgrundlagen${antwort.citations.length ? ` · ${antwort.citations.length}` : ""}`}
        leer="Keine Fundstellen — dann trägt die Antwort auch nichts."
      >
        {antwort.citations.length ? (
          <View style={styles.liste}>
            {antwort.citations.map((beleg) => (
              <Pressable
                key={beleg.id}
                accessibilityRole={beleg.url ? "link" : "text"}
                disabled={!beleg.url}
                onPress={() => beleg.url && Linking.openURL(beleg.url)}
                style={({ pressed }) => [styles.beleg, pressed && styles.gedrueckt]}
              >
                <Text style={styles.belegKopf}>
                  {beleg.id} {beleg.paragraph} {beleg.gesetz}
                </Text>
                {beleg.titel ? <Text style={styles.belegTitel}>{beleg.titel}</Text> : null}
                {beleg.stand ? <Text style={styles.belegStand}>Rechtsstand {beleg.stand}</Text> : null}
              </Pressable>
            ))}
          </View>
        ) : undefined}
      </Section>

      {/* Wer antwortet, gehört sichtbar gemacht — Apple verlangt die
          Offenlegung des KI-Einsatzes, und der Nutzer soll wissen, dass er
          keine Kanzlei gelesen hat. */}
      <View style={styles.fuss}>
        <Label>Erzeugt</Label>
        <Muted>
          {antwort.model ? `Modell ${antwort.model}` : "Modell unbekannt"}
          {antwort.rechtsgebiet ? ` · erkanntes Rechtsgebiet ${antwort.rechtsgebiet}` : ""}
        </Muted>
        <Muted>
          Technische Quellenprüfung, keine anwaltliche Freigabe. Ersetzt keine Rechtsberatung.
        </Muted>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  eigenerFall: {
    marginTop: 32,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.falz,
    alignItems: "center",
  },
  aktion: { marginTop: 16 },
  warten: { marginTop: 22, alignItems: "center", gap: 12 },

  warnung: {
    marginTop: 20,
    padding: 13,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: "rgba(120, 74, 46, 0.35)",
    backgroundColor: "rgba(238, 226, 208, 0.7)",
  },
  warnungText: { fontSize: 13, lineHeight: 19, color: "#6b4a2c" },

  liste: { gap: 14 },
  beleg: { gap: 3 },
  belegKopf: {
    fontFamily: fonts.serif,
    fontSize: 14,
    color: colors.ink,
    includeFontPadding: false,
  },
  belegTitel: { fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  belegStand: { fontSize: 11, color: colors.inkSoft },
  gedrueckt: { opacity: 0.55 },

  fuss: { paddingTop: 22, gap: 6 },
});
