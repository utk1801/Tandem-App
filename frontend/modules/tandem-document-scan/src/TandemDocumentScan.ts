import { Platform } from "react-native";
import { requireNativeModule } from "expo-modules-core";

export type ParsedScanItem = {
  text: string;
  qty?: string | null;
};

export type DocumentScanResult = {
  rawText: string;
  listName?: string | null;
  listType?: "todo" | "grocery" | "chores" | null;
  items: ParsedScanItem[];
  usedAI: boolean;
};

type NativeModule = {
  isAppleIntelligenceAvailable?(): Promise<boolean>;
  parseDocument?(imageUri: string): Promise<DocumentScanResult>;
  recognizeText?(imageUri: string): Promise<string>;
};

let cachedNative: NativeModule | null | undefined;

function getNativeModule(): NativeModule | null {
  if (cachedNative !== undefined) return cachedNative;
  if (Platform.OS !== "ios" && Platform.OS !== "android") {
    cachedNative = null;
    return null;
  }
  try {
    cachedNative = requireNativeModule<NativeModule>("TandemDocumentScan");
  } catch {
    cachedNative = null;
  }
  return cachedNative;
}

export function isDocumentScanSupported(): boolean {
  const native = getNativeModule();
  return Boolean(Platform.OS === "android" ? native?.recognizeText : native?.parseDocument);
}

export async function isAppleIntelligenceAvailable(): Promise<boolean> {
  const native = getNativeModule();
  if (!native?.isAppleIntelligenceAvailable) return false;
  try {
    return await native.isAppleIntelligenceAvailable();
  } catch {
    return false;
  }
}

export async function parseDocumentImage(imageUri: string): Promise<DocumentScanResult> {
  const native = getNativeModule();
  if (Platform.OS === "android" && native?.recognizeText) {
    const rawText = await native.recognizeText(imageUri);
    const items = rawText.split(/\r?\n/).flatMap((line): ParsedScanItem[] => {
      const text = line.trim().replace(/^(?:[-•*]|\d+[.)])\s+/, "");
      if (!text.trim()) return [];
      const quantity = text.match(/^(\d+(?:[./]\d+)?(?:\s*[x×]|\s+(?:oz|lbs?|kg|g|ml|l|pk|ct|pack|bunch))?)\s+(.+)$/i);
      return quantity ? [{ text: quantity[2], qty: quantity[1] }] : [{ text }];
    });
    return { rawText, items, usedAI: false };
  }
  if (!native?.parseDocument) {
    throw new Error("Document scanning requires a native Tandem build.");
  }
  const result = await native.parseDocument(imageUri);
  const listType = result.listType;
  const normalizedType =
    listType === "grocery" || listType === "chores" || listType === "todo"
      ? listType
      : null;
  return {
    ...result,
    listType: normalizedType,
    items: (result.items || []).filter((i) => i.text?.trim()),
  };
}
