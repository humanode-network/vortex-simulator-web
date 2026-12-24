import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/app/auth/AuthContext";
import { PageHint } from "@/components/PageHint";
import { Button } from "@/components/primitives/button";
import {
  factionIdFromHref,
  feedItemKey,
  proposalIdFromHref,
} from "@/lib/feedUi";
import type { FeedScope } from "@/lib/feedScopeRouting";
import {
  apiFactionCofounderInviteAccept,
  apiFactionCofounderInviteDecline,
} from "@/lib/apiClient";
import type { FeedItemDto } from "@/types/api";
import { FeedControls } from "./components/FeedControls";
import { FeedListSection } from "./components/FeedListSection";
import { FeedStatusMessages } from "./components/FeedStatusMessages";
import { useFeedChamberFilters } from "./hooks/useFeedChamberFilters";
import { useExpandedProposalPages } from "@/pages/proposals/hooks/useExpandedProposalPages";
import { useFeedItems } from "./hooks/useFeedItems";
import { useFeedPageSize } from "./hooks/useFeedPageSize";
import "./Feed.css";
import { FormationApplications } from "@/pages/proposals/formation/FormationApplications";

const Feed: React.FC = () => {
  const auth = useAuth();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedScope, setFeedScope] = useState<FeedScope>("urgent");
  const feedListRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const {
    chamberFilters,
    chambersLoading,
    eventRevision,
    governorOpportunities,
    refreshUrgent,
    viewerGovernorActive,
  } = useFeedChamberFilters({
    address: auth.address,
    feedScope,
    loadError,
    onLoadError: setLoadError,
  });
  const pageSize = useFeedPageSize({
    address: auth.address,
    chamberFilters,
    feedListRef,
    feedScope,
  });

  const {
    dismissItem,
    feedItems,
    handleLoadMore,
    loadingMore,
    hasMore,
    sortedFeed,
  } = useFeedItems({
    address: auth.address,
    chamberFilters,
    chambersLoading,
    eventRevision,
    feedScope,
    governorOpportunities,
    onLoadError: setLoadError,
    pageSize,
    viewerGovernorActive,
  });
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [inviteActionKey, setInviteActionKey] = useState<string | null>(null);

  const toggle = (key: string) => {
    setExpandedKey((curr) => (curr === key ? null : key));
  };
  const syncUrgentPool = useCallback(async () => {
    if (expandedKey) dismissItem(expandedKey);
    setExpandedKey(null);
    refreshUrgent();
    return true;
  }, [dismissItem, expandedKey, refreshUrgent]);
  const expandedItem = expandedKey
    ? feedItems?.find((entry) => feedItemKey(entry) === expandedKey)
    : undefined;
  const detailPages = useExpandedProposalPages(
    expandedItem,
    expandedItem && (proposalIdFromHref(expandedItem.href) ?? expandedItem.id),
    feedScope === "urgent" ? syncUrgentPool : undefined,
  );

  const handleInviteAction = useCallback(
    async (item: FeedItemDto, action: "accept" | "decline") => {
      const factionId = factionIdFromHref(item.href);
      if (!factionId) return;
      const key = feedItemKey(item);
      setInviteActionKey(key);
      try {
        if (action === "accept") {
          await apiFactionCofounderInviteAccept({ factionId });
        } else {
          await apiFactionCofounderInviteDecline({ factionId });
        }
        dismissItem(key);
      } catch (error) {
        setLoadError((error as Error).message);
      } finally {
        setInviteActionKey(null);
      }
    },
    [dismissItem, setLoadError],
  );

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMore || loadingMore || loadError) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void handleLoadMore();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [handleLoadMore, hasMore, loadingMore, loadError, feedItems?.length]);

  return (
    <div className="feed-page">
      <PageHint pageId="feed" />

      <FeedControls feedScope={feedScope} onFeedScopeChange={setFeedScope} />

      {(feedScope === "urgent" ||
        feedScope === "my" ||
        feedScope === "all") && (
        <FormationApplications urgent={feedScope === "urgent"} />
      )}

      <FeedStatusMessages
        feedItems={feedItems}
        hasMore={hasMore}
        loadError={loadError}
      />

      <FeedListSection
        detailPages={detailPages}
        expandedKey={expandedKey}
        feedListRef={feedListRef}
        inviteActionKey={inviteActionKey}
        onInviteAccept={(item) => void handleInviteAction(item, "accept")}
        onInviteDecline={(item) => void handleInviteAction(item, "decline")}
        onToggle={toggle}
        sortedFeed={sortedFeed}
      />

      {hasMore ? (
        <div className="flex w-full flex-col items-center gap-2">
          <div ref={loadMoreRef} className="h-1 w-full" aria-hidden="true" />
          <Button
            variant="ghost"
            size="compact"
            disabled={loadingMore}
            aria-busy={loadingMore}
            onClick={() => void handleLoadMore()}
          >
            Load more
          </Button>
        </div>
      ) : null}
      {loadingMore ? (
        <p className="text-center text-xs tracking-[0.2em] text-muted uppercase">
          Loading more…
        </p>
      ) : null}
    </div>
  );
};

export default Feed;
