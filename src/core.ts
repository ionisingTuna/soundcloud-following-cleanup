// Core logic for the SoundCloud Following Cleanup script.
// Kept DOM-light and dependency-free so it can be unit-tested in Node
// and bundled into the paste-able cleanup.js artifact.

export interface CleanupConfig {
  /** true = log only, click nothing */
  DRY_RUN: boolean;
  /** keep the first N accounts in the list (top = most recently followed) */
  SKIP: number;
  /** ms to wait between unfollows */
  SLEEP_MIN: number;
  SLEEP_MAX: number;
}

export const DEFAULT_CONFIG: CleanupConfig = {
  DRY_RUN: true,
  SKIP: 0,
  SLEEP_MIN: 500,
  SLEEP_MAX: 1000,
};

/** Merge user overrides over the defaults. */
export function mergeConfig(overrides?: Partial<CleanupConfig>): CleanupConfig {
  return Object.assign({}, DEFAULT_CONFIG, overrides ?? {});
}

/** Randomised delay between unfollows, inclusive of both bounds. */
export function jitter(cfg: CleanupConfig, rng: () => number = Math.random): number {
  return Math.floor(rng() * (cfg.SLEEP_MAX - cfg.SLEEP_MIN + 1)) + cfg.SLEEP_MIN;
}

/** The subset of DOM element behaviour the script relies on. */
export interface BadgeElement {
  querySelector(selector: string): { innerText: string } | null;
}

export interface BadgeInfo {
  name: string;
  hasFollowButton: boolean;
}

/** Pull the display name and follow-button presence out of one badge row. */
export function describeBadge(badge: BadgeElement): BadgeInfo {
  const title = badge.querySelector(".userBadgeListItem__heading");
  const button = badge.querySelector(".sc-button-follow");
  return {
    name: title ? title.innerText.trim() : "(unknown)",
    hasFollowButton: button !== null,
  };
}

export type PlannedAction =
  | { index: number; name: string; action: "keep" }
  | { index: number; name: string; action: "unfollow" }
  | { index: number; name: string; action: "missing-button" };

/** Decide what to do with each badge, in order, honouring cfg.SKIP. */
export function planActions(badges: BadgeElement[], cfg: CleanupConfig): PlannedAction[] {
  return badges.map((badge, index) => {
    const info = describeBadge(badge);
    if (index < cfg.SKIP) {
      return { index, name: info.name, action: "keep" };
    }
    if (!info.hasFollowButton) {
      return { index, name: info.name, action: "missing-button" };
    }
    return { index, name: info.name, action: "unfollow" };
  });
}

export interface RunSummary {
  processed: number;
  kept: number;
}

/** Final console summary line for a run. */
export function formatSummary(cfg: CleanupConfig, summary: RunSummary): string {
  const verb = cfg.DRY_RUN ? "Would unfollow" : "Unfollowed";
  return `Done. ${verb} ${summary.processed}, ${summary.kept} kept.`;
}
