// The "Görsel motoru için" part of each scene card in docs/content/gorev-1-rehber-senaryosu.md
// (Dr. M. Begümhan Alabay, Görev 1, v1.0): which details the image needs, the follow-up
// question for each (verbatim, Turkish), the neutral defaults and the English prompt template.
//
// No person is drawn (team decision 2026-12-06): every image is what the person sees from their
// own eyes, so the person's actions become the camera's position and view. Action fields are
// therefore extracted as "-ing" phrases that complete "seen by someone …".
//
// Follow-ups are only asked for required details the person hasn't mentioned, at most
// MAX_FOLLOW_UPS per scene (script 1.2 rule 6). Required details that Dev A's flow always
// asks anyway (e.g. "Ata yaklaşır mısın?") have no follow-up here.
import type { SceneId } from "@/content/types";

export const MAX_FOLLOW_UPS = 3;

export type FieldSpec = {
  key: string; // matches the {placeholder} in the template
  required: boolean;
  /** What to extract, for the LLM (EN). */
  describe: string;
  /** Verbatim follow-up question (TR) for a missing required detail. */
  followUp?: string;
  /** EN text used when the person didn't say it. Omit to leave the placeholder empty. */
  fallback?: string;
  /** "default" = a neutral value from the script; "carry" = continuity with the previous image. */
  fallbackKind?: "default" | "carry";
};

export type SceneCard = {
  id: SceneId;
  fields: FieldSpec[];
  template: string;
  /** Continuity instruction about the last reference image (script 3.3). */
  carry: string;
};

const SAME_SKY: FieldSpec = {
  key: "sky_and_time",
  required: false,
  describe: "the sky and time of day, only if the person mentions a change",
  fallback: "the same sky and time of day as in the last reference image",
  fallbackKind: "carry",
};

export const SCENE_CARDS: Record<SceneId, SceneCard> = {
  room: {
    id: "room",
    fields: [
      { key: "light", required: true, describe: "the light in the room (bright, dim, where it comes from)", followUp: "Odada ışık nasıl?", fallback: "soft diffuse light", fallbackKind: "default" },
      { key: "size", required: true, describe: "how big the room feels", followUp: "Oda sana göre ne kadar büyük?", fallback: "medium-sized", fallbackKind: "default" },
      { key: "wall_texture", required: false, describe: "the walls' texture or material" },
      { key: "temperature_feel", required: false, describe: "warm or cold feeling of the room" },
      // The reference photo has a bed: it is drawn only if the person puts one (or anything) in the room.
      { key: "room_objects", required: false, describe: "objects or furniture the person says are in the room (a bed, a chair...), with any detail they give; null if they mention none", fallback: "completely empty, no furniture and no objects", fallbackKind: "default" },
    ],
    template:
      "a seamless white room with no doors and no windows, {room_objects}, {light}, the room feels {size}, {wall_texture}, {temperature_feel}, seen from eye level by someone standing in the middle of the room, wide interior view, one-point perspective",
    carry: "",
  },
  exit: {
    id: "exit",
    fields: [
      { key: "exit_form", required: true, describe: "what the exit looks like and how it appeared", followUp: "Çıkış nasıl ortaya çıktı?", fallback: "a rectangular opening in the wall with light seeping through", fallbackKind: "default" },
      { key: "action", required: true, describe: "what the person does to get out, as an -ing phrase (walking through it, pushing it open, climbing out...)", followUp: "Çıkmak için ne yapıyorsun?", fallback: "walking toward it", fallbackKind: "default" },
      { key: "exit_size", required: false, describe: "the size of the exit" },
      { key: "exit_light", required: false, describe: "light coming from the exit" },
    ],
    template:
      "the same white room, an exit appears: {exit_form}, {exit_size}, {exit_light}, seen from eye level by someone {action}, the exit in the center of the view, light coming through the opening",
    carry: "This is the same room as in the last reference image: keep its walls, light and anything in it.",
  },
  desert: {
    id: "desert",
    fields: [
      { key: "sky_and_time", required: true, describe: "the sky and time of day", followUp: "Gökyüzü nasıl?", fallback: "clear sky, soft midday light", fallbackKind: "default" },
      { key: "temperature_feel", required: false, describe: "how the air feels (hot, cool...)" },
      { key: "sand_detail", required: false, describe: "how the sand or ground looks" },
    ],
    template:
      "a vast endless empty desert, {sky_and_time}, {temperature_feel}, {sand_detail}, seen from eye level by someone standing alone in it, wide view, low horizon",
    carry: "",
  },
  cube: {
    id: "cube",
    fields: [
      { key: "shape", required: true, describe: "the object's shape, in the person's own word (never assume a cube)", followUp: "Nasıl bir şekli var?", fallback: "a plain object with vague outlines", fallbackKind: "default" },
      { key: "size_relative_to_figure", required: true, describe: "how big it is next to the person, as a visual phrase (e.g. 'taller than a person', 'small enough to hold')", followUp: "Yanında durunca ne kadar büyük?", fallback: "about human-sized", fallbackKind: "default" },
      { key: "material", required: true, describe: "what it seems to be made of", followUp: "Neyden yapılmış gibi?", fallback: "a matte grey material", fallbackKind: "default" },
      { key: "position", required: true, describe: "where it is: on the sand, buried, floating...", followUp: "Nerede duruyor?", fallback: "resting on the sand", fallbackKind: "default" },
      { key: "color", required: false, describe: "its colour" },
      { key: "transparency", required: false, describe: "whether you can see inside / transparent or opaque" },
      { key: "inside", required: false, describe: "what is inside (empty, full, something)" },
      { key: "surface", required: false, describe: "surface texture (smooth, rough...)" },
      { key: "motion", required: false, describe: "still or moving" },
      SAME_SKY,
    ],
    template:
      "in the desert under {sky_and_time}, an object shaped like {shape}, {size_relative_to_figure}, made of {material}, {color}, {transparency}, {inside}, {surface}, {position}, {motion}, seen from eye level by someone standing a few steps away looking at it, the object in the center of the view",
    carry: "Keep the sky, time of day, light and palette of the last reference image.",
  },
  waterfall: {
    id: "waterfall",
    fields: [
      { key: "height", required: true, describe: "how tall the waterfall is", followUp: "Başını kaldırıp baktığında ne kadar yüksek?", fallback: "of medium height", fallbackKind: "default" },
      { key: "flow", required: true, describe: "how the water flows (roaring, trickling...)", followUp: "Su nasıl akıyor?", fallback: "flowing steadily", fallbackKind: "default" },
      { key: "proximity_and_action", required: true, describe: "how close the person goes and what they do, as an -ing phrase (watching it from a distance, standing at its edge, stepping under the water...); never nudity", followUp: "Şelaleye ne kadar yaklaşıyorsun? Ne yapıyorsun?", fallback: "standing a few steps away", fallbackKind: "default" },
      { key: "width", required: false, describe: "how wide it is" },
      { key: "clarity", required: false, describe: "how the water looks (clear, murky, foamy)" },
      SAME_SKY,
    ],
    template:
      "a waterfall in the middle of the desert under {sky_and_time}, {height}, {width}, water {flow}, {clarity}, seen by someone {proximity_and_action}, looking up at the falling water",
    carry: "Keep the sky, time of day, light and palette of the last reference image.",
  },
  garden: {
    id: "garden",
    fields: [
      { key: "size", required: true, describe: "how big the garden is", followUp: "Bahçe ne kadar büyük?", fallback: "medium-sized", fallbackKind: "default" },
      { key: "boundary", required: true, describe: "the garden's boundary (fence, wall, none) with its height and material; null if never mentioned, 'no boundary' only if the person says there is none", followUp: "Bahçenin bir sınırı var mı? Varsa nasıl?", fallback: "no boundary", fallbackKind: "default" },
      { key: "entry_action", required: true, describe: "how the person enters the garden, as an -ing phrase (opening the gate, climbing over the wall, stepping in...)", followUp: "Bahçeye nasıl giriyorsun?", fallback: "standing at the entrance", fallbackKind: "default" },
      { key: "gate_state", required: false, describe: "the gate: open, closed, locked, none" },
      { key: "plants_and_care", required: false, describe: "what grows there and whether it is tended or wild" },
      { key: "flowers", required: false, describe: "flowers: how many, what colour" },
      SAME_SKY,
    ],
    template:
      "a garden opening up in the desert under {sky_and_time}, the garden is {size}, {boundary}, {gate_state}, {plants_and_care}, {flowers}, seen from eye level by someone at the entrance {entry_action}, the waterfall faintly visible in the distance",
    carry: "Keep the sky, time of day, light and palette of the last reference image.",
  },
  horse: {
    id: "horse",
    fields: [
      { key: "size", required: true, describe: "how big the horse is", followUp: "Ne kadar büyük?", fallback: "medium-sized", fallbackKind: "default" },
      { key: "color", required: true, describe: "the horse's colour; Turkish horse-colour words count (doru = bay, reddish-brown with black mane; al = chestnut; yağız = black; kır = grey; demir kırı = dark dapple grey; kula = dun; alaca = piebald)", followUp: "Ne renk?", fallback: "neutral grey-brown", fallbackKind: "default" },
      { key: "action", required: true, describe: "what the horse is doing, as an -ing phrase", followUp: "Ne yapıyor?", fallback: "standing calmly", fallbackKind: "default" },
      // Always asked by the flow ("Ata yaklaşır mısın?"), so no follow-up.
      { key: "approach", required: true, describe: "whether the person walks up to the horse, keeps distance or stands still, as an -ing phrase (walking up to it, keeping a distance, standing still...)", fallback: "standing a few steps away", fallbackKind: "default" },
      { key: "tack", required: false, describe: "saddle, reins or bare" },
      { key: "tethered_or_free", required: false, describe: "tied up or free" },
      { key: "notices_figure", required: false, describe: "whether the horse notices the person, as a visual phrase (e.g. 'looking straight at the viewer', 'not noticing anyone')" },
      SAME_SKY,
    ],
    template:
      "back in the open desert under {sky_and_time}, a {size} {color} horse {action}, {tack}, {tethered_or_free}, {notices_figure}, seen from eye level by someone {approach}, the garden faintly visible far behind, the horse fully in view",
    carry: "Keep the sky, time of day, light and palette of the last reference image.",
  },
  storm: {
    id: "storm",
    fields: [
      { key: "storm_type", required: true, describe: "what kind of storm (sand, rain, thunder, wind...)", followUp: "Ne tür bir fırtına bu?", fallback: "swirling wind and sandstorm", fallbackKind: "default" },
      { key: "person_reaction", required: true, describe: "what the person does inside the storm, as an -ing phrase (sheltering behind the horse, riding the horse, standing still...)", followUp: "Fırtınanın içinde sen ne yapıyorsun?", fallback: "standing beside the horse", fallbackKind: "default" },
      // Always asked by the flow ("Fırtınaya girerken at nasıl davranıyor?").
      { key: "horse_behavior", required: true, describe: "how the horse behaves entering the storm, as an -ing phrase", fallback: "staying close", fallbackKind: "default" },
      { key: "intensity", required: false, describe: "how strong the storm is" },
    ],
    template:
      "inside a {storm_type} in the desert, {intensity}, seen by someone {person_reaction}, the same horse close by {horse_behavior}, dramatic slightly tilted view, natural weather only, no injury, no violence",
    carry: "The horse must look exactly like the horse in the last reference image (same size, colour and look). The sky is darkened by the storm.",
  },
  horizon: {
    id: "horizon",
    fields: [
      // Always asked by the flow ("At nerede?"). Not said → the horse is left out (script).
      { key: "horse_after_storm", required: true, describe: "where the horse is after the storm, as an image phrase: 'the horse standing close by', 'the horse far away in the distance', or 'no horse' if it is gone" },
      { key: "what_lies_beyond", required: true, describe: "what is where the desert ends (sea, city, greenery, empty horizon...)", followUp: "Orada ne var?", fallback: "an open horizon in soft light", fallbackKind: "default" },
      { key: "direction", required: true, describe: "whether the person walks toward it or stands still, as an -ing phrase (walking toward it, standing still at the edge...)", followUp: "Oraya doğru gidiyor musun?", fallback: "standing at the edge", fallbackKind: "default" },
    ],
    template:
      "the edge where the desert ends, beyond it {what_lies_beyond}, calm sky after the storm, seen from eye level by someone {direction}, {horse_after_storm}, wide view",
    carry: "If a horse appears, it must look exactly like the horse in the last reference image. The storm is over: calm sky.",
  },
};

export function getCard(id: SceneId): SceneCard {
  return SCENE_CARDS[id];
}
