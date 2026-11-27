/**
 * Page logic: renders the feed, infinite scrolling, voting, sorting, search and creating posts.
 * Post data comes from data.js; sorting, filtering and voting rules from feed.js.
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const BATCH_SIZE = 10;
  const MAX_POSTS = 300; // stop loading at some point, so filtering can't loop forever

  let posts = []; // every loaded post, in display order
  let sortMode = "best";
  let query = "";
  let community = null;
  let isLoading = false;

  // ---------- Small helpers ----------

  /** Creates an element. Text always goes in with textContent, so user input can't inject HTML. */
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === "text") node.textContent = value;
      else if (key === "className") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  }

  const ICONS = {
    up: '<path d="M12 4 4 13h5v7h6v-7h5z"/>',
    down: '<path d="M12 20 4 11h5V4h6v7h5z"/>',
    comment: '<path d="M4 5h16v11H8l-4 4z"/>',
    share: '<path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/>',
    save: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  };
  function icon(name) {
    const span = document.createElement("span");
    span.className = "icon";
    span.setAttribute("aria-hidden", "true");
    // Static SVG markup from the ICONS table above, never from user input.
    span.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16">${ICONS[name]}</svg>`;
    return span;
  }

  let toastTimer;
  function toast(message) {
    const t = $("toast");
    t.textContent = message;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2200);
  }

  // ---------- Rendering ----------

  function renderPost(post) {
    const voteUp = el("button", {
      className: "vote-btn upvote",
      "aria-label": "Upvote",
      "data-role": "up",
      "aria-pressed": post.vote === 1,
      onclick: () => updatePost(post.id, (p) => Feed.vote(p, 1)),
    }, [icon("up")]);
    const voteDown = el("button", {
      className: "vote-btn downvote",
      "aria-label": "Downvote",
      "data-role": "down",
      "aria-pressed": post.vote === -1,
      onclick: () => updatePost(post.id, (p) => Feed.vote(p, -1)),
    }, [icon("down")]);
    const score = el("div", {
      className: "vote-score" + (post.vote === 1 ? " up" : post.vote === -1 ? " down" : ""),
      text: FeedData.formatScore(post.score),
    });

    const header = el("div", { className: "post-header" }, [
      el("button", { className: "subreddit-link", text: `r/${post.subreddit}`, onclick: () => setCommunity(post.subreddit) }),
      el("span", { text: `Posted by u/${post.username}`, className: "posted-by" }),
      el("span", { text: FeedData.formatTimeAgo(post.minutesAgo) }),
    ]);

    const content = [header, el("h3", { className: "post-title", text: post.title })];
    if (post.text) content.push(el("p", { className: "post-text", text: post.text }));
    if (post.imageUrl) {
      content.push(el("img", { className: "post-image", src: post.imageUrl, alt: post.title, loading: "lazy", width: 640, height: 400 }));
    }

    const saveButton = el("button", {
      className: "post-action" + (post.saved ? " active" : ""),
      "data-role": "save",
      "aria-pressed": post.saved,
      onclick: () => {
        updatePost(post.id, (p) => ({ ...p, saved: !p.saved }));
        toast(post.saved ? "Removed from saved" : "Post saved");
      },
    }, [icon("save"), post.saved ? "Saved" : "Save"]);

    const shareButton = el("button", {
      className: "post-action",
      "data-role": "share",
      onclick: async () => {
        const url = `${location.origin}${location.pathname}#post-${post.id}`;
        try {
          await navigator.clipboard.writeText(url);
          toast("Link copied");
        } catch {
          toast("Couldn't copy the link");
        }
      },
    }, [icon("share"), "Share"]);

    content.push(el("div", { className: "post-footer" }, [
      el("span", { className: "post-action static" }, [icon("comment"), `${post.comments} comments`]),
      shareButton,
      saveButton,
    ]));

    return el("article", { className: "post", id: `post-${post.id}` }, [
      el("div", { className: "vote-section" }, [voteUp, score, voteDown]),
      el("div", { className: "post-content" }, content),
    ]);
  }

  function render() {
    const visible = Feed.filterPosts(posts, { query, subreddit: community });
    $("posts-container").replaceChildren(...visible.map(renderPost));

    const filtering = Boolean(query.trim() || community);
    $("filter-bar").hidden = !filtering;
    const parts = [];
    if (community) parts.push(`r/${community}`);
    if (query.trim()) parts.push(`posts matching "${query.trim()}"`);
    $("filter-text").textContent = `Showing ${parts.join(", ")}`;

    const reachedEnd = posts.length >= MAX_POSTS;
    $("empty").hidden = visible.length > 0 || isLoading;
    $("empty").textContent = reachedEnd
      ? "No posts match. Try a different search or community."
      : "Looking for matching posts...";
    $("loading").textContent = reachedEnd ? "You've reached the end of the feed." : "Loading more posts...";
    $("loading").style.display = isLoading || reachedEnd ? "block" : "none";
  }

  function updatePost(id, change) {
    posts = posts.map((p) => (p.id === id ? change(p) : p));
    // Re-rendering replaces the buttons, so put keyboard focus back on the same one
    const role = document.activeElement?.dataset.role;
    render();
    if (role) $(`post-${id}`)?.querySelector(`[data-role="${role}"]`)?.focus();
  }

  // ---------- Loading (infinite scroll) ----------

  function sentinelVisible() {
    return $("sentinel").getBoundingClientRect().top < window.innerHeight + 800;
  }

  async function loadMore() {
    if (isLoading || posts.length >= MAX_POSTS) return;
    isLoading = true;
    render();
    await new Promise((resolve) => setTimeout(resolve, 600)); // pretend to wait for a server
    // New posts are sorted among themselves and added below, so what you're reading doesn't jump.
    posts = posts.concat(Feed.sortPosts(FeedData.generatePosts(BATCH_SIZE), sortMode));
    isLoading = false;
    render();
    // Still near the bottom (for example when a filter hides most posts)? Keep loading.
    if (sentinelVisible()) loadMore();
  }

  new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) loadMore();
  }, { rootMargin: "800px" }).observe($("sentinel"));

  // ---------- Sorting, search and communities ----------

  document.querySelectorAll("[data-sort]").forEach((button) =>
    button.addEventListener("click", () => {
      sortMode = button.dataset.sort;
      document.querySelectorAll("[data-sort]").forEach((b) => {
        b.classList.toggle("active", b === button);
        b.setAttribute("aria-pressed", b === button);
      });
      posts = Feed.sortPosts(posts, sortMode);
      render();
      window.scrollTo({ top: 0 });
    })
  );

  let searchTimer;
  $("search").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      query = e.target.value;
      render();
      if (sentinelVisible()) loadMore();
    }, 200);
  });

  function setCommunity(name) {
    community = name;
    render();
    window.scrollTo({ top: 0 });
    if (sentinelVisible()) loadMore();
  }

  $("clear-filter").addEventListener("click", () => {
    community = null;
    query = "";
    $("search").value = "";
    render();
  });

  $("communities").append(
    ...FeedData.COMMUNITIES.map((name) =>
      el("button", { className: "community-item", onclick: () => setCommunity(name) }, [
        el("span", { className: "community-icon", text: name[0].toUpperCase(), "aria-hidden": "true" }),
        el("span", { text: `r/${name}` }),
      ])
    )
  );

  // ---------- Creating a post ----------

  const dialog = $("create-dialog");
  $("create-sub").append(...FeedData.COMMUNITIES.map((name) => el("option", { value: name, text: `r/${name}` })));

  $("open-create").addEventListener("click", () => {
    $("create-form").reset();
    dialog.showModal();
  });

  dialog.addEventListener("close", () => {
    if (dialog.returnValue !== "post") return;
    const title = $("create-post-title").value.trim();
    if (!title) return;
    const post = {
      ...FeedData.generatePost(),
      subreddit: $("create-sub").value,
      title,
      text: $("create-text").value.trim(),
      imageUrl: null,
      username: "you",
      score: 1,
      vote: 1, // your own post starts with your upvote, like on Reddit
      comments: 0,
      minutesAgo: 0,
    };
    posts = [post, ...posts];
    community = null;
    query = "";
    $("search").value = "";
    render();
    window.scrollTo({ top: 0 });
    toast("Your post is live");
  });

  document.querySelectorAll("[data-demo]").forEach((b) =>
    b.addEventListener("click", () => toast("This is a demo, so there are no accounts."))
  );

  loadMore();
})();
