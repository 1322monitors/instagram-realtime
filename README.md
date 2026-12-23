# instagram-realtime

Real-time Instagram monitoring over WebSocket (Node): posts, Stories, Reels and carousels from any public Instagram account arrive at a ~350ms median from the moment a post goes public on Instagram. Instagram's own post time can be earlier than the moment a Reel or carousel actually goes public, so 1322 clocks Instagram from public availability. Plans start at $300/month for 5 accounts with the WebSocket included, and there is no Meta developer app, no App Review and no Instagram login to set up.

Meta's Instagram Graph API covers only accounts that authorize your app, plus limited on-request lookups of other Business and Creator accounts, hashtag search and webhooks for posts that @mention your account. It returns no other account's Stories, and Meta App Review applies once your app serves accounts you don't manage. 1322 watches any public account, Stories included: brand monitoring, influencer campaigns, launch tracking, and catching Stories before they expire. Speed figures: https://1322.io/speed. Maintained by the 1322 team.

- Quick start (connection, frame, REST calls): https://1322.io/docs/instagram
- Platform page: https://1322.io/platforms/instagram
- Tracking Stories in real time (they expire within 24h): https://1322.io/blog/instagram-story-tracker

## setup

1. Instagram plans start at $300/month for 5 accounts (Lite), with the
   WebSocket included: https://1322.io/pricing. A one-day evaluation is
   available on request, reviewed by the team, no card: https://1322.io/trial
2. Get your WebSocket URL and WS key. The WebSocket uses its own key, `ws_key`;
   the API key is for REST and is refused there. `GET /v1/dashboard` returns
   both as `ws_url` and `ws_key`, and the API key for the call is on the API
   access page in your dashboard:

```bash
curl https://1322.io/v1/dashboard -H "X-API-Key: $IG_API_KEY"
```

   The client connects to `{ws_url}?key={ws_key}`. Copy URL on the Workspace
   page of your dashboard gives that complete URL.
3. Add the accounts you want to follow. The stream starts from the moment an
   account is tracked:

```bash
curl -X POST https://1322.io/v1/track \
  -H "X-API-Key: $IG_API_KEY" -H "Content-Type: application/json" \
  -d '{"username": "examplebrand"}'
```

Run the client on your own server, not in browser code: your keys are private.

## run

```bash
npm install
IG_WS_URL=your_ws_url IG_WS_KEY=your_ws_key node index.js
```

Or put the complete Copy URL value in `IG_WS_URL` and leave out `IG_WS_KEY`:

```bash
IG_WS_URL='your_ws_url?key=your_ws_key' node index.js
```

Output:

```
connected to instagram feed
[2026-10-15T14:03:21Z] post @examplebrand (1 media) [at Example Studio]: Drop 02 lands Friday #drop02 @examplestudio
```

There is no backfill, and events are not queued while you are disconnected, so
the client reconnects straight away with a capped backoff (1 s, doubling up to
30 s, reset after each successful connect). Node 18+.

`npm test` checks the final WebSocket URL and the frame handling offline.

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
and key, managed in one dashboard. Signed webhooks carry every source in one
event schema; Telegram and signed webhooks depend on account configuration and
enabled features: https://1322.io/docs/webhooks

## Related

- [1322-client](https://github.com/1322monitors/1322-client) - TypeScript/JavaScript client for the 1322 API
- [social-monitor-examples](https://github.com/1322monitors/social-monitor-examples) - small consumers for more sources, including a Python one for Instagram
- [Instagram story tracker guide](https://1322.io/blog/instagram-story-tracker)
