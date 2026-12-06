import type { SceneId } from "@/content/types";

// Display order + Turkish titles for the recap. Dev B-owned so /result does not depend on Dev A's content file.
export const SCENE_ORDER: { id: SceneId; title: string }[] = [
  { id: "room", title: "Beyaz Oda" },
  { id: "desert", title: "Çöl" },
  { id: "cube", title: "Küp" },
  { id: "waterfall", title: "Şelale" },
  { id: "garden", title: "Bahçe" },
  { id: "horse", title: "At" },
  { id: "storm", title: "Fırtına" },
  { id: "horizon", title: "Çölün Bitişi" },
];

export const DEMO_JOURNEY = {
  sessionId: "demo",
  answers: {
    room: "Duvarları süt beyazı, ışık yumuşak. İlk başta sıkıştım ama sonra bir kapı belirdi.",
    desert: "Altın renkli kum, uzakta akşam göğü. Yalnızdım ama huzurluydum.",
    cube: "Orta boy, cam gibi, içi boş. Kumun üstünde duruyor, güneşi yansıtıyor.",
    waterfall: "Yüksek ve berrak. Yaklaşıp elimi uzattım, ıslandım.",
    garden: "Geniş, alçak bir çitle çevrili, kapısı açık. Çiçekler rengârenk.",
    horse: "Kahverengi bir at, eyersiz, çitin dışında otluyor.",
    storm: "Ufukta kum fırtınası, uzaktan geliyor. Küpün yanında bekledim.",
    horizon: "Uzakta deniz var, ona doğru yürüdüm.",
  },
  images: {},
} satisfies import("@/content/types").Journey;
