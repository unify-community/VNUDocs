/** 0 là không vote. */
export type VoteChoice = 1 | -1 | 0;

interface VoteCounts {
  upvotes: number;
  downvotes: number;
}

/** Tổng số vote khi một người đổi lựa chọn đã được tính sẵn trong `counts`. */
export function countVotes(
  { upvotes, downvotes }: VoteCounts,
  counted: VoteChoice,
  choice: VoteChoice,
): VoteCounts {
  return {
    upvotes: upvotes - Number(counted === 1) + Number(choice === 1),
    downvotes: downvotes - Number(counted === -1) + Number(choice === -1),
  };
}
