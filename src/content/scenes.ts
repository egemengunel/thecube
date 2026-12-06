// Scene text is verbatim from docs/content/kup-testi-oturum-gecmisi.md, section 5.
// The therapist owns this text: change wording only with their sign-off.
import type { Scene, SceneId } from "./types";

const KEEP_PREVIOUS =
  "Keep every object from the previous image exactly as it is, in the same place and style.";

export const scenes: Scene[] = [
  {
    id: "room",
    title: "Beyaz Oda",
    narration: [
      "Bir an dur.",
      "Kendini bembeyaz bir odada hayal et.",
      "Kapısı yok, penceresi yok.",
    ].join("\n"),
    questions: [
      "Oda nasıl, aydınlık mı, loş mu?",
      "Burada ne hissediyorsun?",
      "Sonra bir çıkış beliriyor. Bu odadan nasıl çıkıyorsun?",
    ],
    baseImage: "/scenes/room.webp",
    imageInstruction:
      "Change the light and mood of this empty white room as the person describes, and show the way out they describe.",
  },
  {
    id: "desert",
    title: "Çöl",
    narration: "Dışarı adım attığında uçsuz bucaksız bir çöldesin.",
    questions: [
      "Kum nasıl?",
      "Gökyüzü ne renk?",
      "Hava sıcak mı, serin mi?",
      "Yalnız mısın?",
    ],
    baseImage: "/scenes/desert.webp",
    imageInstruction:
      "Change the sand, sky colour, light and temperature of this desert as the person describes. If they are not alone, add a distant silhouette.",
  },
  {
    id: "cube",
    title: "Küp",
    narration: "Uzakta bir cisim görüyorsun, bir küp.",
    questions: [
      "Ne kadar büyük?",
      "Neyden yapılmış, ne renk?",
      "Yüzeyi pürüzsüz mü, pürüzlü mü?",
      "İçini görebiliyor musun?",
      "Kumun üstünde mi duruyor, gömülü mü, havada mı?",
    ],
    baseImage: "/scenes/cube.webp",
    imageInstruction: `Add the cube the person describes into this desert: its size, material, colour, surface, transparency and position. ${KEEP_PREVIOUS}`,
  },
  {
    id: "waterfall",
    title: "Şelale",
    narration: [
      "Yürümeye devam ediyorsun ve bir su sesi duyuyorsun.",
      "Çölün ortasında bir şelale var.",
    ].join("\n"),
    questions: [
      "Ne kadar yüksek?",
      "Ne kadar geniş?",
      "Su nasıl akıyor, gürül gürül mü, ince ince mi?",
      "Berrak mı, bulanık mı?",
      "Ona yaklaşıyor musun?",
      "Suya dokunuyor musun, ıslanıyor musun?",
    ],
    baseImage: "/scenes/waterfall.webp",
    imageInstruction: `Add the waterfall the person describes in the desert: its height, width, flow and clarity. Show only water, light and movement; no people. ${KEEP_PREVIOUS}`,
  },
  {
    id: "garden",
    title: "Bahçe",
    narration: "Şelalenin ardında bir bahçe açılıyor.",
    questions: [
      "Bahçe ne kadar büyük?",
      "Etrafında çit var mı?",
      "Varsa ne kadar yüksek, neyden yapılmış?",
      "Bir kapısı var mı, açık mı, kapalı mı?",
      "Bahçede neler var?",
      "Bakımlı mı, kendi hâlinde mi?",
      "Çiçekler kaç tane, ne renk?",
    ],
    baseImage: "/scenes/garden.webp",
    imageInstruction: `Add the garden the person describes behind the waterfall: its size, fence, gate, plants and flowers. ${KEEP_PREVIOUS}`,
  },
  {
    id: "horse",
    title: "At",
    narration: "Bahçede bir at var.",
    questions: [
      "Ne renk?",
      "Ne yapıyor?",
      "Sana yaklaşıyor mu?",
      "Üstünde eyer ya da dizgin var mı?",
    ],
    baseImage: "/scenes/horse.webp",
    imageInstruction: `Add the horse the person describes in the garden: its colour, what it is doing, whether it wears a saddle or bridle. ${KEEP_PREVIOUS}`,
  },
  {
    id: "storm",
    title: "Fırtına",
    narration:
      "At yanındayken gökyüzü kararıyor ve bir fırtına çıkıyor.",
    questions: [
      "Nasıl bir fırtına bu, kum mu, yağmur mu, rüzgâr mı?",
      "Sana ne kadar yakın?",
      "At ne yapıyor?",
      "Sen ne yapıyorsun, sığınıyor musun, ata mı biniyorsun, yerinde mi kalıyorsun?",
      "Fırtına bahçeye ya da küpe dokunuyor mu?",
    ],
    baseImage: "/scenes/storm.webp",
    imageInstruction: `Darken the sky and add the storm the person describes: its type, how close it is, what it touches, and how the horse reacts. ${KEEP_PREVIOUS}`,
  },
  {
    id: "horizon",
    title: "Çölün Bitişi",
    narration: [
      "Fırtına diniyor ve çöl bitiyor.",
    ].join("\n"),
    questions: [
      "Bittiği yerde ne görüyorsun? Deniz mi, bir şehir mi, bomboş bir ufuk mu?",
      "Oraya doğru yürüyor musun?",
    ],
    baseImage: "/scenes/horizon.webp",
    imageInstruction: `Clear the storm and show what the person sees where the desert ends, wide on the horizon. ${KEEP_PREVIOUS}`,
  },
];

/** Shown after the last scene's questions, before the result. */
export const CLOSING_LINE = "Gördüklerini aklında tut.";

export function getScene(id: SceneId): Scene {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`Unknown scene: ${id}`);
  return scene;
}
