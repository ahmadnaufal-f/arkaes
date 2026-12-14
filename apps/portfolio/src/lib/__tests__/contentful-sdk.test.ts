import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "contentful";

test("Contentful can fetch blog entries with the installed dependencies", async () => {
  const client = createClient({
    space: "test-space",
    accessToken: "test-token",
    adapter: async (config) => ({
      config,
      data: { sys: { type: "Array" }, total: 0, skip: 0, limit: 1000, items: [] },
      headers: {},
      status: 200,
      statusText: "OK",
    }),
  }).withoutUnresolvableLinks;

  const posts = await client.getEntries({
    content_type: "blogPost",
    limit: 1000,
  });

  assert.deepEqual(posts.items, []);
});
