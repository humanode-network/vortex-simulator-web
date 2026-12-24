import { useCallback, useEffect, useState } from "react";

import {
  useExpandedBallot,
  type ExpandedBallot,
} from "../hooks/useExpandedBallot";
import {
  apiProposalFinishedPage,
  apiProposalFormationPage,
  apiProposals,
} from "@/lib/apiClient";
import { hasFinishedRoute } from "@/lib/proposalListUi";
import { usePoolRefresh } from "../pool/usePoolRefresh";
import type {
  FormationProposalPageDto,
  ProposalFinishedPageDto,
  ProposalListItemDto,
  PoolProposalPageDto,
} from "@/types/api";

export type ProposalStageDetailPages = {
  ballot: ExpandedBallot | null;
  finishedPagesById: Record<string, ProposalFinishedPageDto | undefined>;
  formationPagesById: Record<string, FormationProposalPageDto | undefined>;
  poolPagesById: Record<string, PoolProposalPageDto | undefined>;
};

export function useProposalStageDetails(
  expanded: string | null,
  proposalData: ProposalListItemDto[] | null,
  setProposalData: (data: ProposalListItemDto[]) => void,
): ProposalStageDetailPages {
  const [poolPagesById, setPoolPagesById] = useState<
    Record<string, PoolProposalPageDto | undefined>
  >({});
  const [formationPagesById, setFormationPagesById] = useState<
    Record<string, FormationProposalPageDto | undefined>
  >({});
  const [finishedPagesById, setFinishedPagesById] = useState<
    Record<string, ProposalFinishedPageDto | undefined>
  >({});

  const proposal = proposalData?.find((item) => item.id === expanded);
  const ballot = useExpandedBallot(proposal, proposal?.id);
  const poolId =
    proposal?.stage === "pool" && !hasFinishedRoute(proposal.href)
      ? proposal.id
      : undefined;
  const updatePool = useCallback(
    (page: PoolProposalPageDto) => {
      if (poolId)
        setPoolPagesById((current) => ({ ...current, [poolId]: page }));
    },
    [poolId],
  );
  const syncPoolStage = useCallback(async () => {
    const { items } = await apiProposals();
    setProposalData(items);
    return items.find((item) => item.id === poolId)?.stage !== "pool";
  }, [poolId, setProposalData]);
  usePoolRefresh({
    id: poolId,
    setProposal: updatePool,
    syncStage: syncPoolStage,
  });

  useEffect(() => {
    if (!proposal) return;

    if (hasFinishedRoute(proposal.href)) {
      if (finishedPagesById[proposal.id] === undefined) {
        void apiProposalFinishedPage(proposal.id).then((page) => {
          setFinishedPagesById((current) => ({
            ...current,
            [proposal.id]: page,
          }));
        });
      }
      return;
    }

    if (
      proposal.stage === "build" &&
      formationPagesById[proposal.id] === undefined
    ) {
      void apiProposalFormationPage(proposal.id).then((page) => {
        setFormationPagesById((current) => ({
          ...current,
          [proposal.id]: page,
        }));
      });
    }
  }, [proposal, formationPagesById, finishedPagesById]);

  return {
    ballot,
    finishedPagesById,
    formationPagesById,
    poolPagesById,
  };
}
