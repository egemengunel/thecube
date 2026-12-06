// Scene text is verbatim from docs/content/gorev-1-rehber-senaryosu.md
// (Dr. M. Begümhan Alabay, Görev 1, v1.0). The therapist owns this text:
// change wording only with their sign-off.
//
// Guide rule (1.1): the guide states that something exists and what the person does,
// never its qualities. It never names the object (no "küp").
import type { Scene, SceneId } from "./types";

/** Section 3.1: prepended to every scene's image prompt (Dev C). */
export const STYLE_PROMPT =
  "surreal minimalist dreamscape, soft painterly illustration, muted pastel palette, gentle film grain, quiet and contemplative mood, vertical 9:16, no text, a faceless neutral human silhouette seen from behind, plain clothing";

/** Section 2.3: rules every generated image must follow (Dev C). */
export const IMAGE_SAFETY_RULES =
  "Only one person: the faceless, clothed, neutral silhouette seen from behind. No other people even if mentioned. No nudity. No injury, violence or blood. No text.";

export const scenes: Scene[] = [
  {
    id: "room",
    title: "Beyaz Oda",
    narration: [
      "Şimdi dikkatini yavaşça kendine çevir.",
      "Kendini bembeyaz bir odada buluyorsun.",
      "Kapısı yok, penceresi yok.",
    ].join("\n"),
    questions: ["Etrafına bak. Oda nasıl?", "Burada olmak sana ne hissettiriyor?"],
    hint: "Duvarlara bak. Işık nereden geliyor gibi? Ellerini duvara koysan ne hissederdin?",
    waiting: "Odan belirirken bir nefes al. Biraz daha burada kal.",
    baseImage: "/scenes/room.webp",
    imageInstruction:
      "an empty seamless white room with no doors and no windows, {light}, the room feels {size}, the silhouette stands in the center, wide interior shot, one-point perspective. Defaults: soft diffuse light, medium-sized room.",
  },
  {
    id: "exit",
    title: "Çıkış",
    narration: [
      "Bir süre bu odada kal…",
      "Sonra odada bir değişiklik fark ediyorsun.",
      "Odada bir çıkış beliriyor.",
    ].join("\n"),
    questions: ["Nasıl bir çıkış bu? Sen nasıl çıkıyorsun?", "Çıkarken ne hissediyorsun?"],
    hint: "Çıkışın önünde dur. Ona baktığında ne fark ediyorsun?",
    waiting: "Çıkışın belirirken bir nefes al.",
    baseImage: "/scenes/exit.webp",
    imageInstruction:
      "the same white room, an exit appears: {exit_form}, the silhouette {action}, alone, side view, medium shot, light coming through the opening. Defaults: a rectangular opening in the wall with light seeping through; the figure walks toward it.",
  },
  {
    id: "desert",
    title: "Çöl",
    narration: [
      "Çıkıştan geçiyorsun. Bir adım… bir adım daha.",
      "Dışarıdasın. Önünde uçsuz bucaksız bir çöl uzanıyor.",
    ].join("\n"),
    questions: [
      "Çölü bana anlat.",
      "Bu uçsuz bucaksız çölün ortasındayken ne hissediyorsun?",
    ],
    hint: "Yukarı bak. Gökyüzü nasıl? Havayı tenin üzerinde hisset. Bir ses duyuyor musun?",
    waiting: "Çölün belirirken bir nefes al. Çölün ortasında biraz daha kal.",
    baseImage: "/scenes/desert.webp",
    imageInstruction:
      "a vast endless desert, {sky_and_time}, {temperature_feel}, {sand_detail}, the small silhouette stands alone, extreme wide shot, low horizon. Defaults: clear sky, soft midday light. This sky and time of day carry into all later scenes unless the person changes them.",
  },
  {
    id: "cube",
    title: "Cisim",
    narration: [
      "Çölde yürümeye başlıyorsun.",
      "Ayaklarının altındaki zemini hisset. Havayı tenin üzerinde hisset.",
      "Uzakta bir şey dikkatini çekiyor.",
      "Yaklaştıkça bunun bir cisim olduğunu görüyorsun.",
    ].join("\n"),
    questions: ["Bu cismi anlat.", "Cismin yanında dururken ne hissediyorsun?"],
    hint: "Biraz daha yaklaş. İçini görebiliyor musun? Duruyor mu, hareket ediyor mu?",
    waiting: "Cismin belirirken bir nefes al. Yanında biraz daha kal.",
    baseImage: "/scenes/cube.webp",
    imageInstruction:
      "in the desert under {sky_and_time}, an object shaped like {shape}, {size_relative_to_figure}, made of {material}, {color}, {transparency}, {surface}, {position: resting on the sand / half buried / floating}, {motion: still / moving}, over-the-shoulder shot, the silhouette in the left foreground looking at the object. Use exactly the person's own word for the shape; do not assume any particular shape. Defaults: a plain object with vague outlines, human-sized, matte grey, on the sand.",
  },
  {
    id: "waterfall",
    title: "Şelale",
    narration: [
      "Cismi arkanda bırakıp yürümeye devam ediyorsun.",
      "Bir süre sonra bir ses duyuyorsun.",
      "Bu bir su sesi. Çölün ortasında bir şelale var.",
    ].join("\n"),
    questions: ["Şelaleyi anlat.", "Şelalenin karşısında ne hissediyorsun?"],
    hint: "Sese doğru dön. Su nereden geliyor? Havada bir değişiklik hissediyor musun?",
    waiting: "Şelalen belirirken bir nefes al. Suyun sesini biraz daha dinle.",
    baseImage: "/scenes/waterfall.webp",
    imageInstruction:
      "a waterfall in the middle of the desert under {sky_and_time}, {height}, {width}, water {flow}, {clarity}, the clothed silhouette {proximity_and_action}, low angle shot looking up, the figure small at the base. Never draw nudity, even if the person gets wet. Defaults: medium height, steady flow, clear water; the figure a few steps away.",
  },
  {
    id: "garden",
    title: "Bahçe",
    narration: [
      "Şelalenin yanından geçiyorsun.",
      "Suyun sesi yavaş yavaş arkanda kalıyor.",
      "Önünde bir bahçe açılıyor.",
    ].join("\n"),
    questions: [
      "Bahçeyi anlat.",
      "Bu bahçe kimin bahçesi gibi geliyor? Burada ne hissediyorsun?",
    ],
    hint: "Bir an dur. Burada nasıl bir koku var? Toprağa bak.",
    waiting: "Bahçen belirirken bir nefes al. Kokusunu biraz daha içine çek.",
    baseImage: "/scenes/garden.webp",
    imageInstruction:
      "a garden opening up in the desert under {sky_and_time}, the garden is {size}, {boundary: e.g. a low wooden fence / a tall stone wall / no boundary}, {gate_state}, {plants_and_care}, {flowers}, the silhouette at the entrance {entry_action}, the waterfall faintly visible in the distance, medium wide shot from outside the boundary. If the person never mentions a boundary, draw none. Defaults: medium-sized garden, no boundary.",
  },
  {
    id: "horse",
    title: "At",
    narration: [
      "Bahçeden çıkıyorsun ve yeniden çöle adım atıyorsun.",
      "Ayaklarının altında yine kum var.",
      "Çölde bir at var.",
    ].join("\n"),
    questions: ["Atı anlat.", "Ata yaklaşır mısın?", "Atla aranızda nasıl bir his var?"],
    hint: "Ona bak. Nefesini duyabiliyor musun? Gözlerine bak.",
    waiting: "Atın belirirken bir nefes al. Onunla biraz daha kal.",
    baseImage: "/scenes/horse.webp",
    imageInstruction:
      "back in the open desert under {sky_and_time}, a {size} {color} horse {action}, {tack: saddle / reins / bare}, {tethered_or_free}, {notices_figure}, the silhouette {approach: walking up to the horse / keeping distance / standing still}, the garden faintly visible far behind, medium shot, both figure and horse in frame. Defaults: medium-sized horse in neutral grey-brown, standing calmly a few steps away. This horse's size, colour and look carry into the next two scenes.",
  },
  {
    id: "storm",
    title: "Fırtına",
    narration: [
      "Atın yanındasın.",
      "Bir an havanın değiştiğini fark ediyorsun.",
      "Gökyüzü kararıyor. Bir fırtına çıkıyor ve sizi yakalıyor.",
      "Atla birlikte fırtınanın içine giriyorsunuz.",
    ].join("\n"),
    questions: [
      "Fırtınayı anlat.",
      "Fırtınaya girerken at nasıl davranıyor?",
      "Şu an ne hissediyorsun?",
    ],
    hint: "Rüzgârı hisset. Ne duyuyorsun?",
    // Containment line (always said) + the waiting line.
    waiting:
      "Fırtına ne kadar güçlü olursa olsun, birazdan dinecek. Sen buradasın. Fırtına belirirken ayaklarının yere bastığını hisset. Bir nefes al.",
    baseImage: "/scenes/storm.webp",
    imageInstruction:
      "the silhouette and the {size} {color} horse caught together inside a {storm_type} in the desert, {intensity}, the silhouette {person_reaction}, the horse {horse_behavior}, dramatic slightly tilted wide shot, natural weather only, no injury, no violence. Defaults: a swirling wind and sandstorm; figure and horse side by side.",
  },
  {
    id: "horizon",
    title: "Çölün Bitişi",
    narration: ["Fırtına yavaş yavaş diniyor. Hava duruluyor.", "Etrafına bakıyorsun."].join("\n"),
    // Script order: the horse question comes before the walk to the desert's edge,
    // so the walk (Geçiş + Giriş) is read as part of the second question.
    questions: [
      "At nerede?",
      "Yeniden yürümeye başlıyorsun. Bir süre sonra çölün bittiği yere geliyorsun. Çölün bittiği yerde ne var?",
      "Orada durup baktığında ne hissediyorsun?",
    ],
    hint: "Dur ve bak. Ne görüyorsun, ne duyuyorsun?",
    waiting: "Bu manzara belirirken bir nefes al. Burada biraz daha kal.",
    baseImage: "/scenes/horizon.webp",
    imageInstruction:
      "the edge where the desert ends, beyond it {what_lies_beyond}, calm sky after the storm, the silhouette {direction: walking toward it / standing still}, seen from behind, {horse_after_storm: the {color} horse beside the figure / far away in the distance / absent}, no other people, wide shot. If the person didn't say where the horse is, leave it out. Defaults: an open horizon in soft light; the figure stands at the edge.",
  },
];

/** Section 5: opening, spoken before scene 1. */
export const OPENING_LINES: string[] = [
  "Birazdan seninle kısa bir hayal oyunu oynayacağız.",
  "Rahat bir yere otur. Ayaklarını yere bas.",
  "İstersen gözlerini kapat, istemezsen önünde bir noktaya bak.",
  "Birlikte üç nefes alalım…",
  "Sorularımın doğru ya da yanlış cevabı yok. Aklına ilk gelen neyse onu söyle.",
  "Bir şeyi net göremezsen de sorun değil. Orada olsa nasıl olurdu diye düşünmen yeterli.",
  "İstediğin an durabiliriz.",
];

/** Section 7: grounding close, spoken after scene 9. */
export const CLOSING_LINES: string[] = [
  "Bu manzarayı olduğu gibi bırakabilirsin.",
  "Şimdi dikkatini nefesine getir. Birkaç nefes…",
  "Ayaklarının yere bastığını hisset. Oturduğun yeri hisset.",
  "Hazır olduğunda gözlerini aç ve bulunduğun yere dön.",
  "Hayal ettiklerin birazdan bir araya gelecek. Sonra her birinin sana ne anlatıyor olabileceğini birlikte okuyacağız.",
];

/** Section 7: added to the close if the flow was stopped because of strong distress. */
export const DISTRESS_CLOSING =
  "Bugün burada durmak doğru bir seçimdi. İçinde kıpırdayan bir şey olursa, bunu güvendiğin biriyle ya da bir uzmanla konuşmak iyi gelebilir.";

/** Sections 1.3 and 2.2: ready-made guide sentences. */
export const PHRASES = {
  dontKnow: "İlk gelen görüntü neyse o yeterli.",
  cantSee: "Görmek zorunda değilsin. Orada olsa nasıl olurdu diye düşünmen de yeterli.",
  nextScene: "Az önceki görüntüyü bir kenara bırak. Şimdi gözünün önüne ne geliyor?",
  revise: "Gördüğün buna benziyor mu? Değiştirmek istediğin tek bir şey var mı?",
  ok: "Tamam.",
  understand: "Anlıyorum.",
  pause: "Bir nefes alalım. İstersen burada biraz durabiliriz.",
  stormSoften: "İstersen fırtınanın biraz hafiflediğini hayal edebilirsin.",
} as const;

/** Section 2.1: shown before starting (not spoken). */
export const SAFETY_NOTE =
  "Bu bir hayal oyunu, tanı değildir. İstediğin an durabilirsin.";
export const CRISIS_NOTE =
  "Akut bir kriz yaşıyorsan bu deneyim şu an sana uygun değil. Acil durumda 112'yi ara.";

export function getScene(id: SceneId): Scene {
  const scene = scenes.find((s) => s.id === id);
  if (!scene) throw new Error(`Unknown scene: ${id}`);
  return scene;
}
