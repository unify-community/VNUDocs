// DỮ LIỆU MẪU: không phải thông báo, người dùng hay tài liệu thật.
import type { AccountNotice, AdminAnnouncement } from "../../notices";
import { TOP_RANKS } from "../../notices";
import {
  buildLeaderboard,
  getEffectiveVotes,
  getRankingTerm,
  getRankingTermKey,
} from "../../scoring";
import { mockDocuments } from "./documents";
import { MOCK_NOW } from "./now";
import { mockUsers } from "./users";
import { mockVotes } from "./votes";

const base = {
  media: [],
  linkLabel: null,
  linkUrl: null,
  isPinned: false,
  expiresAt: null,
  updatedAt: MOCK_NOW,
};

export const mockAnnouncements: readonly AdminAnnouncement[] = [
  {
    ...base,
    id: "thong-bao-mau-01",
    title: "[Mẫu] Mùa ôn thi cuối kỳ đã bắt đầu",
    body: "Đề thi, đáp án và bài tập của nhiều môn đã được xếp lại theo từng môn học để bạn tìm nhanh hơn.\n\n## Nên bắt đầu từ đâu\n- Mở trang môn học của bạn\n- Lọc theo loại Đề thi\n- Lưu lại những tài liệu muốn đọc sau\n\n## Còn thiếu tài liệu\nBấm Yêu cầu tài liệu ở trang môn. Môn nào nhiều người cần sẽ được ưu tiên trước.",
    category: "event",
    media: [
      {
        id: "anh-mau-01",
        kind: "image",
        url: "/opengraph-image",
        alt: "Ảnh giới thiệu VNUDocs",
      },
      {
        id: "anh-mau-02",
        kind: "image",
        url: "/icons/icon-512.png",
        alt: "Biểu tượng VNUDocs",
      },
    ],
    linkLabel: "Xem môn học",
    linkUrl: "/courses",
    isPinned: true,
    publishedAt: "2027-06-18T09:00:00+07:00",
  },
  {
    ...base,
    id: "thong-bao-mau-02",
    title: "[Mẫu] Bảo trì hệ thống tối 21/06",
    body: "VNUDocs tạm dừng tải lên từ 23:00 đến 23:30 ngày 21/06 để nâng cấp máy chủ.\n\nTrong lúc đó bạn vẫn tìm, xem và tải tài liệu bình thường. Bài đang soạn dở nên gửi trước 23:00.",
    category: "maintenance",
    publishedAt: "2027-06-19T15:00:00+07:00",
  },
  {
    ...base,
    id: "thong-bao-mau-03",
    title: "[Mẫu] Chọn nhiều nhãn cho một tài liệu",
    body: "Khi tải lên, bạn gắn được nhiều nhãn để người khác lọc đúng thứ họ cần.\n\n- Học kỳ và năm học\n- Tên giảng viên\n- Phần kiến thức",
    category: "update",
    publishedAt: "2027-06-10T09:00:00+07:00",
  },
  {
    ...base,
    id: "thong-bao-mau-04",
    title: "[Mẫu] Nội quy đóng góp bản mới",
    body: "Bản nháp, chưa đăng.",
    category: "news",
    publishedAt: null,
  },
];

/** Tính từ tài liệu và vote mẫu, để số khớp với phần còn lại của web. */
export function getMockAccountNotices(userId: string): AccountNotice[] {
  const user = mockUsers.find(({ id }) => id === userId);
  const own = mockDocuments.filter(({ uploaderId }) => uploaderId === userId);
  const effective = [...getEffectiveVotes(mockVotes, mockUsers)];
  const items: AccountNotice[] = [];
  for (const document of own) {
    const { id: documentId, title, status } = document;
    if (status === "published") {
      items.push({
        id: `approved:${documentId}`,
        kind: "approved",
        at: document.approvedAt ?? document.uploadedAt,
        documentId,
        title,
      });
      const votes = effective.filter(
        (vote) => vote.documentId === documentId && vote.value === 1,
      );
      const [latest] = votes
        .map(({ votedAt }) => votedAt)
        .toSorted((a, b) => Date.parse(b) - Date.parse(a));
      if (latest !== undefined)
        items.push({
          id: `upvotes:${documentId}`,
          kind: "upvotes",
          at: latest,
          documentId,
          title,
          count: votes.length,
        });
    }
    if (status === "rejected")
      items.push({
        id: `rejected:${documentId}`,
        kind: "rejected",
        at: document.uploadedAt,
        documentId,
        title,
        reason: document.rejectionReason ?? "",
      });
  }
  const term = getRankingTerm(MOCK_NOW);
  const rank = buildLeaderboard({
    users: mockUsers,
    documents: mockDocuments,
    votes: mockVotes,
    term,
    now: MOCK_NOW,
  }).find((entry) => entry.userId === userId)?.rank;
  if (rank !== undefined && rank <= TOP_RANKS)
    items.push({
      id: `rankEntered:${userId}`,
      kind: "rankEntered",
      at: "2027-06-19T09:00:00+07:00",
      rank,
      term: getRankingTermKey(term),
    });
  if (user?.lock)
    items.push({
      id: `sanction:${userId}`,
      kind: "sanction",
      at: "2027-06-15T09:00:00+07:00",
      ...user.lock,
    });
  return items.toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
