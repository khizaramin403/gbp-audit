import { afterEach, describe, expect, it, vi } from "vitest";
import { createAudit, fetchReportPdf, filenameFromDisposition } from "@/lib/api";

const respond = (body, init) => new Response(typeof body === "string" ? body : JSON.stringify(body), init);
const mockFetch = (...replies) => {
  const mock = vi.fn();
  for (const reply of replies) {
    if (reply instanceof Error) mock.mockRejectedValueOnce(reply);
    else mock.mockResolvedValueOnce(reply);
  }
  vi.stubGlobal("fetch", mock);
  return mock;
};

afterEach(() => vi.unstubAllGlobals());

describe("error handling", () => {
  it.each([[429, "busy"], [500, "server"], [502, "server"], [503, "server"], [504, "server"]])(
    "maps %i to %s",
    async (status, kind) => {
      mockFetch(respond({ detail: "x" }, { status }));
      await expect(createAudit({})).rejects.toMatchObject({ kind });
    },
  );

  it.each(["guest_limit", "user_limit", "site_limit"])("tells the %s apart from a busy AI service", async (code) => {
    mockFetch(respond({ detail: { code, message: "x" } }, { status: 429 }));
    await expect(createAudit({})).rejects.toMatchObject({ kind: code, message: expect.stringContaining("tomorrow") });
  });

  it.each([[401, "session"], [404, "not_found"]])("maps %i to %s", async (status, kind) => {
    mockFetch(respond({}, { status }));
    await expect(createAudit({})).rejects.toMatchObject({ kind });
  });

  it("maps 422 messages to field names", async () => {
    mockFetch(respond({ detail: [{ loc: ["body", "rating"], msg: "Too high" }] }, { status: 422 }));
    await expect(createAudit({})).rejects.toMatchObject({ kind: "validation", fieldErrors: { rating: "Too high" } });
  });

  it("survives a 422 body it does not understand", async () => {
    mockFetch(respond("not json", { status: 422 }));
    await expect(createAudit({})).rejects.toMatchObject({ kind: "validation", fieldErrors: {} });
  });

  it("reports an unreachable server", async () => {
    mockFetch(new TypeError("failed"), new TypeError("failed"));
    await expect(createAudit({})).rejects.toMatchObject({ kind: "network" });
  });

  it("reports a server error when a crash hides the response but the server is up", async () => {
    mockFetch(new TypeError("failed"), respond({ status: "ok" }));
    await expect(createAudit({})).rejects.toMatchObject({ kind: "server" });
  });
});

describe("sign-in", () => {
  it("sends the token only when there is one, and returns the saved id", async () => {
    const mock = mockFetch(respond({ score: 1 }, { headers: { "X-Audit-Id": "abc" } }), respond({ score: 1 }));
    expect(await createAudit({}, async () => "token")).toEqual({ report: { score: 1 }, savedId: "abc" });
    expect((await createAudit({}, async () => null)).savedId).toBeNull();
    expect(mock.mock.calls[0][1].headers.Authorization).toBe("Bearer token");
    expect(mock.mock.calls[1][1].headers.Authorization).toBeUndefined();
  });
});

describe("PDF", () => {
  it("posts the report unchanged and reads the filename", async () => {
    const report = { score: 34 };
    const mock = mockFetch(respond("%PDF", { headers: { "Content-Disposition": 'attachment; filename="gbp-audit-ali.pdf"' } }));
    expect((await fetchReportPdf(report)).filename).toBe("gbp-audit-ali.pdf");
    expect(JSON.parse(mock.mock.calls[0][1].body)).toEqual(report);
  });

  it("falls back to a default filename", () => expect(filenameFromDisposition(null)).toBe("gbp-audit.pdf"));
});
