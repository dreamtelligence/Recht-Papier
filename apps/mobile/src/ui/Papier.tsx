import { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@/theme";

const motive = {
  brief: require("../../assets/brand/brief.png"),
  buecher: require("../../assets/brand/buecher.png"),
  schluessel: require("../../assets/brand/schluessel.png"),
  mappe: require("../../assets/brand/mappe.png"),
};

export function Zeichnung({ motiv, breite = 124 }: { motiv: keyof typeof motive; breite?: number }) {
  return (
    <Image
      source={motive[motiv]}
      accessible={false}
      importantForAccessibility="no"
      resizeMode="contain"
      style={{ width: breite, height: (breite * 140) / 220 }}
    />
  );
}

export function Blattkopf({
  motiv,
  titel,
  hinweis,
}: {
  motiv: keyof typeof motive;
  titel: string;
  hinweis?: string;
}) {
  return (
    <View style={stil.kopf}>
      <Zeichnung motiv={motiv} />
      <Text accessibilityRole="header" style={stil.titel}>
        {titel}
      </Text>
      {hinweis ? <Text style={stil.hinweis}>{hinweis}</Text> : null}
    </View>
  );
}

export function Stempel({ text, offen = false }: { text: string; offen?: boolean }) {
  const farbe = offen ? colors.rost : colors.success;
  return (
    <View style={[stil.stempel, { borderColor: farbe }]}>
      <Text style={[stil.abdruck, { color: farbe }]}>{text}</Text>
    </View>
  );
}

// Die beiden Blattkanten brauchen keinen Schatten und folgen der tatsächlichen Texthöhe.
export function Blatt({ children }: { children: ReactNode }) {
  return (
    <View style={stil.stapel}>
      <View style={stil.blatt}>{children}</View>
      <View style={stil.kante} />
      <View style={[stil.kante, { marginHorizontal: 6 }]} />
    </View>
  );
}

export function Falz({
  titel,
  children,
  beschreibung,
  anfangsOffen = false,
}: {
  titel: string;
  beschreibung?: string;
  children: ReactNode;
  anfangsOffen?: boolean;
}) {
  const [offen, setOffen] = useState(anfangsOffen);
  return (
    <View style={stil.falz}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: offen }}
        accessibilityLabel={beschreibung ?? titel}
        onPress={() => setOffen(!offen)}
        style={({ pressed }) => [stil.zeile, pressed && stil.aktiv]}
      >
        <Text style={stil.falztitel}>{titel}</Text>
        <Text style={stil.plus}>{offen ? "−" : "+"}</Text>
      </Pressable>
      {offen ? <View style={stil.inhalt}>{children}</View> : null}
    </View>
  );
}

export function Vermerk({ children }: { children: ReactNode }) {
  return (
    <View style={stil.notiz}>
      <Text accessibilityLiveRegion="polite" style={stil.notizText}>
        {children}
      </Text>
    </View>
  );
}

export function Anlage({
  titel,
  hinweis,
  onPress,
  disabled = false,
  neu = false,
}: {
  titel: string;
  hinweis: string;
  onPress: () => void;
  disabled?: boolean;
  neu?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titel + " · " + hinweis}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [stil.anlage, pressed && stil.aktiv]}
    >
      <View
        style={stil.datei}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={stil.strich} />
        <View style={stil.strich} />
        <Text style={stil.pdf}>PDF</Text>
      </View>
      <View style={stil.dateiText}>
        <Text style={stil.dateiName} numberOfLines={2}>
          {titel}
        </Text>
        <Text style={stil.dateiInfo}>{hinweis}</Text>
      </View>
      <Text style={stil.plus}>{neu ? "+" : "›"}</Text>
    </Pressable>
  );
}

const stil = StyleSheet.create({
  kopf: { alignItems: "center", gap: 9, paddingTop: 6, marginBottom: 26 },
  titel: {
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -0.6,
    color: colors.ink,
    textAlign: "center",
  },
  hinweis: { fontSize: 14, lineHeight: 21, textAlign: "center", color: colors.inkSoft, maxWidth: 352 },
  stempel: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 2,
    paddingVertical: 3,
    paddingHorizontal: 8,
    transform: [{ rotate: "-1.6deg" }],
    maxWidth: "100%",
  },
  abdruck: {
    fontFamily: fonts.serifBold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.15,
    textTransform: "uppercase",
  },
  stapel: { marginVertical: 6 },
  blatt: {
    backgroundColor: colors.blatt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.falz,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 12,
  },
  kante: {
    height: 3,
    marginHorizontal: 3,
    borderColor: colors.falz,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 0,
    backgroundColor: colors.blatt,
  },
  falz: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.falz },
  zeile: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9 },
  falztitel: {
    fontFamily: fonts.serif,
    fontSize: 17,
    lineHeight: 23,
    color: colors.accentDark,
    flex: 1,
  },
  plus: { color: colors.accentDark, fontSize: 24, lineHeight: 28, fontFamily: fonts.serif },
  inhalt: { paddingBottom: 18, gap: 12 },
  aktiv: { opacity: 0.55 },
  notiz: {
    borderLeftWidth: 2,
    borderColor: colors.rost,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "rgba(159,73,30,.055)",
  },
  notizText: { fontSize: 14, lineHeight: 21, color: colors.rost },
  anlage: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    minHeight: 72,
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: colors.falz,
    backgroundColor: colors.blatt,
  },
  datei: {
    width: 29,
    height: 37,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 1,
    paddingTop: 7,
    alignItems: "center",
    gap: 3,
    transform: [{ rotate: "-6deg" }],
  },
  strich: { height: 1, width: 16, backgroundColor: colors.accent },
  pdf: { fontFamily: fonts.serifBold, fontSize: 10, color: colors.accentDark, letterSpacing: 0.45 },
  dateiText: { flex: 1, gap: 3 },
  dateiName: { fontFamily: fonts.serifBold, fontSize: 16, lineHeight: 21, color: colors.ink },
  dateiInfo: { fontSize: 12, lineHeight: 17, color: colors.inkSoft },
});
