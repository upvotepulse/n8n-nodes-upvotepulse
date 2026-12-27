# n8n-nodes-upvotepulse

Official n8n community node (`usableAsTool: true`) and importable workflow templates for [UpvotePulse](https://upvotepulse.com/) — read-only Reddit public posts, nested comments, keyword search, author snapshots, account quota, and saved monitor events.

## Credentials

Create an **UpvotePulse API** credential with your `UPVOTEPULSE_API_KEY` (`up_...` prefix) from <https://upvotepulse.com/console/keys>.

## Included Workflows

- [`workflows/reddit-rss-replacement-to-slack.json`](./workflows/reddit-rss-replacement-to-slack.json) — Poll `/v1/reddit/subreddit/posts` on a schedule and forward matches to Slack.
- [`workflows/reddit-keyword-research-digest.json`](./workflows/reddit-keyword-research-digest.json) — Periodic keyword search digest across public Reddit.

## Resources & Operations

- **Subreddit**: List Posts (`GET /v1/reddit/subreddit/posts`)
- **Search**: Search Posts (`GET /v1/reddit/search`)
- **Post**: Get Post (`GET /v1/reddit/post`), Get Comments (`GET /v1/reddit/post/comments`)
- **User**: Get Overview (`GET /v1/reddit/user/overview`), List Posts/Comments (`GET /v1/reddit/user/posts`)
- **Monitor**: List Events (`GET /v1/reddit/monitors/events`)
- **Account**: Get Balance & Quota (`GET /v1/account`)

## Links

- Docs: <https://upvotepulse.com/docs/>
- Hosted MCP: <https://upvotepulse.com/mcp/>
- OpenAPI 3.1: <https://upvotepulse.com/openapi.json>

UpvotePulse is an independent read-only data service unaffiliated with Reddit, Inc.

## License

MIT
