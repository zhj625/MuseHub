# 开发与测试

## 代码结构

| 位置 | 作用 |
| --- | --- |
| `build.ps1`、`src/icon.ps1` | 校验固定版本的 SDK，绘制独立图标，用 .NET Framework C# 编译器生成 Windows x64 程序 |
| `src/Host.cs`、`src/Accounts.cs`、`src/Relay.cs` | 桌面窗口、账号对应的 WebView2 配置、网页与本地工作台之间的消息处理 |
| `src/messages.js`、`src/flow.js`、`src/delivery.js` | 会话数据、投递、回执、回复找回和诊断 |
| `src/taskRuntime.js`、`src/dispatch31.js` | 本地运行审计及全局发送队列；未确认发送需核对，不在重启后重放 |
| `src/project32.js`、`src/artifact32.js` | 版本化项目资料授权、来源范围保护、用户主动整理与验收本地成果 |
| `src/roles32.js`、`src/workflows32.js` | 组内角色能力声明及受成员范围约束的协作配置模板 |
| `src/adapters33.js`、`src/template33.js` | 适配器能力与既有调度许可、严格结构的工作流交换与明确映射 |
| `src/resource33.js`、`src/history33.js` | 本机聚合资源诊断、同步临时历史索引与等价回退 |
| `src/groups.js`、`src/collaboration.js`、`src/topics.js` | 收件人选择、协作模式、话题和资料 |
| `src/Provider.cs`、`src/providers.js` | 可选的外部文字接口，使用当前 Windows 用户保护配置 |
| `src/Reading.cs`、`src/reading.js` | 文档提取、预览、阅读样式与后台通知 |
| `src/Transfer.cs`、`src/seal.js`、`src/transfer.js`、`src/viewer.html` | 加密交接、本地预览与离线阅读器 |

## 本地测试

在 Windows 桌面会话中执行下列命令。编译时请先退出当前项目目录里的运行实例，避免输出文件被锁定。

```powershell
.\build.ps1 -Offline # 已有依赖；空白环境首次需显式 -FetchSdk
.\tests\check.ps1
```

测试脚本会生成小型文档样例，依次启动 11 次隔离测试。每次通过独立的 `build\sandbox-*` 数据目录执行，日志和模拟截图写入 `build\`。不需要真实账号、Cookie 或接口密钥。PDF 测试需要本机的 Windows PDF 文本筛选器。

| 标志 | 验证范围 |
| --- | --- |
| `--smoke` | WebView2 初始化与本机消息通信 |
| `--ui` | 独立项目图标、各个标签页、私聊草稿和模拟群聊 |
| `--recovery` | 页面中断与空白页恢复 |
| `--isolation` | 同一模拟站点下的独立配置与重新打开 |
| `--batch` | 启动加载、私聊隔离、群聊发送、取消、部分重试和无回复处理 |
| `--verify` | 预约、删除、恢复、群成员变更与本地资料 |
| `--upgrade` | 实时预览、找回、并行、指挥官、话题、文档、模拟外部成员和离线交接 |
| `--storage301` | 备份完整性、缺失和损坏状态保护、提交中断、文件冲突与恢复；不打开账号页面 |
| `--runtime31` | 本地模拟并发、账号/槽位排他、排队取消、停后活跃保护、指挥官重复成员、持久记录、迟到回复、兼容恢复；重启仅以序列化/迁移模型验收 |
| `--product32` | 项目资料显式范围及隔离，角色与协作模板，实际模拟任务生成成果、手工证据和本地持久化，以及兼容恢复模型 |
| `--product33` | 本地 WebView2/接口模拟/手动适配器、原生确认取消零提交、模板预览与映射、队列/真实聚合内存、范围历史等价；16/32 为合成调度动作，不是实际开网页或模型生成 |

可另用 Node.js 22 或更高版本运行 `node tests/model.js`、`node tests/startup301-node.js` 和 `node tests/performance-benchmark.js`、`node tests/dispatch31-node.js` 和 `node tests/task-runtime-model.js`，检查数据迁移、启动保护、合成渲染输出一致性、队列及任务状态模型；另可运行 `node tests/project32-node.js`、`node tests/artifact32-node.js`、`node tests/roles-workflows32-node.js` 检查项目范围、成果证据与模板模型；新增 `node tests/adapters33-node.js`、`node tests/template33-node.js`、`node tests/resource33-node.js`、`node tests/history33-node.js` 评估合成能力/交换/指标/历史等价性。自动回归不访问真实 Muse 网页或外部模型。未列入回归的 `--login` 和 `--probe` 涉及联网，常规贡献无需运行。

本地模拟网页使用延迟定时器；后台渲染及系统负载可能影响迟到回复验收的固定等待时限。3.3 独立公开候选的 runtime31 首轮晚回复断言失败，同一编译产物连续三次独立复跑通过，首轮原因未能确定；应保留首轮失败日志并按实际结果区分时序波动与可复现回归，不把复跑结果写成首轮成功。

## 贡献

提交前检查 `git diff --cached` 中是否包含与改动无关的资料。只附模拟数据或经核对的最小复现。涉及发送逻辑时，应验证收件范围、停止、未确认送达和重复回复。涉及存储时，应验证原配置保留，且不会将网页登录信息或密钥导出。

## 3.3.1 维护差分

准备独立的、未修改的公开 3.3.0 源码目录，不需要旧 EXE、浏览器资料或真实数据。下列命令只运行合成 Node 源码契约。将 BASELINE 替换为该目录的实际路径。

```powershell
$baseline = 'BASELINE'
node tests/lean33-contracts-node.js "$baseline/src" src
node tests/lean33-dispatch-adapter-equivalence.js "$baseline"
node tests/lean33-template-merge-equivalence.js "$baseline/src"
$env:MUSEHUB_LEAN33_BASELINE_SRC = "$baseline/src"
node tests/lean33-ui-resource-equivalence.js
node tests/lean33-perf-contracts.js
```

模板/路径/秘密拒绝样例均是刻意构造的合成负例，不是用户记录或有效凭据。原 3.3 固定等待时序存在一次未确定原因的波动，3.3.1 改为只读精准回执最长 8 秒，保留一次恢复、再次 0、提交数和唯一性检查。原安全边界不变。纯重构净减 439 B；有序看板回退防退化 +925 B，总体 +486 B（按规范化生产源码统计），并非 50% 减码。不可把本机模拟速度解释为实际模型或网络性能。

## 3.4 系列隔离测试

公开源码保留实际可用的合成测试入口。按该版本 tests 目录和 Host.cs 支持参数运行对应 --ui340、--ui341 或 --quota341 至 --quota347（入口随版本增加，不存在的参数不应调用）。这些用本地模拟页面、独立 sandbox、合成账户，不需要真实登录或密钥。脚本检查固定SDK、独立M图标；产物写入忽略的 app/build，不提交。真实官网可用性和额外字段可能变化；不得把隔离结果冒称当前真实服务成功。
