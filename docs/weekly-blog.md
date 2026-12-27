# Weekly blog article

One new article a week. The owner reads a preview and decides; nothing goes live without a clear yes. All of `content-rules.md` applies. A missed week is fine, a weak article is not.

## Choose the topic

1. Read the titles at `https://naqashthaheem.com/api/posts?per_page=50` (all pages) and the open pull requests. The new article must answer a question that no existing article answers. If one comes close, propose to improve that one instead.
2. Prefer questions that a business owner or manager in the UAE or the Gulf asks before buying or building: automation, AI agents, CRM, WhatsApp, Power BI, websites and apps, testing, integrations. Something must be new or often misunderstood: a rule that changed, a price, a tool that closed.
3. There must be enough primary sources. No news recap, no list of "top tools", no topic only because of its search volume.
4. Change the area from week to week; look at the last four `backend/database/plans/blog-*.json`.

## Write and check

1. Research in primary sources, then write `article.html` and `meta.json` (title, slug, excerpt, meta_description, meta_keywords, category) in a temporary folder outside the repository. Tags: `p h2 h3 ul ol li strong em b code pre blockquote table tr th td a figure figcaption`, diagrams as in `content-rules.md`. Outside links get `target="_blank" rel="noopener"`.
2. Sections: two or three sentences on what the reader gets, "The short answer", the body, "Questions people ask", "Start with this today" with one small step and one link to a matching `/services/...` page. Two to four links to other articles.
3. Start a separate agent as checker. It gets the text, not your notes, and searches for every number, rule, price and name itself. Correct what it finds.
4. `scripts/check-links.sh article.html` opens the links from the live server. Replace dead ones. 403 and 429 usually mean that the site refuses programs.
5. `cd frontend && npm ci && npm run build && node scripts/weekly-article.mjs DRAFT_DIR PREVIEW.html`. Look at the preview at 390 and 1280 pixels.
6. The thumbnail is drawn from the first diagram (see `content-rules.md`), so its bold names must be short and make sense alone.
7. Read it once more as a critical customer. Is anything wrong, obvious, padded or a hidden advertisement? Then fix it or drop the topic.

## Ask the owner

Commit only the new plan file, push the branch and open a draft pull request. Send the preview file, and say in simple words: what it is about, why this topic, what could not be confirmed. End with one question: publish it or not?

- **Yes:** mark the pull request ready, merge it, wait for "Deploy to Production", run `weekly-post-check` and then `weekly-post-apply` in the workflow "Database Management". Open the `PUBLISHED` address and check the page, the thumbnail in the blog list, the diagrams, the phone view and the sitemap.
- **Changes:** make them, send a new preview, ask again.
- **No or no answer:** publish nothing. Do not ask again before the next weekly run; close an unanswered pull request when a new article is ready.

The server refuses an article that breaks the rules it can check: length, sections, sources, dead links, a repeated title, less than five days after the last one. `weekly-post-undo` takes the newest article offline.
