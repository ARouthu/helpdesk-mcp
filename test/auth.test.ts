import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { escapeHtml, pkcePair, readCookie, s256Challenge, safeEqual, setCookie } from "../src/auth/util.js";

describe("auth helpers", () => {
  it("computes the PKCE S256 challenge from RFC 7636, appendix B", async () => {
    assert.equal(
      await s256Challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  it("generates URL-safe, unique PKCE pairs", async () => {
    const a = await pkcePair();
    const b = await pkcePair();
    assert.match(a.verifier, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(a.verifier, b.verifier);
    assert.equal(a.challenge, await s256Challenge(a.verifier));
  });

  it("sets hardened cookies and reads them back", () => {
    const header = setCookie("s", "abc", 600);
    for (const attr of ["HttpOnly", "Secure", "SameSite=Lax", "Max-Age=600"]) assert.ok(header.includes(attr));
    const req = new Request("https://x.test", { headers: { Cookie: "a=1; s=abc; b=2" } });
    assert.equal(readCookie(req, "s"), "abc");
    assert.equal(readCookie(req, "missing"), null);
  });

  it("escapes HTML on the consent page", () => {
    assert.equal(escapeHtml(`<script>alert("x")</script>`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  });

  it("compares tokens safely", () => {
    assert.equal(safeEqual("abc", "abc"), true);
    assert.equal(safeEqual("abc", "abd"), false);
    assert.equal(safeEqual("abc", "abcd"), false);
  });
});
