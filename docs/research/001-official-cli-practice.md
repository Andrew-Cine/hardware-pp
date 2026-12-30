# EXP-001 · 用官方 CLI 验证 555 呼吸灯工程

**关闭并重开工程后，设计规格、原理图网表和 79 个实体焊盘的网络逐一相符。** 其中 4 个焊盘共用一个脚号。按位号和脚号查预期网络后，还要逐个检查实体焊盘，不能去重后再验收。

**证据来源**：作者提供的《嘉立创 EDA 专业版官方 CLI 技术实验报告》（实验 2026-12-28 至 29 日，复盘 12 月 30 日）。本文为脱敏摘要，整理时未重跑 EDA 或独立核验工程包。[官方练习](https://oshwhub.com/activities/ai-hardware-tool-ecosystem)计入 T02，不是 HardWare++ 生成的工程，不计入 [M1 或产品族验收](../../ACCEPTANCE.md)。

## 环境与样板

- Windows x64，大陆版嘉立创 EDA 专业版，CLI 与桥接 `4.1.140.8cc86230`，编辑器 `4.1.140`，半离线模式 `HALF_OFFLINE`。使用[官方 CLI Skill 固定版本](https://github.com/easyeda/easyeda-cli-skill/commit/0bbcd31e0903db6b4ca2db35129d8a68fea27bb0)。Python 组织规格和比对结果，JavaScript 通过 CLI 在编辑器内执行。
- Rev A：单节锂电池供电，Type-C 充电，TLC555 定时，运放与晶体管驱动 LED。1 张原理图，1 块 45.72 × 30.48 mm 双层板。未做仿真、投板、通电或充放电测试，不能据此判断实板功能或充电安全。

## 从磁盘重开后的检查结果

| 检查对象 | 方法 | 报告结果 |
| --- | --- | --- |
| 原理图规则 | `sch_Drc.check(true, false, true)` | 返回 `[]`，无错误或警告；报告中的 ERC 指此项 |
| 网络一致性 | 规格 → `sch_Netlist.getNetlist()` → PCB 组件 `getAllPins()` | 28 个位号、19 个命名网络，76 个原理图引脚对应 79 个实体焊盘，逐个匹配 |
| PCB 规则 | `pcb_Drc.checkDetailed({includeGroups:true})` | `state=passed`，8 组共 0 项违规 |
| 未连接 | `pcb_Document.getRatlines({limit:500})` | `total=0`，`hasMore=false` |
| PCB 结构 | 回读图元 | 138 条走线、23 个过孔、2 个铺铜区 |
| 源格式 | 关闭后分别对原理图、PCB 和默认面板执行 `format validate` | 最终合计 0 错误、2 警告、2 信息；仍有默认画布和跨文档引用提示 |

**76 为什么不是 79？** Type-C 座 J1 的 4 个外壳固定焊盘都标为 `7`，原理图只计 1 脚。只比较脚号集合，即使其中一个焊盘接错网络也可能看不出来。验收应先检查位号、脚号集合及封装预期的焊盘数量，再逐个核对网络；显式未连接与缺失数据要分开处理。

## CLI 能力矩阵

以下只描述这次样板的操作。API 名省略 `eda.` 前缀；不能将该版本的调用结果视为其他工程的默认行为。

| 环节 | 实际操作 | 不能由此推断 |
| --- | --- | --- |
| 建工程 | `doctor` 检查连接与版本，后台会话调用 `dmt_Project.createProject()`，按路径重开并查询默认文档树 | 所有版本都有同名图页；从空树显式建板已验证 |
| 选件、连线 | `lib_Device.search()` 检索并人工辨别同货号候选；放置后按 `sch_SourcePin.getGeometry()` 的实际端点连线 | 首个命中一定正确；完全离线也可检索 |
| 写入、回读 | 批量写入后先 `sch_SourceDocument.waitForPersistReady()`，再在活动原理图等待 `sch_Document.waitForAllDocsConsistent()` | 文件落盘即代表网表刷新；顶层 `ok` 即代表每步成功 |
| PCB 同步 | 确认同板的目标 PCB 为空，调用 `pcb_Document.importChanges(sch.uuid, true)` 后回读 28 件 | 可对已有人工布局直接应用变更或保留原有布线 |
| 布局、布线 | 设计者给出坐标、拐点、层和过孔；脚本生成图元、重铺铜后复查 | 已验证内置自动布局布线、原生复用块或批量变体生成 |
| 导出 | 导出 BOM、PNG、Gerber；中文 BOM 按货号合并为 23 组、28 件 | 三维渲染图是 STEP 模型；ZIP 完整即通过制造审核 |

## 两次容易误判的成功

1. **飞线清零，DRC 仍失败。** 铺铜后仍有 SW 过孔与邻线间距违规。调整过孔、重铺铜并重新检查后才通过。飞线和 DRC 必须分别取证。
2. **DRC 通过，PCB 源格式仍有 4 个错误、4 个警告、1 条信息。** 原实验备份后在候选副本中用本地 Python 补齐缺失字段、清理已确认失效的铺铜缓存，校验后复开再查。这不是 CLI 自动修复。不可把样板专用修复套用到其他工程，也不能只看命令退出码；应读取 `value.ok`、`summary` 和 `problems`。

下一步按 [M1 隔离工程验收表](../../ACCEPTANCE.md#m1) 在单路、四路 LED 工程独立验证。复用上述检查方法，不复用固定坐标、工程标识或清除旧图元的脚本。
