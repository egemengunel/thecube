import type { SceneId } from "@/content/types";
import { scenes } from "@/content/scenes";

// Display order + titles for the recap, taken from the scene content (9 scenes; the object
// scene is "Cisim", never "Küp", per the therapist's rule 1.1).
export const SCENE_ORDER: { id: SceneId; title: string }[] = scenes.map((s) => ({ id: s.id, title: s.title }));

export const DEMO_JOURNEY = {
  sessionId: "demo",
  answers: {
    room: "Duvarları süt beyazı, ışık yumuşak. İlk başta sıkıştım.",
    exit: "Duvarda bir kapı belirdi, kendim açıp çıktım. Rahatladım.",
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
