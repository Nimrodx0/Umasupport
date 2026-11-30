# 旧公開保留25イベントのGameTora限定取得・収録（2026-11-30）

[D-080](../../decisions/log.md#decision-d-080)に基づく7カード限定の個別補完。旧固定版とGameWithの編集記録は履歴として保全するが、現行GameToraの正しい取得とスキル経路解釈が成立したとき他サイトとの一致を必須にしない。

## 観測

[初回取得](https://github.com/Nimrodx0/Umasupport/actions/runs/46334074050)・[追加診断](https://github.com/Nimrodx0/Umasupport/actions/runs/46334224529)・[GameToraのみの事実変換と3カードのHTML／JSON照合](https://github.com/Nimrodx0/Umasupport/actions/runs/46336644625)。buildId `YPLOSdvvNw27c516AQvYw`、robots判定・6秒間隔・拒否時停止。元JSON／原文／画像は保存しない。

| ID | 保留数 | 観測・処置 |
| --- | --- | --- |
| 30318 | 5 | 通常29/30、連続1343～1345。D-073変換・固定辞書検証 |
| 30319 | 5 | 通常137/138、連続1346～1348。同上 |
| 30320 | 5 | 通常243/244、連続1349～1351。同上 |
| 30321 | 5 | 通常185/186、連続1352～1354。同上 |
| 30080 | 1 | 現行special 1410、type ny、meaningless_choices true、履歴0、単一無ラベル結果、skill:201591 Lv3。既存イベントとの名称重複なし。実操作選択肢数は推定せずspecial-triggerの候補として投影 |
| 30221 | 3 | HTML内データとカード別JSON一致、random2件（107/108）は既収録。arrowsなし |
| 30180 | 1 | HTML内データとJSON一致、random11・special0・dates_random5、全16件の名称が既収録に一対一対応。新規対象なし |

[30080限定検証](https://github.com/Nimrodx0/Umasupport/actions/runs/46337036053)はsource body SHA `99208cd58685db9ff1f68269b405df379033079e260ca0e7b581b22efd6c55f8`、現行辞書・イベントSHA・実coreの条件付き候補1経路を確認。非スキル効果3件はスキル経路の部分収録から除外。特殊イベントの出現確率・実ゲームの全件性は検証対象外。

## 公開

4カード20件は[#606](https://github.com/Nimrodx0/Umasupport/pull/606)のplan・Core・文書CIに合格、main `89f37e2c` 統合。[公開run](https://github.com/Nimrodx0/Umasupport/actions/runs/46337133385)で2バッチを非破壊追加しrevision 3、head `d37c03d8b111de1f08344dc4482272b6fd345f25`、568カード2541件。公開Rawのmanifest・固定snapshot・承認SHAを確認。同runの公開Chromium受入も成功。30080の追加はD-077の個別訂正として[#608](https://github.com/Nimrodx0/Umasupport/pull/608)のplan・Core・文書CIを通過し、main `a553a3bd` に統合。[公開・受入run](https://github.com/Nimrodx0/Umasupport/actions/runs/46337644823)で既存10イベントと他の全カードを維持し、revision 4、head `4329fb15e3d5dad6c681abe61d1506dadda6a037`、snapshot `c36ef67aeea96750ab6b063efd05d22b8014bcc6`、568カード2542件を公開。公開Raw・通常入口Chromiumで固定snapshot・承認SHA・イベントID全件・回帰を照合済み。合計21件を正式収録。公開データの最新状態・検証結果は[status](../../project/status.md)を参照する。

4件は現行GameToraに未掲載であり不存在の証明ではない。他サイトを探し回ること、旧GameWith値で埋めることはD-080の今回の採用条件外。実ゲーム全体の正確性、第三者許諾、物理端末受入は別。
