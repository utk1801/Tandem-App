import { Alert, Linking } from "react-native";

const supportOrigin = "https://tandem-api-vg22.onrender.com";

export async function openAccountPage(page: "privacy" | "account-deletion") {
  const url = `${supportOrigin}/${page}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Unable to open the page", url);
  }
}
