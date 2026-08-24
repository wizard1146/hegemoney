/**
 * Structured trader identity -- see NOTES.md. Real trader names follow a
 * Title + Core Name + "of the X" epithet pattern (e.g. "Marginal Buyer Suki
 * of the Trading Floor") and can get long, so identity is stored as three
 * fields rather than one free-text string. Any of the three may be an empty
 * string (not every trader has earned a title or epithet yet) --
 * `composeFullName` collapses cleanly either way.
 */
export interface TraderIdentity {
  title: string;
  coreName: string;
  epithet: string;
}

/** The full display name, wherever there's room for it (Terminal, Leaderboard rows, Fund roster, ...). */
export function composeFullName(identity: TraderIdentity): string {
  return [identity.title, identity.coreName, identity.epithet].filter(Boolean).join(" ");
}
