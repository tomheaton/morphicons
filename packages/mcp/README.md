# morphicons-mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server for searching morphicons and getting each icon's SVG and React usage code.

```bash
claude mcp add morphicons -- npx -y morphicons-mcp
```

## Tools

- `search_icons`: find icons by name or meaning, such as "settings" or "dark mode".
- `get_icon`: get an icon's SVG and usage code, with optional `fill` and `enclosure`.
- `search_docs`: search the docs site. The index is generated from `apps/www/content/docs` when the package builds, and a test fails if it's out of date.

## Hosting it

`morphicons-mcp/http` exports `handleMcpRequest(request)`, which answers one Streamable HTTP request with web-standard `Request` and `Response` objects.
It runs stateless, so it works on Cloudflare Workers and other serverless hosts.
The docs site serves it at `/mcp`.
