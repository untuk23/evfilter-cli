const HEX_RE = /^0x[0-9a-fA-F]*$/;
const DECIMAL_RE = /^\d+$/;
const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
const MAX_TOPIC_LENGTH = 66;

export type TopicPosition = string | null;

export interface BlockRange {
  fromBlock: number;
  toBlock: number;
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  address?: string[];
  topics?: TopicPosition[];
}

export class FilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FilterError";
  }
}

export function parseBlockNumber(raw: string): number {
  const value = raw.trim();
  if (DECIMAL_RE.test(value)) {
    return Number.parseInt(value, 10);
  }
  if (value.length > 2 && HEX_RE.test(value)) {
    return Number.parseInt(value.slice(2), 16);
  }
  throw new FilterError(`invalid block number: ${raw}`);
}

export function parseRange(raw: string): BlockRange {
  const parts = raw.split("-");
  if (parts.length !== 2) {
    throw new FilterError("range must look like <from>-<to>");
  }
  const fromBlock = parseBlockNumber(parts[0]);
  const toBlock = parseBlockNumber(parts[1]);
  if (fromBlock > toBlock) {
    throw new FilterError("range start is after range end");
  }
  return { fromBlock, toBlock };
}

export function parseTopic(raw: string): TopicPosition {
  const value = raw.trim();
  if (value === "*" || value === "null") {
    return null;
  }
  if (!HEX_RE.test(value)) {
    throw new FilterError(`invalid topic: ${raw}`);
  }
  if (value.length > MAX_TOPIC_LENGTH) {
    throw new FilterError("topic is longer than 32 bytes");
  }
  return value.toLowerCase();
}

export function parseTopics(raw: string[]): TopicPosition[] {
  return raw.map(parseTopic);
}

export function parseAddress(raw: string): string {
  const value = raw.trim();
  if (!ADDRESS_RE.test(value)) {
    throw new FilterError(`invalid address: ${raw}`);
  }
  return value.toLowerCase();
}

export function chunkRange(range: BlockRange, maxSpan: number): BlockRange[] {
  if (!Number.isInteger(maxSpan) || maxSpan < 1) {
    throw new FilterError("span must be a positive integer");
  }
  const chunks: BlockRange[] = [];
  let cursor = range.fromBlock;
  while (cursor <= range.toBlock) {
    const end = Math.min(cursor + maxSpan - 1, range.toBlock);
    chunks.push({ fromBlock: cursor, toBlock: end });
    cursor = end + 1;
  }
  return chunks;
}

export function buildFilters(
  range: BlockRange,
  topics: TopicPosition[],
  addresses: string[],
  maxSpan: number,
): LogFilter[] {
  const normalized = addresses.map((item) => item.toLowerCase());
  return chunkRange(range, maxSpan).map((chunk) => {
    const filter: LogFilter = {
      fromBlock: `0x${chunk.fromBlock.toString(16)}`,
      toBlock: `0x${chunk.toBlock.toString(16)}`,
    };
    if (normalized.length > 0) {
      filter.address = normalized;
    }
    if (topics.length > 0) {
      filter.topics = topics;
    }
    return filter;
  });
}

export function toJsonl(filters: LogFilter[]): string {
  if (filters.length === 0) {
    return "";
  }
  return `${filters.map((filter) => JSON.stringify(filter)).join("\n")}\n`;
}
