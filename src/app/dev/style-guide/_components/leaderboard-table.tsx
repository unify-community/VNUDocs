"use client";

import { HStack } from "@astryxdesign/core/HStack";
import {
  pixel,
  proportional,
  Table,
  type TableColumn,
} from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import type { LeaderboardEntry } from "@/lib/scoring";

type Row = LeaderboardEntry & Record<string, unknown>;

// Bốn cột vừa khít màn hình 390px, không phải cuộn ngang.
const columns: TableColumn<Row>[] = [
  { key: "rank", header: "Hạng", width: pixel(64) },
  {
    key: "nickname",
    header: "Nickname",
    width: proportional(150, { minWidth: 150 }),
    renderCell: (entry) => (
      <HStack gap={3} vAlign="center">
        <UserAvatar {...entry} size={32} isDecorative />
        <Text wordBreak="break-word">{entry.nickname}</Text>
      </HStack>
    ),
  },
  {
    key: "school",
    header: "Trường",
    width: proportional(78, { minWidth: 78 }),
    renderCell: (entry) => schoolLabels[entry.school],
  },
  {
    key: "points",
    header: "Điểm",
    width: pixel(64),
    align: "end",
    renderCell: (entry) => <Text hasTabularNumbers>{entry.points}</Text>,
  },
];

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <Table<Row>
      data={entries.map((entry) => ({ ...entry }))}
      columns={columns}
      idKey="userId"
      density="spacious"
      aria-label="Bảng xếp hạng đóng góp, dữ liệu mẫu"
    />
  );
}
