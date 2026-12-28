import { describe, expect, it } from "vitest";
import {
  getAdminDocuments,
  getAdminMissingCourses,
  getAdminOverview,
  getCourseBySlug,
  getCourses,
  getDispute,
  getDocumentById,
  getDocuments,
  getLeaderboard,
  getLibrary,
  getPublishedDocumentCounts,
  getRankingTerms,
  getRelatedDocuments,
  getSchoolsWithCourses,
  searchAll,
} from "./sample";
import {
  mockBookmarks,
  mockDocumentRequests,
  mockReports,
} from "./mock/activity";
import { mockConsentLogs } from "./mock/consents";
import { mockDocuments } from "./mock/documents";
import { MOCK_NOW } from "./mock/now";
import { mockTakedownRequests } from "./mock/takedowns";
import { mockUsers } from "./mock/users";
import { mockVotes } from "./mock/votes";
import { schools } from "../labels";
import { courses } from "./courses";

const unpublished = mockDocuments.filter(
  ({ status }) => status !== "published",
);

describe("hàm công khai chỉ trả tài liệu published", () => {
  it("dữ liệu mẫu có đủ các trạng thái chưa công khai", () => {
    expect(new Set(unpublished.map(({ status }) => status))).toEqual(
      new Set(["uploading", "pending", "rejected", "hidden", "removed"]),
    );
  });

  it("getDocuments", async () => {
    const all = await getDocuments();
    expect(all).toHaveLength(mockDocuments.length - unpublished.length);
    expect(all.every(({ status }) => status === "published")).toBe(true);
  });

  it.each(unpublished.map(({ id, status }) => [id, status]))(
    "getDocumentById và getRelatedDocuments với %s (%s)",
    async (id) => {
      expect(await getDocumentById(id)).toBeNull();
      expect(await getRelatedDocuments(id)).toEqual([]);
    },
  );

  it("searchAll và getRelatedDocuments", async () => {
    const { documents } = await searchAll("mẫu");
    expect(documents.length).toBeGreaterThan(0);
    const related = (
      await Promise.all(documents.map(({ id }) => getRelatedDocuments(id, 50)))
    ).flat();
    for (const { status } of [...documents, ...related]) {
      expect(status).toBe("published");
    }
  });

  it("tài liệu đã lưu nhưng bị ẩn thì không hiện trong mục đã lưu", async () => {
    const { bookmarks } = await getLibrary("user-01");
    expect(bookmarks.map(({ id }) => id)).not.toContain("tai-lieu-mau-28");
    expect(bookmarks.length).toBeGreaterThan(0);
  });
});

describe("getPublishedDocumentCounts", () => {
  it("đếm đúng số tài liệu published của từng môn", async () => {
    const counts = await getPublishedDocumentCounts();
    for (const { slug } of courses) {
      const documents = await getDocuments({ courseSlug: slug });
      expect(counts[slug] ?? 0).toBe(documents.length);
    }
    expect(counts["uet-cs1058"]).toBe(5);
  });

  it("môn chỉ có tài liệu chưa công khai thì không được đếm", async () => {
    const counts = await getPublishedDocumentCounts();
    const publishedSlugs = new Set(
      mockDocuments
        .filter(({ status }) => status === "published")
        .map(({ courseSlug }) => courseSlug),
    );
    expect(new Set(Object.keys(counts))).toEqual(publishedSlugs);
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(
      mockDocuments.length - unpublished.length,
    );
  });
});

describe("tra cứu", () => {
  it("chỉ hiện trường đã có môn học", async () => {
    expect(await getSchoolsWithCourses()).toEqual(
      schools.filter((school) => school !== "OTHER"),
    );
  });

  it("lọc môn theo năm và từ khóa", async () => {
    expect(await getCourses({ year: "1" })).toHaveLength(20);
    const husCourses = await getCourses({ school: "HUS" });
    expect(new Set(husCourses.map(({ school }) => school))).toEqual(
      new Set(["HUS"]),
    );
    expect((await getCourses({ query: "ctdl" }))[0]?.code).toBe("UET.CS1058");
    expect((await getCourseBySlug("uet-cs1058"))?.code).toBe("UET.CS1058");
    expect(await getCourseBySlug("khong-co")).toBeNull();
  });

  it("lọc và sắp xếp tài liệu", async () => {
    const documents = await getDocuments({
      courseSlug: "uet-cs1058",
      sort: "upvotes",
    });
    const upvotes = documents.map((document) => document.upvotes);
    expect(upvotes).toEqual(upvotes.toSorted((a, b) => b - a));
    expect(await getDocuments({ type: "exam", limit: 2 })).toHaveLength(2);
  });

  it.each([
    ["ctdl", "UET.CS1058"],
    ["gt1", "UET.MAT1050"],
    ["co so du lieu", "UET.IS2099"],
    ["Cơ Sở Dữ Liệu", "UET.IS2099"],
  ])("tìm không dấu và tên tắt: %s", async (query, code) => {
    const { courses: matched, documents } = await searchAll(query);
    expect(matched[0]?.code).toBe(code);
    expect(documents.some(({ course }) => course.code === code)).toBe(true);
  });

  it.each(["%", "&", "<b>zzz</b>", "\\", "(", "khong co mon nay"])(
    "từ khóa không khớp hoặc chỉ có ký hiệu: %s",
    async (query) => {
      expect(await searchAll(query)).toEqual({ courses: [], documents: [] });
    },
  );

  it("từ khóa trống không trả kết quả", async () => {
    expect(await searchAll(" ")).toEqual({ courses: [], documents: [] });
  });

  it("tài liệu liên quan cùng môn và không gồm chính nó", async () => {
    const related = await getRelatedDocuments("tai-lieu-mau-01");
    expect(related.length).toBeGreaterThan(0);
    for (const { id, courseSlug } of related) {
      expect(id).not.toBe("tai-lieu-mau-01");
      expect(courseSlug).toBe("uet-cs1058");
    }
  });
});

describe("bảng xếp hạng, tủ tài liệu, admin", () => {
  it("dữ liệu mẫu nằm trong nửa đầu năm 2027", async () => {
    const terms = await getRankingTerms();
    expect(terms).toEqual([{ year: 2027, half: 1 }]);
    for (const term of terms) {
      const board = await getLeaderboard({ term });
      expect(board.length).toBeGreaterThan(2);
      const ids = board.map(({ userId }) => userId);
      for (const hidden of ["user-05", "user-09", "user-10", "user-11"]) {
        expect(ids).not.toContain(hidden);
      }
    }
  });

  it("số vote hiển thị bỏ vote của tài khoản khóa vĩnh viễn", async () => {
    const raw = mockVotes.filter(
      ({ documentId, value }) =>
        documentId === "tai-lieu-mau-01" && value === 1,
    );
    const voters = raw.map(({ userId }) => userId);
    expect(voters).toEqual(expect.arrayContaining(["user-09", "user-10"]));
    const document = await getDocumentById("tai-lieu-mau-01");
    expect(document?.upvotes).toBe(raw.length - 1);
  });

  it("tài liệu bị từ chối có số ngày còn lại", async () => {
    const { contributions } = await getLibrary("user-01");
    const rejected = contributions.find(
      ({ document }) => document.status === "rejected",
    );
    expect(rejected?.daysUntilDeletion).toBe(14);
  });

  it("chỉ người đăng xem được hồ sơ tranh chấp", async () => {
    expect((await getDispute("go-bai-mau-03", "user-01"))?.document.id).toBe(
      "tai-lieu-mau-28",
    );
    expect(await getDispute("go-bai-mau-03", "user-02")).toBeNull();
  });

  it("số liệu cho admin", async () => {
    expect(await getAdminOverview()).toEqual({
      pendingDocuments: 3,
      openReports: 2,
      openTakedowns: 3,
    });
    expect(await getAdminDocuments()).toHaveLength(3);
    const [first] = await getAdminMissingCourses();
    expect(first?.course.slug).toBe("uet-cs3136");
    expect(first?.requestCount).toBe(3);
  });
});

describe("dữ liệu mẫu nhất quán", () => {
  const userIds = new Set(mockUsers.map(({ id }) => id));
  const documentsById = new Map(mockDocuments.map((item) => [item.id, item]));
  const slugs = new Set(courses.map(({ slug }) => slug));
  const now = Date.parse(MOCK_NOW);

  it("tài liệu ghi rõ là mẫu và có đủ mốc thời gian theo trạng thái", () => {
    expect(documentsById.size).toBe(mockDocuments.length);
    for (const item of mockDocuments) {
      expect(item.title.startsWith("[Mẫu] ")).toBe(true);
      expect(slugs.has(item.courseSlug)).toBe(true);
      if (item.uploaderId !== null)
        expect(userIds.has(item.uploaderId)).toBe(true);
      expect(item.approvedAt !== null).toBe(
        ["published", "hidden", "removed"].includes(item.status),
      );
      expect(item.rejectedAt !== null).toBe(item.status === "rejected");
      expect(item.rejectionReason !== null).toBe(item.status === "rejected");
      for (const time of [item.uploadedAt, item.approvedAt, item.rejectedAt]) {
        if (time !== null) expect(Date.parse(time)).toBeLessThanOrEqual(now);
      }
    }
  });

  it("mỗi người vote một lần cho mỗi tài liệu, sau khi được duyệt", () => {
    const keys = mockVotes.map((vote) => `${vote.userId} ${vote.documentId}`);
    expect(new Set(keys).size).toBe(mockVotes.length);
    for (const vote of mockVotes) {
      const document = documentsById.get(vote.documentId);
      expect(userIds.has(vote.userId)).toBe(true);
      expect(document?.uploaderId).not.toBe(vote.userId);
      const approvedAt = document?.approvedAt ?? "";
      expect(Date.parse(vote.votedAt)).toBeGreaterThanOrEqual(
        Date.parse(approvedAt),
      );
      expect(Date.parse(vote.votedAt)).toBeLessThanOrEqual(now);
    }
  });

  it("các bản ghi khác trỏ tới dữ liệu có thật", () => {
    for (const { documentId } of [
      ...mockBookmarks,
      ...mockReports,
      ...mockTakedownRequests,
    ]) {
      expect(documentsById.has(documentId)).toBe(true);
    }
    for (const { userId } of [
      ...mockBookmarks,
      ...mockDocumentRequests,
      ...mockConsentLogs,
    ]) {
      expect(userIds.has(userId)).toBe(true);
    }
    for (const { courseSlug } of mockDocumentRequests) {
      expect(slugs.has(courseSlug)).toBe(true);
    }
    const requestKeys = mockDocumentRequests.map(
      (item) => `${item.userId} ${item.courseSlug}`,
    );
    expect(new Set(requestKeys).size).toBe(mockDocumentRequests.length);
    expect(new Set(mockTakedownRequests.map(({ track }) => track)).size).toBe(
      2,
    );
  });
});
