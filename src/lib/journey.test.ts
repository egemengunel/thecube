import { describe, expect, it } from "vitest";
import { SCENE_ORDER } from "@/content/types";
import {
  ownWords,
  currentSceneIndex,
  isComplete,
  loadJourney,
  newJourney,
  saveJourney,
  withAnswer,
  withImage,
} from "./journey";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, String(v)),
  };
}

describe("journey", () => {
  it("newJourney has a session id and empty maps", () => {
    const j = newJourney();
    expect(j.sessionId.length).toBeGreaterThan(0);
    expect(j.answers).toEqual({});
    expect(j.images).toEqual({});
  });

  it("loadJourney round-trips what saveJourney saved", () => {
    const s = memoryStorage();
    const j = withImage(withAnswer(newJourney(), "room", "aydınlık"), "room", "https://x.fal.media/a.png");
    saveJourney(j, s);
    expect(loadJourney(s)).toEqual(j);
  });

  it("loadJourney keeps the stopped flag", () => {
    const s = memoryStorage();
    saveJourney({ ...newJourney(), stopped: true }, s);
    expect(loadJourney(s)?.stopped).toBe(true);
  });

  it("loadJourney returns null for missing, broken or wrong-shaped data", () => {
    const s = memoryStorage();
    expect(loadJourney(s)).toBeNull();
    s.setItem("kup.journey", "not json");
    expect(loadJourney(s)).toBeNull();
    s.setItem("kup.journey", JSON.stringify({ foo: 1 }));
    expect(loadJourney(s)).toBeNull();
  });

  it("withAnswer and withImage don't mutate their input", () => {
    const j = newJourney();
    const j2 = withAnswer(j, "cube", "cam");
    const j3 = withImage(j2, "cube", "u");
    expect(j.answers).toEqual({});
    expect(j2.images).toEqual({});
    expect(j3.answers.cube).toBe("cam");
    expect(j3.images.cube).toBe("u");
  });

  it("currentSceneIndex counts answered scenes in order", () => {
    let j = newJourney();
    expect(currentSceneIndex(j)).toBe(0);
    j = withAnswer(withAnswer(j, "room", "a"), "exit", "b");
    expect(currentSceneIndex(j)).toBe(2);
    expect(isComplete(j)).toBe(false);
    for (const id of SCENE_ORDER) j = withAnswer(j, id, "x");
    expect(currentSceneIndex(j)).toBe(SCENE_ORDER.length);
    expect(isComplete(j)).toBe(true);
  });
});

describe("distress marker", () => {
  it("survives a save and load", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as unknown as Storage;
    saveJourney({ ...newJourney(), stopped: true, distress: "risk" }, storage);
    expect(loadJourney(storage)?.distress).toBe("risk");
  });
});

describe("ownWords", () => {
  it("keeps only what the person wrote", () => {
    expect(ownWords("beyaz bir oda\nSoru: Odada ışık nasıl?\nCevap: loş\nDüzeltme: sarı olsun")).toBe("beyaz bir oda loş sarı olsun");
  });
});
