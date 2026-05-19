import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        paddingTop: insets.top + 8,
        paddingHorizontal: 20,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Pressable
          onPress={() => router.push("/auth")}
          style={({ pressed }) => ({
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 10,
            backgroundColor: pressed ? "#262626" : "#171717",
            borderWidth: 1,
            borderColor: "#3F3F46",
          })}
        >
          <Text style={{ color: "#F97316", fontSize: 14, fontWeight: "600" }}>
            Account
          </Text>
        </Pressable>
      </View>

      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 4,
        }}
      >
      <Text style={{ color: "white", fontSize: 34, fontWeight: "bold" }}>
        RunIt
      </Text>

      <Text
        style={{
          color: "#9CA3AF",
          fontSize: 16,
          marginTop: 12,
          textAlign: "center",
        }}
      >
        Never pull up to an empty court again
      </Text>

      <Pressable
        onPress={() => router.push("/location-permission")}
        style={{
          marginTop: 28,
          backgroundColor: "#F97316",
          paddingVertical: 14,
          paddingHorizontal: 28,
          borderRadius: 10,
        }}
      >
        <Text style={{ color: "white", fontSize: 16, fontWeight: "600" }}>
          Get Started
        </Text>
      </Pressable>
      </View>
    </View>
  );
}