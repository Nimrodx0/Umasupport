# 手順：仕様・工程・判断・研究結果を更新する

このHow-toは、AIエージェントとレビュー担当者が**同じ正本を更新し、更新漏れをCIで検出する**ための実行手順です。[文書運用規約](../governance/documentation-policy.md)を参照します。

## 更新対象を確定する

1. **有効要件・技術契約**：[要件](../reference/requirements.md)・[アーキテクチャ](../reference/architecture.md)・[イベントスキーマ](../reference/event-schema.md)。実装とテストが一致するか確認する。
2. **実施順・未完**：[ロードマップ](../project/roadmap.md)と[小工程](../plans/index.md)、現在の確認済み[status](../project/status.md)。日時付きのデータ根拠は[evidence](../evidence/README.md)へ。
3. **利用者の新しい確定判断**：[原文ログ](../decisions/log.md)へ見出しを追加するか独立した判断文書を作り、[状態台帳](../decisions/registry.json)へ一意ID・出典・判定状態・後続ID・根拠・判定日を登録する。判断ログの見出しにも同じIDの安定アンカー（既存の`decision-d-001`と対応するHTMLアンカー形式）を付ける。既存判断を消さず、置換関係を付ける。
4. **設計上の重要な選択**：代替案と長期的影響がある場合だけ[ADRテンプレート](../adr/template.md)を使う。提案→採用→置換の条件と証拠は[ADR運用](../adr/README.md)。利用者判断をADRへ重複コピーしない。
5. **現行手順の変更**：[How-toの入口](README.md)に現行指示を置き、撤回した作業や固定結果の全文は[evidence](../evidence/README.md)へ保存する。歴史的「現在」「公開0件」を実行指示にしない。

## 文書構成レビューの要否を判断する

**通常の内容更新では独立した構成レビューを要求しない。** 誤記・リンク修正・進捗更新・既存の責任範囲に沿った研究結果や仕様の追記は、編集時に該当する正本との整合を確認し、既存の検査を利用する。

**正本の新設・移動・統合、複数文書間の責任範囲の変更など、文書体系に構造的な影響がある場合に限り**、編集前に「この文書が担う情報／担わない情報」「既存の正本との重複」「参照元・更新手順への影響」を確認し、変更後に配置と参照の整合をレビューする。

確認は原則として**作業担当エージェントが同じ作業内で行う**。既に取得した文書と既存CIを再利用し、無関係な文書の全件読込、別エージェントの起動、独立したレビュー報告書、新しい検査の追加を一律に要求しない。構造的な変更を伴うPRでは、確認した責任分担と未検証事項を説明文に簡潔に記載する。構造変更がなければ記載も不要とする。

## 用語を追加・変更する場合

[AGENTS.mdの用語管理規則](../../AGENTS.md#専門用語の命名定義一貫性)に従い、[用語索引](../reference/terminology.md)から既存の定義先を確認します。新しい定義・変更理由は該当分野の**正本文書**で管理し、複数工程にまたがる用語は索引の表記と参照先を同期してください。個別の表記修正と、[D.3](../plans/documentation-maintenance.md)の横断的な棚卸しは分けて扱います。

## 新しい独立工程・トラックを設ける場合

上位計画に位置づける新しいトラック（製品W・研究Pと独立したDなど）を作成するときは、**詳細計画のファイルを追加するだけでは完了しません**。最低限、次の既存入口に導線・責任範囲が必要かを確認し、実際に該当する場合は同じPRで更新します。

1. [`project/roadmap.md`](../project/roadmap.md)：並行トラックの目的、既存工程との境界と優先順位関係を短く記載する。
2. [`project/README.md`](../project/README.md)：上位計画の入口から新トラックを発見できるようにする。
3. [`plans/index.md`](../plans/index.md)：実行可能な詳細計画の正本へリンクする。
4. [`docs/index.md`](../index.md)：その種類の作業を開始する人・エージェント向けの導線を用意する。
5. [`AGENTS.md`](../../AGENTS.md)：常時参照が必要な運用上の約束が生じる場合だけ短い参照を追加する。時点依存の進捗や詳細をコピーしない。

**不要な更新は強制しません**。既存トラック内の個別工程・実験だけなら、該当するplans・evidence・statusを更新し、上位索引には新しい責任範囲が生じた場合にだけ追記します。異なる文書へ同じ進捗本文を複製せず、**一情報・一正本**を守ります。

PRレビューでは、新トラックの計画本文だけでなく、`project` → `plans`の到達経路と`docs/index`からの到達経路を実際に辿り、対象のリンク/アンカー検査を通します。今回のDトラックはこのチェックが初回に漏れたため、[入口確認の回帰テスト](../../poc/tests/documentation_policy.test.cjs)を追加しました。
## 進捗を変えるPRの必須確認

1. 製品・スキル研究・データ・運用の変更に合わせて[status](../project/status.md)を**同じPR**で更新する。実測していない項目の測定日や実機合否を進めない。
2. 元の実験数値・版はevidence、工程ごとの判定はplans、優先順位はroadmapへ残し、statusには現在の結論とリンクだけを保持する。該当する現行行を置き換え、古い中間進捗は削除して固定証拠・凍結履歴への参照にする。文書の肥大化は既存の件数・進捗検査でも検出する。
3. P2の変更は[G1～G6](../plans/skill-conditions/p2.md#p2研究の完了ゲート2026-11-16確定)への影響を確認する。全件Passと未判定の区別を維持する。
4. [更新同伴CI](../../poc/tools/check_status_freshness.cjs)はstatus未変更のPRを検出できるが、内容の真実性はレビューで確認する。軽微な文書整理など対象外でも実質的な進捗が変わればstatusを更新する。

## 固定研究成果物の保存と再生成

[D-048](../decisions/log.md#decision-d-048)に従い、Actions Artifactは同一run内の受渡し・一時確認用とし、期限付きrunを唯一の長期依存にしない。固定実行コード・元入力版・シード・期待SHA-256・再生成手順をGitに保持し、キャッシュが消えても復旧できるようにする。実データの永続公開は公開条件を確認した派生データに限定する。未承認DB・元ソース本文・生フレームは永続公開しない。

固定GlobalSim研究の復旧は `bash poc/tools/restore_pinned_research.sh roster32 /tmp/pinned-research/roster32` または `bash poc/tools/restore_pinned_research.sh expanded /tmp/pinned-research/expanded` をリポジトリ内で実行する。Node 22、Git、Rust/Cargo、固定GitHub出典へのネットワークアクセスが必要。既存ファイルは全件SHA-256を検証し、不足・不一致なら固定元レシピから再生成し、従来の期待値を変更せず再照合する。P2.31は検証済みfull30を入力に固定旧実装から再導出する。元レシピの3つの歴史コミットは `archive/pinned-research/roster32-v1`、`archive/pinned-research/expanded-v1`、`archive/pinned-research/p231-v1` の保全用ブランチで参照可能な状態を維持する。これらは固定研究用の参照であり、移動・削除しない。実行時も期待コミットとの一致を検査する。キャッシュは高速化用で永久保存ではない。環境や元出典の変更で不一致になった場合は新しい版として別途検証する。

## 更新後に実行する検査

```sh
node poc/tools/build_decision_index.cjs --write
node poc/tools/build_decision_index.cjs --check
node --test poc/tests/docs_integrity.test.cjs poc/tests/handoff_quality.test.cjs poc/tests/documentation_policy.test.cjs
node poc/tools/check_markdown_anchors.cjs --strict
node poc/tools/check_project_tracking.cjs
```

新規・編集した判断文書は状態台帳に対応づけ、非公開の出典や記事表現を無断で公開しない。固定コミットと資料パスが同時に正しいか確認する。アプリの機構A・データB・実ブラウザCは別の受入ゲートであり、CI合格で未実施のCをPassにしない。

## PRレビュー時のチェック

- 変更した正本の理由と、その変更を要求した利用者判断またはADRの参照
- 旧資料を保持したこと、利用者承認の範囲、固定版とハッシュの整合
- 実コード・JSON・CI・現行ドキュメントの変更が対応していること
- 自動テストの実施結果と、未実施の確認事項の明記
- **構造的な文書変更がある場合のみ**：既存正本との責任分担・重複・参照経路を確認したこと（通常更新では不要）
