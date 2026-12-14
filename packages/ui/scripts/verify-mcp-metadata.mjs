import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../dist/mcp/server.js";

const packageJson = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
const client = new Client({ name: "arkaes-metadata-verifier", version: "1.0.0" });
const server = createServer();

try {
  await server.connect(serverTransport);
  await client.connect(clientTransport);

  assert.equal(
    client.getServerVersion()?.version,
    packageJson.version,
    "the built MCP server should report the @arkaes/ui package version",
  );

  const result = await client.callTool({
    name: "get_component_api",
    arguments: {
      names: ["ark-button", "ark-media-card", "ark-cursor"],
      includeUsage: false,
    },
  });
  const text = result.content.find((item) => item.type === "text")?.text;
  assert.ok(text, "get_component_api should return a JSON text payload");
  const payload = JSON.parse(text);
  const components = new Map(
    (payload.components ?? []).map((component) => [component.tagName, component]),
  );
  const button = components.get("ark-button");
  assert.equal(button?.tagName, "ark-button");

  const tone = button.props.find((prop) => prop.name === "tone");
  assert.ok(tone, "ark-button tone should be present in the built metadata");
  assert.equal(tone.attribute, "tone", "the API should retain the HTML attribute name");
  assert.deepEqual(tone.options, ["neutral", "danger"]);
  assert.equal(tone.default, "neutral");

  const loadingPromise = button.props.find((prop) => prop.name === "loadingPromise");
  assert.ok(loadingPromise, "attribute:false loadingPromise should be a public JS input");
  assert.equal(loadingPromise.attribute, null, "property-only inputs have no HTML attribute");
  assert.equal(loadingPromise.required, false);

  for (const [tagName, internalProperties] of [
    ["ark-media-card", ["_hasMedia"]],
    ["ark-cursor", ["_flipX", "_flipY"]],
  ]) {
    const component = components.get(tagName);
    assert.ok(component, `${tagName} should exist in the built metadata`);
    for (const internal of internalProperties) {
      assert.equal(
        component.props.some((prop) => prop.name === internal),
        false,
        `${tagName}.${internal} is internal Lit state and must not be exposed`,
      );
    }
  }

  console.log("Built MCP component metadata and package version verified.");
} finally {
  await Promise.all([client.close(), server.close()]);
}
