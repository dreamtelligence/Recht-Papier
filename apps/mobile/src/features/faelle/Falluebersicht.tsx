import { useCallback, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { useNutzerId } from "@/features/auth/session";
import { useFaelle } from "@/features/faelle/hooks";
import { kurzdatum } from "@/lib/format";
import { STATUS_TEXT, type CaseSummary } from "@/features/faelle/typen";
import {
  Brand,
  Headline,
  Zeichnung,
  KontoKnopf,
  Lineatur,
  MehrKnopf,
  Message,
  Muted,
  PaperScreen,
  PrimaryAction,
  SecondaryAction,
  Waiting,
  ZEILE,
} from "@/ui";
import { colors, fonts } from "@/theme";

// Die Lineatur beginnt nach dem letzten Eintrag, auch wenn lange Titel umbrechen.
export default function Fallübersicht() {
  const router = useRouter();
  const nutzerId = useNutzerId();
  const { faelle, fehler, laedt, aktualisiert, aktualisieren, entfernen } = useFaelle(nutzerId);

  // Zwei Messungen, aus denen die leeren Zeilen entstehen: wie hoch die Liste
  // sein darf und wie hoch sie wirklich ist. Was übrig bleibt, ist die freie
  // Seite. Die Linien rutschen also nicht weg, wenn ein Fall dazukommt — der
  // Fall belegt eine Zeile, und die leeren beginnen eine Zeile später.
  const [flaeche, setFlaeche] = useState(0);
  const [geschrieben, setGeschrieben] = useState(0);
  const frei = flaeche - geschrieben;

  const [meldung, setMeldung] = useState("");

  const bestaetigen = useCallback(
    (fall: CaseSummary) => {
      // Eine Fallakte enthält den Sachverhalt eines Menschen und seine
      // hochgeladenen Dokumente. Zwischen Menüpunkt und Löschung gehört eine
      // Rückfrage — die Handlung ist nicht umkehrbar.
      Alert.alert(
        "Fallakte löschen?",
        `„${fall.title}" wird mit allen Dokumenten dauerhaft gelöscht.`,
        [
          { text: "Abbrechen", style: "cancel" },
          {
            text: "Löschen",
            style: "destructive",
            onPress: async () => {
              try {
                await entfernen(fall.id);
                setMeldung("");
              } catch {
                setMeldung("Die Fallakte konnte nicht gelöscht werden.");
              }
            },
          },
        ],
      );
    },
    [entfernen],
  );

  /**
   * Das Menü einer Zeile.
   *
   * Es steht hier genau ein Eintrag, weil es genau eine Handlung gibt, die
   * heute etwas tut. „Öffnen" wäre der Tap auf die Zeile noch einmal, und
   * Teilen, Drucken oder Bearbeiten hätten keinen Gegenstand: Es gibt noch
   * kein Schreiben, das man teilen könnte. Ein Menü, das Wege anbietet, die
   * ins Leere führen, ist schlechter als eines mit einem Eintrag.
   *
   * Das ist zugleich die Stelle, an der diese Wege entstehen, sobald es sie
   * gibt.
   */
  const menue = useCallback(
    (fall: CaseSummary) => {
      if (Platform.OS === "ios") {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            title: fall.title,
            options: ["Abbrechen", "Fallakte löschen"],
            cancelButtonIndex: 0,
            destructiveButtonIndex: 1,
          },
          (gewaehlt) => {
            if (gewaehlt === 1) bestaetigen(fall);
          },
        );
        return;
      }

      // Android kennt kein Action Sheet im System. Der Dialog ist dort das
      // native Gegenstück, nicht ein Notbehelf.
      Alert.alert(fall.title, undefined, [
        { text: "Abbrechen", style: "cancel" },
        { text: "Fallakte löschen", style: "destructive", onPress: () => bestaetigen(fall) },
      ]);
    },
    [bestaetigen],
  );

  if (laedt) return <Waiting />;

  return (
    <PaperScreen>
      <View style={styles.kopf}>
        <Brand claim="" stift />
        <KontoKnopf onPress={() => router.push("/konto")} />
      </View>

      <View
        style={styles.seite}
        onLayout={(ereignis) => setFlaeche(ereignis.nativeEvent.layout.height)}
      >
        <Lineatur versatz={geschrieben} hoehe={frei} />

        <FlatList
          data={faelle}
          keyExtractor={(fall) => fall.id}
          renderItem={({ item }) => (
            <FallZeile
              fall={item}
              onPress={() => router.push(`/fall/${item.id}`)}
              onMehr={() => menue(item)}
            />
          )}
          ListHeaderComponent={
            <View style={styles.listenKopf}>
              <Headline>Fallakten</Headline>
              {faelle.length ? (
                <Muted>
                  {faelle.length} {faelle.length === 1 ? "Akte" : "Akten"}
                </Muted>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            fehler ? (
              <Message>{fehler}</Message>
            ) : (
              <View style={styles.leer}>
                <Zeichnung motiv="mappe" breite={140} />
                <Text style={styles.leerTitel}>Ihre erste Akte</Text>
                <Text style={styles.leerText}>
                  Schildern Sie den Fall und legen Sie die Kündigung als PDF dazu.
                </Text>
              </View>
            )
          }
          showsVerticalScrollIndicator={false}
          // Die geschriebene Höhe der Seite. Sie ändert sich beim Anlegen, beim
          // Löschen, beim Drehen und bei größerer Systemschrift — die leeren
          // Zeilen rücken dann mit, statt einmal beim Aufbau zu raten.
          onContentSizeChange={(_breite, hoehe) => setGeschrieben(hoehe)}
          refreshControl={
            <RefreshControl
              refreshing={aktualisiert}
              onRefresh={aktualisieren}
              tintColor={colors.accent}
            />
          }
        />
      </View>

      <View style={styles.fuss}>
        <Message>{meldung}</Message>
        <PrimaryAction
          label={faelle.length ? "Weiteren Fall beginnen" : "Fall beginnen"}
          onPress={() => router.push("/fall/neu")}
        />
        {/* Bewusst leise und unter der Primäraktion: Nachschlagen ist der
            kleinere Weg. Wer ein Problem hat, legt einen Fall an; wer nur
            wissen will, wie die Rechtslage ist, fragt hier. */}
        <SecondaryAction label="Recht nachschlagen" onPress={() => router.push("/nachschlagen")} />
      </View>
    </PaperScreen>
  );
}

function FallZeile({
  fall,
  onPress,
  onMehr,
}: {
  fall: CaseSummary;
  onPress: () => void;
  onMehr: () => void;
}) {
  return (
    <View style={styles.zeile}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Fallakte öffnen: ${fall.title}, ${STATUS_TEXT[fall.status]}, ${kurzdatum(fall.created_at)}`}
        onPress={onPress}
        style={({ pressed }) => [styles.titelflaeche, pressed && styles.gedrueckt]}
      >
        <Text style={styles.zeileTitel} numberOfLines={2}>
          {fall.title}
        </Text>
        <View style={styles.meta}>
          <Text style={[styles.status, fall.status === "fehlgeschlagen" && { color: colors.rost }]}>
            {STATUS_TEXT[fall.status]}
          </Text>
          <Text style={styles.datum}>· {kurzdatum(fall.created_at)}</Text>
        </View>
      </Pressable>
      {/* Die Punkte sitzen auf der optischen Mitte des Titels, nicht auf der
          Linie. Bündig mit der Grundlinie gesetzt sähen sie aus wie ein
          Satzzeichen am Ende des Titels. */}
      <View style={styles.menueflaeche}>
        <MehrKnopf onPress={onMehr} label={`Mehr zu: ${fall.title}`} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kopf: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 26,
  },

  // Die Seite, auf der die Fälle stehen. Sie nimmt den ganzen Platz zwischen
  // Kopf und Primäraktion — nur so weiß die Lineatur, wo sie aufhört.
  seite: { flex: 1 },

  // Die Überschrift der Seite, mittig und in der größten Schrift, die dieser
  // Bildschirm kennt.
  listenKopf: { alignItems: "center", gap: 4, marginBottom: 26 },

  leer: { alignItems: "center", paddingVertical: 16, gap: 10 },
  leerTitel: { fontFamily: fonts.serif, fontSize: 23, color: colors.ink },
  leerText: { textAlign: "center", maxWidth: 270, fontSize: 14, lineHeight: 21, color: colors.inkSoft },
  zeile: {
    minHeight: ZEILE * 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.falz,
  },
  titelflaeche: { flex: 1, paddingVertical: 12, gap: 6 },
  menueflaeche: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    minHeight: 44,
    marginRight: -10,
  },
  meta: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  status: { fontFamily: fonts.serifBold, color: colors.accentDark, fontSize: 12, letterSpacing: 0.6 },
  datum: { color: colors.inkSoft, fontSize: 12 },
  zeileTitel: {
    fontFamily: fonts.serif,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
    includeFontPadding: false,
  },
  gedrueckt: { opacity: 0.5 },

  fuss: { paddingTop: 20, gap: 8 },
});
