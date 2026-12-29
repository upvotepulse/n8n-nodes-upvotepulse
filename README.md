# n8n-nodes-upvotepulse

Official n8n community node (`usableAsTool: true`) and importable workflow templates for [UpvotePulse](https://upvotepulse.com/) — read-only Reddit public posts, nested comments, keyword search, author snapshots, account quota, and managed monitors.

## Install

In n8n, open **Settings > Community Nodes > Install** and enter:

```text
n8n-nodes-upvotepulse
```

Or install via npm in a custom n8n image:

```bash
npm install n8n-nodes-upvotepulse
```

## Credentials

Create an **UpvotePulse API** credential with your `UPVOTEPULSE_API_KEY` (`up_...` prefix) from <https://upvotepulse.com/console/keys>.

## Included Workflows

- [`workflows/reddit-rss-replacement-to-slack.json`](./workflows/reddit-rss-replacement-to-slack.json) — Poll `/v1/reddit/subreddit/posts` on a schedule, split `data[]` items, and forward matches to Slack.
- [`workflows/reddit-keyword-research-digest.json`](./workflows/reddit-keyword-research-digest.json) — Periodic keyword search digest across public Reddit.

## Resources & Operations

- **Subreddit**: List Posts (`GET /v1/reddit/subreddit/posts` with `sort`, `time`, `limit`, `after`)
- **Search**: Search Posts (`GET /v1/reddit/search` with `q`, `subreddit`, `sort`, `time`, `limit` 1–25, `after`)
- **Post**: Get Post (`GET /v1/reddit/post` by `id` or `url`), Get Comments (`GET /v1/reddit/post/comments` with `sort` default `top`, `depth`, `limit`)
- **User**: Get Overview (`GET /v1/reddit/user/overview`), List Posts (`GET /v1/reddit/user/posts` with `type`, `sort`, `limit`, `after`)
- **Monitor**:
  - List Monitors (`GET /v1/reddit/monitors`)
  - Create Monitor (`POST /v1/reddit/monitors`, supports `cadence_seconds`: `120 | 300 | 900 | 1800`)
  - Update Monitor (`PATCH /v1/reddit/monitors/{id}`)
  - Delete Monitor (`DELETE /v1/reddit/monitors/{id}`)
  - Preview Monitor (`POST /v1/reddit/monitors/preview`)
  - List Events (`GET /v1/reddit/monitors/events` with `monitor_id`, `since`, `cursor`, `limit`, `format`: `json | jsonl | csv`)
  - List Deliveries (`GET /v1/reddit/monitors/deliveries` with `rule_id`, `status`, `cursor`, `limit`)
  - Replay Delivery (`POST /v1/reddit/monitors/deliveries/{id}/replay`)
- **Account**: Get Account (`GET /v1/account`)

## Links

- Docs: <https://upvotepulse.com/docs/>
- Hosted MCP: <https://upvotepulse.com/mcp/>
- OpenAPI 3.1: <https://upvotepulse.com/openapi.json>

UpvotePulse is an independent read-only data service unaffiliated with Reddit, Inc.

## License

MIT
