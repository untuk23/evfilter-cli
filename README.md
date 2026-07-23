# evfilter-cli

Turns a block window plus an ordered topic list into ready-to-send `eth_getLogs` filters.
Long windows are split into spans so no single request exceeds the node limit, and each
filter is printed as one JSON object per line.

## Quick start

```sh
git clone https://github.com/untuk23/evfilter-cli
cd evfilter-cli
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd --span 400
```

No install step: the CLI only uses Node 22 built-ins.

## Flags

| Flag | Value | Default | Notes |
| --- | --- | --- | --- |
| `--topic` | hex topic or `*` | none | Repeatable; order sets the topic position |
| `--address` | 20-byte hex address | none | Repeatable; compared case-insensitively |
| `--span` | positive integer | `1000` | Maximum blocks per emitted filter |
| `--pretty` | none | off | Print a JSON array instead of JSON Lines |
| `--help` | none | off | Print usage and exit 0 |

The positional argument is `<from>-<to>`; both sides accept decimal or `0x` hex.

## Sample output

```sh
node --experimental-strip-types src/cli.ts 18000000-18000500 --topic '*' --topic 0xdd --span 250
```

```json
{"fromBlock":"0x112a880","toBlock":"0x112a979","topics":[null,"0xdd"]}
{"fromBlock":"0x112a97a","toBlock":"0x112aa73","topics":[null,"0xdd"]}
{"fromBlock":"0x112aa74","toBlock":"0x112aa74","topics":[null,"0xdd"]}
```

## Exit codes

- `0` filters written to stdout
- `2` bad input, unknown flag, or invalid span

Errors go to stderr as `evfilter: <reason>` and stdout stays empty.

## Tests

```sh
node --experimental-strip-types --test tests/
```

Tests cover range parsing, span chunking, topic wildcards, address casing, and the CLI reader.
