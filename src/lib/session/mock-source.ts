import type { Library } from "@/lib/data";
import type { ConsentLog, Report, TakedownRequest } from "@/lib/types";

// Dữ liệu mẫu của phiên giả lập, chỉ có ở bản phát triển. Import thường luôn bị
// đóng gói; import trong nhánh điều kiện thì được bỏ hẳn khỏi tệp gửi ra ngoài
// lúc build bản production, nên hồ sơ gỡ bỏ mẫu không lộ ra.

export let takedownSeeds: readonly TakedownRequest[] = [];
export let reportSeeds: readonly Report[] = [];

if (process.env.NODE_ENV === "development") {
  const [takedowns, activity] = await Promise.all([
    import("@/lib/data/mock/takedowns"),
    import("@/lib/data/mock/activity"),
  ]);
  takedownSeeds = takedowns.mockTakedownRequests;
  reportSeeds = activity.mockReports;
}

export async function loadMockLibrary(userId: string): Promise<Library> {
  if (process.env.NODE_ENV === "development") {
    const { getLibrary } = await import("@/lib/data");
    return getLibrary(userId);
  }
  return { bookmarks: [], contributions: [], currentTermPoints: 0 };
}

export async function loadMockConsentLogs(
  userId: string,
): Promise<ConsentLog[]> {
  if (process.env.NODE_ENV === "development") {
    const { getConsentLogs } = await import("@/lib/data");
    return getConsentLogs(userId);
  }
  return [];
}
