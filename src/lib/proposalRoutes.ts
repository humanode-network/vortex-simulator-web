// Proposal IDs come from titles and can themselves begin with a stage name.
function proposalRoute(href?: string) {
  return href?.match(
    /^\/(?:app\/)?proposals\/([^/?#]+)\/(pp|chamber|citizen-veto|chamber-veto|referendum|formation|finished)\/?(?:[?#]|$)/,
  );
}

export function proposalIdFromHref(href?: string) {
  return proposalRoute(href)?.[1] ?? null;
}

export function hasFinishedRoute(href?: string) {
  return proposalRoute(href)?.[2] === "finished";
}

export function hasReferendumRoute(href?: string) {
  return proposalRoute(href)?.[2] === "referendum";
}
