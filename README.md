# Reddit Clone

A front-end clone of Reddit's home feed, built with plain HTML, CSS and JavaScript. New posts load automatically as you scroll, and you can vote, sort, search, filter by community and create your own posts.

**[Try it live](https://beemo12.github.io/Reddit-Clone/)**

<img width="1892" height="915" alt="reddit clone" src="https://github.com/user-attachments/assets/c05c7106-44b3-4bb6-8df6-cd8d3ab7fc15" />

## Features

- Infinite scrolling with `IntersectionObserver`
- Upvote and downvote, including undoing or switching your vote
- Sort by Best, Hot, New, Top and Rising
- Search posts by title, text or community
- Click a community to see only its posts
- Create a post in a dialog; it appears at the top of the feed
- Save and share buttons (share copies a link to the post)
- Works on phone and desktop

All posts are generated in the browser from a list of example posts, so there's no server or real Reddit data. Not affiliated with Reddit.

## Project structure

```
├── index.html          Page layout
├── css/style.css       Styling
├── js/data.js          Generates the example posts, formats scores and times
├── js/feed.js          Sorting, filtering and voting rules
├── js/app.js           Page logic: rendering, scrolling, search and the create-post dialog
└── tests/feed.test.js  Unit tests for data.js and feed.js
```

`data.js` and `feed.js` contain no browser code, so they can be tested with Node.

## How the sorting works

- **New:** most recent first
- **Top:** highest score first
- **Hot:** score divided by the post's age, so recent popular posts rise to the top
- **Best:** like Hot, but age counts less
- **Rising:** posts from the last 6 hours that are gaining votes quickly

When more posts load, they're sorted among themselves and added at the bottom, so the posts you're reading don't jump around.

## Built with

- HTML, CSS and plain JavaScript (no frameworks, no build step)
- `IntersectionObserver` for infinite scrolling
- The `<dialog>` element for the create-post form
- Node's built-in test runner for the unit tests
- Photos from [Lorem Picsum](https://picsum.photos)

## Run it locally

Download the project and open `index.html` in your browser.

To run the tests (needs [Node.js](https://nodejs.org) 18 or newer):

```
npm test
```

## What I learned

- Infinite scrolling, and why `IntersectionObserver` works better than listening to every scroll event
- Ranking posts by score and age, like Reddit's Hot sorting
- Keeping state (votes, saved posts) in one place and re-rendering from it
- Building elements with DOM methods so text from users can't inject HTML
- Writing unit tests for the logic behind a UI
