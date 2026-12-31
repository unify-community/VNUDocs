"use client";

import { startTransition, useOptimistic } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import {
  getRankingTermKey,
  getRankingTermLabel,
  getRankingTermRange,
  isSameTerm,
  parseRankingTerm,
  rankingStartNotice,
  type RankingTerm,
} from "@/lib/scoring";
import { buildSearch } from "@/lib/url-filters";

const MAX_BUTTONS = 3;
const label = "Kỳ xếp hạng";

interface TermPickerProps {
  /** Mới nhất đứng trước. */
  terms: RankingTerm[];
  term: RankingTerm;
  onChange?: (term: RankingTerm) => void;
}

/** Một kỳ thì không có gì để chọn, tối đa 3 kỳ là nhóm nút, nhiều hơn là ô chọn. */
export function TermPicker({ terms, term, onChange }: TermPickerProps) {
  if (terms.length < 2) return null;
  const value = getRankingTermKey(term);
  const change = (key: string) =>
    onChange?.(parseRankingTerm(key, terms, term));
  if (terms.length > MAX_BUTTONS) {
    return (
      <Selector
        label={label}
        isLabelHidden
        variant="secondary"
        size="lg"
        options={terms.map((item) => ({
          value: getRankingTermKey(item),
          label: getRankingTermLabel(item),
        }))}
        value={value}
        onChange={change}
        containerClassName="term-select"
      />
    );
  }
  return (
    <SegmentedControl
      label={label}
      size="lg"
      value={value}
      onChange={change}
      className="term-buttons"
    >
      {terms.map((item) => (
        <SegmentedControlItem
          key={getRankingTermKey(item)}
          value={getRankingTermKey(item)}
          label={getRankingTermLabel(item)}
        />
      ))}
    </SegmentedControl>
  );
}

export interface LeaderboardHeadProps extends TermPickerProps {
  isSample: boolean;
}

export function LeaderboardHead({ isSample, ...picker }: LeaderboardHeadProps) {
  return (
    <div className="home-header">
      <div>
        <Heading level={1} type="display-1" className="banner-title">
          Bảng xếp hạng
        </Heading>
        <Text as="p" display="block" type="large" className="mt-2">
          {getRankingTermRange(picker.term)}. {rankingStartNotice}
          {isSample && " Dữ liệu mẫu."}
        </Text>
      </div>
      <TermPicker {...picker} />
    </div>
  );
}

/** Tiêu đề, khoảng ngày và nút chọn kỳ, đọc kỳ từ URL. */
export function CurrentLeaderboardHead({
  terms,
  currentTerm,
  isSample,
}: Pick<LeaderboardHeadProps, "terms" | "isSample"> & {
  currentTerm: RankingTerm;
}) {
  const router = useRouter();
  const [term, setTerm] = useOptimistic(
    parseRankingTerm(useSearchParams().get("term"), terms, currentTerm),
  );
  const change = (next: RankingTerm) => {
    const search = buildSearch({
      term: isSameTerm(next, currentTerm) ? undefined : getRankingTermKey(next),
    });
    startTransition(() => {
      setTerm(next);
      router.push(`/leaderboard${search}`, { scroll: false });
    });
  };
  return (
    <LeaderboardHead
      terms={terms}
      term={term}
      onChange={change}
      isSample={isSample}
    />
  );
}
