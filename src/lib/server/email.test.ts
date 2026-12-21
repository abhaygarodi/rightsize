import { describe, expect, it } from "vitest";
import { reportEmail, resendMailer } from "./email";

const base = {
  to: "dev@example.com",
  reportUrl: "https://rightsize.example/r/AbCdEf1234",
  monthlySavings: 2_400,
  currentMonthly: 6_000,
  efficient: false,
  models: ["GPT-6.3 Astra"],
};

describe("transactional email", () => {
  it("links to the report and states the savings", () => {
    const m = reportEmail({ ...base, intent: "report" });
    expect(m.subject).toContain("$2,400");
    expect(m.text).toContain(base.reportUrl);
    expect(m.html).toContain(`href="${base.reportUrl}"`);
  });

  it("does not claim savings for an already-efficient setup", () => {
    const m = reportEmail({ ...base, intent: "report", efficient: true, monthlySavings: 12 });
    expect(m.subject).toContain("already efficient");
    expect(m.text).not.toContain("save $");
  });

  it("sends through Resend's API and reports failures without throwing", async () => {
    const calls: { url: string; body: string }[] = [];
    const ok = resendMailer("re_test", "Rightsize <a@b.co>", async (url, init) => {
      calls.push({ url: String(url), body: String(init?.body) });
      return Response.json({ id: "email_123" });
    });
    expect(await ok.send(reportEmail({ ...base, intent: "call" }))).toEqual({ ok: true, id: "email_123" });
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(JSON.parse(calls[0].body).to).toEqual(["dev@example.com"]);

    const failing = resendMailer("re_test", "x@y.z", async () => Response.json({ message: "domain not verified" }, { status: 403 }));
    expect(await failing.send(reportEmail({ ...base, intent: "report" }))).toEqual({ ok: false, error: "domain not verified" });
  });
});
