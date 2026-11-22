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

## 7

- at: 2026-11-22T15:39:27.065Z
- via: reporter
- event: property test failed
- detail: P01.1: for any string or missing value, the normalizer returns exactly one of the five categories (packages/records/test/category.test.ts)
- prev: f5e506895fdbceea7bdfebaea2ef438f605d1cdbcc3b7a94a65ada2737e2a25f
- hash: a2fb05d538dc387d2e7a5979ab14db26203f1bff856252710454206e1b836d87

## 8

- at: 2026-11-22T15:39:27.073Z
- via: reporter
- event: property test failed
- detail: P01.2: any case change and any inserted spaces, digits or punctuation keep the table category (packages/records/test/category.test.ts)
- prev: a2fb05d538dc387d2e7a5979ab14db26203f1bff856252710454206e1b836d87
- hash: 9fa8602adc6163e0953ea52fff12be6b80638bd635529e8c266cbde7ca856ac8

## 9

- at: 2026-11-22T15:39:27.078Z
- via: reporter
- event: property test failed
- detail: P01.3: non-lead and no service come only from their three letter folds (packages/records/test/category.test.ts)
- prev: 9fa8602adc6163e0953ea52fff12be6b80638bd635529e8c266cbde7ca856ac8
- hash: eb53fc860ac3fef91f231af18bf65d2d525126507b4180de28143d7bf9670eb3

## 10

- at: 2026-11-22T15:39:27.083Z
- via: reporter
- event: property test failed
- detail: P01.4: normalizing a category's own label, in any case, returns that category (packages/records/test/category.test.ts)
- prev: eb53fc860ac3fef91f231af18bf65d2d525126507b4180de28143d7bf9670eb3
- hash: 26eb2136bad7f7d23413fa89b8d1df5c8038bdd3599ef93069413661bb0041c7

## 11

- at: 2026-11-22T15:39:36.678Z
- via: reporter
- event: property test failed
- detail: P01.1: for any string or missing value, the normalizer returns exactly one of the five categories (packages/records/test/category.test.ts)
- prev: 26eb2136bad7f7d23413fa89b8d1df5c8038bdd3599ef93069413661bb0041c7
- hash: 06a57b52706fff9d7b6fc0207e0febeb5e6c7e8663e4d62cb3c60dfc11eac941

## 12

- at: 2026-11-22T15:39:36.683Z
- via: reporter
- event: property test failed
- detail: P01.2: any case change and any inserted spaces, digits or punctuation keep the table category (packages/records/test/category.test.ts)
- prev: 06a57b52706fff9d7b6fc0207e0febeb5e6c7e8663e4d62cb3c60dfc11eac941
- hash: 7f3fa4d8e7a51f1f078c93b3309a41e4d1c84fca94473b384e57f90dbcad4176

## 13

- at: 2026-11-22T15:39:36.688Z
- via: reporter
- event: property test failed
- detail: P01.3: non-lead and no service come only from their three letter folds (packages/records/test/category.test.ts)
- prev: 7f3fa4d8e7a51f1f078c93b3309a41e4d1c84fca94473b384e57f90dbcad4176
- hash: fecf5037e2d41abe663e0dea8ecc59141b298b0a4214ae071e8eee1c8e7d6226

## 14

- at: 2026-11-22T15:39:36.697Z
- via: reporter
- event: property test failed
- detail: P01.4: normalizing a category's own label, in any case, returns that category (packages/records/test/category.test.ts)
- prev: fecf5037e2d41abe663e0dea8ecc59141b298b0a4214ae071e8eee1c8e7d6226
- hash: 0b0b8e821cfd3927c43fc500f46b0d0655b7aaeb2d7027a61760ec9a4e82f2fd

## 15

- at: 2026-11-22T15:40:55.010Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.1 Category normalizer success=true
- prev: 0b0b8e821cfd3927c43fc500f46b0d0655b7aaeb2d7027a61760ec9a4e82f2fd
- hash: aa1f036af7d7f642c19507297ece3c7fc35ef67925c97bd8c38cff40748d64a6

## 16

- at: 2026-11-22T15:43:40.836Z
- via: reporter
- event: property test failed
- detail: P01.5: an address-level match ignores case, spacing, periods, suffix and direction spelling and a ";" tail (packages/records/test/address-match.test.ts)
- prev: aa1f036af7d7f642c19507297ece3c7fc35ef67925c97bd8c38cff40748d64a6
- hash: 277241506cadd969fec40b270c2c3fb826d913665153e435eef25ee9146a5c86

## 17

- at: 2026-11-22T15:43:40.850Z
- via: reporter
- event: property test failed
- detail: P01.6: a row for another house number is never an address-level match, and a numbered row is never street-level (packages/records/test/address-match.test.ts)
- prev: 277241506cadd969fec40b270c2c3fb826d913665153e435eef25ee9146a5c86
- hash: e452f7017cd59a273c47ff94f1a34dfd77386fc491cb52de1981a47a12a8b5bf

## 18

- at: 2026-11-22T15:45:14.934Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.2 Address normalization and matching success=true
- prev: e452f7017cd59a273c47ff94f1a34dfd77386fc491cb52de1981a47a12a8b5bf
- hash: 154bd580d528752f1a4ad59eb6591b0f17e348c1912306273c52de2cda8a7e3c

## 19

- at: 2026-11-22T15:46:27.433Z
- via: reporter
- event: property test failed
- detail: P01.8: "0", blank and non-dates give "no date recorded", and a valid ISO date is kept as written (packages/records/test/dates.test.ts)
- prev: 154bd580d528752f1a4ad59eb6591b0f17e348c1912306273c52de2cda8a7e3c
- hash: 72d5332d9298a01459473a1694659f0dfd16ac5557158c0cebce7822aa39bf12

## 20

- at: 2026-11-22T15:48:10.627Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.3 Installation dates success=true
- prev: 72d5332d9298a01459473a1694659f0dfd16ac5557158c0cebce7822aa39bf12
- hash: ae45b060b819412e8610ac609f92957650921d7e66edce9da142cb66a86f7fe8

## 21

- at: 2026-11-22T15:49:08.575Z
- via: reporter
- event: property test failed
- detail: P01.9: for any address text, the quoted literal holds the text only inside its quotes and reads back to the original (packages/records/test/soql.test.ts)
- prev: ae45b060b819412e8610ac609f92957650921d7e66edce9da142cb66a86f7fe8
- hash: 49d0cec07965143c81ccf75d81428d2b64f770d00481caa5caaf6854024f834e

## 22

- at: 2026-11-22T15:50:17.821Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.4 SoQL literals success=true
- prev: 49d0cec07965143c81ccf75d81428d2b64f770d00481caa5caaf6854024f834e
- hash: d6dda5ea43271fb3e829ba152b7d3b2005c052fd1ec304457da2b77e6183d296

## 23

- at: 2026-11-22T15:52:03.383Z
- via: reporter
- event: property test failed
- detail: P01.26: H1 for any county name, the scope word follows the last word of the name as 01:2.8 says (packages/records/test/scope-word.test.ts)
- prev: d6dda5ea43271fb3e829ba152b7d3b2005c052fd1ec304457da2b77e6183d296
- hash: 6410f59752c15cbb0bf28486516476f8a3425e5bb9937d5f2175c534c60fb384

## 24

- at: 2026-11-22T15:53:52.375Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.5 Scope word success=true
- prev: 6410f59752c15cbb0bf28486516476f8a3425e5bb9937d5f2175c534c60fb384
- hash: 2f62f055b9890b1cae488c1afe4b98d0f6b32dabfe7799ea611552f853663ee7

## 25

- at: 2026-11-22T17:44:12.268Z
- via: reporter
- event: property test failed
- detail: P01.8: an installation date shows as written, as YYYY-MM-DD from M/D/YYYY, as a year, or as "no date recorded", only with a year from 1800 to the current year, never "0" (packages/records/test/dates.test.ts)
- prev: 2f62f055b9890b1cae488c1afe4b98d0f6b32dabfe7799ea611552f853663ee7
- hash: 1a8a79815202b2837e01b9d25cdac3d20f61f16240e5ffbdff195bd6afb0eed5

## 26

- at: 2026-11-22T17:45:57.810Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=3.3 Installation dates success=true
- prev: 1a8a79815202b2837e01b9d25cdac3d20f61f16240e5ffbdff195bd6afb0eed5
- hash: c6e6b8a0efe7946cec21789d46c1d4822e6c8841f20a0a0fc4fddd4b7c5875a9

## 27

- at: 2026-11-22T18:04:10.430Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=4.1 Banned words, building phrases and value cleaning success=true
- prev: c6e6b8a0efe7946cec21789d46c1d4822e6c8841f20a0a0fc4fddd4b7c5875a9
- hash: fd7653c0c733e9636ade2d6d95d3c9c3123357325be0b4b98a618d74bdd871a7

## 28

- at: 2026-11-22T18:11:10.391Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=4.2 Numbers and dates success=true
- prev: fd7653c0c733e9636ade2d6d95d3c9c3123357325be0b4b98a618d74bdd871a7
- hash: ff33b3bd7e16eafb25d7dfbb7a6e8be7479ae5792677d9910f931f3d74d98c3d

## 29

- at: 2026-11-22T18:16:09.148Z
- via: hook
- event: spec task completed
- detail: spec=c:\Hackathons\Kiroween 2026\projects\what-haunts-this-house\.kiro\specs\01-address-to-records\tasks.md task=4.3 The line gate success=true
- prev: ff33b3bd7e16eafb25d7dfbb7a6e8be7479ae5792677d9910f931f3d74d98c3d
- hash: bd6b54c3c89fe7663e241046c88e3adff543e41bc5996ba994e95351d95fecdf
