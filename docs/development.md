# 开发与测试

## 代码结构

| 位置 | 作用 |
| --- | --- |
| `build.ps1`、`src/icon.ps1` | 校验固定版本的 SDK，绘制独立图标，用 .NET Framework C# 编译器生成 Windows x64 程序 |
| `src/Host.cs`、`src/Accounts.cs`、`src/Relay.cs` | 桌面窗口、账号对应的 WebView2 配置、网页与本地工作台之间的消息处理 |
| `src/messages.js`、`src/flow.js`、`src/delivery.js` | 会话数据、投递、回执、回复找回和诊断 |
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

测试脚本会生成小型文档样例，依次启动 8 次隔离测试。每次通过独立的 `build\sandbox-*` 数据目录执行，日志和模拟截图写入 `build\`。不需要真实账号、Cookie 或接口密钥。PDF 测试需要本机的 Windows PDF 文本筛选器。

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

可另用 Node.js 22 或更高版本运行 `node tests/model.js`、`node tests/startup301-node.js` 和 `node tests/performance-benchmark.js`，检查数据迁移、启动保护与合成渲染输出一致性。自动回归不访问真实 Muse 网页或外部模型。未列入回归的 `--login` 和 `--probe` 涉及联网，常规贡献无需运行。

## 贡献

提交前检查 `git diff --cached` 中是否包含与改动无关的资料。只附模拟数据或经核对的最小复现。涉及发送逻辑时，应验证收件范围、停止、未确认送达和重复回复。涉及存储时，应验证原配置保留，且不会将网页登录信息或密钥导出。
