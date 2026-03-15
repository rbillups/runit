import { Pressable, Text, View } from "react-native";

export default function OnboardingScreen() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#020617",
        paddingHorizontal: 24,
        paddingTop: 96,
        paddingBottom: 40,
        justifyContent: "space-between",
      }}
    >
      <View>
        <Text
          style={{
            color: "#E5E7EB",
            fontSize: 14,
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          RunIt
        </Text>

        <Text
          style={{
            color: "white",
            fontSize: 34,
            fontWeight: "800",
            marginTop: 16,
          }}
        >
          Find runs near you
        </Text>

        <Text
          style={{
            color: "#9CA3AF",
            fontSize: 16,
            marginTop: 12,
            lineHeight: 22,
          }}
        >
          See who is playing at nearby basketball courts
        </Text>
      </View>

      <View>
        <View
          style={{
            height: 220,
            borderRadius: 24,
            overflow: "hidden",
            backgroundColor: "#020617",
            borderWidth: 1,
            borderColor: "#1F2937",
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "#0B1120",
              padding: 20,
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <View>
                <Text
                  style={{
                    color: "#F97316",
                    fontSize: 12,
                    fontWeight: "600",
                    textTransform: "uppercase",
                    letterSpacing: 1.5,
                  }}
                >
                  Tonight · 7:30 PM
                </Text>
                <Text
                  style={{
                    color: "white",
                    fontSize: 18,
                    fontWeight: "700",
                    marginTop: 6,
                  }}
                >
                  Sunset Park Run
                </Text>
              </View>

              <View
                style={{
                  alignItems: "flex-end",
                }}
              >
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 12,
                  }}
                >
                  Players
                </Text>
                <Text
                  style={{
                    color: "white",
                    fontSize: 20,
                    fontWeight: "700",
                    marginTop: 2,
                  }}
                >
                  8/10
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: "#22C55E",
                    marginRight: 6,
                  }}
                />
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 12,
                  }}
                >
                  Active now
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: 20,
              }}
            >
              <View>
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 12,
                  }}
                >
                  Distance
                </Text>
                <Text
                  style={{
                    color: "white",
                    fontSize: 16,
                    fontWeight: "600",
                    marginTop: 2,
                  }}
                >
                  0.8 mi
                </Text>
              </View>

              <View>
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 12,
                  }}
                >
                  Intensity
                </Text>
                <Text
                  style={{
                    color: "white",
                    fontSize: 16,
                    fontWeight: "600",
                    marginTop: 2,
                  }}
                >
                  Competitive
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Pressable
          style={{
            marginTop: 32,
            backgroundColor: "#F97316",
            paddingVertical: 16,
            borderRadius: 999,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              color: "white",
              fontSize: 16,
              fontWeight: "700",
              letterSpacing: 0.5,
            }}
          >
            Continue
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
