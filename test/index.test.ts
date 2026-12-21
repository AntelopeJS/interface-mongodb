import * as assert from "node:assert/strict";
import { test } from "node:test";
import { MongoClient } from "mongodb";
import { GetClient, internal } from "../dist/index.js";

const fakeClient = (name: string) =>
  new MongoClient(`mongodb://localhost/${name}`);

void test("GetClient stays pending until SetClient publishes a client", async () => {
  void internal.UnsetClient();
  const pending = GetClient();
  const state = await Promise.race([
    pending.then(() => "resolved"),
    Promise.resolve("pending"),
  ]);
  assert.equal(state, "pending");

  const client = fakeClient("first");
  internal.SetClient(client);
  assert.equal(await pending, client);
});

void test("GetClient returns the client currently held by internal.client", () => {
  const next = internal.UnsetClient();
  assert.equal(GetClient(), next);
  assert.equal(GetClient(), internal.client);
});

void test("UnsetClient discards the previous client for later callers", async () => {
  void internal.UnsetClient();
  const old = fakeClient("old");
  internal.SetClient(old);
  assert.equal(await GetClient(), old);

  void internal.UnsetClient();
  const replacement = fakeClient("new");
  internal.SetClient(replacement);
  assert.equal(await GetClient(), replacement);
});
