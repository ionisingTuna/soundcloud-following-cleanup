import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CONFIG,
  mergeConfig,
  jitter,
  describeBadge,
  planActions,
  formatSummary,
  type BadgeElement,
} from "../src/core.ts";

function fakeBadge(name: string | null, hasButton: boolean): BadgeElement {
  return {
    querySelector(selector: string) {
      if (selector === ".userBadgeListItem__heading") {
        return name === null ? null : { innerText: `  ${name}  ` };
      }
      if (selector === ".sc-button-follow") {
        return hasButton ? { innerText: "Following" } : null;
      }
      return null;
    },
  };
}

test("mergeConfig returns the defaults with no overrides", () => {
  assert.deepEqual(mergeConfig(), DEFAULT_CONFIG);
  assert.deepEqual(mergeConfig({}), DEFAULT_CONFIG);
});

test("mergeConfig applies overrides without mutating the defaults", () => {
  const cfg = mergeConfig({ DRY_RUN: false, SKIP: 100 });
  assert.equal(cfg.DRY_RUN, false);
  assert.equal(cfg.SKIP, 100);
  assert.equal(cfg.SLEEP_MIN, DEFAULT_CONFIG.SLEEP_MIN);
  assert.equal(DEFAULT_CONFIG.DRY_RUN, true, "defaults untouched");
});

test("jitter stays within the configured bounds", () => {
  const cfg = mergeConfig({ SLEEP_MIN: 500, SLEEP_MAX: 1000 });
  assert.equal(jitter(cfg, () => 0), 500);
  assert.equal(jitter(cfg, () => 0.999999), 1000);
  for (let i = 0; i < 200; i++) {
    const v = jitter(cfg);
    assert.ok(v >= 500 && v <= 1000, `jitter ${v} in [500, 1000]`);
  }
});

test("describeBadge reads the trimmed name and button presence", () => {
  assert.deepEqual(describeBadge(fakeBadge("Some Artist", true)), {
    name: "Some Artist",
    hasFollowButton: true,
  });
  assert.deepEqual(describeBadge(fakeBadge(null, false)), {
    name: "(unknown)",
    hasFollowButton: false,
  });
});

test("planActions keeps the first SKIP accounts", () => {
  const badges = [
    fakeBadge("keep me", true),
    fakeBadge("and me", true),
    fakeBadge("unfollow me", true),
  ];
  const plan = planActions(badges, mergeConfig({ SKIP: 2 }));
  assert.deepEqual(
    plan.map((p) => [p.name, p.action]),
    [
      ["keep me", "keep"],
      ["and me", "keep"],
      ["unfollow me", "unfollow"],
    ]
  );
});

test("planActions flags badges without a follow button", () => {
  const plan = planActions([fakeBadge("ghost", false)], mergeConfig());
  assert.equal(plan[0]!.action, "missing-button");
});

test("formatSummary reflects dry-run vs real runs", () => {
  assert.match(formatSummary(mergeConfig(), { processed: 3, kept: 2 }), /Would unfollow 3, 2 kept/);
  assert.match(
    formatSummary(mergeConfig({ DRY_RUN: false }), { processed: 3, kept: 2 }),
    /^Done\. Unfollowed 3, 2 kept\.$/
  );
});
