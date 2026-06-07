import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  RunItColors,
  RunItRadius,
  RunItSpacing,
  RunItTypography,
  runItCard,
  runItInput,
  runItPrimaryButton,
  runItSecondaryButton,
} from "@/constants/runItTheme";
import {
  REPORT_REASONS,
  submitReport,
  type ReportReason,
} from "@/services/reports";

type ReportModalProps = {
  visible: boolean;
  title: string;
  subtitle?: string;
  runId?: string;
  reportedUserId?: string;
  onClose: () => void;
  onSubmitted: () => void;
  requireAuth: (action: () => void) => void;
};

export function ReportModal({
  visible,
  title,
  subtitle,
  runId,
  reportedUserId,
  onClose,
  onSubmitted,
  requireAuth,
}: ReportModalProps) {
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reset = () => {
    setReason(null);
    setDetails("");
    setErrorMessage(null);
    setBusy(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const performSubmit = async () => {
    if (!reason) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      await submitReport({
        runId,
        reportedUserId,
        reason,
        details,
      });
      reset();
      onSubmitted();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not submit report. Try again.";
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = () => {
    requireAuth(() => {
      void performSubmit();
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: RunItColors.background,
          paddingTop: insets.top + RunItSpacing.lg,
          paddingBottom: Math.max(insets.bottom, RunItSpacing.lg),
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: RunItSpacing.xl,
            paddingBottom: RunItSpacing.xxl,
          }}
        >
          <Text style={RunItTypography.title}>{title}</Text>
          {subtitle ? (
            <Text style={{ ...RunItTypography.body, marginTop: RunItSpacing.sm }}>
              {subtitle}
            </Text>
          ) : null}

          <Text
            style={{
              ...RunItTypography.label,
              marginTop: RunItSpacing.xxl,
              marginBottom: RunItSpacing.sm,
            }}
          >
            Reason
          </Text>
          <View style={{ gap: RunItSpacing.sm }}>
            {REPORT_REASONS.map((option) => {
              const selected = reason === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setReason(option)}
                  style={({ pressed }) => ({
                    ...runItCard({
                      paddingVertical: RunItSpacing.md,
                      paddingHorizontal: RunItSpacing.lg,
                      borderColor: selected
                        ? RunItColors.accent
                        : RunItColors.border,
                      backgroundColor: selected
                        ? RunItColors.accentSoft
                        : RunItColors.surface,
                    }),
                    opacity: pressed ? 0.92 : 1,
                  })}
                >
                  <Text
                    style={{
                      color: RunItColors.text,
                      fontSize: 15,
                      fontWeight: selected ? "700" : "600",
                    }}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={{
              ...RunItTypography.label,
              marginTop: RunItSpacing.xl,
              marginBottom: RunItSpacing.sm,
            }}
          >
            Details (optional)
          </Text>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Tell us more…"
            placeholderTextColor={RunItColors.textDim}
            multiline
            style={{
              ...runItInput(),
              minHeight: 96,
              textAlignVertical: "top",
              borderRadius: RunItRadius.lg,
            }}
          />

          {errorMessage ? (
            <Text
              style={{
                color: RunItColors.error,
                fontSize: 14,
                marginTop: RunItSpacing.md,
              }}
            >
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            onPress={handleSubmit}
            disabled={!reason || busy}
            style={({ pressed }) => ({
              ...runItPrimaryButton(pressed, !reason || busy),
              marginTop: RunItSpacing.xxl,
            })}
          >
            {busy ? (
              <ActivityIndicator color={RunItColors.textOnPrimary} />
            ) : (
              <Text style={RunItTypography.button}>Submit Report</Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleClose}
            disabled={busy}
            style={({ pressed }) => ({
              ...runItSecondaryButton(pressed),
              marginTop: RunItSpacing.md,
            })}
          >
            <Text style={RunItTypography.buttonSm}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}
