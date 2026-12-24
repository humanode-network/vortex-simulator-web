import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate } from "react-router";

import { Modal } from "@/components/Modal";
import { Surface } from "@/components/Surface";
import { Button } from "@/components/primitives/button";
import { apiProposalReturnToDraft, getApiErrorPayload } from "@/lib/apiClient";
import { formatProposalActionError } from "@/lib/proposalSubmitErrors";
import { useIsCurrentProposalLocation } from "../hooks/useProposalStageSync";

type ReturnProposalToDraftActionProps = {
  proposalId: string;
  closed: boolean;
  returningToDraft: RefObject<boolean>;
  onStageChanged: () => Promise<boolean>;
};

export function ReturnProposalToDraftAction({
  proposalId,
  closed,
  returningToDraft,
  onStageChanged,
}: ReturnProposalToDraftActionProps) {
  const navigate = useNavigate();
  const isCurrent = useIsCurrentProposalLocation();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (closed) setOpen(false);
  }, [closed]);

  const close = () => {
    if (submitting) return;
    setOpen(false);
    setError(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const submit = async () => {
    if (closed || returningToDraft.current) return;
    returningToDraft.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiProposalReturnToDraft({
        proposalId,
        idempotencyKey: crypto.randomUUID(),
      });
      if (isCurrent()) navigate(result.draftRoute);
    } catch (cause) {
      returningToDraft.current = false;
      if (!isCurrent()) return;
      const code = getApiErrorPayload(cause)?.error?.code;
      if (code === "pool_grace_ended") {
        setOpen(false);
        setError(
          "The grace period ended before your proposal could be returned to drafts.",
        );
        return;
      }
      if (code === "proposal_return_stage_invalid") {
        const redirected = await onStageChanged();
        if (redirected) return;
      }
      setError(
        formatProposalActionError(
          cause,
          "The proposal could not be returned to drafts.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const alert = error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
  if (closed) return alert;
  return (
    <>
      {!open && alert}
      <Button
        ref={triggerRef}
        type="button"
        size="sm"
        variant="outline"
        disabled={submitting}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Return to drafts
      </Button>

      <Modal
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) setOpen(true);
          else close();
        }}
        ariaLabel="Return proposal to drafts"
        contentClassName="max-w-xl"
      >
        <Surface
          variant="panel"
          radius="2xl"
          shadow="popover"
          className="space-y-5 p-6"
        >
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-text">
              Return to drafts?
            </h2>
            <p className="text-sm leading-6 text-muted">
              This Proposal Pool entry will close and a private editable draft
              will be added to My Drafts.
            </p>
          </div>
          <ul className="space-y-2 text-sm leading-6 text-muted">
            <li>Existing votes and proposal history remain visible.</li>
            <li>The returned draft stays private until you publish it.</li>
            <li>A revised submission starts again in Proposal Pool.</li>
          </ul>
          {alert}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={submitting}
              onClick={close}
            >
              Keep in pool
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={submitting}
              onClick={() => void submit()}
            >
              {submitting ? "Returning..." : "Return to drafts"}
            </Button>
          </div>
        </Surface>
      </Modal>
    </>
  );
}
