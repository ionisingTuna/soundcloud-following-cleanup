// SoundCloud Following Cleanup
//
// 1. Go to https://soundcloud.com/you/following while logged in.
// 2. Scroll to the bottom of the page until your full following list has loaded.
// 3. Open the browser console (F12, then the Console tab).
// 4. Paste this whole file and press Enter.
//
// The first run is a DRY RUN: it only logs who it would unfollow and clicks
// nothing. To really unfollow, run this in the console first:
//
//     window.SFC_CONFIG = { DRY_RUN: false };
//
// then paste the script again.
//
// Stop a run at any time with:  window.SFC_STOP = true

(() => {
  const defaults = {
    DRY_RUN: true,  // true = log only, click nothing
    SKIP: 0,        // keep the first N accounts in the list (top = most recently followed)
    SLEEP_MIN: 500, // ms to wait between unfollows
    SLEEP_MAX: 1000,
  };
  const cfg = Object.assign({}, defaults, window.SFC_CONFIG || {});

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const jitter = () =>
    Math.floor(Math.random() * (cfg.SLEEP_MAX - cfg.SLEEP_MIN + 1)) + cfg.SLEEP_MIN;

  async function run() {
    const badges = document.querySelectorAll(".userBadgeListItem");
    const total = badges.length;

    if (total === 0) {
      console.warn(
        "No accounts found. Is the full list loaded? Scroll to the bottom of the page first."
      );
      return;
    }

    let count = 0;
    let kept = 0;

    for (let i = 0; i < total; i++) {
      if (window.SFC_STOP) {
        console.log("Stopped by user at %s/%s.", i, total);
        break;
      }

      if (i < cfg.SKIP) {
        kept++;
        continue;
      }

      const badge = badges[i];
      const title = badge.querySelector(".userBadgeListItem__heading");
      const button = badge.querySelector(".sc-button-follow");
      const name = title ? title.innerText.trim() : "(unknown)";

      if (!button) {
        console.warn(
          '[%s/%s] No follow button for "%s" - already unfollowed?',
          i + 1,
          total,
          name
        );
        continue;
      }

      if (cfg.DRY_RUN) {
        console.log('[%s/%s] Would unfollow "%s"', i + 1, total, name);
        count++;
        continue;
      }

      console.log('[%s/%s] Unfollowing "%s"', i + 1, total, name);
      button.click();
      count++;
      await sleep(jitter());
    }

    console.log(
      "Done. %s %s, %s kept.",
      cfg.DRY_RUN ? "Would unfollow" : "Unfollowed",
      count,
      kept
    );
    if (cfg.DRY_RUN) {
      console.log(
        "That was a dry run. Set window.SFC_CONFIG = { DRY_RUN: false } and run again to actually unfollow."
      );
    }
  }

  window.__sfcDone = run();
})();
