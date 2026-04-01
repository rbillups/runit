import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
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
  );
}