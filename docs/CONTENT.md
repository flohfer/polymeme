# Content policy: memes and ownership

The code in this repository is MIT licensed. The **memes are not**: they are screenshots, edits and clips made by community members
or taken from public chats, and the copyright (and any trademark in the pictured material) stays with the original authors.
They are included here only because the site is built from this repository. Do not assume you may reuse them elsewhere.

## Rules for memes

- Only submit things you made or that are clearly fair to share in a community context. No explicit nudity, gore, hate or harassment.
- No private information: no phone numbers, addresses, e-mails, tokens, or private messages. Crop or blur other people's names and
  avatars if they did not agree to be shown.
- Files must be png, jpg, jpeg, webp or gif, at most 8 MB for submissions.
- Folder name = category label. Names are kept as submitted (special characters are cleaned for submissions).

## Takedown

If you are in a meme, own it, or just do not want it shown, open an issue on https://codeberg.org/jstreitb/polymeme with the file path
(for example `Wyvest/kys1.png`) or contact the maintainer. Valid requests are removed promptly; deleting the file and rebuilding takes the
meme off the site. Git history may still contain the file; on request the history can be rewritten.

## Choosing to keep memes out of a fork

Forks that do not want the memes can delete everything under `public/memes/` except `.gitkeep`. The site builds and runs with an empty gallery.
