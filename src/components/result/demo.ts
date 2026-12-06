import type { Journey } from "@/content/types";
import type { AnalysisResult } from "./analysisApi";

/** /result?demo=1 works only outside production, so no fake reading ever reaches real users. */
export const DEMO_ENABLED = process.env.NODE_ENV !== "production";

export const DEMO_JOURNEY: Journey = {
  sessionId: "demo",
  answers: {
    room: "Duvarları süt beyazı, ışık yumuşak.",
    exit: "Bir süre sonra duvarda bir kapı belirdi, ondan çıktım.",
    desert: "Altın renkli kum, uzakta akşam göğü. Yalnızdım ama huzurluydum.",
    cube: "Orta boy, cam gibi, içi boş. Kumun üstünde duruyor.",
    waterfall: "Yüksek ve berrak. Yaklaşıp elimi uzattım.",
    garden: "Geniş, alçak bir çitle çevrili, kapısı açık.",
    horse: "Kahverengi bir at, eyersiz, çitin dışında otluyor.",
    storm: "Ufukta kum fırtınası, uzaktan geliyor.",
    horizon: "Uzakta deniz var, ona doğru yürüdüm.",
  },
  images: {},
};

// Deliberately not a reading: interpretations come only from the therapist agent (Dev C).
export const DEMO_ANALYSIS: AnalysisResult = {
  analysis:
    "(Örnek analiz) Bu metin yalnızca sayfa düzenini görmek için.\n\nGerçek yansıma, terapistin hazırladığı ajan bağlandığında burada görünecek.",
  distress: false,
};
