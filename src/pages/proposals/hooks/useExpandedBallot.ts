import { useEffect, useState } from "react";
import {
  apiProposalChamberPage,
  apiProposalChamberVetoPage,
  apiProposalCitizenVetoPage,
} from "@/lib/apiClient";
import { hasFinishedRoute } from "@/lib/proposalRoutes";
import type {
  ChamberProposalPageDto,
  ChamberVetoProposalPageDto,
  CitizenVetoProposalPageDto,
  FeedItemDto,
  ProposalListItemDto,
} from "@/types/api";

export type BallotItem = Pick<
  FeedItemDto | ProposalListItemDto,
  "stage" | "href"
>;

type ExpandedBallot = {
  chamberPage?: ChamberProposalPageDto;
  citizenVetoPage?: CitizenVetoProposalPageDto;
  chamberVetoPage?: ChamberVetoProposalPageDto;
};

// A proposal can have many ballots. Limit the detail read to this expanded
// record. Replacing the list or collapsing a card retires the previous read.
export function useExpandedBallot(
  item: BallotItem | undefined,
  proposalId: string | undefined,
) {
  const [detail, setDetail] = useState<{
    item: BallotItem;
    ballot: ExpandedBallot;
  } | null>(null);
  useEffect(() => {
    setDetail(null);
    if (!item || !proposalId || hasFinishedRoute(item.href)) return;
    let active = true;
    const load = async (): Promise<ExpandedBallot | undefined> => {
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
