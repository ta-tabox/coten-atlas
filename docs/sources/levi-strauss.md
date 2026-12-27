# レヴィ＝ストロース（`levi-strauss`・season 35）

| `catalog/` の鍵              | 値                  |
| ---------------------------- | ------------------- |
| `series.json` の `id`        | `levi-strauss`      |
| `series.json` の `season`    | 35                  |
| `series.json` の `timeRange` | 1908..2009          |
| `series.json` の `region`    | `ヨーロッパ`        |
| `series.json` の `anchor`    | `college-de-france` |
| `loci.geojson` の座標        | `[2.346, 48.849]`   |

## `timeRange`

| 欄      | 値   | 何の年か                                                   | 典拠                                                                                                                                                                                                                                                                                                                      | 並立する説 |
| ------- | ---- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `start` | 1908 | レヴィ＝ストロースの生年（11 月 28 日。ブリュッセル）      | [British Academy: Memoir of Claude Lévi-Strauss](https://www.thebritishacademy.ac.uk/documents/920/Memoirs_18-14-Levi-Strauss.pdf)・[EPHE prosopographical dictionary](https://prosopo.ephe.psl.eu/claude-l%C3%A9vi-strauss)（生地。どちらも二次）                                                                        | 無し       |
| `end`   | 2009 | レヴィ＝ストロースの没年（10 月 30 日。公表は 11 月 3 日） | [British Academy: Memoir of Claude Lévi-Strauss](https://www.thebritishacademy.ac.uk/documents/920/Memoirs_18-14-Levi-Strauss.pdf)（二次）・[L'Étudiant（2009-11-03）](https://www.letudiant.fr/educpros/actualite/deces-de-claude-levi-strauss-l-hommage-des-chercheurs-en-sciences-humaines.html)（公表の日。参考程度） | 無し       |

配信フィードの各回の説明によれば、第 1 回が文化人類学者としての生涯、第 2〜4 回が言語の本質・インセスト・タブー・構造主義を扱う。

## 代表点

| 欄           | 値                                                        |
| ------------ | --------------------------------------------------------- |
| 典拠が示す値 | 2.345556, 48.849167                                       |
| 典拠         | [Wikidata Q202660](https://www.wikidata.org/wiki/Q202660) |
| 典拠の格     | 三次                                                      |

`@historian` は格を二次と報告したが、[典拠の格の定義](README.md)で Wikidata の座標は三次に当たるので、三次にした。

代表点は一度動いた。

| 版                            | 代表点                                          | 座標              | 動かした理由                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------- | ----------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 最初の値                      | パリ（`paris`）                                 | `[2.352, 48.857]` | コレージュ・ド・フランスで教え、没地でもある都市として置いた。座標は [Wikidata Q90](https://www.wikidata.org/wiki/Q90) の値                                                                                                                                                                                                                                           |
| 現在の値（コミット 836510b ） | コレージュ・ド・フランス（`college-de-france`） | `[2.346, 48.849]` | #169 の `france-kakumei`（フランス革命。種別は `出来事`）も `paris` を要求した。同じ地名を二つのシリーズが要求したときは、`集団`・`出来事` のシリーズが地名を使い、`人物` のシリーズがより具体的な地点名へ移ると決まった（#166 の順 1、[ADR-20260911-series-vocabulary-tiebreaks（候補が割れたときの語彙の選び方）](../adr/20260911-series-vocabulary-tiebreaks.md)） |

移る先は、パリの中で事績の中心の候補を比べて選んだ（#171、ADR-20260911-series-vocabulary-tiebreaks）。
第 2〜4 回が扱う主な事績は、言語の本質・インセスト・タブー・構造主義の仕事である。
5 回目の裏どりが返した、職と著作の時期は次のとおりである。

| 事実                                                                                                                                               | 典拠                                                                                                                                                                                                                                                                                                      | 典拠の格 |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| コレージュ・ド・フランスで社会人類学の講座を持った（1959〜1982 年）                                                                                | [LAS (EHESS): Claude Lévi-Strauss](https://las.ehess.fr/membres/claude-levi-strauss)、[Collège de France: Claude Lévi-Strauss](https://www.college-de-france.fr/en/chair/claude-levi-strauss-social-anthropology-statutory-chair)                                                                         | 二次     |
| 人類博物館の副館長を務めた（1949〜1950 年）                                                                                                        | [British Academy: Memoir of Claude Lévi-Strauss](https://www.thebritishacademy.ac.uk/documents/920/Memoirs_18-14-Levi-Strauss.pdf)、[EPHE prosopographical dictionary](https://prosopo.ephe.psl.eu/claude-l%C3%A9vi-strauss)                                                                              | 二次     |
| 高等研究実習院（EPHE）で教えた（1947 年から第 5 部門の非常勤講師、1948〜1951 年に第 6 部門の研究指導主任、1951〜1974 年に第 5 部門の研究指導主任） | [EPHE prosopographical dictionary](https://prosopo.ephe.psl.eu/claude-l%C3%A9vi-strauss)                                                                                                                                                                                                                  | 二次     |
| 『親族の基本構造』は、亡命先のニューヨークで進めた親族の研究をもとに書き、1949 年に刊行した                                                        | [Collège de France: Biography](https://www.college-de-france.fr/en/chair/claude-levi-strauss-social-anthropology-statutory-chair/biography)                                                                                                                                                               | 二次     |
| 『悲しき熱帯』（1955）と『構造人類学』（1958）は EPHE の在任中に、『野生の思考』（1962）はコレージュ・ド・フランスの在任中に刊行した               | [Wikipedia: Tristes Tropiques](https://en.wikipedia.org/wiki/Tristes_Tropiques)、[Derrida's Margins: Anthropologie structurale](https://derridas-margins.princeton.edu/library/levi-strauss-anthropologie-structurale-1958/)、[Wikipedia: The Savage Mind](https://en.wikipedia.org/wiki/The_Savage_Mind) | 三次     |

代表点をコレージュ・ド・フランスに置いたのは、社会人類学の講座（1959〜1982 年）と本人が創った研究室を持った機関だからである。
職を持った期間の長さは、高等研究実習院（第 5 部門の研究指導主任だけで約 23 年）とほぼ並ぶので、選ぶ理由にしない。
コレージュ・ド・フランスは、『野生の思考』と『今日のトーテミスム』の内容が同校での講義から出たと書く（[Collège de France: Social Anthropology](https://www.college-de-france.fr/en/chair/claude-levi-strauss-social-anthropology-statutory-chair)、二次）。

| 候補                               | 置くと何が起きるか                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| コレージュ・ド・フランス（現在値） | 社会人類学の講座と研究室を持った機関に点が立つ                                                                       |
| 高等研究実習院（EPHE）             | 『悲しき熱帯』と『構造人類学』を刊行した時期の職の地に点が立つ                                                       |
| 人類博物館                         | 1949〜1950 年の副館長の職の地に点が立つ                                                                              |
| ニューヨーク（亡命中の滞在）       | 『親族の基本構造』のもとになった研究を進めた地に点が立つ。事物の `id` の `new-york` は #168 の `nikola-tesla` が使う |
| ブリュッセル（生地）               | 活動の拠点でない点が立つ                                                                                             |
| サンパウロ（ブラジルでの調査）     | 調査の地に点が立つ                                                                                                   |

事物の `id` の `college-de-france` は、Collège de France の発音区別符号を除き、空白を `-` にした。

## `region`・`title`

`region: ヨーロッパ` は、扱う地理がブラジルと米国に跨るので [ADR-20260907-series-vocabulary（手で書く欄の語彙）](../adr/20260907-series-vocabulary.md) の `region` の選び方の表の 2 行目に当て、人物の本拠の生地（ブリュッセル）で決めた。
ブリュッセルの生まれであることは、[EPHE prosopographical dictionary](https://prosopo.ephe.psl.eu/claude-l%C3%A9vi-strauss)（二次）が書く。

`title: レヴィ＝ストロース` は、シリーズ名の「ジンブンガク レヴィ＝ストロース」からコーナー名を除いたものである。
`id` の `levi-strauss` は、ADR-20260907-series-vocabulary の `id` の表の発音区別符号と `＝` の行の例と同じである。
`title` に指摘は出なかった。

## 仮決定と論点

2026-09-11 に Claude が `@historian` の結果を見て仮決定し、同日に #166 と #171 の決定（ADR-20260911-series-vocabulary-tiebreaks）で代表点をコレージュ・ド・フランスへ移した。
2026-09-11 に人間が仮決定を採用して決着させ、見直しを [#184](https://github.com/ta-tabox/coten-atlas/issues/184)（レヴィ＝ストロース（levi-strauss）の代表点をコレージュ・ド・フランスとニューヨークのどちらにするか）へ切り出した。

| 論点   | 仮決定                                 | 覆りうる根拠                                                                                                                                                                               |
| ------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 代表点 | コレージュ・ド・フランス（事績の中心） | 構造主義の代表的な著作を刊行した時期の職を重く見れば高等研究実習院、インセスト・タブーを論じた『親族の基本構造』のもとになった研究の地を重く見ればニューヨークになる。見直しは #184 で行う |

## 裏どりの出所

| 出所                                                                                                          | 何を持つか                                                                   |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`@historian` 1 回目（2026-09-11）](https://github.com/ta-tabox/coten-atlas/pull/168#issuecomment-5628185774) | 差分を読む前にエラーで止まり、結果を返していない                             |
| [`@historian` 2 回目（2026-09-11）](https://github.com/ta-tabox/coten-atlas/pull/168#issuecomment-5628319996) | `timeRange`・`region`・パリの座標・事物の `id` の裏どり                      |
| [`@historian` 5 回目（2026-09-11）](https://github.com/ta-tabox/coten-atlas/pull/168#issuecomment-5633756847) | パリの中の候補の職と期間・著作の時期・コレージュ・ド・フランスの座標の裏どり |
| [#168 の PR 本文](https://github.com/ta-tabox/coten-atlas/pull/168)                                           | 代表点を選んだ判断と候補                                                     |
| [#166 の決定（2026-09-11）](https://github.com/ta-tabox/coten-atlas/issues/166#issuecomment-5629548286)       | 同じ地名を二つのシリーズが要求したときに、どちらが移るかを決めた判断         |
| [#171 の決定（2026-09-11）](https://github.com/ta-tabox/coten-atlas/issues/171#issuecomment-5629453137)       | 拠点が複数あるときに、事績の中心を代表点にする判断                           |
| [#184（見直し）](https://github.com/ta-tabox/coten-atlas/issues/184)                                          | 採用した仮決定を人間が見直す論点と案                                         |
| Claude のサブエージェントが典拠を開いた調査（2026-12-27）                                                     | 直した典拠・並立する説・座標の確かめ直し                                     |
| 配信フィード（`https://anchor.fm/s/8c2088c/podcast/rss`、2026-09-11 取得）の各回の説明                        | 各回が扱う主題                                                               |

**コレージュ・ド・フランスの座標の典拠は 5 回目、職と著作の事実の典拠は 2026-12-27 の調査が正である。**
