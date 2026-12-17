"use strict";
(() => {
  // src/core.ts
  var DEFAULT_CONFIG = {
    DRY_RUN: true,
    SKIP: 0,
    SLEEP_MIN: 500,
    SLEEP_MAX: 1e3
  };
  function mergeConfig(overrides) {
    return Object.assign({}, DEFAULT_CONFIG, overrides ?? {});
  }
  function jitter(cfg, rng = Math.random) {
    return Math.floor(rng() * (cfg.SLEEP_MAX - cfg.SLEEP_MIN + 1)) + cfg.SLEEP_MIN;
  }
  function describeBadge(badge) {
    const title = badge.querySelector(".userBadgeListItem__heading");
    const button = badge.querySelector(".sc-button-follow");
    return {
      name: title ? title.innerText.trim() : "(unknown)",
      hasFollowButton: button !== null
    };
  }
  function planActions(badges, cfg) {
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
  function formatSummary(cfg, summary) {
    const verb = cfg.DRY_RUN ? "Would unfollow" : "Unfollowed";
    return `Done. ${verb} ${summary.processed}, ${summary.kept} kept.`;
  }

  // src/cleanup.ts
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
  (() => {
    const cfg = mergeConfig(window.SFC_CONFIG);
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    async function run() {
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
        const button = badges[step.index].querySelector(".sc-button-follow");
        button?.click();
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
})();
