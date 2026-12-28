import { useCallback, useState } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import { getAllPages, getOwnDocuments } from "@/lib/client-api";
import type { Contribution } from "@/lib/data";
import { toContribution } from "@/lib/own-documents";
import { isMockMode } from "@/lib/session/mock-mode";
import { useContributions } from "@/lib/session/own-documents";

/** Tài liệu bị từ chối của người đang đăng nhập, null khi không có. */
type RejectedContribution = Loaded<Contribution | null>;

function useAccountContribution(id: string): RejectedContribution {
  const [now] = useState(() => new Date().toISOString());
  return useLoaded(
    useCallback(
      async (signal: AbortSignal) => {
        const documents = await getAllPages((page) =>
          getOwnDocuments(`status=rejected&${page}`, signal),
        );
        const document = documents.find((item) => item.id === id);
        return document === undefined
          ? null
          : toContribution(document, [], now);
      },
      [id, now],
    ),
  );
}

const doNothing = () => undefined;

function useMockContribution(id: string): RejectedContribution {
  const contribution = useContributions().find(
    ({ document }) => document.id === id,
  );
  return {
    status: "ready",
    value: contribution?.document.status === "rejected" ? contribution : null,
    reload: doNothing,
  };
}

export const useRejectedContribution = isMockMode
  ? useMockContribution
  : useAccountContribution;
