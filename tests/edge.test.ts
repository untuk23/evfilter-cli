import test from "node:test";
import assert from "node:assert/strict";

import { FilterError, chunkRange } from "../src/filter.ts";
import { run } from "../src/cli.ts";

test("rejects a negative span", () => {
  assert.throws(() => chunkRange({ fromBlock: 0, toBlock: 10 }, -5), FilterError);
});

test("reports a reversed range with exit code 2", () => {
  assert.equal(run(["200-100"]), 2);
});
