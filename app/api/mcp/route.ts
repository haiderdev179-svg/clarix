import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { withMcpAuth } from "better-auth/plugins";
import * as z from "zod";
import { auth } from "@/lib/auth";
import { searchDocuments } from "@/lib/documents";

export const maxDuration = 60;

// A new server for every request, tied to the user the access token belongs to
function buildServer(userId: string) {
  const server = new McpServer({ name: "clarix", version: "1.0.0" });

  server.registerTool(
    "search_documents",
    {
      title: "Search my Clarix PDFs",
      description: "Search the PDF files you uploaded to Clarix. Returns the closest passages with file name and page.",
      inputSchema: { query: z.string().min(2).describe("What to look for, in plain words") },
      annotations: { readOnlyHint: true },
    },
    async ({ query }) => {
      const results = await searchDocuments(userId, query);
      const text = results.length
        ? results.map((r) => `[${r.file}, page ${r.page}]\n${r.content}`).join("\n\n")
        : "No PDF has been uploaded to this Clarix account yet.";
      return { content: [{ type: "text" as const, text }] };
    },
  );

  return server;
}

const handler = withMcpAuth(auth, async (request, session) => {
  const server = buildServer(session.userId);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless: works on serverless hosting
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
});

export const POST = handler;

// this server keeps no open stream
export const GET = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
