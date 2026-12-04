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

## 30

- at: 2026-11-22T19:21:51.983Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2010 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: bd6b54c3c89fe7663e241046c88e3adff543e41bc5996ba994e95351d95fecdf
- hash: 43c5cb28d3a261902af71720ddc5cb19d23f5ce995182992ea2e594d057c5f3c

## 31

- at: 2026-11-22T19:21:51.988Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns non-breaking hyphen U+2011 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 43c5cb28d3a261902af71720ddc5cb19d23f5ce995182992ea2e594d057c5f3c
- hash: d1e24f3e855af4df8c4a6a8d09d12bf423d4908cfea2bd725c46f64e1897f2ff

## 32

- at: 2026-11-22T19:21:51.995Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2012 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: d1e24f3e855af4df8c4a6a8d09d12bf423d4908cfea2bd725c46f64e1897f2ff
- hash: 9d6a565cf1173b6e152032d0f6ebcf5c191b0a809750094bf502f68106c2c803

## 33

- at: 2026-11-22T19:21:52.000Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns horizontal bar U+2015 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 9d6a565cf1173b6e152032d0f6ebcf5c191b0a809750094bf502f68106c2c803
- hash: 985174d31f6f874af36ba6336ad937192aa03c35dad5004946c228e175dfb70f

## 34

- at: 2026-11-22T19:21:52.004Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns minus sign U+2212 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 985174d31f6f874af36ba6336ad937192aa03c35dad5004946c228e175dfb70f
- hash: 6894f95b88d5535478aa5e943ab32ce1d13e5d2a6e976fc3fc7420b33dc14d0b

## 35

- at: 2026-11-22T19:21:52.014Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small em dash U+FE58 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 6894f95b88d5535478aa5e943ab32ce1d13e5d2a6e976fc3fc7420b33dc14d0b
- hash: ff77d413271accc045f8e6749853ce72c9ebce1900c8844e4871199bf2ca6838

## 36

- at: 2026-11-22T19:21:52.023Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small hyphen-minus U+FE63 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: ff77d413271accc045f8e6749853ce72c9ebce1900c8844e4871199bf2ca6838
- hash: 2ddcbaa8da13eaf864a40a1938b91f6a9d490f10dbf8195dab64fcc47befb782

## 37

- at: 2026-11-22T19:21:52.036Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns fullwidth hyphen-minus U+FF0D into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 2ddcbaa8da13eaf864a40a1938b91f6a9d490f10dbf8195dab64fcc47befb782
- hash: 90fd92d61ee6184d2c6337d5fa445414837cf3a61cee635b79d69353ea02e732

## 38

- at: 2026-11-22T19:21:52.041Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes zero-width space U+200B (packages/records/test/honesty.test.ts)
- prev: 90fd92d61ee6184d2c6337d5fa445414837cf3a61cee635b79d69353ea02e732
- hash: ecedae9158a5978a3b05ee8f8d5b2c76dd51f9fc6e956b4a7ae957730703897c

## 39

- at: 2026-11-22T19:21:52.049Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes BOM U+FEFF (packages/records/test/honesty.test.ts)
- prev: ecedae9158a5978a3b05ee8f8d5b2c76dd51f9fc6e956b4a7ae957730703897c
- hash: 5d738752684e72bfcc227ad3deaed70b3b42ea74c2880672f546b4f969307a2b

## 40

- at: 2026-11-22T19:21:52.052Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes right-to-left override U+202E (packages/records/test/honesty.test.ts)
- prev: 5d738752684e72bfcc227ad3deaed70b3b42ea74c2880672f546b4f969307a2b
- hash: 417201d0ae9685a1491b56a9981313203072f382b14ef908e552aa8bdc267e28

## 41

- at: 2026-11-22T19:21:52.057Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes left-to-right isolate U+2066 (packages/records/test/honesty.test.ts)
- prev: 417201d0ae9685a1491b56a9981313203072f382b14ef908e552aa8bdc267e28
- hash: 6b8af3f93058d18c7f74dadc8991fbe8424521e3f5955543b2dd7dbd8c0b2c8d

## 42

- at: 2026-11-22T19:21:59.020Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2010 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 6b8af3f93058d18c7f74dadc8991fbe8424521e3f5955543b2dd7dbd8c0b2c8d
- hash: 7aa135fb0ab924fcfcaf5bfbb02d2204e9e2a37681e9de2debdc7bca58bea5d6

## 43

- at: 2026-11-22T19:21:59.027Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns non-breaking hyphen U+2011 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 7aa135fb0ab924fcfcaf5bfbb02d2204e9e2a37681e9de2debdc7bca58bea5d6
- hash: aad07c4780d47f64b81b042cf16c35322d5989d90df5dae0fdfc9c76f13dea0a

## 44

- at: 2026-11-22T19:21:59.033Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2012 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: aad07c4780d47f64b81b042cf16c35322d5989d90df5dae0fdfc9c76f13dea0a
- hash: b7a29c5a8b833588943abbff5d399788cb5680a760261125c7341083e38f4de2

## 45

- at: 2026-11-22T19:21:59.038Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns horizontal bar U+2015 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: b7a29c5a8b833588943abbff5d399788cb5680a760261125c7341083e38f4de2
- hash: eb2cda5a069531dbc93bd078dd3797d09e66ec80f8b9348a0eb8dbb43754e311

## 46

- at: 2026-11-22T19:21:59.042Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns minus sign U+2212 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: eb2cda5a069531dbc93bd078dd3797d09e66ec80f8b9348a0eb8dbb43754e311
- hash: cb4940a5a678826d85dae3e8db9aea719b9bc3b44a335fbeb03737f86fea4bd2

## 47

- at: 2026-11-22T19:21:59.046Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small em dash U+FE58 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: cb4940a5a678826d85dae3e8db9aea719b9bc3b44a335fbeb03737f86fea4bd2
- hash: 286837d53d2e5a40320dc0af8ddc61ddcf87905dae962e8e1ca5f1f9039f79c2

## 48

- at: 2026-11-22T19:21:59.050Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small hyphen-minus U+FE63 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 286837d53d2e5a40320dc0af8ddc61ddcf87905dae962e8e1ca5f1f9039f79c2
- hash: 9403b5cea29978d8e5d2d5140c80577ba16281d1d05df67bc8ef755df04b96f9

## 49

- at: 2026-11-22T19:21:59.054Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns fullwidth hyphen-minus U+FF0D into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 9403b5cea29978d8e5d2d5140c80577ba16281d1d05df67bc8ef755df04b96f9
- hash: 657fbf0c284f2432021d635b063c73f6f7cc32fd9876f399d5b7ec9b7c60c94a

## 50

- at: 2026-11-22T19:21:59.056Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes zero-width space U+200B (packages/records/test/honesty.test.ts)
- prev: 657fbf0c284f2432021d635b063c73f6f7cc32fd9876f399d5b7ec9b7c60c94a
- hash: 35b5834f126a292d4fbf15a37de12737f209e6fa03c54c655d4367416ac3d55b

## 51

- at: 2026-11-22T19:21:59.064Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes BOM U+FEFF (packages/records/test/honesty.test.ts)
- prev: 35b5834f126a292d4fbf15a37de12737f209e6fa03c54c655d4367416ac3d55b
- hash: e192a40000e3259708c694f7cde49408cf139bd4c06ca049efeca96548df6eed

## 52

- at: 2026-11-22T19:21:59.068Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes right-to-left override U+202E (packages/records/test/honesty.test.ts)
- prev: e192a40000e3259708c694f7cde49408cf139bd4c06ca049efeca96548df6eed
- hash: 572fe1bb0af9aafb451edaf0542f3934c345737397b85be36886018e16f7ba82

## 53

- at: 2026-11-22T19:21:59.072Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes left-to-right isolate U+2066 (packages/records/test/honesty.test.ts)
- prev: 572fe1bb0af9aafb451edaf0542f3934c345737397b85be36886018e16f7ba82
- hash: ffd55052c76fc27ab8fa0f83a569012aa40a8e69133615ab6c82cba2d7713659

## 54

- at: 2026-11-22T19:22:05.790Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2010 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: ffd55052c76fc27ab8fa0f83a569012aa40a8e69133615ab6c82cba2d7713659
- hash: 67e32f5c30a7a1530c1bdca4b6e37381c79adc28cef37d8db38465739d1c6d09

## 55

- at: 2026-11-22T19:22:05.800Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns non-breaking hyphen U+2011 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 67e32f5c30a7a1530c1bdca4b6e37381c79adc28cef37d8db38465739d1c6d09
- hash: 1fd824a52643d5053f32315deee604f3c2226863e590636fbd40811d811f0f37

## 56

- at: 2026-11-22T19:22:05.805Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns figure dash U+2012 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 1fd824a52643d5053f32315deee604f3c2226863e590636fbd40811d811f0f37
- hash: 759f1e6962c6424b947cd9b56448190b180a2beceb0ffde9af886216d80a84a9

## 57

- at: 2026-11-22T19:22:05.810Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns horizontal bar U+2015 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 759f1e6962c6424b947cd9b56448190b180a2beceb0ffde9af886216d80a84a9
- hash: c6ce713b83440347ec37e78733afedeb4ffeb1f23d397ebad7d983905ada9031

## 58

- at: 2026-11-22T19:22:05.815Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns minus sign U+2212 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: c6ce713b83440347ec37e78733afedeb4ffeb1f23d397ebad7d983905ada9031
- hash: 4097f4a27cd25e35140545205cfbdbb0e82c7c67ee3413edb227aad73b32c96d

## 59

- at: 2026-11-22T19:22:05.819Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small em dash U+FE58 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: 4097f4a27cd25e35140545205cfbdbb0e82c7c67ee3413edb227aad73b32c96d
- hash: c6196cd363ad62176b3f15718be5d6c8f8dd13cdc95ef05c1212446e8e65bec4

## 60

- at: 2026-11-22T19:22:05.824Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns small hyphen-minus U+FE63 into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: c6196cd363ad62176b3f15718be5d6c8f8dd13cdc95ef05c1212446e8e65bec4
- hash: b29afec931d3ca7ddab684fde859d84638d199ba4fc16b2fd16e42796062e50c

## 61

- at: 2026-11-22T19:22:05.829Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue turns fullwidth hyphen-minus U+FF0D into hyphen-minus (packages/records/test/honesty.test.ts)
- prev: b29afec931d3ca7ddab684fde859d84638d199ba4fc16b2fd16e42796062e50c
- hash: 264ef0bc99317127d41fa931bf62601f6780d7a7cf0655a28e76b4d80c152657

## 62

- at: 2026-11-22T19:22:05.833Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes zero-width space U+200B (packages/records/test/honesty.test.ts)
- prev: 264ef0bc99317127d41fa931bf62601f6780d7a7cf0655a28e76b4d80c152657
- hash: 10d715fec953f3e91b90b0bc0c9cc92e241d509c33f67d6fc6581c648dfaec4c

## 63

- at: 2026-11-22T19:22:05.837Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes BOM U+FEFF (packages/records/test/honesty.test.ts)
- prev: 10d715fec953f3e91b90b0bc0c9cc92e241d509c33f67d6fc6581c648dfaec4c
- hash: 20ac49728f8c15ec0c6453d2f65b36aa3319aaeb20ad669fe03dcf09cf051bb0

## 64

- at: 2026-11-22T19:22:05.840Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes right-to-left override U+202E (packages/records/test/honesty.test.ts)
- prev: 20ac49728f8c15ec0c6453d2f65b36aa3319aaeb20ad669fe03dcf09cf051bb0
- hash: bbcad8a3bdc5b3329366b74dcce5c7e219890859c986c375e05fa4ae8bbc95c9

## 65

- at: 2026-11-22T19:22:05.843Z
- via: reporter
- event: property test failed
- detail: P01.27: cleanValue removes left-to-right isolate U+2066 (packages/records/test/honesty.test.ts)
- prev: bbcad8a3bdc5b3329366b74dcce5c7e219890859c986c375e05fa4ae8bbc95c9
- hash: ba9fb2b651ef84eac9513a929165ae3a9f247518f33b6736eba5745cc2679424

## 66

- at: 2026-12-03T07:17:09.760Z
- via: reporter
- event: property test failed
- detail: P01.16: for any latencies and outcomes there are at most two attempts and nothing ends past the budget (packages/records/test/budget-cache.test.ts)
- prev: ba9fb2b651ef84eac9513a929165ae3a9f247518f33b6736eba5745cc2679424
- hash: 66ff849278f3fd66afd43e154e00d56c8bf79a3c493cc7595f32edb5bee761a1

## 67

- at: 2026-12-03T07:17:09.769Z
- via: reporter
- event: property test failed
- detail: P01.17: entries are served if and only if younger than 24 h, size stays at most 500, and the oldest goes first (packages/records/test/budget-cache.test.ts)
- prev: 66ff849278f3fd66afd43e154e00d56c8bf79a3c493cc7595f32edb5bee761a1
- hash: 19084f85848083d239263f29cbc343c9bcee2d9637c07e48196a62a755dca689

## 68

- at: 2026-12-03T07:17:09.776Z
- via: reporter
- event: property test failed
- detail: P01.24: getOrStart joins a running call, restarts a dead one, and caches only answered results (packages/records/test/budget-cache.test.ts)
- prev: 19084f85848083d239263f29cbc343c9bcee2d9637c07e48196a62a755dca689
- hash: 5e4ab62842d38090d0bd834ee4d1d520fe48f1e56457022367233b92cdc429a1

## 69

- at: 2026-12-03T07:23:58.767Z
- via: reporter
- event: property test failed
- detail: P01.14: claim years are sorted, distinct and sum to the rows; incomplete reads give no years (packages/records/test/records.test.ts)
- prev: 5e4ab62842d38090d0bd834ee4d1d520fe48f1e56457022367233b92cdc429a1
- hash: 43bea80557b0b5f0441f4eec41823e285d852b684b60bd0e02df60a4f388fbe8

## 70

- at: 2026-12-03T07:58:12.967Z
- via: reporter
- event: property test failed
- detail: P01.7: street rows are used only without address rows, and the most serious category wins in any row order (packages/records/test/records.test.ts)
- prev: 43bea80557b0b5f0441f4eec41823e285d852b684b60bd0e02df60a4f388fbe8
- hash: 686302a80bc9e5d0c6b1edef7851680c549882fbdf6e6927e79d925403014438

## 71

- at: 2026-12-03T08:08:54.367Z
- via: reporter
- event: property test failed
- detail: P02.6: for any ghosts per room and any width from 360 to 1440 px, no marker touches a ghost or another marker (packages/web/test/layout.test.tsx)
- prev: 686302a80bc9e5d0c6b1edef7851680c549882fbdf6e6927e79d925403014438
- hash: f25ce1215e01f30cd033f30dddf7021a5f9e57bb8a09c0b52f1824a55fcb5054

## 72

- at: 2026-12-03T12:52:19.865Z
- via: reporter
- event: property test failed
- detail: P02.7: every ghost names its source and the value that made it a ghost, in its card, the list and its panel (packages/web/test/explain.test.tsx)
- prev: f25ce1215e01f30cd033f30dddf7021a5f9e57bb8a09c0b52f1824a55fcb5054
- hash: bbce3be23f72ed35cea73679d971cd30c785aca85cce063cabb02c43f986296f

## 73

- at: 2026-12-03T12:52:19.871Z
- via: reporter
- event: property test failed
- detail: P02.8: every risk index panel gives the rule with both values, and a hazard is a ghost iff its own rating is high (packages/web/test/explain.test.tsx)
- prev: bbce3be23f72ed35cea73679d971cd30c785aca85cce063cabb02c43f986296f
- hash: dfb5064eaefe0a5474d151fbdd4f83e1ae56f22737113fbecab0dd9d3213295d

## 74

- at: 2026-12-03T15:47:18.454Z
- via: reporter
- event: property test failed
- detail: P04.1: 04:8.4 H5 for any text the function sends, the shown line passes the model check or is the template line (packages/web/test/words-client.test.tsx)
- prev: dfb5064eaefe0a5474d151fbdd4f83e1ae56f22737113fbecab0dd9d3213295d
- hash: 328e654cc982aa346da0a4f00eddc2413341db802a32823d76a45fb84aed2188

## 75

- at: 2026-12-03T16:29:27.155Z
- via: reporter
- event: property test failed
- detail: P05.5: for any requests at any times, model calls stay within WORDS_PER_INSTANCE per fixed window and never follow an oversize body (packages/records/test/words-caps.test.ts)
- prev: 328e654cc982aa346da0a4f00eddc2413341db802a32823d76a45fb84aed2188
- hash: 93615ba8f760dd765fb287b2088ce694ea24dddf065abe2c34fc6d4b531e9aea

## 76

- at: 2026-12-03T16:40:10.667Z
- via: reporter
- event: property test failed
- detail: P05.4: for any arguments with a key outside the schema, or a value naming a quasi-identifier field, the server refuses and calls no source (packages/mcp/test/tools.test.ts)
- prev: 93615ba8f760dd765fb287b2088ce694ea24dddf065abe2c34fc6d4b531e9aea
- hash: 9cd738551c9a46662fd0b43df2fe2975ce969717586217dab533fe9982b26988

## 77

- at: 2026-12-03T16:40:10.968Z
- via: reporter
- event: property test failed
- detail: P05.2: the guard refuses any text holding a quasi-identifier, and passes text of ghost names, scope words and counts unchanged (packages/mcp/test/quasi.test.ts)
- prev: 9cd738551c9a46662fd0b43df2fe2975ce969717586217dab533fe9982b26988
- hash: 19606c3461336d2347326e3f0e0820f340e365aea42b2da5b12b5113d9d342d9

## 78

- at: 2026-12-03T17:21:01.428Z
- via: hook
- event: spec task completed
- detail: spec=.kiro/specs/05-full-kiro-toolbox/tasks.md task=7.1 Hook run summary from the trace, and the PostFileSave and PostTaskExec probes from the CLI V3 engine. Write `docs/agent-runs/hook-runs-2026-12-03.md`: a table of each hook in `.kiro/hooks/` and `.kiro/agents/*.json` with its trigger and its ...
- prev: 19606c3461336d2347326e3f0e0820f340e365aea42b2da5b12b5113d9d342d9
- hash: 581768cb4a624f787e736b61569f82a46e60556af1858d0e3a3005fe9e110fcd

## 79

- at: 2026-12-04T08:23:51.491Z
- via: reporter
- event: property test failed
- detail: P06.3: each source gets one asking event and then exactly one final event, and the bundle and view do not change (packages/records/test/progress.test.ts)
- prev: 581768cb4a624f787e736b61569f82a46e60556af1858d0e3a3005fe9e110fcd
- hash: 36b8945ecf405fa9dd05b4727c4f8132fc52ba108afc9d3b3515141e996f9bae

## 80

- at: 2026-12-04T08:23:51.498Z
- via: reporter
- event: property test failed
- detail: P06.5: at most two flood map calls, the 600 ms wait only with 2 s left, and the lookup ends inside the budget (packages/records/test/progress.test.ts)
- prev: 36b8945ecf405fa9dd05b4727c4f8132fc52ba108afc9d3b3515141e996f9bae
- hash: 939d814a63782d0160fbc8556000b02a93b46f249d7c0bde0273628f5e739296

## 81

- at: 2026-12-04T08:23:57.254Z
- via: reporter
- event: property test failed
- detail: P06.3: each source gets one asking event and then exactly one final event, and the bundle and view do not change (packages/records/test/progress.test.ts)
- prev: 939d814a63782d0160fbc8556000b02a93b46f249d7c0bde0273628f5e739296
- hash: d971386fee20898b8cdeafdd881849f2b908bc07fa68e98a0c45b69b9b0f58ec

## 82

- at: 2026-12-04T08:23:57.258Z
- via: reporter
- event: property test failed
- detail: P06.5: at most two flood map calls, the 600 ms wait only with 2 s left, and the lookup ends inside the budget (packages/records/test/progress.test.ts)
- prev: d971386fee20898b8cdeafdd881849f2b908bc07fa68e98a0c45b69b9b0f58ec
- hash: 13b3ef5aad9f00f17af5a3564d375e938ec17871a562c42a2d1fbe557e4ec979

## 83

- at: 2026-12-04T08:26:22.606Z
- via: reporter
- event: property test failed
- detail: P06.5: at most two flood map calls, the 600 ms wait only with 2 s left, and the lookup ends inside the budget (packages/records/test/progress.test.ts)
- prev: 13b3ef5aad9f00f17af5a3564d375e938ec17871a562c42a2d1fbe557e4ec979
- hash: 1192c0d18e96d9f70917cb7c807a5e45ab8b8b3fb14bb948066b827c0b3fae6f

## 84

- at: 2026-12-04T08:26:29.390Z
- via: reporter
- event: property test failed
- detail: P06.5: at most two flood map calls, the 600 ms wait only with 2 s left, and the lookup ends inside the budget (packages/records/test/progress.test.ts)
- prev: 1192c0d18e96d9f70917cb7c807a5e45ab8b8b3fb14bb948066b827c0b3fae6f
- hash: b26f521f2f4da4e53aa300b9d11c36f2b8564d37a894245d45e7a71179de2e2b

## 85

- at: 2026-12-04T08:48:33.495Z
- via: reporter
- event: property test failed
- detail: P06.6: for any disaster declarations record, the number of tally marks drawn equals the number of distinct declarations (packages/web/test/labels.test.tsx)
- prev: b26f521f2f4da4e53aa300b9d11c36f2b8564d37a894245d45e7a71179de2e2b
- hash: afda589a5c822cf28dc72ce0bb5a3160fcb219db9bd3cc141b4e684350c58d16

## 86

- at: 2026-12-04T08:50:53.483Z
- via: reporter
- event: property test failed
- detail: P06.6: for any disaster declarations record, the number of tally marks drawn equals the number of distinct declarations (packages/web/test/labels.test.tsx)
- prev: afda589a5c822cf28dc72ce0bb5a3160fcb219db9bd3cc141b4e684350c58d16
- hash: 80e96ee03ed2bb7cbbd3c306afb339ff4665df68c893e980b7877d37b0f53119

## 87

- at: 2026-12-04T08:52:19.493Z
- via: reporter
- event: property test failed
- detail: P02.7: every ghost names its source and the value that made it a ghost, in its card, the list and its panel (packages/web/test/explain.test.tsx)
- prev: 80e96ee03ed2bb7cbbd3c306afb339ff4665df68c893e980b7877d37b0f53119
- hash: b0dbfc70e8249bc49d5f283abe05b81e2dd02b599c5efada1a6a9654bde17373

## 88

- at: 2026-12-04T08:52:39.958Z
- via: reporter
- event: property test failed
- detail: P02.1: P02.4: P02.5: every item drawn once in its room; flood sentence iff the flag; quiet house with every source (packages/web/test/view.test.ts)
- prev: b0dbfc70e8249bc49d5f283abe05b81e2dd02b599c5efada1a6a9654bde17373
- hash: 84ebae8da6a199cb40a2497d8616d833e3e6c4cc1ab2c8c399c30d314f55a59c

## 89

- at: 2026-12-04T09:09:57.828Z
- via: reporter
- event: property test failed
- detail: P06.7: for any Pipe Test answer sequence, no fetch or script request made by the page carries the answer, and the water system request holds the answer line if and only if an answer was given (packages/web/test/pipe-test.test.tsx)
- prev: 84ebae8da6a199cb40a2497d8616d833e3e6c4cc1ab2c8c399c30d314f55a59c
- hash: 19f7e6a7221bab7a1fe410a33f80723a002d82826acfecbfa0cd26fe73b0e8e3
