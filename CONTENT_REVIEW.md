# Ajeebha V3 content review

Release review date: **2026-08-26**. Executable evidence: `CONTENT_METRICS.json`, `src/content/content.test.ts`, `src/content/validation.test.ts`, and `src/content/media-integrity.test.ts`.

## Release result

The V3 content bank passes its deterministic release gates:

- **225 targets** across nine categories, exactly **25 per category**;
- **1,125 ordered hints**, exactly five per target;
- **1,125/1,125 hints** with explicit references to known source records;
- **247 source records** in the assembled bank;
- **78 playable media targets (34.67%)**, with at least eight in every category;
- all seven hint technologies represented;
- zero modeled broken media references and zero answer leaks;
- all 454 referenced media files present locally and available offline.

| Category | Targets | Hints | Media targets |
| --- | ---: | ---: | ---: |
| كرة القدم | 25 | 125 | 8 |
| السعودية | 25 | 125 | 9 |
| أفلام ومسلسلات | 25 | 125 | 8 |
| ألعاب | 25 | 125 | 9 |
| أنمي | 25 | 125 | 8 |
| براندات وشعارات | 25 | 125 | 9 |
| أكل ومطاعم | 25 | 125 | 9 |
| معلومات عامة | 25 | 125 | 10 |
| دين وإسلاميات | 25 | 125 | 8 |

Playable hint totals are 855 text, 8 image, 240 progressive-image, 11 logo, 2 audio, 2 video, and 7 mixed hints.

## Editorial review

The additional 180 targets were written as five genuinely progressive Arabic hints rather than one fact repeated at different lengths. The ordering moves from discriminating context toward recognizable details, while the final hint remains solvable without simply printing the answer. Targets favor stable facts over scores, office-holders, prices, current rosters, and other quickly expiring details.

Accepted-answer arrays include common Arabic spellings, transliterations, abbreviations, or colloquial names where useful. The validator rejects exact duplicate primary answers and repeated hints within a target. Sensitive Islamic content uses respectful wording and is not framed as a joke or a trick.

The 45 inherited targets retain their existing official or target-level references. Each of the 180 added targets has a canonical target-specific reference, with primary or recognized specialist sources used for sensitive and official claims. The final 45-target manual sample (five per category) corrected the Money Heist answer contract, separated Saudi coffee from the broader Arabic-coffee target, removed the national-team/Saudia alias collision, and corrected the UN Arabian Leopard observance wording. The Saudi Ministry of Culture, United Nations, QuranEnc, and Dorar now replace generic references for the audited high-risk claims. Each of the five hints explicitly points to its target’s verification record. This is full provenance coverage, not a claim that every hint uses a different webpage.

Expanded-target result copy no longer repeats hint one as its reveal. It names the answer and explains which hard and near-final signals connect, giving the host a useful post-answer recap. The release validator now rejects any exact hint reuse in result copy and any accepted-answer alias shared by different targets.

## Media review

All nine suitable files from `C:\Users\yazed\Pictures\v3` are used functionally after non-destructive conversion to optimized WebP variants. The originals remain untouched. The bank adds 66 target-specific still/logo records and four short audio/video records from Wikimedia Commons; nothing is hotlinked and no synthetic substitute is presented as a real logo, person, place, food, or character.

Three generated contact sheets were inspected after processing. Transparent logos were composited on the cream game surface, irrelevant first-result selections were corrected, and all public filenames and player-visible descriptions were made answer-safe. The honeybee source recording was trimmed to a seven-second answer-bearing excerpt; every playable audio/video item is between two and ten seconds.

The definitive creator, license, source page, original URL, transform, target usage, and verification status for every V3 asset are in `ASSET_MANIFEST.json`. User-supplied assets are recorded as explicitly authorized for this V3 project while honestly noting that upstream creator/license information was not independently established.

## Recovery and fallback behavior

Every media hint retains useful Arabic text. If media decoding fails, the host can continue the same round using that text; media failure never changes answer opportunities or scoring. Because all playable assets are local and declared offline, refresh recovery can reconstruct the same hint stage without requesting a remote source.

The review is release-passing. Future editorial refreshes can add stronger primary references where available, but that maintenance opportunity does not hide a missing source or an unverified hint in the current bank.
