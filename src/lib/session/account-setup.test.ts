import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./mock-mode", () => ({ isMockMode: true }));

/** Môi trường test là node, nên localStorage là một Map. */
const stored = new Map<string, string>();
vi.stubGlobal("window", {
  localStorage: new Proxy(
    {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    },
    {
      ownKeys: () => [...stored.keys()],
      getOwnPropertyDescriptor: () => ({
        enumerable: true,
        configurable: true,
      }),
    },
  ),
});

const { TERMS_VERSION } = await import("@/lib/legal");
const { resetMockStores } = await import("./browser-store");
const { acceptTerms, removeAccountData, withdrawConsent } =
  await import("./account-setup");
const { detachConsentLogs } = await import("./consent-logs");

const readJson = (key: string): Record<string, unknown> =>
  JSON.parse(stored.get(key) ?? "{}");
const readLogs = () =>
  Object.values(readJson("vnudocs:mock-consent-logs")) as {
    userId: string;
    docType: string;
    action: string;
    version: string;
  }[];

beforeEach(() => resetMockStores([]));

describe("rút và đồng ý lại", () => {
  it("rút đồng ý thì phiên bản đã đồng ý không còn hiệu lực", () => {
    withdrawConsent("a");
    expect(readJson("vnudocs:mock-consents")["a"]).not.toBe(TERMS_VERSION);
    expect(readLogs()).toMatchObject([
      { userId: "a", docType: "privacy", action: "withdrawn" },
    ]);
  });

  it("đồng ý lại thì ghi thêm chứ không xóa dòng cũ", () => {
    withdrawConsent("a");
    acceptTerms("a");
    expect(readJson("vnudocs:mock-consents")["a"]).toBe(TERMS_VERSION);
    expect(readLogs().map(({ action }) => action)).toEqual([
      "withdrawn",
      "accepted",
      "accepted",
    ]);
    expect(readLogs().every(({ version }) => version === TERMS_VERSION)).toBe(
      true,
    );
  });

  it("không đụng tới người khác", () => {
    acceptTerms("a");
    withdrawConsent("b");
    expect(readJson("vnudocs:mock-consents")["a"]).toBe(TERMS_VERSION);
  });
});

describe("xóa tài khoản", () => {
  it("giữ nhật ký đồng ý nhưng tách khỏi tài khoản", () => {
    acceptTerms("a");
    detachConsentLogs("a");
    removeAccountData("a", "anonymize");
    expect(readLogs()).toHaveLength(2);
    expect(readLogs().some(({ userId }) => userId === "a")).toBe(false);
    expect(readJson("vnudocs:mock-consents")).toEqual({});
  });
});

describe("resetMockStores", () => {
  it("giữ lại khóa được chỉ định và khóa không phải giả lập", () => {
    stored.set("vnudocs:mock-role", "student");
    stored.set("theme", "light");
    acceptTerms("a");
    resetMockStores(["vnudocs:mock-role"]);
    expect([...stored.keys()].toSorted()).toEqual([
      "theme",
      "vnudocs:mock-role",
    ]);
  });
});
