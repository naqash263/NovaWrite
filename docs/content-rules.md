# Content rules

For everything written for this site: blog articles, community cases, scheduled content. They come from the articles rewritten in December 2026, where checkers found real mistakes. The daily case has more rules in `daily-case.md`.

## Honest

- Never invent a client, a company, a person, a test or a result. "Imagine a shop that..." with a result is an invented story too.
- Every number, rule, result and named example has a source, linked in the same sentence. Say so when a seller reports about its own product.
- Example calculations are allowed. Write "invented numbers" or "assumed numbers" next to them, and check the sums.
- Say what is not known. "We found no independent study" is a good sentence.
- Our own work: only facts from `frontend/src/data/caseStudies.ts`.
- Not legal, medical or financial advice. Name the official source and send readers to a specialist.

## Mistakes to look for

These really happened:

- A study on rabbits read as if it were on people. Say who or what was tested, and how many.
- A result tied to the wrong cause, because the source reported two changes.
- One side of a story. What did the company answer? What did the control group do?
- An old figure although the same source has a newer one.
- A rule without the newer rule beside it. Laws, prices and product names change: search for "2026" and "amendment", and write "in December 2026".
- A tool that was closed or renamed this month. Check the vendor's list of retired features.
- A sentence that says more than its source. "Accuracy rose 10%" is not "10 percentage points".
- A guessed address. A link that looks right can still be dead.
- A safe-sounding rule without its condition. "The same key prevents doubles" is true only if the other system supports it.
- A test that proves the wrong thing: restoring a fresh backup instead of last night's.
- A short answer or a diagram that leaves out a case from the text, or a conclusion that the example's own numbers do not support.
- A number for "all companies asked" that counts only the users of the product. One survey shown as two sources.
- The highest amount of a whole table of fines or fees, shown as the amount for one case.
- A price without its terms: how long you must pay, what happens after that, VAT, what is billed separately.
- "Test it with your real cases" without the step to remove names, phone numbers and account numbers first.
- "We found no rule", although the linked source has one. Search twice.
- Law: the owner wants the safe option. General information, reports worded as reports, the careful choice as advice, and the official text or a specialist as the next step.

## Process

1. Read the existing page and look for close pages on the site. Keep the address; if it must change, add a redirect in `backend/resources/post-redirects.json`.
2. Write. Then someone else checks every number, rule and link without seeing the writer's notes.
3. The live server opens every source link (`update-posts-check`; the case publisher does it itself). 404 means dead: find another source, or remove the number. 403 and 429 usually mean that the site refuses programs.
4. Look at the page on a phone (390 px) and on a computer.
5. Blog articles are shown to the owner before they go live (`weekly-blog.md`). The daily case publishes by itself.

## Language and form

- Simple English: short sentences, common words, no idioms, no hype, no exclamation marks.
- Title up to 60 characters, description 120 to 155 characters, no year in an address.
- A blog article starts with what the reader gets, then "The short answer" (shown as a box), and ends with "Start with this today": one small step.
- Two to four links to other articles, on words that say what the reader will find there ("data quality", not "here"). At most one in a paragraph.
- 700 to 1,000 words, one table, two or three questions people ask.

## Pictures that explain

Use a diagram when it is faster to understand than the text: a choice, an order of steps, a way through systems, or a few numbers to compare. Two or three in an article, one or two in a case. None is better than one that only decorates.

A diagram uses only facts and numbers that are in the text. It is made of a plain list, so it works on phones, for screen readers and in search:

```html
<figure class="guide not-prose"><figcaption>What the diagram shows</figcaption>LIST</figure>
```

| Need | LIST | Item |
| --- | --- | --- |
| A choice | `<ol class="ladder" role="list">` | `<li><b>Question?</b> <em><b>Yes:</b> do this. <b>No:</b> go on.</em></li>`, the last item is the answer that remains |
| A way or a sequence | `<ol class="flow" role="list">` | `<li><b>1. Name</b> few words</li>`, 3 to 5 items |
| Work to do | `<ol class="steps" role="list">` | `<li><b>Step</b> what to do</li>`, the numbers come by themselves |
| Few and many | `<ol class="pyramid" role="list">` | `<li><b>Name</b> few words</li>`, three items, the smallest first |
| Numbers to compare | `<ul class="bars" role="list">` | `<li style="--v:63">Label <b>63%</b></li>`, `--v` is the length from 0 to 100; `class="key"` marks the important bar |

### Real pictures first

A real screen of a real run says more than a drawn box. If the article explains a program or a page that we can run, run it and photograph it.

- Only real runs, with invented customers (`Demo Customer A`, `example.com`). Write the version and the date next to it. No secrets, no real names, no edited results. If the test shows a problem, tell it: it is the best part.
- Say in the caption what the reader sees. For our own products: "filled with demo data".
- Two versions in `frontend/public/images/guides`: `NAME.webp` (up to 1500 pixels wide, cut to the important part) and `NAME-phone.webp` (up to 900, parts below each other, so that the text stays readable at 390 pixels), under 150 KB each:

```html
<figure><picture><source media="(max-width: 640px)" srcset="/images/guides/NAME-phone.webp" width="900" height="698"><img src="/images/guides/NAME.webp" alt="What the picture shows" width="1500" height="273" loading="lazy"></picture><figcaption>What the reader sees</figcaption></figure>
```

- Merge the pictures first, then apply the text. The daily case uses no screenshots, because nobody looks at them before they go live.

### Every article and every case has its own thumbnail

The server draws it by itself from the page (`backend/app/Support/Thumbnail.php`): the title, icons for the topic, and the first of these that it finds: `bars`, another diagram, code with three lines or more, the first column of a table, labels, headings. So nobody uploads a picture, and nobody uses a general one.

- Give the best diagram short bold names (one to three words): they are what people read on the thumbnail.
- After publishing, look at the picture in the list and on the page. Cut or empty words mean that a name in the diagram, a label or a heading is too long or missing: correct the text, and the picture follows.
- No uploaded pictures with words on them. The old ones had the name of the owner spelled wrong.

### Diagrams, 3D and clips

- Bars start at zero, and all bars of one diagram use the same scale. Put the source of the numbers next to the diagram.
- 3D only where movement explains the idea and the reader can change something. The two existing scenes are in `frontend/src/components/site/stage/scene-guide.ts`; the flat diagram stays as the fallback. Never in a daily case.
- An animated clip only for something that really travels: data, orders, messages. 10 to 20 seconds, no sound, one short sentence per step, a wide and a tall version, under 300 KB each. The flat diagram says the same and stays in the text. How to make one: `frontend/scripts/clips/README.md`. Never in a daily case.
