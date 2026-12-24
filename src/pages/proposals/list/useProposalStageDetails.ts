import { useCallback } from "react";

import { apiProposals } from "@/lib/apiClient";
import type { ProposalListItemDto } from "@/types/api";
import { useExpandedProposalPages } from "../hooks/useExpandedProposalPages";

export function useProposalStageDetails(
  expanded: string | null,
  proposalData: ProposalListItemDto[] | null,
  setProposalData: (data: ProposalListItemDto[]) => void,
) {
  const proposal = proposalData?.find((item) => item.id === expanded);
  const syncPoolStage = useCallback(async () => {
    const { items } = await apiProposals();
    setProposalData(items);
    return items.find((item) => item.id === expanded)?.stage !== "pool";
  }, [expanded, setProposalData]);

  return useExpandedProposalPages(proposal, proposal?.id, syncPoolStage);
}
