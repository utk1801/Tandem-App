import { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { api } from "@/src/api";
import { useTheme } from "@/src/contexts/ThemeContext";
import { fonts, fontSize, radius, spacing } from "@/src/theme";

type Props = {
  suggestionId: string;
  feature: "date_night" | "natural_language_list";
  suggestion: string;
  label: string;
};

export function ReportAiSuggestion({ suggestionId, feature, suggestion, label }: Props) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [reported, setReported] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  if (Platform.OS !== "android") return null;

  const submit = async () => {
    if (inFlight.current || reported) return;
    inFlight.current = true;
    setSending(true);
    setError("");
    try {
      await api.post("/ai-suggestion-reports", {
        suggestion_id: suggestionId,
        feature,
        suggestion,
        reason: reason.trim() || null,
      });
      setReported(true);
      setExpanded(false);
      setReason("");
    } catch (cause) {
      const status = (cause as { status?: number } | null)?.status;
      setError(status === 429
        ? "You’ve reached the report limit. Try again later."
        : "Couldn’t send the report. Try again.");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  };

  const bodyColor = { color: colors.onSurfaceSecondary };
  const actionColor = { color: colors.brand };

  if (reported) {
    return <Text accessibilityLiveRegion="polite" style={[styles.label, bodyColor]}>Report received</Text>;
  }

  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Report AI suggestion: ${label}`}
        accessibilityState={{ expanded }}
        disabled={sending}
        onPress={() => setExpanded(!expanded)}
        style={styles.action}
        testID="report-ai-suggestion-btn"
      >
        <Feather name="flag" size={15} color={colors.brand} />
        <Text style={[styles.label, actionColor]}>Report suggestion</Text>
      </Pressable>
      {expanded && (
        <View style={styles.form}>
          <Text style={[styles.label, bodyColor]}>
            This sends the selected suggestion and any reason you add to Tandem support.
          </Text>
          <TextInput
            accessibilityLabel="Reason for reporting, optional"
            editable={!sending}
            multiline
            maxLength={500}
            onChangeText={setReason}
            placeholder="Reason (optional)"
            placeholderTextColor={colors.onSurfaceTertiary}
            style={[styles.input, { color: colors.onSurface, borderColor: colors.border }]}
            value={reason}
          />
          {error ? (
            <Text accessibilityLiveRegion="polite" style={[styles.label, { color: colors.error }]}>{error}</Text>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              disabled={sending}
              onPress={() => { setExpanded(false); setError(""); setReason(""); }}
              style={styles.action}
            >
              <Text style={[styles.label, bodyColor]}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={sending}
              onPress={() => void submit()}
              testID="send-ai-report-btn"
              style={styles.action}
            >
              <Text style={[styles.label, actionColor]}>{sending ? "Sending…" : "Send report"}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: "stretch" },
  label: { fontFamily: fonts.bodyMedium, fontSize: fontSize.sm },
  form: { gap: spacing.sm },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: fonts.body,
    fontSize: fontSize.base,
    minHeight: 48,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    minHeight: 44,
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  actions: { flexDirection: "row", justifyContent: "flex-end" },
});
