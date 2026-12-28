import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api-error";

const api = vi.hoisted(() => ({
  startAvatarUpload: vi.fn(),
  confirmAvatar: vi.fn(),
}));
const putFile = vi.hoisted(() => vi.fn());
vi.mock("@/lib/client-api", () => api);
vi.mock("@/lib/put-file", () => ({ putFile }));
const { toImageFile, uploadAvatar } = await import("./account-actions");

const target = { url: "https://kho.test/a", mime: "image/jpeg", ticket: "ve" };

beforeEach(() => {
  vi.resetAllMocks();
  api.startAvatarUpload.mockResolvedValue(target);
});

it("đổi data URL thành đúng những byte của ảnh", async () => {
  const file = toImageFile(`data:image/jpeg;base64,${btoa("\xff\xd8\x00")}`);
  expect(file.type).toBe("image/jpeg");
  expect([...new Uint8Array(await file.arrayBuffer())]).toEqual([255, 216, 0]);
});

it("xin đường dẫn, tải lên rồi mới xác nhận", async () => {
  const file = new Blob(["anh"]);
  await uploadAvatar(file);
  expect(api.startAvatarUpload).toHaveBeenCalledWith(3);
  expect(putFile).toHaveBeenCalledWith(target, file);
  expect(api.confirmAvatar).toHaveBeenCalledWith("ve");
});

it("chưa tải lên được thì không xác nhận", async () => {
  putFile.mockRejectedValue(new ApiError(0, "R2_UPLOAD_FAILED"));
  await expect(uploadAvatar(new Blob())).rejects.toThrow("R2_UPLOAD_FAILED");
  expect(api.confirmAvatar).not.toHaveBeenCalled();
});

it("vé đã dùng nghĩa là ảnh đã được lưu", async () => {
  api.confirmAvatar.mockRejectedValue(new ApiError(409, "AVATAR_TICKET_USED"));
  await expect(uploadAvatar(new Blob())).resolves.toBeUndefined();
});
