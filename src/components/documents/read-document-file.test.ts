import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FileError, loadDocumentFile } from "./read-document-file";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => vi.resetAllMocks());

const document = { id: "d1", format: "code", extension: "py" } as const;
const reply = (body: string, status = 200) =>
  fetchMock.mockImplementationOnce(async () => new Response(body, { status }));
const giveUrl = (url: string) => reply(JSON.stringify({ url, expiresIn: 60 }));
const getUrls = () => fetchMock.mock.calls.map(([url]) => url);
const catchProblem = async (action: "view" | "download" = "view") => {
  const error = await loadDocumentFile(document, action).catch(
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(FileError);
  return error as FileError;
};

describe("mở và tải tệp thật", () => {
  it("mở xem dùng /view, tải xuống dùng /download", async () => {
    giveUrl("https://kho/xem");
    reply("a");
    const { bytes, fileName } = await loadDocumentFile(document, "view");
    expect(new TextDecoder().decode(bytes)).toBe("a");
    expect(fileName).toBe("d1.py");
    giveUrl("https://kho/tai");
    reply("a");
    await loadDocumentFile(document, "download");
    expect(getUrls()).toEqual([
      "/api/documents/d1/view",
      "https://kho/xem",
      "/api/documents/d1/download",
      "https://kho/tai",
    ]);
  });

  it("địa chỉ hết hạn thì xin lại đúng một lần", async () => {
    giveUrl("https://kho/cu");
    reply("", 403);
    giveUrl("https://kho/moi");
    reply("b");
    const { bytes } = await loadDocumentFile(document, "view");
    expect(new TextDecoder().decode(bytes)).toBe("b");

    fetchMock.mockClear();
    for (let time = 0; time < 2; time += 1) {
      giveUrl("https://kho/cu");
      reply("", 403);
    }
    expect((await catchProblem()).problem).toBe("network");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("tài liệu bị gỡ hoặc tệp không còn thì báo không tìm thấy", async () => {
    reply('{"error":"DOCUMENT"}', 404);
    expect((await catchProblem()).problem).toBe("missing");
    giveUrl("https://kho/mat");
    reply("", 404);
    expect((await catchProblem()).problem).toBe("missing");
  });

  it("máy chủ báo lý do thì giữ câu nói rõ cần làm gì", async () => {
    reply('{"error":"RATE_LIMIT"}', 429);
    const { problem, detail } = await catchProblem("download");
    expect(problem).toBe("network");
    expect(detail).toContain("Chờ một phút");
  });

  it("mất mạng thì không coi là tệp hỏng", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect((await catchProblem()).problem).toBe("network");
  });
});
