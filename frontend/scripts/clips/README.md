# Animated flows

Short clips for articles, made with [HyperFrames](https://github.com/heygen-com/hyperframes) (Apache 2.0): HTML and a GSAP timeline, rendered to video. The tool is not a dependency of the site; install it in a folder outside the repository.

```sh
npm i hyperframes@0.10.29 gsap@3.13.0
# next to make.py: folders wide/ and tall/ with gsap.min.js, sans.woff2 (Instrument Sans) and head.woff2 (Bricolage Grotesque)
python3 make.py
npx hyperframes render wide -o wide.mp4 --crf 26     # and the same for tall
ffmpeg -i wide.mp4 -c:v libvpx-vp9 -crf 38 -b:v 0 -an NAME-wide.webm
ffmpeg -i wide.mp4 -c copy -an -movflags +faststart NAME-wide.mp4
ffmpeg -ss 13.4 -i wide.mp4 -frames:v 1 -c:v libwebp -quality 80 NAME-wide.webp   # the picture before it plays
```

Keep the top right corner free for the pause button. Put the six files (wide and tall: mp4, webm, webp) into `public/clips`, add the name to `src/components/site/stage/clip.ts`, and mark the flat diagram in the article with `data-clip="NAME"`. Rules for when to use a clip: `docs/content-rules.md`.
