import { StyleSheet, Text, View } from "react-native";
import type { Result } from "@portfolio/contract";
import { datum } from "@/lib/format";
import { colors, fonts } from "@/theme";
import { Blatt, Body, Falz, Label, Muted, Vermerk } from "@/ui";
import type { CaseDeadline, CaseSource } from "./typen";

// Die Termine, ihre Grenzen und die offenen Punkte kommen zusammen aus derselben Prüfung.
export function Pruefblatt({ ergebnis, fristen }: { ergebnis: Result; fristen: CaseDeadline[] }) {
  const fragen = ergebnis.uncertainties;
  return (
    <Blatt>
      {fragen.length > 0 ? (
        <View style={stil.fragen}>
          <Label style={{ color: colors.rost }}>
            {fragen.length === 1 ? "Offene Frage" : "Offene Fragen"}
          </Label>
          {fragen.map((frage, i) => (
            <Vermerk key={i}>{frage}</Vermerk>
          ))}
        </View>
      ) : null}
      {ergebnis.calculations.map((eintrag) => {
        const frist = fristen.find((f) => f.due_on === eintrag.due_on && f.note === eintrag.method);
        return (
          <View style={stil.datum} key={eintrag.kind}>
            <Label>
              {eintrag.kind === "notice_end"
                ? "Gesetzlicher Vergleichstermin"
                : "Klagefrist im unterstützten Grundfall"}
            </Label>
            <Text style={stil.termin}>{datum(eintrag.due_on)}</Text>
            <Falz
              titel="Wie berechnet?"
              beschreibung={"Berechnung und Voraussetzungen für " + datum(eintrag.due_on)}
            >
              <Body>{eintrag.method}</Body>
              {eintrag.assumptions.map((a, j) => (
                <Muted key={j}>{a}</Muted>
              ))}
              <Muted>
                {frist?.basis ||
                  ergebnis.sources
                    .filter((q) => eintrag.source_ids.includes(q.id))
                    .map((q) => q.reference)
                    .join(" · ")}
              </Muted>
            </Falz>
          </View>
        );
      })}
      {!ergebnis.calculations.length ? (
        <Muted>Aus den vorliegenden Angaben wurde keine Frist berechnet.</Muted>
      ) : null}
      <Muted>Keine anwaltliche Prüfung.</Muted>
    </Blatt>
  );
}

export function Belege({ ergebnis, quellen }: { ergebnis: Result; quellen: CaseSource[] }) {
  return (
    <>
      <Falz titel="Prüfpunkte und Hinweise">
        {ergebnis.checks.map((p) => (
          <View key={p.code} style={stil.datum}>
            <Body>{p.statement}</Body>
            <Muted>
              {ergebnis.sources
                .filter((q) => p.source_ids.includes(q.id))
                .map((q) => q.reference)
                .join(" · ")}
            </Muted>
          </View>
        ))}
      </Falz>
      <Falz titel={"Rechtsgrundlagen · " + quellen.length}>
        {quellen.length ? (
          quellen.map((q) => (
            <View key={q.id}>
              <Body>
                {q.reference}
                {q.locator ? " " + q.locator : ""}
                {q.title ? " — " + q.title : ""}
              </Body>
              {q.valid_as_of ? <Muted>{q.valid_as_of}</Muted> : null}
            </View>
          ))
        ) : (
          <Muted>Keine Fundstellen hinterlegt.</Muted>
        )}
      </Falz>
    </>
  );
}

const stil = StyleSheet.create({
  fragen: { gap: 10 },
  datum: { gap: 5 },
  termin: {
    fontFamily: fonts.serifBold,
    color: colors.ink,
    fontSize: 25,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
});
