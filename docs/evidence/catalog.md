# 調査・監査資料の索引（証拠・履歴）

調査文書は[分野別のevidenceフォルダ](README.md)へ整理しています。工程内の実施結果・未完は[詳細計画](../plans/index.md)で管理します。

この索引は、過去の研究・調査・検証の**時点付き証拠**へ到達するためのものです。各行の数値・「次工程」はその記録時点のもので、現行の仕様・実績・優先順位ではありません。**重点的に参照する資料の案内**であり、日付付きの全ファイルを網羅する自動生成目録ではありません。必要な資料はGitHubのファイル検索と関連Issue・PRでも追跡してください。

現行の情報は [文書の入口](../index.md) → [要件](../reference/requirements.md)・[開発状況](../project/status.md)・[ロードマップ](../project/roadmap.md) を優先してください。調査結果の引用には版・日時・母集団・実行環境・未検証の範囲を併記します。

## イベント取得・公開

- [2026-11-30：旧公開保留25件のGameTora限定取得・収録](events/historical-gap-gametora-20261130.md)：D-080の直接事実採用、20件の増分と特殊1件、未掲載4件の根拠。

## 文書体系・開発体制の監査

- [全体文書設計と引き継ぎの監査（2026-11-06）](quality/documentation-architecture-review-20261106.md)：理想と評価、今回の処置、残す課題。

## P4：全スキル一覧・表示・検索

- [2026-11-30：D-081/082・D-083 公開UI受入](quality/provider-slot-sort-20261130.md)：最多候補、提供枠順、上流新系列の保留と公開検査。

- [2026-11-28：D-079 UIワークスペース公開受入](quality/ui-workspace-20261128.md)：3×2編成・独立ページ・マトリクス・ライトテーマ、回帰と公開PC／モバイル検証、未検証範囲。

- [2026-11-25：D-053 全スキル一覧](skills/skill-p4-all-skill-catalog-20261125.md)：全収録スキルを編成と独立に検索、元条件と適性を分離、ローカル照合。CI待ち。

## P3：研究結果の取り込み・不確実性の解釈

- [2026-12-07：発動回数条件による未判定の再評価](skills/skill-p3-skill-count-neutral-20261207.md)：比較保留137件の固定・現行照合、39件の追加判定確定（34汎用・5逃げ向け）、残98件の分類（D-092〜094）。公開未反映。

- [2026-11-25：P3.5/P4 カード集約と表示・検索アダプタ](skills/skill-p3-5-p4-suitability-view-20261125.md)：凸別・現在選択・全候補、明示適用・適性・未判定の分離。固定CI成功。

- [2026-11-25：P3.4j D-052初期判定実装](skills/skill-p3-4j-d052-approved-labels-20261125.md)：全881技能の文脈付きラベルと全566カード直接候補結合。固定CI成功。

- [2026-11-25：P3.4i 適用範囲内の比較と評価方式案](skills/skill-p3-4i-scope-local-and-policy-review-20261125.md)：取得済み固定成果物の局所再解析、動的4件の候補と統合判断案。専用CI待ち。
- [2026-11-25：P3.4h 81短窓技能の実用差感度](skills/skill-p3-4h-rank-window-margin-screen-20261125.md)：同一文脈のW/D差と元距離分岐を保った向け候補研究。固定CI成功（7/27/39/45件）。
- [2026-11-25：P3.4f／4g 実データの適性判定案](skills/skill-p3-4fg-label-policy-preview-20261125.md)：98動的技能の文脈別実用差感度、257元論理候補の汎用プレビューと全カード結合。4g・4f固定CI成功。

- [2026-11-25：P3.3b 全566カードの直接取得候補集約](skills/skill-p3-3b-all-card-direct-research-routes-20261125.md)：固定881技能と凸別ヒント・承認済みイベントを元ID／研究候補で接続。固定CI成功（5,434組）。

- [2026-11-25：P3.4e 324元論理候補の文脈別残存経路比較](skills/skill-p3-4e-context-source-logic-20261125.md)：同じ静的文脈で元Invoke/ORと残存条件の一致を確認する研究用候補分類。固定CI成功（257/65/2）。

- [2026-11-24：P3.4d 固定元スキル4件の元AND・Kotlin条件チェッカーとの独立照合](skills/skill-p3-4d-selected-original-source-skill-label-review-20261124.md)：元条件の脚質中立性候補、明示脚質限定、特殊状態近似、距離とスパートの元AND保留を実スキル別に区別。正式ラベルは付けない。
- [2026-11-20：P3.4c 相対差による「～向け／汎用／未判定」3状態の人工判定プローブ](skills/skill-p3-4c-relative-bias-three-state-decision-probe-20261120.md)：汎用に絶対的成立機会の下限を置かない。欠測と差を否定する証拠を区別。元881スキルは製品ラベル未認定のまま。

- [2026-11-19：P3.4a 明示対象外・欠測・部分W/D・同値/逆転の保留を潰さない研究](skills/skill-p3-4a-uncertainty-semantics-20261119.md)：元P2.44の全881スキル研究受領書について、3軸の静的必要条件と固定モデル部分W/D、元AND／近似の未判定理由を分離。製品スコア・P3.4の閾値は未承認。

## P2：スキル発動条件・脚質適合性の研究

- [2026-11-25：P2.61 D-052の承認済み研究範囲受領](skills/skill-p2-61-d052-approved-receipt-20261125.md)：全881件・2,421述語、G6再受領固定CI成功。
- [2026-11-25：P2.60 残42型の最終採否案](skills/skill-p2-60-remaining-condition-review-20261125.md)：既存・追加実験を踏まえた研究終了の判断案。D-052承認済み。
- [2026-11-25：P2.59 時間・順位変動・近傍の同一tick結合](skills/skill-p2-59-joint-dynamic-model-20261125.md)：既存2研究を再現・同時tick結合、未知込みの脚質間比較。専用固定CI成功（未知13,512→2,403）。
- [2026-11-25：P2.58 D-051の暫定研究受領](skills/skill-p2-58-d051-interim-receipt-20261125.md)：全881技能の承認済み研究範囲と候補の重複、元条件・未承認採否を保持。固定CI成功（和集合324）。
- [2026-11-25：P2.57 近傍・ブロック・追い抜きの独立モデル研究](skills/skill-p2-57-native-neighbour-model-20261125.md)：11型元getterの直接観測と元論理の差。専用CI成功（未知9,796→4,802）。
- [2026-11-25：P2.56 時間と順位変動の同一tick研究](skills/skill-p2-56-clock-rank-joint-model-20261125.md)：既存固定32多走者レースで元条件論理の3段階比較。専用CI成功（未知8,084→4,919）。
- [2026-11-25：P2.55 自然スパート・窓の限定研究](skills/skill-p2-55-natural-spurt-sensitivity-20261125.md)：4脚質×2コース×30単走の自然状態観測、元窓の積分。専用CI成功。
- [2026-11-25：P2.54 残42型の研究採否案](skills/skill-p2-54-remaining-condition-decisions-20261125.md)：元経路比較可能性に基づく7/11/3/6/15型の判断案と計算状態6型の元AND精査。固定CI成功・main統合。
- [2026-11-25：P2.53 D-051承認範囲と残存研究の優先経路](skills/skill-p2-53-approved-scope-and-next-routes-20261125.md)：承認範囲の固定照合・残42型の元経路優先度。固定CI成功。
- [2026-11-25：P2.52 34研究省略候補の精査](skills/skill-p2-52-omission-review-20261125.md)：34型の固定共起実測と元全式監査を追加。固定CI成功、34型の専用研究省略はD-051承認済み。
- [2026-11-25：P2.51 全90型研究要否レビュー案](skills/skill-p2-51-condition-review-20261125.md)：D-050でG4再開。型別の判断案・元件数・Checker確認、同一AND共起監査。固定CI #45528705885成功、利用者の個別採否確認は残る。

- [2026-11-25：P2.50 固定881技能のG1～G6研究完了判定](skills/skill-p2-50-gate-acceptance-20261125.md)：既存証拠と追加研究終了理由を明示して研究範囲でPass、P3主工程へ。正式ラベル・採点・実ゲーム発動率は未認定。

- [2026-11-13：事前条件ラッチ初回履歴の感度](skills/skill-p2-15-precondition-history-sensitivity-20261113.md)：現行固定CIで704試行・67技能×脚質セルの仮FALSE感度を再現。元UNKNOWN正本は保持。

- [2026-11-25：P2.49 G6研究範囲補足](skills/skill-p2-49-scope-handoff-20261125.md)：D-049研究省略、元条件保持、その他の未判定、限定W/Dを分離しP3で再計算受領。固定CI成功・main統合。

- [2026-11-25：P2.48 固定文脈と論理的中立候補](skills/skill-p2-48-context-logic-review-20261125.md)：やる気・競馬場・天候・基礎能力の元実装差と全元Invokeの限定論理候補を照合。旧HEAD固定CI成功、D-049で4文脈の詳細研究を除外、方針追記後の主要固定CI成功。

- [2026-11-25：P2.47 G4元述語全出現の採否判断](skills/skill-p2-47-occurrence-dispositions-20261125.md)：元経路・各出現位置・根拠と再検討条件を保持。2,421箇所・90型の固定CI成功、main統合。省略や採点は0。

- [2026-11-24：P2.46 旧32条件の二軸独立整合性検証](skills/skill-p2-46-source32-independent-integrity-20261124.md)：旧#378/#379の数値・順位射影・派生報告SHA検査を現行復旧経路に移植。固定CI成功・main統合。

- [2026-11-24：P2.45 G1/G2/G6横断受入検証](skills/skill-p2-45-gate-cohort-cross-audit-20261124.md)：固定881件の同一性、元ORマスク和、63件理由と未知条件を受領まで照合。固定CI成功・main統合。

- [2026-11-24：期限切れ研究成果の固定SHA再現](quality/pinned-research-regeneration-20261124.md)：#475のキャッシュなし固定5,760レース5点／2,160レース2点のSHA-256一致、15+15分割・P2.31再導出のCI確認。研究値・閾値は変更しない。

- [2026-11-19：固定881アプリスキルの元出典ID・名称の照合不能理由を分類](skills/skill-p2-40-source-gap-identity-ledger-20261119.md)：P2 G1の818元条件照合・63未照合を、元IDの有無、名称矛盾、ヒント名の照合不能などに細分化する読取専用台帳と固定CI。実ゲームにスキルが存在しない証拠やカードの0点・適性にはしない。

- [2026-11-19：P2.44全881スキルのG6→P3研究用3軸／部分W-D／動的条件の隔離受渡し](skills/skill-p2-44-g6-881-three-axis-research-handoff-20261119.md)：元970経路の静的必要条件マスクと元モデル部分W/Dの採用範囲、元近似条件の保留を混同しない。P3受領は固定4成果からの再計算と改竄検査のみ、正式スコアなし。

- [2026-11-19：P2.43スパートANDの元数値3経路監査と元UmaSim近傍乱数近似の検出](skills/skill-p2-43-exact-three-spurt-AND-source-mechanisms-20261119.md)：元203431／204661／210081の元Invoke・条件式を確認、元`infront_near_lane_time`の乱数生成状態を実ゲームの他走者位置観測から分離。

- [2026-11-19：P2.42動的ANDの研究・保留ゲート](skills/skill-p2-42-dynamic-AND-impact-gates-20261119.md)：元UmaSimの順位変化・追い抜き乱数近似とスパート計算状態を分離し、881スキルのP2.41部分研究、元970経路、元3条件型の元条件位置を一致照合。候補選定は実ゲーム発動率やP3採点ではない。

- [2026-11-19：P2.34の69件・P2.36の12件を全881スキルの元ID・距離枝を保持したW/D判断台帳に統合](skills/skill-p2-41-combined-short-window-881-ledger-20261119.md)：条件付き部分根拠81件、芝ダート保留6件、今回対象外794件。異なる距離OR枝の合算、狭順位帯の誤流用、実ゲーム適性・P3採点への昇格を禁止。

- [2026-11-12：装備済みGlobalSimの条件AND成立と元モデル技能イベントを技能×走者×レースでクロス集計](skills/skill-p2-15-equipped-event-opportunity-concordance-20261112.md)：4区分と同一走者のイベント重複を分ける。固定3技能のモデル研究であり、イベント時刻との同一tick証明・元UmaSim実測・ゲーム発動率・P3採点ではない。
- [2026-11-13：固定元UmaSimのcornerNumberと元・GlobalSimのコース区間一致を検証し、既存順位・位置6条件の同一判定時刻ANDへ追加](skills/skill-p2-15-source-corner-full-join-20261113.md)：コース10502の3コーナー番号2/3/4と10504の4コーナー番号1/2/3/4、非コーナー0、境界unknown、事前条件のTRUE履歴を保持。固定8無スキルモデルの元253技能×走者×レース21,252単位で成立3,589→**4,935**、未判定10,450→**8,732**を固定実測。固定GlobalSimモデルの反実仮想論理成立研究で、元UmaSim実技能発動や実ゲーム適性ではない。
- [2026-11-13：既存order_rate同tick順位と新5位置条件を再結合し、絶対順位orderも追加](skills/skill-p2-15-rank-position-full-join-20261113.md)：以前の未判定16,535件は順位を再利用していない母集団。固定3独立モデルエンジンを再利用し、同一判定時刻のAND/OR・preConditions評価を比較し、`order`追加前3,311成立／11,785未知、追加後3,589成立／10,450未知を固定実測。元UmaSimでは両順位条件が無視されるため、モデル条件解釈・実ゲーム発動率・正式採点を分離。
- [2026-11-13：元スキルの未判定16,535件を実観測モデル時刻のInvoke・AND/OR候補経路で診断](skills/skill-p2-15-observed-unknown-route-witness-20261113.md)：7,158件の代表候補が不足1種類、9,377件が2種類以上。候補で頻出するorder_rate・orderは固定UmaSimが判定を無視する条件なので、別のゲーム仕様根拠が必要。cornerやpreConditions履歴は別保留。発動率・正式脚質適性ではない。
- [2026-11-13：元UmaSimの位置由来5条件を、既存distance_rateと同一GlobalSim判定時刻の元AND/ORへ追加](skills/skill-p2-15-source-position-family-join-20261113.md)：元253スキル中83スキルに新5条件があり、元式による観測約1,654万述語事実で21,252技能×走者×人工レースの成立確定が734→778、未判定16,579→16,535。元UmaSimの実レース・発動率・正式脚質適性ではない。
- [2026-11-12：元UmaSim phase_randomの一様抽選値全域と固定GlobalSim判定直前位置の幾何学的交差を解析](skills/skill-p2-15-original-phase-draw-support-20261112.md)：元102スキル／371経路のうち固定32無スキル人工レースで249経路を評価し、15,760経路×走者×レース全単位で抽選値のどの位置でも1回以上の位置交差を確認。元UmaSim実抽選／実発動・公式脚質適性ではない。
- [2026-11-12：実装済み3技能のGlobalSim実抽選窓と同判定時点の順位・距離ANDを3独立エンジンで照合](skills/skill-p2-15-equipped-phase-rank-conjunction-20261112.md)：固定8モデルレースで1,512窓内tickのうち1,383は元モデルの全明示AND成立、129は追加条件不成立。元モデル技能イベント173は別計上。窓内tick・全AND候補tick・走者レース単位の成立・実モデル技能イベントを別集計する。元UmaSim全スキル実測やゲーム発動率ではない。

- [2026-11-12：固定GlobalSimの判定直前順位と距離進行率を同じ走者・時刻で元条件式へ結合する研究](skills/skill-p2-15-source-rank-plus-distance-20261112.md)：無改造／位置計測／順位計測の3独立エンジンの物理値を照合。9/12頭の資料根拠付き順位割合換算を使用するが、対象253スキルのうち順位条件145、8モデルレースで成立確認734→3,085、未判定16,579→12,278。UmaSim自身は順位条件を無視するため実ゲーム仕様の検証ではない。

- [2026-11-12：元条件式の成立機会を「1スキル×1走者×1モデルレース」で集計する研究](skills/skill-p2-15-race-runner-opportunity-20261112.md)：判定時点の真をレース回数と取り違えず、成立・不明・観測時点で全偽・判定時点なしを分離。固定8モデルレースで253技能×84走者＝21,252単位を観測し、734成立／16,579未判定／3,939観測全偽。脚質・コース文脈別の研究値で、実ゲーム確率や正式適性ではない。

- [2026-11-12：固定GlobalSimの判定直前位置を、UmaSim由来のdistance_rate元算式と三値AND/OR判定器へ接続](skills/skill-p2-15-source-distance-rate-real-ticks-20261112.md)：距離進行率のみ実モデル位置から計測し、順位・ランダム窓・他条件は未判定として保持。UmaSimの実レースやゲーム発動率ではない。

- [2026-11-12：元UmaSim全2,162スキルのAND/OR・事前条件履歴・複数Invokeを三値で保持する時系列論理判定基盤](skills/skill-p2-15-whole-tick-logic-20261112.md)：固定元データの全条件式・9,654述語出現を読込。人工的な静的条件と欠測保留の検証であり、動的条件の実測・実発動率ではない。

- [2026-11-12：スキルを実際に装備した固定GlobalSimで実際のモデル抽選窓とスキル判定直前位置を照合](skills/skill-p2-15-equipped-runtime-windows-20261112.md)：元／計測版の技能イベントと物理値を完全照合する研究。UmaSimの抽選・実ゲーム発動率・P3適性ではない。

- [2026-11-12：判定直前走者位置と元phase_random式の固定抽選値0.5における反実仮想](skills/skill-p2-15-pre-skill-position-20261112.md)：固定32モデルレースで元／計測版の位置・速度・体力・レーン一致。実抽選やスキル発動を測定したものではない。

- [2026-11-11：P2.9の二軸W・D=O−Uを75短窓順位候補へ適用する研究](skills/skill-halfphase-two-axis-75-20261111.md)。固定720レースと15＋15シードで元コース・頭数・脚質条件を照合。単一数値や実ゲーム発動率への置換はしない。

- [2026-11-11：前後半ランダム窓と順位条件を持つ87スキル・直接候補75スキルの全件確認](skills/skill-halfphase-rank-feasibility-20261111.md)。既存720レース研究を再利用するP2.28へ進むための条件構造監査であり、発動率や適性評価完了ではない。

- [2026-11-11：全881スキルを入口にした大まかな4脚質比較と研究不足の全件診断](skills/skill-coarse-four-style-review-20261111.md)。判定77件・保留584件・根拠別の内訳を記録。**P2を研究終了とする資料ではない**。

- [2026-11-10：元30スキルの順位変動条件とpriority判定直前の内部順位](skills/skill-change-order-skill-tick-20261110.md)：20順位上昇・10下降、モデル32レースで前tickと当tickの順位キャッシュの時刻を切り分け、実スキル発動率との違いを記録。

- [2026-11-10：順位変動条件の内部順位を直接観測した固定32レース研究](skills/skill-change-order-internal-observability-20261110.md)：元エンジンと計測版の物理値の一致、符号付き内部順位の直接照合、発動率に使えない制約を保存。

### 2026-11-10：旧研究PR #380～#383の現行文書構成への移植

- [125条件型・アプリ照合90型の研究優先度](skills/p2-condition-research-triage-20261110.md)：脚質傾向を検証する価値がある条件と一般化困難な条件を区分。未研究を汎用と断定しない。
- [順位条件と追加必須ANDを含む17件](skills/p2-mixed-rank-deferred-cohort-20261110.md)：部分順位の結果だけをスキル全体へ採用しない。
- [絶対順位・コーナー順位の元経路研究](skills/p2-absolute-corner-source-model-20261110.md)：固定1,440レース、1,632セル、厳密な元抽選条件への対応と検証限界。
- [15＋15シードの方向・頭数安定性](skills/p2-rank-corner-split15-stability-20261110.md)：2,352脚質ペア、逆転・同値・重複プロフィールを分けた研究。
- [非順位条件のモデル可観測性](skills/p2-nonrank-condition-observability-20261110.md)：元の内部状態とリプレイだけで測れる代理値を区別。


| 調べたいこと | 当時の証拠 |
| --- | --- |
| スキル効果説明の全件収録率と未収録36種類 | [2026-11-04固定スナップショット全件監査](skills/skill-effect-coverage-audit-20261104.md) |
| スキル発動条件の分類・サポカ傾向分析の設計 | [明示条件・実質的適性・汎用性を分けた設計案](../explanation/skill-activation-tendencies-design.md) |
| P0 スキル発動条件の全件実測・125条件コード | [UmaSim固定版2,162件の構造監査](skills/skill-condition-inventory-audit-20261104.md) |
| P2 条件同士の組合せと実スキル反例の相談資料 | [固定全件とアプリ818件のAND/OR監査](skills/skill-condition-combinations-audit-20261104.md) |
| P2 順位割合×レース局面の事実モデルと脚質推定の相談 | [2,162件／818件の解釈・条件経路監査](skills/skill-rank-timing-audit-20261104.md) |
| P2 脚質傾向の初版判定・全件監査 | [53スキルの定性推定と保留理由](skills/skill-style-tendency-audit-20261104.md) |
| P2 終盤前方条件のレビュー改訂（v2） | [後方脚質の追い上げを考慮した適性推定](skills/skill-style-late-window-audit-20261105.md) |
| P2 モデル上の順位条件成立率の実験 | [GlobalSim v77：精度・限界・9頭試験](skills/skill-position-probability-simulation-pilot-20261105.md) |
| **P2 固定32条件の2軸・脚質特異性の部分順序監査** | [2026-11-09：第1軸10m順位成立機会と第2軸1地点占有率／一様順位基準を分離し384脚質ペアを検証](skills/skill-specificity32-two-axis-20261109.md) |
| **P2 実際の9頭同時編成を安全にローカル収集する手順** | [2026-11-09：実戦9頭の自分3＋相手6の人数を匿名CSVで検証し、派生結果だけを手元に保存する研究用収集器・テスト](skills/skill-local-roster-intake-20261109.md) |
| **P2 実対人9頭編成の公開観測と、6頭周辺度数からの推定不能性** | [2026-11-09：1レースの同時編成と、3大会相手240頭の分布から計算した数学的上限・下限](skills/skill-real-joint-roster-evidence-20261109.md) |
| P2 観測した脚質構成と9／12頭の感度検証 | [2025年10・12月、2026年1月の240人調査と6コースのモデル実験](skills/skill-position-population-priors-20261105.md) |
| P2 ランダム発動区間の位置条件成立割合（研究用） | [9地点の疎な順位割合から区間平均を近似する手法と限界](skills/skill-position-window-profile-20261105.md) |
| P2 2,160レースの脚質構成・区間・距離・能力差の感度監査 | [固定GlobalSim成果物の実測と自動再計算](skills/skill-position-window-sensitivity-audit-20261105.md) |
| P2 全記録時刻の走行位置を用いた9地点近似の誤差検証 | [72レース・384条件での追い抜き地点と区間集計](skills/skill-position-dense-frame-validation-20261105.md) |
| P2 乱数初期値の違いによる順位条件成立割合の変動 | [シード3／10／15個、分割試行群、レース単位の再抽出](skills/skill-position-seed-stability-20261105.md) |
| P2 実スキルの発動条件と順位モデルの照合 | [53スキルのうち16比較可能・8距離未計測・29未評価とテンポアップの実例](skills/skill-position-source-matched-cases-20261105.md) |
| P2 基礎研究：6コース間の順位傾向の一般性 | [2,160レース・576条件での前方／後方群の方向性と群内序列の反例](skills/skill-position-six-course-generality-20261105.md) |
| P2 実スキルの順位閾値と4局面を用いた基礎研究 | [固定辞書858スキルの順位条件、1,080レースでの終盤後半の脚質順位逆転](skills/skill-position-rank-phase-foundations-20261105.md) |
| P2 固定編成と同一シードによる順位傾向の対照検証 | [1,440レース、終盤後半の逆転と同距離の2コース間の数値差](skills/skill-position-fixed-roster-paired-control-20261105.md) |
| P2 注目馬を固定し相手脚質構成だけ操作する基礎実験 | [5,760レース、前方／後方脚質の人数構成と順位占有割合の対応差](skills/skill-position-focal-opponent-roster-study-20261105.md) |
| **P2 脚質別の発動条件適合性v1.3（6区分）** | [元53スキルすべてを定性的な高／低と判定、部分区間の固定証拠を照合](skills/skill-activation-condition-fit-v1-20261106.md) |
| P2 序盤後半・中盤前後半の順位窓実験 | [2,160レース・68,040走者×区間観測・72/72条件で優位方向一致](skills/skill-position-subphase-fit-20261106.md) |
| **P2 新たな24スキルとアプリ収録先の照合** | [厳密一致17・未収録7、元条件とカード入手経路の区別](skills/skill-rank-band-app-identity-20261106.md) |
| **P2 order_rateの整数順位への厳密換算** | [9頭・12頭の元演算子、全2,162スキル監査、複合AND304経路、未検証条件の保留](skills/skill-order-rate-integer-mapping-20261106.md) |
| **P2 11順位帯×4局面の厳密脚質比較** | [2,160レース、20/44の一方向支持、中団ANDの編成依存、固定元辞書の新規24スキル](skills/skill-position-rank-band-fit-20261106.md) |

## イベント・取得元・公開判定などの監査記録

| 調べたいこと | 当時の証拠 |
| --- | --- |
| 2026-10-29 第三者GitHub DBへの復帰と直接取得保留・製品完成計画 | [現在の主経路・作業の優先度・安全な保留](sources/derived-github-primary-restart-20261029.md) |
| 既存GameTora全件変換器の新カード単位での再利用 | [旧2,488イベント変換器と今回の固定Git blob増分接続](sources/derived-github-canonical-single-card-adapter-20261029.md) |
| **既存カードの実イベントを初めて正式収録するための審査リハーサル** | [4カード・通常8イベント、未承認審査票、1件からの安全な追記](events/phase2-first-event-release-rehearsal-20261030.md) |
| 問い合わせを前提としないイベント公開方式と依存箇所の監査 | [2026-11-02出典別・項目別の再利用検証](events/phase2-no-inquiry-publication-assessment-20261102.md) |
| 新サポカの継続更新と要確認事項を翌日も引き継ぐ台帳 | [カードID単位のGitHub Issue・Git blob追跡・日次再試行](sources/derived-github-daily-pending-ledger-20261029.md) |
| 新カードのGitHub派生JSONから増分レビュー待ちまで | [固定Git blob・未掲載／不正／未変換の分岐と継続保留](sources/derived-github-new-card-review-staging-20261029.md) |
| 構造化GitHub派生イベント559枚の全件変換監査 | [2,488イベントの暫定変換・保留を種類別集計](sources/derived-github-whole-roster-app-draft-audit-20261029.md) |
| 派生JSONの排他的スキルヒント候補（skill_hint_or） | [元のORを複数の確定報酬に誤合算せず結果へ展開](sources/derived-github-exclusive-hint-alternatives-20261029.md) |
| GitHub派生JSONから実アプリの非公開イベント形式へ | [R/SR/SSR 3枚の固定JSONを用いた結果別スキル・連続到達変換](sources/derived-github-app-schema-draft-20261029.md) |
| データの出典と現行イベント収録方針 | [data-sources.md](../reference/data-sources.md) / [GameTora基準とGameWith例外裁定](sources/gametora-baseline-event-policy-20261021.md) |
| SSR30323吾妻のお出かけ解放と経路の限定出典照合 | [見出し6件・両選択肢の解放](sources/official-gametora-azuma-outing-20261028.md) |
| 次に元サイトと比較する既存GameTora旧カード構造別3枚 | [SSR30030／30041／30080の範囲値・3択・打ち切りを出典固定](sources/official-gametora-existing-structural-cohorts-20261028.md) |
| 過去の別工程の調査（現行変換要件ではない）：SSR30322のGameWith結果名 | [3択×大成功／成功、6結果21数値・12ヒントの編集採用](sources/official-gametora-30322-gamewith-result-adjudication-20261029.md) |
| 過去の表示ラベル実験（現行変換要件ではない） | [新SSR2枚のOR3組・結果ラベル0の実Chrome監査](sources/official-gametora-site-outcome-label-evidence-20261029.md) |
| GameToraの新カード共通DOM抽出と非公開イベントDB形式への変換 | [2カード・18パネル・27結果の共通構造投影](sources/official-gametora-generic-new-card-site-projection-20261029.md) |
| 汎用変換器の構造別実Chrome診断（SSR30030・30041・30080） | [全22パネル・2件のヒントID未確証を保留した共通統合・残1件](sources/official-gametora-structural-adapter-audit-20261029.md) |
| 新サポカの検出と既存イベントDBへの増分追加 | [GameTora新カードの追記専用ゲート・完成条件・保留](sources/new-card-event-incremental-intake-20261029.md) |
| GameTora新SSR二枚に四系統の結果別統合を拡大 | [実Chromeの16イベント・27結果・108数値行・18ヒント照合](sources/official-gametora-new-card-unified-live-20261029.md) |
| GameTora本体の数値・ヒント・直接スキル・進行マーカーを結果別に統合 | [SSR30080の4系統厳格結合と非公開ゲート](sources/official-gametora-unified-site-route-draft-20261029.md) |
| GameTora元サイトの結果別進行表示 | [SSR30323二択のお出かけ解放を結果別に実Chrome照合](sources/official-gametora-visible-flow-20261029.md) |
| GameTora本体の直接スキル獲得をヒントから区別 | [非公開の効果判定器と新SSR二枚の実サイト検証](sources/official-gametora-direct-skill-candidate-20261029.md) |
| GameToraヒントIDの局所照合を新SSR二枚へ共通化 | [3カードの元サイト実Chromeと同名・異ID拒否の監査](sources/official-gametora-hint-locality-shared-20261028.md) |
| GameToraヒント行の局所・親DOMで生じる数値IDの誤曖昧判定を修正 | [SSR30080ヒント1件のスキルID解決と元サイト検証](sources/official-gametora-hint-locality-20261028.md) |
| 元GameTora結果別のスキルヒントID・Lv候補 | [独立UmaSim数値IDへの結果別照合と未解決ゲート](sources/official-gametora-site-route-hint-candidates-20261028.md) |
| GameTora元サイトだけを入力とする非公開数値中間候補 | [旧GT非依存の結果別数値変換器と未採用ゲート](sources/official-gametora-site-only-numeric-draft-20261028.md) |
| SSR30080元サイトの経路別12数値と旧固定の不一致 | [実Chromeで4経路を独立抽出し数値差を記録](sources/official-gametora-30080-numeric-drift-20261028.md) |
| SSR30080元サイトの外側3選択肢・内部OR4候補・明示打ち切りの限定照合 | [旧30080の実ChromeのDOM構造検証と未確認ラベル](sources/official-gametora-30080-site-branch-20261028.md) |
| SSR30030／30041の元GameTora画面での数値範囲の限定照合 | [旧2枚の実Chromeで+10/+30・+15/+45を確認](sources/official-gametora-old-range-direct-site-20261028.md) |
| 既存SSR30001のGameTora本体とスキル＋非スキルの実統合イベントJSON照合 | [5イベント・9経路・36報酬記載](sources/official-gametora-30001-combined-app-parity-20261028.md) |
| 既存SSR30001のGameTora本体と非スキル効果の実アプリ用投影の照合 | [9経路・非スキル効果31/31件](sources/official-gametora-30001-app-effects-parity-20261028.md) |
| 既存SSR30001のGameTora本体と実アプリ用スキルイベント投影の照合 | [5イベント・9経路・スキル報酬5件](sources/official-gametora-30001-app-schema-parity-20261028.md) |
| 既存変換済みGameToraデータと元サイト直接取得の等価性検証 | [SSR30001の5イベント9経路と8未分類数値](sources/official-gametora-existing-normalized-parity-20261028.md) |
| GameTora本体直接取得・不足する選択肢文言の出典検証 | [公式サイト直接取得の限定実証](sources/official-gametora-direct-feasibility-20261027.md) / [GameWithの選択肢だけ補完・新SSR閲覧](sources/official-gametora-choice-label-and-new-cards-20261027.md) |
| 公開時のイベント監査・権利 | [checker-public-catalog.md](../how-to/checker-public-catalog.md) / [event-data-acquisition-rights-20261019.md](../decisions/event-data-acquisition-rights-20261019.md) |
| 実装コマンド | [poc/README.md](../../poc/README.md) |
| PR別の作業履歴 | [development-history.md](../history/development-history.md) |
| 仕様とコード／テストの整合性監査 | [初回スポット監査（2026-10-22）](quality/decision-implementation-consistency-audit-20261022.md) |
| 編集採用済みのGameWith数値事実と未確証の連続経路 | [Phase 2・独立編集台帳](events/phase2-adjudicated-numeric-fact-intake-20261022.md) / [4SSR全20件の追加採用](events/phase2-three-ssr-final-editorial-adoption-20261022.md) / [連続12段階の手動再現・遷移監査](events/phase2-four-ssr-chain-manual-replay-20261022.md) |
| 通常8イベントの公開スキーマ候補と署名前チェック | [Phase 2・公開候補8件](events/phase2-eight-release-schema-candidate-20261023.md) |
| GameTora全件の短見出しの出典SHA結合 | [Phase 2・見出し一括編集](events/phase2-gametora-short-title-intake-20261023.md) |
| 個別の数値・例外・出典検証 | `docs/phase2-*.md` や `docs/*-audit*.md` の該当文書 |
| 整理前の全文保存 | [archive/](../archive/) |

## 履歴と現行の区別

- [移行前のstatus.md全文](../archive/status-through-20261105.md)：2026-11-05以前のPR別作業ログと当時の現状説明。**現在値ではない**。
- [移行前のroadmap.md全文](../archive/roadmap-through-20261105.md)：初回公開前後の工程判断・旧優先順位。**現在の作業順ではない**。

以前の入口に進捗が入り込んでいたため、2026-10-21に原文をアーカイブした。

- [旧 AGENTS.md の全文](../archive/agents-handoff-20261021.md)：PRごとの引き継ぎ・数値は**旧記録**。現在のAI指示に使わない。
- [旧 README.md の全文](../archive/readme-before-20261021.md)：旧GameWith-first方針や当時のプレビュー情報も履歴として保存。
- [旧 roadmap.md の全文](../archive/roadmap-progress-log-20261021.md)：各PRの時系列数値と当時のロードマップ。最新の優先順位ではない。

詳細監査文書そのものは削除・一律移動しない。各監査の固定ソース・コミット・対象版という証拠を維持するため。過去の方針を記す文書には必要に応じて冒頭注記を置く。

- [Phase 2・SSR30321の全5件編集採用と非公開通常草稿](events/phase2-30321-editorial-adoption-20261022.md)

- [SSR30080の1行→3択・非公開補正](events/phase2-30080-three-choice-editorial-repair-20261022.md)

- [SSR30221のGT欠損連続3段階をGameWithで数値採用](events/phase2-30221-missing-chain-editorial-intake-20261022.md)

- [SR20075欠損連続初段階のGameWith数値採用](events/phase2-20075-first-chain-gamewith-numeric-adoption-20261022.md)

- [SSR30240 GameWith未掲載の具体的保留とU-tools単独数値候補試験](events/phase2-30240-gamewith-gap-utools-only-replay-20261022.md)

- [Phase 2・重点28イベントの公開受け入れブロッカー](events/phase2-priority-release-readiness-20261022.md)

- [4SSRの通常8件・16択の公開前レビューと仮表示](events/phase2-eight-standalone-event-display-review-20261022.md)

- [Phase 2・通常8イベントをlocalhostのブラウザで非公開の選択検証](events/phase2-eight-standalone-local-interactive-review-20261023.md)

- [Phase 2・GitHub Pagesで通常8イベントを操作する試用画面](events/phase2-eight-pages-browser-preview-20261023.md)

- [Phase 2・GameTora 2,488イベントの署名前レビューキュー](events/phase2-gametora-unsigned-release-review-20261023.md)

- [Phase 2・固定GTスキル辞書の根本原因とGameTora／Checker例外の統合](events/phase2-source-exception-overlay-20261023.md)

- [Phase 2・SSR30080/6の3択を非公開本番実行形式に補正](events/phase2-30080-private-runtime-overlay-20261023.md)

- [Phase 2・固定GameTora 2,488＋追加通常8件の非公開統合イベント候補](events/phase2-integrated-2496-private-runtime-20261023.md)

- [Phase 2・2,496件を公開用スキルローダーへ非公開で通す全件検査](events/phase2-integrated-private-loader-acceptance-20261023.md)

- [Phase 2・連続12段階のGitHub Pages手動到達プレビュー](events/phase2-chain-pages-manual-review-20261023.md)

- [Phase 2・SSR30221（KFCサトノダイヤモンド）の連続3段階を試用に追加](events/phase2-30221-chain-pages-preview-20261023.md)

- [Phase 2・連続イベントの選択ルートを到達チェックなしで試す](events/phase2-chain-ordinary-continuation-planner-20261023.md)

- [Phase 2・5SSRの15連続段階を非公開2,511全イベントへ統合](events/phase2-private-2511-chain-loader-20261023.md)

- [Phase 2・2,511件統合後に残る固定出典差異20位置の照合](events/phase2-2511-residual-source-gaps-20261023.md)

- [Phase 2・SSR30301の「足任せ」通常ヒントと連続イベント資料差の裁定](events/phase2-30301-gt-hint-vs-checker-event-20261023.md)

- [Phase 2・Checker未対16位置のスキルID影響と調査優先順位](events/phase2-remaining-checker-skill-impact-20261023.md)

- [Phase 2・SSR30180「あなたを想って」のスキル報酬補完](events/phase2-30180-special-cornering-2512-20261023.md)

- [Phase 2・Checker P1条件付き結果4位置のスキル影響監査](events/phase2-four-p1-conditional-result-review-20261023.md)
- [Phase 2・P1元見出し4位置の「共通3＋海外1」ハッシュ同定](events/phase2-p1-title-key-crosscheck-20261023.md)
- [Phase 2・L'Arcイベントの置換と佐岳メイR/SSR海外専用の非スキル数値台帳](events/phase2-p1-larc-replacement-and-mei-overseas-20261023.md)
- [Phase 2・非スキル効果スキーマと佐岳メイ海外限定R/SSR結果の技術試作](events/phase2-nonskill-outcome-runtime-20261024.md)
- [Phase 2・GameTora全2,488イベントの非スキル数値・受け手・結果構造全件監査](events/phase2-gt-whole-nonskill-effect-audit-20261024.md)
- [Phase 2・GameTora固定 `all_stats` 68記載の5能力展開と2,220件の構造試作](events/phase2-all-stats-five-attributes-20261024.md)
- [Phase 2・非公開2,512件へGT非スキル2,220件を元結果の番号照合で結合](events/phase2-private-2512-skill-nonskill-join-20261025.md)
- [Phase 2・固定GT121状態操作を候補として分岐に導入し、非スキル構造2,288件へ拡張](events/phase2-gt-status-operation-adoption-20261025.md)
- [Phase 2・GTランダム能力値18記載の対象未確定処理と2,306件の数値・状態構造化](events/phase2-gt-random-stat-targets-20261025.md)
- [Phase 2・GTグランドライブ最少パフォーマンスと最大体力までの回復：2,309件の非公開構造化](events/phase2-grand-live-lowest-and-full-energy-20261025.md)
- [Phase 2・GT連続イベント結果別打ち切り109記載の厳格照合と2,395件の非公開構造化](events/phase2-gt-chain-end-outcome-proof-20261025.md)
- [Phase 2・GTの同一対象への複数数値効果を元出典の順序で保持し2,402件を構造化](events/phase2-gt-ordered-repeated-numeric-effects-20261026.md)
- [Phase 2・GTの同一状態操作の反復を元順序で保持し2,404イベントを構造化](events/phase2-gt-ordered-repeated-status-effects-20261026.md)
- [Phase 2・3カードの条件付きセグメント8結果を元ガードIDで隔離・非公開照合](events/phase2-gt-conditional-segment-guard-review-20261026.md)
- [Phase 2・GT連動数値範囲15記載を調査しSSR30028の能力値＋ヒントLv2結果を非公開統合](events/phase2-gt-coupled-range-numeric-outcomes-20261026.md)
- [Phase 2・GT30030/30041の数値のみの低／高結果を厳格に2分割し非公開2512イベントへ限定統合](events/phase2-gt-nonskill-only-range-pair-20261026.md)
- [Phase 2・SSR30010の賢さ低／高とヒント2択を既存4排他的結果で同期](events/phase2-gt-30010-correlated-or-20261026.md)
- [Phase 2・SSR30090絆±5の2結果と両方の連続打ち切りを厳格照合](events/phase2-gt-30090-terminal-bond-20261026.md)
- [Phase 2・未対応84件の原因別一括分類とU.A.F.全15競技の共通変換](events/phase2-gt-batch-cohort-uaf-20261026.md)
- [Phase 2・大豊食祭の野菜とシナリオ14秘密素材を共通型で一括変換](events/phase2-scenario-resources-batch-20261026.md)
- [Phase 2・タッカー翌ターン得意率と保科温泉入浴券・次回超回復の22イベント一括変換](events/phase2-gt-contextual-batch-20261026.md)
- [Phase 2・レジェンズの全員／選択相手の指南ゲージ9イベントを共通変換](events/phase2-legends-gauge-batch-20261026.md)
- [Phase 2・お出かけ連続イベントの解放／打ち切り14イベントを一括変換](events/phase2-outing-unlock-terminal-batch-20261026.md)
- [Phase 2・2026-10-26現行UmaSimサポカ563→566枚の差分と公開ローダー監査](sources/phase2-current-roster-566-audit-20261026.md)
- [Phase 2・2026/10/26追加サポカ3枚の通常ヒント14件・数値スキルIDとイベント未収録の独立照合](events/phase2-20261026-new-card-skill-event-scope.md)
- [固定GameTora／UmaSim出典の継続更新手順と日次差分監視](../how-to/upstream-refresh-operations.md)
- [出典候補の全件GTイベント・UmaSimカード／数値スキル辞書preflight（2026-10-27）](sources/upstream-full-source-preflight-20261027.md)
