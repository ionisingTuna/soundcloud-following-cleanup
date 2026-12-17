/**
 * SoundCloud Following Cleanup
 *
 * 1. Go to https://soundcloud.com/you/following while logged in.
 * 2. Scroll to the bottom of the page until your full following list has loaded.
 * 3. Open the browser console (F12, then the Console tab).
 * 4. Paste this whole file and press Enter.
 *
 * The first run is a DRY RUN: it only logs who it would unfollow and clicks
 * nothing. To really unfollow, run this in the console first:
 *
 *     window.SFC_CONFIG = { DRY_RUN: false };
 *
 * then paste the script again.
 *
 * Stop a run at any time with:  window.SFC_STOP = true
 *
 * @license MIT
 */

import {
  type CleanupConfig,
  mergeConfig,
  jitter,
  planActions,
  formatSummary,
} from "./core.ts";

declare global {
  interface Window {
    SFC_CONFIG?: Partial<CleanupConfig>;
    SFC_STOP?: boolean;
    __sfcDone?: Promise<void>;
  }
}

(() => {
  const cfg = mergeConfig(window.SFC_CONFIG);
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function run(): Promise<void> {
    const badges = Array.from(document.querySelectorAll(".userBadgeListItem"));
    const total = badges.length;

    if (total === 0) {
      console.warn(
        "No accounts found. Is the full list loaded? Scroll to the bottom of the page first."
      );
      return;
    }

    const plan = planActions(badges, cfg);
    let count = 0;
    let kept = 0;

    for (const step of plan) {
      if (window.SFC_STOP) {
        console.log("Stopped by user at %s/%s.", step.index, total);
        break;
      }

      if (step.action === "keep") {
        kept++;
        continue;
      }

      if (step.action === "missing-button") {
        console.warn(
          '[%s/%s] No follow button for "%s" - already unfollowed?',
          step.index + 1,
          total,
          step.name
        );
        continue;
      }

      if (cfg.DRY_RUN) {
        console.log('[%s/%s] Would unfollow "%s"', step.index + 1, total, step.name);
        count++;
        continue;
      }

      console.log('[%s/%s] Unfollowing "%s"', step.index + 1, total, step.name);
      const button = badges[step.index]!.querySelector(".sc-button-follow");
      (button as unknown as { click(): void } | null)?.click();
      count++;
      await sleep(jitter(cfg));
    }

    console.log(formatSummary(cfg, { processed: count, kept }));
    if (cfg.DRY_RUN) {
      console.log(
        "That was a dry run. Set window.SFC_CONFIG = { DRY_RUN: false } and run again to actually unfollow."
      );
    }
  }

  window.__sfcDone = run();
})();
