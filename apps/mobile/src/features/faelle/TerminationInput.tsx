import { usePreventRemove } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { Fact, Input } from "@portfolio/contract";
import {
  displayValue,
  extractTerminationFacts,
  FACT_LABELS,
  FACT_OPTIONS,
} from "@portfolio/termination";
import {
  Body,
  Field,
  Message,
  Muted,
  PrimaryAction,
  SecondaryAction,
  PaperScrollScreen,
  AppHeader,
  Title,
  Falz,
  Vermerk,
  Label,
  Anlage,
} from "@/ui";
import { datum } from "@/lib/format";
import { colors, fonts } from "@/theme";
import { dokumentLesen, saveTerminationInput } from "./api";
import type { CaseDocument } from "./typen";

// Ein ungültiges Eingabedatum nicht still in den nächsten Monat verschieben.
function lesbarerWert(wert: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wert)) return displayValue(wert);
  const zeit = new Date(wert);
  return Number.isFinite(zeit.getTime()) && zeit.toISOString().startsWith(wert) ? datum(wert) : wert;
}

export function TerminationInput({
  caseId,
  input,
  documents,
  onSaved,
  schliessen,
  oeffnen,
  fragen = [],
}: {
  schliessen: () => void;
  oeffnen: (pfad: string) => Promise<void>;
  fragen?: string[];
  caseId: string;
  input: Input | null;
  documents: CaseDocument[];
  onSaved: () => Promise<boolean>;
}) {
  const [facts, setFacts] = useState<Fact[]>(
    () =>
      input?.facts ??
      extractTerminationFacts(
        documents.map((d) => ({
          id: d.id,
          extracted_text: d.extracted_text ?? "",
          extracted_pages: d.extracted_pages ?? undefined,
        })),
      ),
  );
  const [asOf, setAsOf] = useState(input?.as_of ?? new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [key, setKey] = useState<Fact["key"]>("receipt_on");
  const [value, setValue] = useState("");
  const [quote, setQuote] = useState("");
  const [docId, setDocId] = useState(documents[0]?.id ?? "");
  const [page, setPage] = useState("1");
  const [mehr, setMehr] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const geaendert = dirty || !!value || !!quote;
  usePreventRemove(geaendert || busy, zurueck);
  useEffect(() => {
    if (dirty) return;
    setFacts(
      input?.facts ??
        extractTerminationFacts(
          documents.map((d) => ({
            id: d.id,
            extracted_text: d.extracted_text ?? "",
            extracted_pages: d.extracted_pages ?? undefined,
          })),
        ),
    );
    if (input) setAsOf(input.as_of);
  }, [input, documents, dirty]);

  function editFacts(next: Fact[]) {
    setDirty(true);
    setMessage("");
    setMehr(null);
    setFacts(next);
  }
  async function save() {
    if (busy || editing || value || quote) return;
    setBusy(true);
    setMessage("");
    try {
      await saveTerminationInput(caseId, { version: "1.0", as_of: asOf, facts });
      if (!(await onSaved())) {
        setMessage(
          "Angaben gespeichert, aber die Akte konnte nicht neu geladen werden. Bitte erneut öffnen.",
        );
        return;
      }
      setDirty(false);
      schliessen();
    } catch {
      setMessage("Angaben konnten nicht gespeichert werden.");
    } finally {
      setBusy(false);
    }
  }
  function zurueck() {
    if (busy) return;
    if (!geaendert) return schliessen();
    Alert.alert("Änderungen verwerfen?", "Die neuen Angaben sind noch nicht gespeichert.", [
      { text: "Weiter bearbeiten", style: "cancel" },
      { text: "Verwerfen", style: "destructive", onPress: schliessen },
    ]);
  }
  async function reread() {
    setBusy(true);
    setMessage("");
    try {
      for (const document of documents) await dokumentLesen(document.id);
    } catch {
      setMessage(
        "Das PDF konnte nicht erneut gelesen werden. Verwenden Sie ein PDF mit markierbarem Text.",
      );
    } finally {
      try {
        if (!(await onSaved()))
          setMessage(
            "Der Dokumentstatus konnte nicht neu geladen werden. Bitte die Fallakte erneut öffnen.",
          );
      } catch {
        setMessage(
          "Der Dokumentstatus konnte nicht neu geladen werden. Bitte die Fallakte erneut öffnen.",
        );
      } finally {
        setBusy(false);
      }
    }
  }
  const retryAvailable = documents.some(
    (d) => !d.extracted_text?.trim() || !d.extracted_pages?.length || d.processing_error,
  );
  const anzahl = facts.filter((f) => f.confirmed).length;
  const fortschritt = anzahl + " von " + facts.length + " bestätigt";
  const ergaenzung = (
    <>
      <SecondaryAction
        label={
          editing
            ? value || quote
              ? "Eingabe verwerfen"
              : "Eingabe schließen"
            : "Angabe mit Originalbeleg ergänzen"
        }
        disabled={busy}
        onPress={() => {
          if (editing) {
            setValue("");
            setQuote("");
            setPage("1");
          }
          setEditing(!editing);
        }}
      />
      {editing ? (
        <View style={{ gap: 10 }}>
          <Falz titel={"Feld · " + FACT_LABELS[key]}>
            {(Object.entries(FACT_LABELS) as [Fact["key"], string][]).map(([k, label]) => (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityState={{ checked: key === k }}
                onPress={() => {
                  setKey(k);
                  setValue("");
                }}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Body>
                  {key === k ? "● " : "○ "}
                  {label}
                </Body>
              </Pressable>
            ))}
          </Falz>
          {FACT_OPTIONS[key] ? (
            FACT_OPTIONS[key]!.map((option) => (
              <SecondaryAction
                key={option}
                label={`${value === option ? "✓ " : ""}${displayValue(option)}`}
                onPress={() => setValue(option)}
              />
            ))
          ) : (
            <Field label="Datum (JJJJ-MM-TT)" value={value} onChangeText={setValue} />
          )}
          {documents.map((d) => (
            <SecondaryAction
              key={d.id}
              label={`${docId === d.id ? "✓ " : ""}${d.file_name}`}
              onPress={() => setDocId(d.id)}
            />
          ))}
          <Field
            label="Seite im Dokument"
            keyboardType="number-pad"
            value={page}
            onChangeText={setPage}
          />
          <Field label="Wörtliche Belegstelle" multiline value={quote} onChangeText={setQuote} />
          <SecondaryAction
            label="Unbestätigte Angabe hinzufügen"
            disabled={
              !value.trim() ||
              !quote.trim() ||
              !docId ||
              !Number.isInteger(Number(page)) ||
              Number(page) < 1
            }
            onPress={() => {
              editFacts([
                {
                  key,
                  value: value.trim(),
                  confirmed: false,
                  evidence: { document_id: docId, page: Number(page), quote: quote.trim() },
                },
                ...facts,
              ]);
              setQuote("");
              setValue("");
              setEditing(false);
              setMessage("Neue Angabe oben ergänzt. Bitte mit dem Beleg vergleichen und bestätigen.");
            }}
          />
        </View>
      ) : null}
    </>
  );
  const unveraendert = !geaendert && !!input && !editing;
  const leiste = (
    <>
      <Message>{message}</Message>
      <View style={stil.stand}>
        <Text accessibilityLiveRegion="polite" style={stil.zaehler}>
          {fortschritt}
        </Text>
        {geaendert ? <Text style={stil.offen}>Nicht gespeichert</Text> : null}
      </View>
      {facts.length > 0 ? (
        <View style={stil.schritte} accessible={false}>
          {facts.map((f, i) => (
            <View key={i} style={[stil.marke, f.confirmed && stil.gesetzt]} />
          ))}
        </View>
      ) : null}
      {editing || value || quote ? (
        <Muted>Fügen Sie die Angabe hinzu oder verwerfen Sie die Eingabe.</Muted>
      ) : null}
      <PrimaryAction
        label={busy ? "Bitte warten …" : unveraendert ? "Zur Fallakte" : "Angaben speichern"}
        disabled={busy || editing || !!value || !!quote}
        onPress={unveraendert ? schliessen : () => void save()}
      />
    </>
  );

  return (
    <PaperScrollScreen fuss={leiste}>
      <AppHeader titel="Fallakte" beimZurueck={zurueck} />
      <View style={stil.kopf}>
        <Title>Angaben prüfen</Title>
        <Muted>
          Vergleichen Sie die Angaben mit dem Original. Haken Sie nur ab, was stimmt. Unbekanntes darf
          offenbleiben.
        </Muted>
        {fragen.length ? <Label>Aus der letzten Prüfung</Label> : null}
        {fragen.map((frage, i) => (
          <Vermerk key={i}>{frage}</Vermerk>
        ))}
        {documents.map((d) => (
          <Anlage
            key={d.id}
            titel={d.file_name}
            hinweis={
              d.processing_error
                ? "Lesefehler · Original öffnen"
                : !d.processed_at
                  ? "Lesen ausstehend · Original öffnen"
                  : "Original öffnen"
            }
            onPress={() =>
              void oeffnen(d.storage_path).catch(() =>
                setMessage("Das Dokument lässt sich gerade nicht öffnen."),
              )
            }
          />
        ))}
        {retryAvailable ? (
          <SecondaryAction
            label="PDF-Texte lesen / erneut versuchen"
            onPress={() => void reread()}
            disabled={busy}
          />
        ) : null}
      </View>
      {fragen.length ? ergaenzung : null}
      {facts.map((fact, index) => {
        const wert = lesbarerWert(fact.value);
        const label = FACT_LABELS[fact.key];
        const beleg =
          (documents.length > 1
            ? (documents.find((d) => d.id === fact.evidence.document_id)?.file_name ??
                fact.evidence.document_id) + " · "
            : "") +
          "S. " +
          fact.evidence.page +
          "  „" +
          fact.evidence.quote +
          "“";
        return (
          <View style={stil.punkt} key={fact.key + "-" + index}>
            <View style={stil.reihe}>
              <Pressable
                accessibilityRole="checkbox"
                disabled={busy}
                accessibilityState={{ checked: fact.confirmed, disabled: busy }}
                accessibilityLabel={label + ", " + wert + ". " + beleg}
                onPress={() =>
                  editFacts(facts.map((f, i) => (i === index ? { ...f, confirmed: !f.confirmed } : f)))
                }
                style={({ pressed }) => [stil.feld, pressed && { opacity: 0.6 }]}
              >
                <View style={[stil.kasten, fact.confirmed && stil.gesetzt]}>
                  {fact.confirmed ? <Text style={stil.haken}>✓</Text> : null}
                </View>
                <View style={stil.wert}>
                  <Text style={stil.titel}>{label}</Text>
                  <Text style={stil.text}>
                    {wert.replace("Arbeitgeberkündigung", "Arbeitgeber\u00adkündigung")}
                  </Text>
                  <Text style={stil.beleg}>{beleg}</Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityLabel={"Weitere Aktionen für " + label}
                accessibilityRole="button"
                disabled={busy}
                accessibilityState={{ expanded: mehr === index }}
                style={stil.mehr}
                onPress={() => setMehr(mehr === index ? null : index)}
              >
                <Text style={stil.punkte}>···</Text>
              </Pressable>
            </View>
            {mehr === index ? (
              <SecondaryAction
                label="Angabe entfernen"
                disabled={busy}
                onPress={() => editFacts(facts.filter((_, i) => i !== index))}
              />
            ) : null}
          </View>
        );
      })}
      <View style={stil.unten}>
        {!facts.length ? (
          <Muted>Keine erkannten Angaben. Sie können Werte mit einem Originalbeleg ergänzen.</Muted>
        ) : null}
        {!fragen.length ? ergaenzung : null}
        <Field
          label="Stichtag der Prüfung"
          hinweis="Jahr-Monat-Tag"
          editable={!busy}
          value={asOf}
          onChangeText={(v) => {
            setDirty(true);
            setAsOf(v);
            setMessage("");
          }}
        />
        <Falz titel="Was wird geprüft?">
          <Label>Umfang der Demo</Label>
          <Body>
            Ordentliche Arbeitgeberkündigung mit gesetzlicher Frist ohne Probezeit oder Sonderfall. Die
            Klagefrist wird für NRW in den Jahren 2026 und 2027 geprüft.
          </Body>
          <Muted>
            Grundlage sind bestätigte, beschriftete Felder aus den Demo-Unterlagen. Wert und wörtlicher
            Beleg müssen zusammenpassen. Freitext wird für die Berechnung nicht verwendet.
          </Muted>
        </Falz>
      </View>
    </PaperScrollScreen>
  );
}
const stil = StyleSheet.create({
  kopf: { gap: 10, paddingBottom: 16 },
  stand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    flexWrap: "wrap",
  },
  zaehler: { fontFamily: fonts.serifBold, color: colors.ink, fontSize: 14 },
  offen: { fontSize: 12, color: colors.rost },
  schritte: { flexDirection: "row", gap: 3, marginBottom: 3 },
  marke: { flex: 1, height: 3, backgroundColor: colors.falz },
  gesetzt: { backgroundColor: colors.success, borderColor: colors.success },
  punkt: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.falz },
  reihe: { flexDirection: "row", alignItems: "flex-start" },
  feld: { flex: 1, gap: 13, flexDirection: "row", paddingVertical: 16 },
  kasten: {
    width: 22,
    height: 22,
    borderWidth: 1.2,
    borderRadius: 2,
    marginTop: 1,
    borderColor: colors.accent,
    backgroundColor: colors.blatt,
    alignItems: "center",
    justifyContent: "center",
  },
  haken: { fontSize: 16, lineHeight: 20, color: colors.onAccent, fontWeight: "700" },
  titel: { fontSize: 13, lineHeight: 18, color: colors.accentDark, fontWeight: "600" },
  text: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 23, color: colors.ink },
  wert: { flex: 1, gap: 4 },
  beleg: { fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  mehr: {
    width: 44,
    minHeight: 44,
    marginRight: -10,
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  punkte: { fontSize: 22, color: colors.accentDark },
  unten: { gap: 14, paddingTop: 12 },
});
