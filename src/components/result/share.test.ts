import { describe, expect, it, vi } from "vitest";
import { SHARE_TEXT, shareLanding } from "./share";

const url = "https://kup.example";

describe("shareLanding", () => {
  it("shares only the landing URL, never the answers", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareLanding({ url, nav: { share } })).toBe("shared");
    const payload = share.mock.calls[0][0];
    expect(payload.url).toBe(url);
    expect(Object.keys(payload).sort()).toEqual(["text", "title", "url"]);
  });

  it("frames the game as not a diagnosis in the share text", () => {
    expect(SHARE_TEXT).toMatch(/tanı değil/);
  });

  it("falls back to the clipboard when share is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareLanding({ url, nav: { clipboard: { writeText } } })).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it("reports cancelled when the user dismisses the share sheet", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("dismissed", "AbortError"));
    expect(await shareLanding({ url, nav: { share } })).toBe("cancelled");
  });

  it("reports failed when nothing works", async () => {
    expect(await shareLanding({ url, nav: {} })).toBe("failed");
  });
});
