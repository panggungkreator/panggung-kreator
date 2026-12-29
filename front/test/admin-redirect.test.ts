import { getRedirectUrl, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("admin redirects", () => {
  it.each([
    ["https://www.panggungkreator.com/admin", "https://admin.panggungkreator.com/"],
    ["https://www.panggungkreator.com/admin/payment?order=123", "https://admin.panggungkreator.com/payment?order=123"],
    ["https://panggungkreator.com/admin", "https://admin.panggungkreator.com/"],
    ["https://admin.panggungkreator.com/admin/payment", null],
    ["http://localhost:3000/admin", null],
    ["https://www.panggungkreator.com/admin-guide", null],
  ])("routes %s", async (url, destination) => {
    const response = await unstable_getResponseFromNextConfig({
      nextConfig,
      url,
      headers: { host: new URL(url).host },
    });

    expect(getRedirectUrl(response)).toBe(destination);
    if (destination) expect(response.status).toBe(307);
  });
});
