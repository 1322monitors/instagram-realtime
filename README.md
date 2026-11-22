# instagram-realtime

Get Instagram posts, Stories, Reels and carousels from public accounts in real time over a WebSocket (Node). Instagram has no public streaming API and Meta's Graph API is built for accounts you own, so this is an Instagram monitoring API alternative for watching other people's public accounts live. You do not need a Meta developer app or an Instagram login. It uses the 1322 Instagram feed, which typically operates around a 350ms median on tracked public accounts (published on https://1322.io/speed). Useful for brand monitoring, influencer and drop tracking, and Instagram Story tracking before Stories expire. Maintained by the 1322 team.

- Quick start (connection, frame, REST calls): https://1322.io/docs/instagram
- Platform page: https://1322.io/platforms/instagram
- Tracking Stories in real time (they expire within 24h): https://1322.io/blog/instagram-story-tracker

## setup

1. Instagram plans start at $300/month for 5 accounts (Lite), with the
   WebSocket included: https://1322.io/pricing. A one-day evaluation is
   available on request, reviewed by the team, no card: https://1322.io/trial
2. One API key covers REST and the WebSocket. Copy it from the API access page
   in your dashboard. The client connects to `wss://1322.io/IG?key={api_key}`.
3. Add the accounts you want to follow. The stream starts from the moment an
   account is tracked:

```bash
curl -X POST https://1322.io/v1/track \
  -H "X-API-Key: $API_KEY" -H "Content-Type: application/json" \
  -d '{"username": "examplebrand"}'
```

Run the client on your own server, not in browser code: your key is private.

## run

```bash
npm install
API_KEY=your_api_key node index.js
```

Output:

```
connected to instagram feed
[2026-10-15T14:03:21Z] post @examplebrand (1 media) [at Example Studio]: Drop 02 lands Friday #drop02 @examplestudio
```

There is no backfill, and events are not queued while you are disconnected, so
the client reconnects straight away with a capped backoff (1 s, doubling up to
30 s, reset after each successful connect). Node 18+.

## events

Every message is one JSON object for one post. There is no `type` field:
`post_type` is `post`, `reel`, `story` or `carousel`. A trimmed post, as shown
in the [quick start](https://1322.io/docs/instagram):

```json
{
  "platform": "instagram",
  "username": "examplebrand",
  "display_name": "Example Brand",
  "user_avatar": "https://example.com/avatar.jpg",
  "user_followers": 48210,
  "user_id": "1234567890",
  "key": "3456789012345678901",
  "timestamp": "2026-10-15T14:03:21Z",
  "seen_at": "2026-10-15T14:03:22Z",
  "text": "Drop 02 lands Friday #drop02 @examplestudio",
  "post_type": "post",
  "media_count": 1,
  "hashtags": [
    "drop02"
  ],
  "mentions": [
    "examplestudio"
  ],
  "media": [
    {
      "kind": "image",
      "kind_v2": "image",
      "media_role": "image",
      "media_index": 0,
      "url": "https://example.com/media/drop02.jpg",
      "width": 1080,
      "height": 1350,
      "created_at": "2026-10-15T14:03:21Z"
    }
  ],
  "location": {
    "name": "Example Studio"
  }
}
```

- `key` is the post ID; the client dedupes on it.
- `username` is the account and `text` the caption. `hashtags` and `mentions`
  are extracted for you (mentions include coauthors).
- Carousels arrive with all their media items. In `media`, use `media_role`
  (`image`, `video_cover` or `video`) to tell images, videos and video covers
  apart, and pair a video with its cover through `cover_media_index`.
- `is_collab`, `collab_with`, `is_pinned`, `is_paid_partnership` and
  `location` appear only when the post has that context.

Every field: https://1322.io/docs#ig-main

## other sources

1322 covers eight sources: X (Twitter), Truth Social, Instagram, YouTube,
TikTok, Binance Square, FOMO and News. Each source has its own WebSocket feed
and key, managed in one dashboard, and signed webhooks deliver every source in
one event schema: https://1322.io/docs/webhooks

## Related

- [1322-client](https://github.com/1322monitors/1322-client) - TypeScript/JavaScript client for the 1322 API
- [social-monitor-examples](https://github.com/1322monitors/social-monitor-examples) - small consumers for more sources, including a Python one for Instagram
- [Instagram story tracker guide](https://1322.io/blog/instagram-story-tracker)
