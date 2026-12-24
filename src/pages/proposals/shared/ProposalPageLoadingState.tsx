import { ProposalPageShell } from "./ProposalPageShell";
import { Surface } from "@/components/Surface";
import { formatLoadError } from "@/lib/errorFormatting";

type ProposalPageLoadingStateProps = {
  fallbackMessage: string;
  loadError: string | null;
  transitionNotice?: string | null;
  unavailableLabel: string;
  unavailableFallback: string;
};

export function ProposalPageLoadingState({
  fallbackMessage,
  loadError,
  transitionNotice,
  unavailableLabel,
  unavailableFallback,
}: ProposalPageLoadingStateProps) {
  return (
    <ProposalPageShell transitionNotice={transitionNotice}>
      <Surface
        variant="panelAlt"
        radius="2xl"
        shadow="tile"
        className="px-5 py-4 text-sm text-muted"
      >
        {loadError
          ? `${unavailableLabel}: ${formatLoadError(loadError, unavailableFallback)}`
          : fallbackMessage}
      </Surface>
    </ProposalPageShell>
  );
}
