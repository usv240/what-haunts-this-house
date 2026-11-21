# Evidence log

Append-only and hash-chained. Only scripts/evidence.ts writes this file, called by the spec task hook and the Vitest evidence reporter. Each hash is SHA-256 over the previous hash and the entry body. Check the chain with: npm run evidence:verify

## 1

- at: 2026-11-20T20:04:26.173Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.1 Let the fixture check accept `fixtures/README.md` success=true
- prev: 0000000000000000000000000000000000000000000000000000000000000000
- hash: a8b8bbaad6dcb315c8245a3d009931ad84529d6e027f1286aeb7636f15621fe9

## 2

- at: 2026-11-20T20:09:58.063Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.2 New York redaction, test first (no network) success=true
- prev: a8b8bbaad6dcb315c8245a3d009931ad84529d6e027f1286aeb7636f15621fe9
- hash: 75833133a19c8bece8073dd958ca4c90a971ba71e5a0b706cfbccdb8b985dd08

## 3

- at: 2026-11-20T20:27:21.844Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.3 Record the fixtures (network; ask first) success=true
- prev: 75833133a19c8bece8073dd958ca4c90a971ba71e5a0b706cfbccdb8b985dd08
- hash: af5fccea42d9e9b3ef399d19205899d78bd12e7dc868013a4802f80322088c53

## 4

- at: 2026-11-20T20:32:40.868Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.4 Coordinate allow list success=true
- prev: af5fccea42d9e9b3ef399d19205899d78bd12e7dc868013a4802f80322088c53
- hash: f7ec3d2018e2b1b93c81273124ab5dfa78668b36fc6a14a86ce55f931bf13952

## 5

- at: 2026-11-21T00:08:20.182Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.2 New York redaction, test first (no network) success=true
- prev: f7ec3d2018e2b1b93c81273124ab5dfa78668b36fc6a14a86ce55f931bf13952
- hash: 5af2b4ddd0f8cb1868039b2ee8abb24749669f58d8e75be255f21ebe4ffe76e0

## 6

- at: 2026-11-21T05:35:39.304Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=2.2 New York redaction, test first (no network) success=true
- prev: 5af2b4ddd0f8cb1868039b2ee8abb24749669f58d8e75be255f21ebe4ffe76e0
- hash: f5e506895fdbceea7bdfebaea2ef438f605d1cdbcc3b7a94a65ada2737e2a25f
