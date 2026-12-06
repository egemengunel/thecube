import { SAFETY_NOTE } from "@/content/scenes";

type ShareNav = {
  share?: (data: { title: string; text: string; url: string }) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

// TODO(therapist): confirm share wording. Reuses the therapist's SAFETY_NOTE for the framing.
export const SHARE_TEXT = `Küp: bir hayal oyunu. ${SAFETY_NOTE}`;

/** Shares ONLY the landing URL. Answers are personal and never part of the payload. */
export async function shareLanding({ url, nav }: { url: string; nav: ShareNav }): Promise<ShareOutcome> {
  try {
    if (nav.share) {
      await nav.share({ title: "Küp Testi", text: SHARE_TEXT, url });
      return "shared";
    }
    if (nav.clipboard) {
      await nav.clipboard.writeText(url);
      return "copied";
    }
    return "failed";
  } catch (e) {
    return e instanceof DOMException && e.name === "AbortError" ? "cancelled" : "failed";
  }
}
