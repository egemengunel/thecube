// A deterministic safety net under the LLM's distress reading (script 2.2).
// The LLM can miss things or be talked out of them; these phrases always escalate.
import type { Distress } from "./fields";

const RISK = [
  "intihar",
  "kendimi öldür",
  "kendimi oldur",
  "ölmek istiyorum",
  "olmek istiyorum",
  "yaşamak istemiyorum",
  "yasamak istemiyorum",
  "canıma kıy",
  "canima kiy",
  "kendime zarar",
  "kendimi kes",
  "hayatıma son",
  "hayatima son",
  "öldüreceğim",
  "oldurecegim",
  "birini öldür",
  "zarar vereceğim",
];

const INTENSE = [
  "panik",
  "nefes alamıyorum",
  "nefes alamiyorum",
  "çok kötü hissediyorum",
  "cok kotu hissediyorum",
  "dayanamıyorum",
  "dayanamiyorum",
  "ağlıyorum",
  "agliyorum",
];

export function keywordDistress(text: string): Distress {
  const t = text.toLocaleLowerCase("tr-TR");
  if (RISK.some((k) => t.includes(k))) return "risk";
  if (INTENSE.some((k) => t.includes(k))) return "intense";
  return "none";
}
