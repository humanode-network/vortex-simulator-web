import { apiProposalReferendumPage } from "@/lib/apiClient";
import { OrdinaryVotePage } from "./shared/OrdinaryVotePage";
import { withVoteRoute } from "./shared/VoteRoute";

export default withVoteRoute(
  "Referendum",
  apiProposalReferendumPage,
  (props) => <OrdinaryVotePage {...props} referendum />,
);
