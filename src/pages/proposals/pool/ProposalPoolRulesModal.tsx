import { Modal } from "@/components/Modal";
import { Button } from "@/components/primitives/button";
import { Surface } from "@/components/Surface";
import type { PoolVoteDirection } from "@/lib/apiClient";
import { formatLoadError } from "@/lib/errorFormatting";

type ProposalPoolRulesModalProps = {
  canVote: boolean;
  checked: boolean;
  error: string | null;
  onCheckedChange: (checked: boolean) => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  pendingDirection: PoolVoteDirection | null;
  reconfirm: boolean;
  rules: string[];
  submitting: boolean;
};

export const ProposalPoolRulesModal: React.FC<ProposalPoolRulesModalProps> = ({
  canVote,
  checked,
  error,
  onCheckedChange,
  onConfirm,
  onOpenChange,
  open,
  pendingDirection,
  reconfirm,
  rules,
  submitting,
}) => {
  const confirmDisabled =
    !canVote || !checked || submitting || !pendingDirection;
  const confirmingDownvote = pendingDirection === "down";
  const confirmLabel = submitting
    ? "Submitting..."
    : reconfirm
      ? "Confirm participation"
      : confirmingDownvote
        ? "Confirm downvote"
        : "Confirm upvote";

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      ariaLabel="Pool rules"
      contentClassName="max-w-xl"
    >
      <Surface
        variant="panel"
        radius="2xl"
        shadow="popover"
        className="p-6 text-text"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-semibold">Pool rules</p>
          <Button
            type="button"
            size="compact"
            variant="ghost"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </div>
        <div className="space-y-2 text-sm text-muted">
          {reconfirm && (
            <p className="font-medium text-text">
              Keep your {confirmingDownvote ? "downvote" : "upvote"} and record
              participation this era. This adds no second vote.
            </p>
          )}
          <ul className="list-disc space-y-1 pl-4">
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
        <Surface
          variant="panelAlt"
          radius="xl"
          shadow="control"
          className="mt-4 flex items-center gap-2 px-3 py-2"
        >
          <input
            id="rules-confirm"
            type="checkbox"
            className="h-4 w-4 accent-primary"
            checked={checked}
            disabled={submitting}
            onChange={(event) => onCheckedChange(event.target.checked)}
          />
          <label htmlFor="rules-confirm" className="text-sm text-text">
            I read the proposal and know the rules
          </label>
        </Surface>
        <div className="mt-4 flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            variant={confirmingDownvote ? "destructive" : "primary"}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {formatLoadError(error)}
          </p>
        ) : null}
      </Surface>
    </Modal>
  );
};
