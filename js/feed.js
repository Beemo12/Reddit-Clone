/**
 * Sorting, filtering and voting. Pure functions, so they can be tested with Node.
 */
(function (root) {
  "use strict";

  const hours = (post) => post.minutesAgo / 60;

  // Reddit-style rankings, simplified.
  const rankings = {
    // Hot: popular AND recent. Older posts need far more votes to stay up.
    hot: (p) => p.score / Math.pow(hours(p) + 2, 1.5),
    // Best: like hot, but age matters less
    best: (p) => p.score / Math.pow(hours(p) + 2, 0.8),
    new: (p) => -p.minutesAgo,
    top: (p) => p.score,
    // Rising: gaining votes fast in the last 6 hours
    rising: (p) => (hours(p) <= 6 ? p.score / (hours(p) + 1) : -Infinity),
  };

  function sortPosts(posts, mode) {
    const rank = rankings[mode] || rankings.best;
    return posts.slice().sort((a, b) => rank(b) - rank(a));
  }

  /** Keeps posts whose title, text or community matches the search, and (optionally) one community. */
  function filterPosts(posts, { query = "", subreddit = null } = {}) {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (subreddit && p.subreddit !== subreddit) return false;
      if (!q) return true;
      return (p.title + " " + p.text + " " + p.subreddit).toLowerCase().includes(q);
    });
  }

  /**
   * Clicking the same arrow again removes your vote; clicking the other arrow switches it.
   * Returns the updated post (the original isn't changed).
   */
  function vote(post, direction) {
    const newVote = post.vote === direction ? 0 : direction;
    return { ...post, vote: newVote, score: post.score - post.vote + newVote };
  }

  const Feed = { sortPosts, filterPosts, vote, SORT_MODES: Object.keys(rankings) };

  if (typeof module !== "undefined" && module.exports) module.exports = Feed;
  else root.Feed = Feed;
})(globalThis);
