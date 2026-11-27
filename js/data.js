/**
 * Generates the fake posts for the feed. No browser code, so it can be tested with Node.
 * `random` can be replaced in tests to get the same posts every time.
 */
(function (root) {
  "use strict";

  // Example posts. Each one matches its community.
  const TEMPLATES = [
    { sub: "pics", title: "The view from my office window this morning", image: true },
    { sub: "pics", title: "Found this old film camera at a flea market for €5", image: true },
    { sub: "aww", title: "My dog learned to high-five today", image: true },
    { sub: "aww", title: "She fell asleep in the laundry basket again", image: true },
    { sub: "food", title: "First attempt at sourdough. Pretty happy with the crumb", image: true },
    { sub: "food", title: "Homemade ramen after 12 hours of broth", image: true },
    { sub: "gaming", title: "After 200 hours I finally beat the final boss", text: "No guides, no summons. My hands are still shaking." },
    { sub: "gaming", title: "What's a game you replay every year?", text: "Mine is an old racing game I grew up with. It still holds up." },
    { sub: "programming", title: "I deleted 4,000 lines of code today and everything still works", text: "Turns out half the project was copies of the same three functions." },
    { sub: "programming", title: "What finally made recursion click for you?", text: "I've read five explanations and I still get lost after the second call." },
    { sub: "science", title: "Astronomers spot a planet orbiting three stars", image: true },
    { sub: "science", title: "Why does a cold drink 'sweat' on a warm day?", text: "Water vapour in the air condenses on the cold glass." },
    { sub: "todayilearned", title: "TIL octopuses have three hearts", text: "Two pump blood to the gills and one to the rest of the body." },
    { sub: "todayilearned", title: "TIL honey found in ancient Egyptian tombs was still edible", text: "Its low water content and acidity keep bacteria from growing." },
    { sub: "AskReddit", title: "What's a small habit that improved your life a lot?", text: "" },
    { sub: "AskReddit", title: "What's the best advice you got from a teacher?", text: "" },
    { sub: "travel", title: "Sunrise over the canals before the city wakes up", image: true },
    { sub: "travel", title: "Two weeks by train through Europe: what I'd do differently", text: "Book the night trains early, and pack half of what you think you need." },
    { sub: "space", title: "The Milky Way from a dark-sky park, single exposure", image: true },
    { sub: "space", title: "How do astronauts sleep on the space station?", text: "In small sleeping bags strapped to the wall, so they don't float around." },
    { sub: "funny", title: "My cat has decided this box is now his office", image: true },
    { sub: "funny", title: "The sign on my local bakery today", image: true },
    { sub: "worldnews", title: "City opens its first fully car-free neighbourhood", text: "" },
    { sub: "books", title: "Just finished my 50th book this year", text: "Biggest surprise: I enjoy short story collections way more than I expected." },
  ];

  const USERNAMES = [
    "CoolCat42", "NaturePhotographer", "TechEnthusiast", "BookLover99", "CoffeeAddict",
    "MountainHiker", "ArtStudent", "FoodieLife", "TravelBug", "ScienceGeek",
    "HistoryNerd", "GardenGuru", "PixelPusher", "NightOwlDev", "QuietReader",
  ];

  const COMMUNITIES = [...new Set(TEMPLATES.map((t) => t.sub))].sort((a, b) => a.localeCompare(b));

  const pick = (list, random) => list[Math.floor(random() * list.length)];

  /** Most posts get a modest score, a few go viral. */
  function randomScore(random) {
    const r = random();
    if (r < 0.3) return Math.floor(random() * 100) + 1;
    if (r < 0.6) return Math.floor(random() * 900) + 100;
    if (r < 0.9) return Math.floor(random() * 9000) + 1000;
    return Math.floor(random() * 90000) + 10000;
  }

  let nextId = 1;
  function generatePost(random = Math.random) {
    const t = pick(TEMPLATES, random);
    const id = nextId++;
    return {
      id,
      subreddit: t.sub,
      title: t.title,
      text: t.text || "",
      // picsum's seed makes each post keep the same photo
      imageUrl: t.image ? `https://picsum.photos/seed/post${id}/640/400` : null,
      username: pick(USERNAMES, random),
      score: randomScore(random),
      comments: Math.floor(random() * 500) + 1,
      minutesAgo: Math.floor(random() * 7 * 24 * 60) + 1, // up to a week old
      vote: 0, // -1, 0 or 1
      saved: false,
    };
  }

  function generatePosts(count, random = Math.random) {
    return Array.from({ length: count }, () => generatePost(random));
  }

  /** 1234 -> "1.2k", 25000 -> "25k" */
  function formatScore(score) {
    if (Math.abs(score) < 1000) return String(score);
    const k = score / 1000;
    return (Math.abs(k) >= 10 ? Math.round(k) : Math.round(k * 10) / 10) + "k";
  }

  function formatTimeAgo(minutes) {
    const units = [
      [7 * 24 * 60, "week"],
      [24 * 60, "day"],
      [60, "hour"],
      [1, "minute"],
    ];
    for (const [size, name] of units) {
      if (minutes >= size) {
        const n = Math.floor(minutes / size);
        return `${n} ${name}${n === 1 ? "" : "s"} ago`;
      }
    }
    return "just now";
  }

  const Data = { COMMUNITIES, generatePost, generatePosts, formatScore, formatTimeAgo };

  if (typeof module !== "undefined" && module.exports) module.exports = Data;
  else root.FeedData = Data;
})(globalThis);
