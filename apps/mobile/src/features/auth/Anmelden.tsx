import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import { useSession } from "@/features/auth/session";
import { useAnmeldung } from "@/features/auth/useAnmeldung";
import {
  CodeField,
  Field,
  Message,
  Muted,
  PaperScrollScreen,
  PrimaryAction,
  SecondaryAction,
  Title,
  AppHeader,
  Blattkopf,
  Rule,
} from "@/ui";

/**
 * Die Anmeldung — die Tür zwischen Startbildschirm und App.
 *
 * Sie ist ein eigener Bildschirm und kein Bottom Sheet auf der Startseite.
 * Der Unterschied ist nicht optisch: ein Sheet gehört dem Bildschirm darunter,
 * und solange die Anmeldung dem Startbildschirm gehörte, musste dieser wissen,
 * ob jemand angemeldet ist, was er dann anzeigt und wohin er springt. Genau
 * daraus wurde die Startseite mit Fallakte darauf.
 *
 * Nach dem Erfolg passiert hier bewusst kein `router.replace`: der
 * `SessionProvider` meldet die neue Sitzung, der Guard in `app/_layout.tsx`
 * nimmt diesen Bildschirm aus dem Navigator und die App erscheint. Eine
 * Navigation von Hand wäre eine zweite Wahrheit neben dem Guard.
 */
export default function Anmelden() {
  const router = useRouter();
  const { konfiguriert } = useSession();
  const a = useAnmeldung();

  return (
    <PaperScrollScreen>
      <AppHeader titel="Recht & Papier" schliessen />

      {!konfiguriert ? (
        <>
          <Title>Verbindung fehlt</Title>
          <Muted>
            Hinterlegen Sie die beiden EXPO_PUBLIC_SUPABASE-Werte in apps/mobile/.env.local.
          </Muted>
        </>
      ) : (
        <>
          <Blattkopf
            motiv="brief"
            titel={a.schritt === "code" ? "Code eingeben" : "Sicher anmelden"}
            hinweis={
              a.schritt === "email"
                ? "Sie erhalten per E-Mail einen sechsstelligen Anmeldecode."
                : a.schritt === "passwort"
                  ? "Geben Sie Ihre E-Mail-Adresse und Ihr Passwort ein."
                  : "Der Code steht in Ihrer E-Mail."
            }
          />

          <View style={styles.formular}>
            <Field
              label="E-Mail"
              value={a.email}
              onChangeText={a.setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="name@beispiel.de"
              editable={a.schritt !== "code"}
            />

            {a.schritt === "code" ? (
              <>
                <CodeField value={a.code} onChangeText={a.setCode} />
                <PrimaryAction
                  label={a.beschaeftigt ? "Bitte warten …" : "Anmelden"}
                  onPress={a.bestaetigen}
                  disabled={!a.kannCodeBestaetigen}
                />
                {a.sperrfrist > 0 ? (
                  <View style={{ alignItems: "center" }}>
                    <Muted>Neuer Code in {a.sperrfrist} Sekunden</Muted>
                  </View>
                ) : (
                  <SecondaryAction
                    label="Neuen Code senden"
                    onPress={a.anfordern}
                    disabled={!a.kannCodeAnfordern}
                  />
                )}
                <SecondaryAction label="Andere E-Mail verwenden" onPress={() => a.zuSchritt("email")} />
              </>
            ) : a.schritt === "passwort" ? (
              <>
                <Field
                  label="Passwort"
                  value={a.passwort}
                  onChangeText={a.setPasswort}
                  autoCapitalize="none"
                  autoComplete="password"
                  secureTextEntry
                  placeholder="Mindestens 8 Zeichen"
                />
                <PrimaryAction
                  label={a.beschaeftigt ? "Bitte warten …" : "Anmelden"}
                  onPress={a.mitPasswort}
                  disabled={!a.kannMitPasswort}
                />
                {/* Kein "Konto anlegen": neue Konten entstehen über den
                    Code-Weg, damit niemand mehr ein Passwort setzen muss. */}
                <SecondaryAction label="Lieber Code per E-Mail" onPress={() => a.zuSchritt("email")} />
              </>
            ) : (
              <>
                <PrimaryAction
                  label={a.beschaeftigt ? "Bitte warten …" : "Code anfordern"}
                  onPress={a.anfordern}
                  disabled={!a.kannCodeAnfordern}
                />

                <SecondaryAction
                  label="Ich habe ein Passwort"
                  onPress={() => a.zuSchritt("passwort")}
                />
              </>
            )}

            <Message>{a.meldung}</Message>
          </View>
          <View style={styles.fuss}>
            <Rule />
            <Muted>Ihre Fallakten sind privat und nur nach der Anmeldung zugänglich.</Muted>
          </View>
        </>
      )}
    </PaperScrollScreen>
  );
}

const styles = StyleSheet.create({
  formular: { gap: 16 },
  fuss: { marginTop: "auto", paddingTop: 30, gap: 12 },
});
