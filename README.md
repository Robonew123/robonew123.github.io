# Academic website

This is a private working copy. Only the contents of the generated _site directory are served by the Pages workflow. A public repository also exposes its source, including original photos and their metadata. Use copies cleared for sharing and strip location data before committing them. Keep private drafts outside the repository. Preview mode is not access control.

## Local setup

Use Node.js 24 and npm. Extract the archive, open a terminal in the folder containing package.json and run

    npm ci
    npm start

Visit the local address Eleventy prints. Stop with Ctrl+C. Run `npm run build` to generate _site. Restart after changing profile.json. Clear the generated _site folder after deleting or renaming content to avoid stale local copies. GitHub builds in a clean checkout.

Eleventy keeps posts in ordinary Markdown. Nunjucks supplies reusable layouts. KaTeX, Highlight.js, Sharp and the Source family fonts run or are copied at build time. The site needs no remote font service, database or analytics. The navigation labels live in profile.json and the page structure lives in content/_includes/base.njk. Edit public/style.css to change typography and colours. The homepage introduction and updates are in profile.json.

## Edit the live site in your browser

Open /edit/ using the Edit site link in the website footer. Create a fine-grained
GitHub token for the site repository with Contents read and write permission.
Paste it into the editor's connection form. The value stays in memory and is
sent directly to the GitHub API. Closing or reloading the page clears it.

Choose a section and entry. Use Save and publish to commit your edits. GitHub
Actions rebuilds the site after each commit. Use Deployment activity to see
whether the update is live. To add an article, research project or publication,
choose its section and select New entry. The body toolbar inserts Markdown
headings, links and photos. You can also use plain paragraphs.

To replace an image, select Photos and PDFs, choose its slot and upload your
JPEG, PNG or WebP. Use the CODS cover slot to update the article cover and its
social preview together. To change a caption, edit it on the article page in
the editor. Photos for new articles can be added by name and inserted using the
body toolbar. Use the CV PDF and Symposium poster PDF slots for those documents.
The repository is public, including original uploaded files. Use images cleared
for sharing and strip location metadata from the originals before uploading.

## Publishing to GitHub Pages

Publish from the GitHub Actions source in repository Settings → Pages. The
workflow builds with the Pages base URL on pushes to main and on manual
dispatch. For a custom domain configure Pages and DNS, update url in profile.json,
enable HTTPS and rebuild. The feed and sitemap are at /feed.xml and /sitemap.xml.

## New posts

Create content/posts/your-slug.md. Use a unique lowercase slug. No listing edits are needed.

```md
---
title: "What does a residual measure?"
date: 2027-01-10
category: Research notes
topics: [Statistics, Prediction]
summary: A small worked example of prediction error.
toc: true
cover: residuals
coverCaption: Observations and fitted values.
---

## Example

Let $r_i = y_i - \hat y_i$.

![Observed values against predictions.](photo:scatter)

| Observed | Fitted |
| --- | --- |
| 8 | 5 |

## References

1. [Paper title](https://doi.org/)
```

Put photo Markdown on a line by itself with blank lines around it. Omit cover and coverCaption when unnecessary. Use double dollar signs on separate lines for display equations and fenced code with a language name for highlighting. Search includes categories and topics. Set toc to false for short pieces. Every Markdown file in the content folders is published, including future-dated posts.

## Projects and publications

Copy one existing Markdown file under content/research or content/publications, rename it and update the title, summary, date, status and body. Put the publication type and venue in status. Add a resources mapping using full URLs for DOI, code, supplementary files or preprints. Add an indented multiline bibtex field like the scDEAN example. The homepage shows the newest article and two most recent entries in each academic section. Edit content/teaching.md for tutorials.

## Checks

Before release test a narrow screen, keyboard navigation, search, dark mode, the PDF downloads and all personal links. Use view source to check canonical and og:image URLs. The standalone review HTML is a snapshot and does not update when you edit this source.
