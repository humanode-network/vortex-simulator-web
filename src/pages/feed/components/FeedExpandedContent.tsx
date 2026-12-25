import { Button } from "@/components/primitives/button";
import { CardActionsRow } from "@/components/CardActionsRow";
import { DashedStatItem } from "@/components/DashedStatItem";
import { StageDataTile } from "@/components/StageDataTile";
import { Surface } from "@/components/Surface";
import { ProposalCardSnapshot } from "@/pages/proposals/shared/ProposalCardSnapshot";
import type { ProposalCardPages } from "@/pages/proposals/hooks/useExpandedProposalPages";
import { formatDateTime } from "@/lib/dateTime";
import { normalizeAppHref } from "@/lib/feedUi";
import type { FeedItemDto } from "@/types/api";

type FeedExpandedContentProps = {
  pages: ProposalCardPages;
  inviteActionBusy: boolean;
  item: FeedItemDto;
  onInviteAccept: () => void;
  onInviteDecline: () => void;
};

export const FeedExpandedContent: React.FC<FeedExpandedContentProps> = ({
  pages,
  inviteActionBusy,
  item,
  onInviteAccept,
  onInviteDecline,
}) => {
  const keyStats =
    pages.finishedPage?.stats ??
    pages.citizenVetoPage?.stats ??
    pages.chamberVetoPage?.stats ??
    item.stats ??
    [];
  return (
    <section className="space-y-5">
      <ProposalCardSnapshot source="feed" item={item} pages={pages}>
        {item.stage === "courts" ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-text">Courts status</p>

            <Surface
              variant="glass"
              radius="2xl"
              shadow="tile"
              className="space-y-2 px-5 py-4"
            >
              <p className="text-sm text-text">
                Courts are still quarantined for release hardening.
              </p>
              <p className="text-xs text-muted">
                Court items remain visible in history, but detailed courtroom
                views are intentionally blocked until the courts module is ready
                to ship as a live surface.
              </p>
            </Surface>
          </div>
        ) : item.stage === "thread" ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-text">Thread snapshot</p>

            <Surface
              variant="glass"
              radius="2xl"
              shadow="tile"
              className="space-y-2 px-5 py-4"
            >
              <p className="text-xs font-semibold text-muted">Context</p>
              <p className="text-sm font-semibold text-text">
                {item.meta.replace(/\s*·\s*Thread\s*$/i, "")}
              </p>
              <p className="mt-1 text-sm text-muted">{item.summary}</p>
            </Surface>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <StageDataTile
                title="Type"
                description="Where it lives"
                value={
                  item.href?.includes("/app/chambers/")
                    ? "Chamber thread"
                    : item.href?.includes("/app/factions/")
                      ? "Faction thread"
                      : "Thread"
                }
              />
              <StageDataTile
                title="Activity"
                description="Latest"
                value={
                  typeof item.summary === "string" &&
                  item.summary.toLowerCase().includes("new replies")
                    ? "New replies"
                    : "Update"
                }
              />
              <StageDataTile
                title="Updated"
                description="Feed timestamp"
                value={formatDateTime(item.timestamp)}
              />
            </div>
          </div>
        ) : null}
      </ProposalCardSnapshot>

      {keyStats.length > 0 &&
      item.stage !== "courts" &&
      item.stage !== "thread" ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-text">Key stats</p>
          <ul className="grid gap-2 text-sm text-text sm:grid-cols-2">
            {keyStats.map((stat) => (
              <DashedStatItem
                key={stat.label}
                label={stat.label}
                value={stat.value}
              />
            ))}
          </ul>
        </div>
      ) : null}

      {item.stage === "faction" &&
      item.summaryPill === "Cofounder invitation" &&
      item.actionable ? (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={inviteActionBusy}
            onClick={onInviteAccept}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={inviteActionBusy}
            onClick={onInviteDecline}
          >
            Decline
          </Button>
        </div>
      ) : null}

      <CardActionsRow
        proposer={item.proposer}
        proposerId={item.proposerId}
        primaryHref={normalizeAppHref(item.href)}
        primaryLabel={item.ctaPrimary}
      />
    </section>
  );
};
