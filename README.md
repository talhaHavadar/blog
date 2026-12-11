# blog

An Astro site built from Markdown files in this repository.

## Layout

Each top-level folder listed in `sections.mjs` is a section. Each folder inside
a section is a series. A series folder holds a `meta.md` file and one Markdown
file per post.

```
devlogs/
  sdwireng/
    meta.md
    2026-12-11.md
```

A post's URL is `/<section>/<series>/<post>/`.

## Series frontmatter

Put these keys in the series `meta.md` file.

| Key           | Type            | Default  | Effect                                                                                                                                                 |
| ------------- | --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`        | string          | required | The series name on the site and in feeds.                                                                                                              |
| `description` | string          | none     | Shown on the section page and in the series RSS feed.                                                                                                  |
| `repository`  | URL             | none     | Adds a link to the repository on the series page. A list item in a post that starts with a commit hash links the hash to `<repository>/commit/<hash>`. |
| `tags`        | list of strings | `[]`     | Applied to every post in the series.                                                                                                                   |
| `aliases`     | list of strings | `[]`     | Accepted by the schema. No code reads it yet.                                                                                                          |

```yaml
---
name: SDWireNG
repository: https://github.com/Badger-Embedded/SDMediaSOM/
tags:
  - sdwire
---
```

## Post frontmatter

Put these keys at the top of a post file. All of them are optional.

| Key       | Type            | Default                                                | Effect                                                                                                               |
| --------- | --------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `title`   | string          | The first `# ` heading in the body, else the file name | The post title.                                                                                                      |
| `date`    | date            | The `YYYY-MM-DD` part of the file name                 | The date shown on the post. Posts sort by it. The build fails if the frontmatter and the file name both lack a date. |
| `summary` | string          | An excerpt of the body                                 | The page description, the social card text and the RSS item description.                                             |
| `tags`    | list of strings | `[]`                                                   | Added to the series tags for this post only.                                                                         |
| `draft`   | boolean         | `false`                                                | Production builds leave the post out. `npm run dev` still shows it.                                                  |

```yaml
---
title: Bringing up the mux
summary: First signal through the analog switch.
tags:
  - firmware
draft: true
---
```

The build drops any key that is not in these tables without an error. A typo
such as `tag:` has no effect.

Tags compare by slug: lowercase, with spaces turned into hyphens. `SDWire` and
`sdwire` are the same tag. A post cannot drop a tag that its series sets.

## External links

Each `http` or `https` link in a post gets a number such as `[1]` after the link
text. A link to a URL that is already numbered gets the same number. The build
adds a "References" list at the end of the post with one entry for each number.
A post with no external links gets no list.

The series page lists the references of all its posts in a collapsed
"References" section after the entries. Each entry links to the posts that cite
it.

## Commands

| Command           | Effect                                              |
| ----------------- | --------------------------------------------------- |
| `npm run dev`     | Starts the dev server. Drafts are visible.          |
| `npm run build`   | Builds the site into `dist/`.                       |
| `npm run preview` | Serves the built site.                              |
| `npm run check`   | Runs `astro check`.                                 |
| `npm run clean`   | Deletes `.astro`, `node_modules/.astro` and `dist`. |
