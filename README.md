# Grandma Knits the News

An AI grandma who lives on a Fly.io Sprite. Every morning she wakes up on her own, reads the news, picks the silliest story, and knits the ugliest sweater she can about it. You can also tell her one thing about your day and she will knit one for you.

- See her: https://grandma.northbeam-studio.workers.dev (her shop window, always open)
- Her own computer: https://grandma-camkb.sprites.app (wakes up when you knock)
- Get the code: `git clone https://github.com/cent50rino/grandma-knits-the-news.git`

Made for Fly.io Hack-mas 2026 by Northbeam. An AI coding agent built it.

## What she does each morning

1. A **Sprites automation** wakes the Sprite at 7:00 and runs `agent/morning.mjs`.
2. She reads six newspapers' RSS feeds. A plain word filter removes sad and cruel stories before the AI sees them.
3. She checks her diary, kept on the Sprite's disk, so she does not knit the same story twice.
4. She picks one story and says why.
5. She thinks of ten jokes for the front and keeps the best.
6. She designs the sweater: yarn, patterns, two sleeves that do not match, things to glue on.
7. The **Ugly-O-Meter** (`agent/ugly.mjs`, simple arithmetic, no AI) scores it out of 100. Under 85, she pulls it apart and starts again, up to three times.
8. She saves it, hangs a copy in the shop window, and the Sprite goes back to sleep.

## The Sprites connector

Grandma's thinking goes through a Custom API connector called `grandma-brain`:

    http://sprite.internal/v1/gateway/custom_api/<connection id>/v1/chat

The connector holds the key, lets in only Sprites whose name starts with `grandma`, and allows only `/v1/chat`, `/v1/window` and `/health`. There is no key anywhere on the Sprite, so nobody can talk her into giving it away. Behind it, `brain/` is a small Cloudflare Worker that runs gpt-oss-120b on Workers AI and stores the shop window copy.

## Files

| Path | What it is |
| - | - |
| `agent/grandma.mjs` | The agent: memory, thinking, picking, designing, trying again |
| `agent/news.mjs` | Newspapers and the kindness filter |
| `agent/ugly.mjs` | The Ugly-O-Meter |
| `agent/morning.mjs` | The daily job |
| `agent/server.mjs` | Web page and "knit me one" requests |
| `web/sweater.js` | The knitting: every pixel is drawn as one V-shaped stitch |
| `brain/` | The Worker behind the connector |
| `window/` | The Worker for the shop window |

No packages to install. It needs Node 22 or newer.

## Run your own

    fly sprites create grandma --skip-console
    # copy agent/ and web/ to /home/sprite/grandma on the Sprite
    # deploy brain/ with a secret called BRAIN_KEY, then add it as a Custom API connector named grandma-brain
    fly sprites services register -s grandma http --port 8080 --cwd /home/sprite/grandma -- node agent/server.mjs
    fly sprites automations create grandma morning --cron '0 7 * * *' --timezone America/Toronto --exec --after sleep_if_woken --timeout 10m -- node /home/sprite/grandma/agent/morning.mjs
    fly sprites config update grandma --url-auth public

## Credits

Pictures: [Twemoji](https://github.com/jdecked/twemoji), CC-BY 4.0. Fonts: Mountains of Christmas (Apache 2.0) and Comic Neue (OFL). Headlines belong to the newspapers they link to. Code: MIT.
