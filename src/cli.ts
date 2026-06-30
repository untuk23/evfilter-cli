import { pathToFileURL } from "node:url";

import {
  FilterError,
  buildFilters,
  parseAddress,
  parseRange,
  parseTopics,
  toJsonl,
} from "./filter.ts";

const USAGE = `evfilter <from>-<to> [options]

Options:
  --topic <value>     Topic filter at the next position; "*" keeps a wildcard
  --address <addr>    Restrict to a contract address (repeatable)
  --span <n>          Maximum blocks per emitted filter (default 1000)
  --pretty            Print a JSON array instead of JSON Lines
  --help              Print this message
`;

export interface CliOptions {
  range: string;
  topics: string[];
  addresses: string[];
  span: number;
  pretty: boolean;
  help: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    range: "",
    topics: [],
    addresses: [],
    span: 1000,
    pretty: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      options.help = true;
      continue;
    }
    if (token === "--pretty") {
      options.pretty = true;
      continue;
    }
    if (token === "--topic" || token === "--address" || token === "--span") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new FilterError(`missing value for ${token}`);
      }
      index += 1;
      if (token === "--topic") {
        options.topics.push(value);
      } else if (token === "--address") {
        options.addresses.push(value);
      } else {
        options.span = Number.parseInt(value, 10);
      }
      continue;
    }
    if (token.startsWith("--")) {
      throw new FilterError(`unknown flag: ${token}`);
    }
    if (options.range !== "") {
      throw new FilterError(`unexpected argument: ${token}`);
    }
    options.range = token;
  }

  return options;
}

export function run(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      process.stdout.write(USAGE);
      return 0;
    }
    if (options.range === "") {
      throw new FilterError("missing block range");
    }
    const range = parseRange(options.range);
    const topics = parseTopics(options.topics);
    const addresses = options.addresses.map(parseAddress);
    const filters = buildFilters(range, topics, addresses, options.span);
    if (options.pretty) {
      process.stdout.write(`${JSON.stringify(filters, null, 2)}\n`);
    } else {
      process.stdout.write(toJsonl(filters));
    }
    return 0;
  } catch (error) {
    if (error instanceof FilterError) {
      process.stderr.write(`evfilter: ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2));
}
