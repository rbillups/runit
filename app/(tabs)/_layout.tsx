import { Pressable, Text, View } from "react-native";

export default function HomeScreen() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#0B0B0B",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <Text style={{ color: "white", fontSize: 36, fontWeight: "bold" }}>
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
        style={{
          marginTop: 30,
          backgroundColor: "#F97316",
          paddingVertical: 14,
          paddingHorizontal: 28,
          borderRadius: 10,
        }}
      >
        <Text style={{ color: "white", fontWeight: "600", fontSize: 16 }}>
          Get Started
        </Text>
      </Pressable>
    </View>
  );
}