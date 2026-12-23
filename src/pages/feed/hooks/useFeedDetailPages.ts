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
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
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
  const [chamberPagesById, setChamberPagesById] = useState<
    Record<string, import("@/types/api").ChamberProposalPageDto | undefined>
  >({});
  const [citizenVetoPagesById, setCitizenVetoPagesById] = useState<
    Record<string, CitizenVetoProposalPageDto | undefined>
  >({});
  const [chamberVetoPagesById, setChamberVetoPagesById] = useState<
    Record<string, ChamberVetoProposalPageDto | undefined>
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

    if (item.stage === "vote" && chamberPagesById[proposalId] === undefined) {
      void apiProposalChamberPage(proposalId).then((page) => {
        setChamberPagesById((curr) => ({ ...curr, [proposalId]: page }));
      });
    }
    if (
      item.stage === "citizen_veto" &&
      citizenVetoPagesById[proposalId] === undefined
    ) {
      void apiProposalCitizenVetoPage(proposalId).then((page) => {
        setCitizenVetoPagesById((curr) => ({ ...curr, [proposalId]: page }));
      });
    }
    if (
      item.stage === "chamber_veto" &&
      chamberVetoPagesById[proposalId] === undefined
    ) {
      void apiProposalChamberVetoPage(proposalId).then((page) => {
        setChamberVetoPagesById((curr) => ({ ...curr, [proposalId]: page }));
      });
    }
    if (
      item.stage === "build" &&
      formationPagesById[proposalId] === undefined
    ) {
      void apiProposalFormationPage(proposalId).then((page) => {
        setFormationPagesById((curr) => ({ ...curr, [proposalId]: page }));
      });
    }
  }, [
    item,
    proposalId,
    chamberPagesById,
    citizenVetoPagesById,
    chamberVetoPagesById,
    formationPagesById,
    finishedPagesById,
  ]);

  return {
    chamberPagesById,
    chamberVetoPagesById,
    citizenVetoPagesById,
    finishedPagesById,
    formationPagesById,
    poolPagesById,
  };
}
