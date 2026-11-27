// Run with: npm test   (or: node --test)
const { test } = require("node:test");
const assert = require("node:assert");
const Data = require("../js/data.js");
const Feed = require("../js/feed.js");

// Simple seeded random number generator, so tests get the same posts every run
function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

const post = (props) => ({ id: 1, subreddit: "pics", title: "", text: "", score: 0, minutesAgo: 60, vote: 0, ...props });

test("upvoting, undoing and switching votes changes the score correctly", () => {
  let p = post({ score: 10 });
  p = Feed.vote(p, 1);
  assert.deepStrictEqual([p.vote, p.score], [1, 11]);
  p = Feed.vote(p, 1); // click again: undo
  assert.deepStrictEqual([p.vote, p.score], [0, 10]);
  p = Feed.vote(Feed.vote(p, 1), -1); // up, then down
  assert.deepStrictEqual([p.vote, p.score], [-1, 9]);
});

test("voting doesn't change the original post", () => {
  const p = post({ score: 5 });
  Feed.vote(p, 1);
  assert.strictEqual(p.score, 5);
});

test("new shows the most recent post first and top the highest score", () => {
  const posts = [post({ id: 1, minutesAgo: 300, score: 900 }), post({ id: 2, minutesAgo: 5, score: 10 })];
  assert.deepStrictEqual(Feed.sortPosts(posts, "new").map((p) => p.id), [2, 1]);
  assert.deepStrictEqual(Feed.sortPosts(posts, "top").map((p) => p.id), [1, 2]);
});

test("hot prefers a recent popular post over an old one with the same score", () => {
  const posts = [post({ id: 1, minutesAgo: 3 * 24 * 60, score: 1000 }), post({ id: 2, minutesAgo: 60, score: 1000 })];
  assert.strictEqual(Feed.sortPosts(posts, "hot")[0].id, 2);
});

test("search matches title, text and community, ignoring case", () => {
  const posts = [post({ id: 1, title: "My dog learned a trick" }), post({ id: 2, text: "about DOGS" }), post({ id: 3, subreddit: "dogpictures" }), post({ id: 4, title: "cats" })];
  assert.deepStrictEqual(Feed.filterPosts(posts, { query: "dog" }).map((p) => p.id), [1, 2, 3]);
});

test("filtering by community", () => {
  const posts = [post({ id: 1, subreddit: "aww" }), post({ id: 2, subreddit: "pics" })];
  assert.deepStrictEqual(Feed.filterPosts(posts, { subreddit: "aww" }).map((p) => p.id), [1]);
});

test("scores are shortened like on Reddit", () => {
  assert.strictEqual(Data.formatScore(999), "999");
  assert.strictEqual(Data.formatScore(1234), "1.2k");
  assert.strictEqual(Data.formatScore(25400), "25k");
});

test("time is shown in the largest sensible unit", () => {
  assert.strictEqual(Data.formatTimeAgo(0), "just now");
  assert.strictEqual(Data.formatTimeAgo(1), "1 minute ago");
  assert.strictEqual(Data.formatTimeAgo(125), "2 hours ago");
  assert.strictEqual(Data.formatTimeAgo(3 * 24 * 60), "3 days ago");
});

test("generated posts are complete and have unique ids", () => {
  const posts = Data.generatePosts(50, seeded(42));
  assert.strictEqual(new Set(posts.map((p) => p.id)).size, 50);
  for (const p of posts) {
    assert.ok(Data.COMMUNITIES.includes(p.subreddit));
    assert.ok(p.title.length > 0);
    assert.ok(p.score > 0 && p.minutesAgo > 0);
  }
});
