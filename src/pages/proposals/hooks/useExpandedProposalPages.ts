import { useCallback, useEffect, useState } from "react";

import {
  apiProposalFinishedPage,
  apiProposalFormationPage,
} from "@/lib/apiClient";
import { hasFinishedRoute } from "@/lib/proposalRoutes";
import type {
  FeedItemDto,
  ProposalListItemDto,
  PoolProposalPageDto,
} from "@/types/api";
import { usePoolRefresh } from "../pool/usePoolRefresh";
import { useExpandedBallot } from "./useExpandedBallot";

type Card = Pick<FeedItemDto | ProposalListItemDto, "href" | "stage">;
type Pages<T> = Record<string, T | undefined>;

function useCachedPages<T>(
  item: Card | undefined,
  id: string | undefined,
  load: (id: string) => Promise<T>,
) {
  const [pages, setPages] = useState<Pages<T>>({});
  const cached = id && pages[id];
  useEffect(() => {
    if (!item || !id || cached !== undefined) return;
    void load(id)
      .then((page) => setPages((current) => ({ ...current, [id]: page })))
      .catch(() => {
        // Another event for the same proposal should retry a failed read.
      });
  }, [item, id, load, cached]);
  return pages;
}

// Feed and List cache project and outcome pages by proposal. A ballot can
// change under the same ID, so read it again whenever its card is replaced.
export function useExpandedProposalPages(
  item: Card | undefined,
  id: string | undefined,
  syncPoolStage?: () => Promise<boolean>,
) {
  const finished = hasFinishedRoute(item?.href);
  const finishedPagesById = useCachedPages(
    finished ? item : undefined,
    id,
    apiProposalFinishedPage,
  );
  const formationPagesById = useCachedPages(
    !finished && item?.stage === "build" ? item : undefined,
    id,
    apiProposalFormationPage,
  );
  const ballot = useExpandedBallot(item, id);
  const [poolPagesById, setPoolPagesById] = useState<
    Pages<PoolProposalPageDto>
  >({});
  const updatePool = useCallback(
    (page: PoolProposalPageDto) => {
      if (id) setPoolPagesById((current) => ({ ...current, [id]: page }));
    },
    [id],
  );
  usePoolRefresh({
    id: !finished && item?.stage === "pool" ? id : undefined,
    setProposal: updatePool,
    syncStage: syncPoolStage,
  });
  return { ballot, finishedPagesById, formationPagesById, poolPagesById };
}

export type ProposalStageDetailPages = ReturnType<
  typeof useExpandedProposalPages
>;

export function getProposalCardPages(
  pages: ProposalStageDetailPages,
  item: Card,
  id: string,
  expanded: boolean,
) {
  return {
    ...(expanded ? pages.ballot : null),
    finishedPage: hasFinishedRoute(item.href)
      ? (pages.finishedPagesById[id] ?? null)
      : null,
    poolPage: item.stage === "pool" ? pages.poolPagesById[id] : null,
    formationPage: item.stage === "build" ? pages.formationPagesById[id] : null,
  };
}
