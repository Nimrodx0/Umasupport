# 開発状況（現行スナップショット）

**スナップショット更新日：2026-12-07。** main `83deb302`、公開アプリ、専用DBおよび日次実行を照合した更新日。**測定日：2026-11-06。** 旧Pages実ブラウザ確認の基準日。以後の対象別の検証日は下表に示す。

ここは現在の到達点・確認範囲・未検証の正本。作業順は[ロードマップ](roadmap.md)、終了条件と小工程は[詳細計画](../plans/index.md)、実験の版・数値・反例は[証拠索引](../evidence/catalog.md)、有効な判断は[決定索引](../decisions/index.md)を参照する。

## 対象・測定日と範囲

| 対象 | 確認日・版・範囲 |
| --- | --- |
| 公開アプリ | 2026-12-01、版 `20261201-comparison-fit-1`、main `5b38ce71` の[Pages配信](https://github.com/Nimrodx0/Umasupport/actions/runs/46618903060)・[公開機能受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46618906131)・[公開適性回帰](https://github.com/Nimrodx0/Umasupport/actions/runs/46618906030)成功。最新main `83deb302` の[Core CI](https://github.com/Nimrodx0/Umasupport/actions/runs/46998818675)・[Pages配信](https://github.com/Nimrodx0/Umasupport/actions/runs/46998816657)成功。比較フィルターの実機操作は未確認。 |
| 公開イベント | 2026-12-03 JST、専用DB revision 6（571カード・2,555件）、[公開Raw・Chromium受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46988085866)成功。新SSR3枚13件増分。Rビリーヴ10150未収録。 |
| 実行時辞書・名簿 | 2026-11-30の[公開適性受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46343958653)で572カード・894スキル、404比較研究ラベル採用・照合保留0。金白は新系列1件を保留。イベントDBの571カードとは別。 |
| 固定スキル研究 | 2026-11-25、D-052～D-059。固定881スキル・566カード、GlobalSim v77等の限定モデル。 [P2](../plans/skill-conditions/p2.md)・[P3](../plans/skill-conditions/p3.md) |
| 自動更新 | 2026-12-03 JST、[#626](https://github.com/Nimrodx0/Umasupport/pull/626)・[#627](https://github.com/Nimrodx0/Umasupport/pull/627)・[#628](https://github.com/Nimrodx0/Umasupport/pull/628)統合。[実新カード取得・増分公開・公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46988085866)でSSR3枚13件成功（確認済みURLを使用）。[12月6日の日次run](https://github.com/Nimrodx0/Umasupport/actions/runs/47650342866)成功、増分受入はスキップ。10150はイベント未掲載・有限再試行中（[#624](https://github.com/Nimrodx0/Umasupport/issues/624)）。新規未知IDの本番自動収録と実障害からの公開受入再開は未検証。[公式一覧診断](https://github.com/Nimrodx0/Umasupport/actions/runs/47737813457)で静的一覧3リンク・サイトマップ572カードURL、10150の正規URLを確認（個別ページ／イベント再取得なし）。公式サイトマップの限定発見を実装し、[実装による実サイトURL発見](https://github.com/Nimrodx0/Umasupport/actions/runs/47738180845)・[Core CI](https://github.com/Nimrodx0/Umasupport/actions/runs/47738180864)・[文書CI](https://github.com/Nimrodx0/Umasupport/actions/runs/47738180837)成功。新規未知IDの本番自動収録は次の対象発生時の受入とする。 |

## 現在の到達点と残る課題

| 工程・領域 | 確認済みの到達点 | 残る課題・保留 |
| --- | --- | --- |
| W1：公開アプリ・操作性 | 本育成／継承育成、通常ヒント・公開イベント候補、選択・分岐・重複・目標カバー、所持・検索・保存／JSON復元。D-079新UI公開受入済み。D-081/082でデッキ内・両デッキ通算の最多獲得候補数を区別し、排他・打ち切り・到達条件を考慮した最大数別ソートを公開（#610、公開Chromiumで568枚中141枚が全分岐和集合より少ない最大値）。D060公開回帰の旧全分岐期待値不整合を修正し公開再検証成功。D-083で比較表の提供サポカ枠順を公開受入済み。D-084の入替差分・独立フィルター・枠操作はmain統合済み（#614/615、r6の公開適性回帰成功）。D-085〜088の閉鎖・詳細3列・フォーカス・階層復帰、D-089の編集履歴をmain統合・公開済み。比較画面の育成条件別適用範囲・脚質適性フィルターを追加（2026-12-01、[#622](https://github.com/Nimrodx0/Umasupport/pull/622)をmain統合、[コア・ブラウザCI](https://github.com/Nimrodx0/Umasupport/actions/runs/46618532249)、[通常入口の公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46618906131)、[D060公開回帰](https://github.com/Nimrodx0/Umasupport/actions/runs/46618906030)成功。新フィルター操作はモックデータのブラウザ試験で確認、実機操作は未確認。関連P3研究再実行の最終結果はこのレビューの確認範囲外）。 | Windows／Android物理端末は利用者指示により保留。実際の利用で判明する操作上の問題を改善。 |
| W2：データの公開条件 | 承認済みのイベントを通常入口で提供し、試用・未承認候補を分離。 | 旧固定25件中21件を公開・受入済み、4件はGameTora未掲載。公開条件の継続管理。 |
| W3／W3.5：新カード更新 | 新ID検知、限定取得、事実変換、審査、専用DB増分公開を接続し自動公開を有効化。D-077/078の有限再試行・訂正機構を実装。D-080で承認済みの実データ増分・個別訂正の公開受入成功。 | 確認済みURLによる実新カード自動取得・増分配信・公開受入は成功。汎用URL発見は実サイトで検証済み。未知IDの本番自動収録、未掲載から収録への復帰、公開後の失敗復帰は未検証。 |
| W4：個別データ差異 | 旧固定コホートと直接取得の審査経路を分離。 | SSR30240等、Checkerの残差、金白322組の独立マスター照合および新系列20494（閃脚気鋭・序／破／急）の上下関係保留（[#28](https://github.com/Nimrodx0/Umasupport/issues/28#issuecomment-7267518174)）。具体的根拠のある例外を扱う。 |
| W5：運用品質 | キャッシュ・取得遮断・設定保護・固定旧版へのロールバック予行、自動ブラウザ回帰を実施。 | 物理端末・実運用の障害復帰とロールバック受入。 |
| P0／P1 | 固定元条件監査・内部モデル実装済み。 | 出典更新時の回帰。 |
| P2 | D-052で全6ゲート完了、#497～498統合。 | 具体的な反例のみ再開。 |
| P3 | D-058/D-059の実用判定と直接取得候補集約を完了。D-060で独自判定を公開。 | 未判定・出典変更への回帰、具体的反例。効果量・総合点は現工程外。 |
| P4／P5 | 適性検索・表示、固定・公開自動受入済み。D-079でも回帰を確認。 | 実機保留・異常系の回帰維持。 |

製品工程の終了条件は[製品計画](../plans/product.md)、A/B/Cの判定条件は[検証計画](../quality/verification-plan.md)を参照。未判定や実機保留の全解消を他の製品改善の一律の停止条件とはしない。

### 公開アプリ

2026-12-29：獲得候補スキルの比較に「デッキ間共通を非表示」フィルターを追加。版 `20261229-hide-common-1`、[e78cc69](https://github.com/Nimrodx0/Umasupport/commit/e78cc692083d9dbd96e7c90ac39c814d376a8f9d) main直接反映。同一スキルIDが本育成・継承育成の両デッキに直接提供される行を一覧から隠す（既定は従来通り表示）。利用者の意向により実装時の動作確認は未実施だったが、同日に利用者が公開先で確認し「いい感じ」と評価。当初の意図は継承育成側の列のみ非表示だったが、一覧全体から共通行を隠す現行仕様で問題ないとの確認済み。

D-090（2026-12-01）：狭幅編成の履歴固定・PC小アイコン・狭幅編集モーダル下端操作。版 `20261201-ui-history-2`、[#621](https://github.com/Nimrodx0/Umasupport/pull/621) main統合、[Core CI](https://github.com/Nimrodx0/Umasupport/actions/runs/46546232050)・[公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46546232041)・[公開適性回帰](https://github.com/Nimrodx0/Umasupport/actions/runs/46546232140)成功。物理端末は未確認。

D-089（2026-12-01）：Undo／Redo公開版 `20261201-ui-history-1`。[#619](https://github.com/Nimrodx0/Umasupport/pull/619) の全6CI、[Core回帰・1440/390/320px](https://github.com/Nimrodx0/Umasupport/actions/runs/46541217685)成功。50操作のセッション履歴・自動保存・入力欄標準Undo・分岐と再読込を検証。公開29資産一致と既存機能受入は上表。[#620](https://github.com/Nimrodx0/Umasupport/pull/620) を統合し、[公開直接操作試験](https://github.com/Nimrodx0/Umasupport/actions/runs/46545501256) 成功（D089_PAGES_UNDO_REDO=PASS）。

D-088（2026-12-01）：モーダルを一段ずつ閉じる。`20261201-ui-modal-1`、[#618](https://github.com/Nimrodx0/Umasupport/pull/618) 全6CI・[公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46540901301)成功。多段遷移・親状態復帰・閉鎖手段・保存不変の固定Chromium回帰成功。

D-085/086（2026-11-30）：[#613](https://github.com/Nimrodx0/Umasupport/pull/613) のr7は[公開機能受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46397607916)・[公開適性回帰](https://github.com/Nimrodx0/Umasupport/actions/runs/46397607860)成功。通常入口、詳細3列、閉鎖、提供枠順、復旧をChromiumで確認。物理端末未検証。旧文書PR [#616](https://github.com/Nimrodx0/Umasupport/pull/616) の証拠を保全する。

D-087（2026-12-01）：候補検索欄の自動フォーカスを廃止し、頻用条件操作／チップ解除後に操作対象へ復帰。`20261201-ui-focus-1`、[#617](https://github.com/Nimrodx0/Umasupport/pull/617) 全CI・[公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46535380908)成功。

2026-11-30：ホーム画面登録用の固定URL対応（`20261130-stable-url-1`）。通常入口の版指定を除き、旧 `v` のみを履歴置換で除去する。CSS/JSの版指定とデータ・設定保存は維持。固定入口・旧URL互換・資産版整合の回帰を追加。D-087〜089の通常入口・資産版の公開受入成功。物理端末は未確認。

D-084：UIレビューの指定6項目（入替差分、適用条件チップ、複数選択、検索状態分離、テーブル型一覧、編成枠の直接操作）の実装変更と回帰試験を追加。候補は `20261130-ui-r6`。[#614](https://github.com/Nimrodx0/Umasupport/pull/614) をmain `d0065ca4` に統合。PRの6CI、[Core回帰](https://github.com/Nimrodx0/Umasupport/actions/runs/46384670725)、[Pages配信](https://github.com/Nimrodx0/Umasupport/actions/runs/46386316285)、[公開機能受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46386316814) 成功。公開D060はr6の29資産一致後、旧一時検索条件の期待値で停止したためD-084セッション独立保持へ試験を更新。[#615修正後の公開適性再受入](https://github.com/Nimrodx0/Umasupport/actions/runs/46386945403)成功。

D-079（[#597](https://github.com/Nimrodx0/Umasupport/pull/597)）はmain統合・Pages配信・公開受入済み。3×2編成、PC左編成／右分析、モバイルナビ、独立一覧・イベントページ、12枠提供マトリクス、詳細パネル、段階的フィルター、ライトテーマを提供する。育成条件はデッキ別に保存し、検索内の一時変更は保存しない。既存の集計・保存形式・公開データの承認範囲を維持する。[要件](../reference/requirements.md)・[公開受入](../evidence/quality/ui-workspace-20261128.md)。

### 新カード自動更新

- D-067/D-072/D-073：UmaSimの新規ID差分を起点にGameTora本体を限定直接取得。正常random・機械検証可能な2～3段の通常連続を独自事実へ変換し、未知構造・矛盾・具体的疑義は個別保留。旧派生GitHubは固定履歴用。
- D-074/D-076：本番正本は専用 `data/events` の固定snapshotとmanifest。mainの旧DBは復旧用。日次設定はpublish、独立公開許可true、無期限共通方針。外部5文書の指紋監視・初回基準審査は廃止。新規対象0ならGameTora通信なし。robots・拒否・内容SHA・非破壊追加・公開Raw／ブラウザ受入を維持。
- D-077/D-078：未掲載は初回JST日から7日後まで日次1回（最大8試行）。通信一時障害は24/48/96時間以上、総試行上限4回、429はRetry-Afterを尊重。明示拒否は停止し根拠付き明示解除を要求。カード単位の確定・保留、受入再開、審査付き個別訂正を実装。
- D-092（2026-12-29）：通常候補の公開を、最大2枚バッチの同一実行内順次公開（最大3バッチ・6枚、各バッチ個別revision＋公開Raw検証、ブラウザ受入は最終headに1回）に変更。単体・回帰試験で3枚の2バッチ公開、上限繰越、後続バッチ失敗時の停止を確認。実新カード3枚以上が同時に候補になる実運用での確認は次回対象発生時。2026-12-30に日次実行サマリーへバッチ内訳（batches）と上限繰越（deferred）の表示を追加（ワークフローファイルはGitHub Appの権限外のため利用者が手動コミット `33ba750`）。同pushの日次実行で台帳は10150のみに照合され、失敗表示は10150のリトライ上限アラート由来。サマリー表示値の実確認は次回候補発生時。
- D-091：GameToraのみを採用。10150はカードID確認済みJSONのイベント未掲載としてD-078の再試行中。実増分の現行実績は上表。確認済みURLでの本番収録、公式サイトマップによる実サイトURL発見、新規未知IDの本番自動収録は区別する。詳細・制限は[現行更新運用](../how-to/event-data-branch-update.md)を参照。第三者の包括許諾・合法性の保証ではない。

### スキル適性と集約

- 固定881スキルの元効果・条件照合は818件、未照合63件。D-059の比較研究判定は404件（304汎用・100向け）、比較研究による判定なし477件（明示単一脚質277・元未照合63・比較残137）。D-062で明示単一脚質限定は製品上の適性ありとして別根拠で扱う。実行時辞書との一致を起動時に検証する。
- D-060の独自判定を永続公開・自動読込。金白は別ID・等価、同一ID重複排除、明示適用範囲と適性を分離。総合点・重み付け・実ゲーム発動率は導入しない。固定版・再生成・判定根拠は[P3詳細計画](../plans/skill-conditions/p3.md)、[D-060](../decisions/log.md#decision-d-060)、[公開受入](https://github.com/Nimrodx0/Umasupport/actions/runs/45628377826)を参照。

## 公開イベントの検証対象（本番JSON）

D-080：4カード20件と安心沢刺々美の現行特殊イベント1410（単一の条件付きスキル経路）1件を正式配信・受入済み（revision 4）。残る4件は取得した現行GameToraに未掲載。他サイトとの一致は採用条件にしない。[限定取得・公開証拠](../evidence/events/historical-gap-gametora-20261130.md)。

- 公開イベント（公開JSON実測）：**2,521件**／**564カード**。この機械検査対象はmainの[承認済みJSON](../../poc/data/reviewed_events.v1.json)（固定復旧版）。現在の専用配信DBの件数は上表を参照。今後の専用DB増分時には配信版と固定復旧版を区別し、固定版用の検査値を配信版の件数で上書きしない。現行ゲーム全体の網羅率ではない。
- 固定技術変換2,512件中、旧公開保留25件（GameWith補正1、別出典編集追加24）の当時の根拠は履歴。現在の扱いはD-080を優先。[公開承認監査](../evidence/events/phase2-no-inquiry-publication-assessment-20261102.md)・[出典例外分類](../evidence/events/phase2-source-lineage-exception-map-20261102.md)。
- 吾妻R/SSR（10149/30323）の22イベントをD-070で正式追加（[#561](https://github.com/Nimrodx0/Umasupport/pull/561)）。スキル経路の部分収録で、非スキル数値・状態／シナリオ効果は未収録。後続の新規自動増分実績は冒頭の表を参照。

## 実装と検証の境界

- **A 機構**：Node、固定・公開Chromium、異常系の自動回帰を実施。[Core CI](../../.github/workflows/ci.yml)。D-079のローカル全Node試験でWindows権限制限によるsymlink試験1件は未完。
- **B データ**：固定出典・ID・公開承認・SHA等の検査済み範囲と、現行ゲーム全体の正確性・網羅性、第三者の利用条件の確認を区別する。
- **C 実環境**：D-079公開Chromium受入済み、Windows／Android物理端末・Safari／Firefoxは未確認。公開320pxは未確認（ローカル320pxは確認済み）。D-080の手動承認済み実データ増分・訂正後の公開Chromium受入済み。実新カードの自動増分後の公開Chromium受入も上表の範囲で成功。物理端末・実障害復帰は未確認。

## 更新同期の必須ルール

[文書運用規約](../governance/documentation-policy.md)・[更新手順](../how-to/update-docs.md)を正本とする。進捗を変えるPRで該当する現行行を置き換え、確認日・固定版・未検証を更新する。過去のPR経過や途中の未完判定を追記しない。実験・検証の詳細はevidence、旧状態はarchiveへ。CIの更新同伴・件数・分量検査は意味的な最新性を代替しない。

## 更新規則・履歴

- [2026-11-30整理前の凍結全文](../archive/status-before-snapshot-rework-20261130.md)（D-067～D-079、P2/P3/P4/P5の途中経過・旧数値・PR・CI証拠を保全）。
- [2026-11-12整理前](../archive/status-before-snapshot-rework-20261112.md)、[2026-11-05まで](../archive/status-through-20261105.md)、[開発履歴](../history/development-history.md)。

以下の旧見出しへのリンクは履歴に誘導する（現行の工程指示ではない）。
- <a id="p233の芝ダート共通条件機構の追加監査2026-11-17"></a>[P2.33の芝／ダート共通条件機構の追加監査（2026-11-17）](../archive/status-before-snapshot-rework-20261130.md#p233の芝ダート共通条件機構の追加監査2026-11-17)
- <a id="p233の2026-11-17の固定モデル実測"></a>[P2.33の2026-11-17の固定モデル実測](../archive/status-before-snapshot-rework-20261130.md#p233の2026-11-17の固定モデル実測)
- <a id="11月16日時点の直近研究mainを照合"></a>[11月16日時点の直近研究（mainを照合）](../archive/status-before-snapshot-rework-20261130.md#11月16日時点の直近研究mainを照合)
- <a id="pトラックの直近の根拠"></a>[Pトラックの直近の根拠](../archive/status-before-snapshot-rework-20261130.md#pトラックの直近の根拠)
- <a id="d-060公開承認等価集計現行方針"></a>[D-060：公開承認・等価集計（現行方針）](../archive/status-before-snapshot-rework-20261130.md#d-060公開承認等価集計現行方針)

- [12月3日までの取得障害・改修経過を含む固定スナップショット](https://github.com/Nimrodx0/Umasupport/blob/83deb302716a64801815def6537af0b745193477/docs/project/status.md)。当時の未完記述は履歴であり、冒頭の現状を優先する。
