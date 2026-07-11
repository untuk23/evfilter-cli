import test from "node:test";
import assert from "node:assert/strict";

import {
  FilterError,
  buildFilters,
  chunkRange,
  parseBlockNumber,
  parseRange,
  parseTopic,
  parseTopics,
  toJsonl,
} from "../src/filter.ts";
import { parseArgs } from "../src/cli.ts";

test("parses decimal block numbers", () => {
  assert.equal(parseBlockNumber("18000000"), 18000000);
});

test("parses hex block numbers", () => {
  assert.equal(parseBlockNumber("0x112a880"), 18000000);
});

test("rejects empty block numbers", () => {
  assert.throws(() => parseBlockNumber(""), FilterError);
});

test("parses a closed range", () => {
  assert.deepEqual(parseRange("100-200"), { fromBlock: 100, toBlock: 200 });
});

test("rejects reversed ranges", () => {
  assert.throws(() => parseRange("200-100"), /after range end/);
});

test("rejects ranges without a dash", () => {
  assert.throws(() => parseRange("100"), /from>-<to/);
});

test("splits a window into equal chunks", () => {
  const chunks = chunkRange({ fromBlock: 0, toBlock: 9 }, 4);
  assert.deepEqual(chunks, [
    { fromBlock: 0, toBlock: 3 },
    { fromBlock: 4, toBlock: 7 },
    { fromBlock: 8, toBlock: 9 },
  ]);
});

test("keeps a single block range intact", () => {
  assert.deepEqual(chunkRange({ fromBlock: 5, toBlock: 5 }, 100), [
    { fromBlock: 5, toBlock: 5 },
  ]);
});

test("rejects a zero span", () => {
  assert.throws(() => chunkRange({ fromBlock: 0, toBlock: 1 }, 0), /positive integer/);
});

test("treats star and null as wildcards", () => {
  assert.equal(parseTopic("*"), null);
  assert.equal(parseTopic("null"), null);
});

test("keeps topic order for positions", () => {
  assert.deepEqual(parseTopics(["0xaa", "*", "0xbb"]), ["0xaa", null, "0xbb"]);
});

test("rejects topics without the hex prefix", () => {
  assert.throws(() => parseTopic("deadbeef"), /invalid topic/);
});

test("rejects oversized topics", () => {
  assert.throws(() => parseTopic(`0x${"a".repeat(66)}`), /32 bytes/);
});

test("builds hex filters with lowercased addresses", () => {
  const filters = buildFilters(
    { fromBlock: 255, toBlock: 255 },
    [],
    ["0xABCDEFabcdefABCDEFabcdefABCDEFabcdefABCD"],
    10,
  );
  assert.equal(filters.length, 1);
  assert.equal(filters[0].fromBlock, "0xff");
  assert.equal(filters[0].toBlock, "0xff");
  assert.deepEqual(filters[0].address, ["0xabcdefabcdefabcdefabcdefabcdefabcdefabcd"]);
  assert.equal(filters[0].topics, undefined);
});

test("omits empty address and topic lists", () => {
  const filters = buildFilters({ fromBlock: 1, toBlock: 2 }, [], [], 100);
  assert.equal(filters[0].address, undefined);
  assert.equal(filters[0].topics, undefined);
});

test("serializes filters as json lines", () => {
  const text = toJsonl(buildFilters({ fromBlock: 1, toBlock: 1 }, [null], [], 10));
  assert.equal(text, '{"fromBlock":"0x1","toBlock":"0x1","topics":[null]}\n');
});

test("returns an empty string for no filters", () => {
  assert.equal(toJsonl([]), "");
});

test("reads repeated topics and addresses", () => {
  const options = parseArgs([
    "18000000-18001000",
    "--topic",
    "0xdd",
    "--topic",
    "*",
    "--address",
    "0xabc",
    "--span",
    "250",
  ]);
  assert.equal(options.range, "18000000-18001000");
  assert.deepEqual(options.topics, ["0xdd", "*"]);
  assert.deepEqual(options.addresses, ["0xabc"]);
  assert.equal(options.span, 250);
  assert.equal(options.pretty, false);
});

test("rejects a missing flag value", () => {
  assert.throws(() => parseArgs(["100-200", "--topic"]), /missing value/);
});

test("rejects two positional ranges", () => {
  assert.throws(() => parseArgs(["100-200", "300-400"]), /unexpected argument/);
});
