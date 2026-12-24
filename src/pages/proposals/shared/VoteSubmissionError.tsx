import { Surface } from "@/components/Surface";
import { formatLoadError } from "@/lib/errorFormatting";

export function VoteSubmissionError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Surface
      variant="panelAlt"
      radius="2xl"
      shadow="tile"
      className="px-5 py-4 text-sm text-destructive"
    >
      {formatLoadError(error)}
    </Surface>
  );
}
