import { useCallback, useEffect, useState } from "react";

import {
  feedItemKey,
  hasFinishedRoute,
  proposalIdFromHref,
} from "@/lib/feedUi";
import {
  apiProposalChamberPage,
  apiProposalChamberVetoPage,
  apiProposalCitizenVetoPage,
  apiProposalFinishedPage,
  apiProposalFormationPage,
} from "@/lib/apiClient";
import { usePoolRefresh } from "@/pages/proposals/pool/usePoolRefresh";
import type {
  ChamberProposalPageDto,
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
  FeedItemDto,
  PoolProposalPageDto,
  ProposalFinishedPageDto,
} from "@/types/api";

export type FeedBallot = {
  chamberPage?: ChamberProposalPageDto;
  citizenVetoPage?: CitizenVetoProposalPageDto;
  chamberVetoPage?: ChamberVetoProposalPageDto;
};

// A proposal can have several votes. Scope each read to the expanded feed
// record, which includes the Governor opportunity's occurrence ID.
function useExpandedBallot(
  item: FeedItemDto | undefined,
  proposalId: string | undefined,
) {
  const [detail, setDetail] = useState<{
    item: FeedItemDto;
    ballot: FeedBallot;
  } | null>(null);
  useEffect(() => {
    setDetail(null);
    if (!item || !proposalId || hasFinishedRoute(item.href)) return;
    let active = true;
    const load = async (): Promise<FeedBallot | undefined> => {
      if (item.stage === "vote")
        return { chamberPage: await apiProposalChamberPage(proposalId) };
      if (item.stage === "citizen_veto")
        return {
          citizenVetoPage: await apiProposalCitizenVetoPage(proposalId),
        };
      if (item.stage === "chamber_veto")
        return {
          chamberVetoPage: await apiProposalChamberVetoPage(proposalId),
        };
    };
    void load()
      .then((ballot) => {
        if (active && ballot) setDetail({ item, ballot });
      })
      .catch(() => {
        // The card still links to the proposal. Reopening it retries the read.
      });
    return () => {
      active = false;
    };
  }, [item, proposalId]);
  return detail && detail.item === item ? detail.ballot : null;
}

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
