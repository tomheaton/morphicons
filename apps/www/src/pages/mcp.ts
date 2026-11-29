import type { APIRoute } from "astro";
import { handleMcpRequest } from "morphicons-mcp/http";

// The only route that runs on each request; every other page is built ahead of time.
export const prerender = false;

export const ALL: APIRoute = ({ request }) => handleMcpRequest(request);
