import { useExpandedBallot } from "@/pages/proposals/hooks/useExpandedBallot";
import { useCallback, useEffect, useState } from "react";

import {
  feedItemKey,
  hasFinishedRoute,
  proposalIdFromHref,
} from "@/lib/feedUi";
import {
  apiProposalFinishedPage,
  apiProposalFormationPage,
} from "@/lib/apiClient";
import { usePoolRefresh } from "@/pages/proposals/pool/usePoolRefresh";
import type {
  FeedItemDto,
  PoolProposalPageDto,
  ProposalFinishedPageDto,
} from "@/types/api";

export function useFeedDetailPages(input: {
  expandedKey: string | null;
  feedItems: FeedItemDto[] | null;
  syncPoolStage?: () => Promise<boolean>;
}) {
  const { expandedKey, feedItems, syncPoolStage } = input;
  const [poolPagesById, setPoolPagesById] = useState<
    Record<string, PoolProposalPageDto | undefined>
  >({});
  const [formationPagesById, setFormationPagesById] = useState<
    Record<string, import("@/types/api").FormationProposalPageDto | undefined>
  >({});
  const [finishedPagesById, setFinishedPagesById] = useState<
    Record<string, ProposalFinishedPageDto | undefined>
  >({});

  const item = expandedKey
    ? feedItems?.find((entry) => feedItemKey(entry) === expandedKey)
    : undefined;
  const proposalId = item && (proposalIdFromHref(item.href) ?? item.id);
  const ballot = useExpandedBallot(item, proposalId);
  const updatePool = useCallback(
    (page: PoolProposalPageDto) => {
      if (proposalId)
        setPoolPagesById((curr) => ({ ...curr, [proposalId]: page }));
    },
    [proposalId],
  );
  usePoolRefresh({
    id:
      item?.stage === "pool" && !hasFinishedRoute(item.href)
        ? proposalId
        : undefined,
    setProposal: updatePool,
    syncStage: syncPoolStage,
  });

  useEffect(() => {
    if (!item || !proposalId) return;

    if (hasFinishedRoute(item.href)) {
      if (finishedPagesById[proposalId] === undefined) {
        void apiProposalFinishedPage(proposalId).then((page) => {
          setFinishedPagesById((curr) => ({ ...curr, [proposalId]: page }));
        });
      }
      return;
    }

    if (
      item.stage === "build" &&
      formationPagesById[proposalId] === undefined
    ) {
      void apiProposalFormationPage(proposalId).then((page) => {
        setFormationPagesById((curr) => ({ ...curr, [proposalId]: page }));
      });
    }
  }, [item, proposalId, formationPagesById, finishedPagesById]);

  return {
    ballot,
    finishedPagesById,
    formationPagesById,
    poolPagesById,
  };
}
