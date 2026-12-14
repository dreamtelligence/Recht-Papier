import type { CaseOverview } from "./typen";
import { analyseLaeuft } from "./analyse-status";

// Eine neue oder unterbrochene Prüfung darf die alten Termine nicht als aktuell zeigen.
export function aktenstand({ fall, analyse, schreiben }: CaseOverview) {
  const laeuft = analyseLaeuft(fall);
  const unterbrochen = fall.status === "in_pruefung" && !laeuft;
  const veraltet = !!analyse && analyse.input_revision !== fall.input_revision;
  const neuPruefen =
    !laeuft &&
    (veraltet || unterbrochen || fall.status === "fehlgeschlagen" || fall.status === "entwurf");
  const aktuell = !laeuft && !neuPruefen && analyse?.released;
  const ergebnis = aktuell ? analyse.structured_result : null;
  const offen = ergebnis?.uncertainties ?? [];
  const anzahl = fall.termination_input?.facts.filter((f) => f.confirmed).length ?? 0;
  const bericht = ergebnis
    ? schreiben.find(
        (d) => d.kind === "bericht" && !d.veraltet && d.input_revision === fall.input_revision,
      )
    : undefined;
  return { laeuft, unterbrochen, veraltet, neuPruefen, ergebnis, offen, anzahl, bericht };
}
