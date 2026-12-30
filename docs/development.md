# MuseHub 4.1.0 开发与测试

### 4.1 官网私聊回归

普通私聊完整显示官网原生 WebView；其控制器不进入旧转发槽、绑定令牌、回复监听或本地历史自动导入。账号配置与 profile 不搬移，群聊使用原独立控制器及安全确认。验收必须以本地合成官网网页覆盖账号切换、完整原生页面、窗口/弹窗布局、群聊返回及状态隔离，不在公开测试访问真实账号或发送真实消息。

```powershell
node tests/direct410-data-node.js
node tests/privateSessions-recovery-node.js
# 同时验证 4.0.4 源码能读取 4.1 的旧数据兼容格式
git worktree add --detach ..\MuseHub-baseline-v4.0.4 v4.0.4
node tests/direct410-data-node.js ..\MuseHub-baseline-v4.0.4\src
node tests/lean33-contracts-node.js ..\MuseHub-baseline-v4.0.4\src src
```

最终 4.1.0 公开构建在确切冻结的源码和 EXE 上通过 `--official410`、`official410-group-node.js`、`privateSessions-recovery-node.js`、`sessions40-node.js`、`quota347-node.js`、`direct410-data-node.js` 与 4.0.4 完整业务差分。实际 Windows 试验证明默认官网私聊、账号独立原生页面、群组与旧记录切换、宽/窄窗口和草稿保持，未发真实请求。两种本机便携包分别通过 11/10 个文件及 SHA 完整校验，不上传包。正式私版实际正常官网文档与输入区已确认可用；没有发真实测试消息。禁止上传真实官网页面截图、用户上下文、数据、凭据或私用构建。

```powershell
.\app\MuseHub.exe --official410
node tests/official410-group-node.js
node tests/sessions40-node.js
node tests/quota347-node.js
```

本版公开合成截图：宽窗 shell 1708×960、独立网页 1384×960，按经实际验证的右侧视口 (324,0) 无缩放组合；窄窗 shell 400×763、独立网页 400×715，按 (0,48) 组合。原始 shell/native PNG 保留，群聊/本地记录原图不重绘。两种组合仅为真实隔离构建的两WebView画面拼合，不是整个真实桌面的截图，也不是实际官网账号界面。


本仓库为公开历史源码，代码使用 MIT 许可证，自 3.4.13 起采用现有原 Muse 图标（见 [权利说明](../ASSET-NOTICE.md)）。所有测试使用隔离本机合成数据，正式 App 的 data/profile、真实凭据、聊天及任何未授权的其他私人资产不得进入开发验证或 Git 历史。

## 目录

- `src/`：C# WinForms/WebView2 宿主与本地数据/绑定保护；HTML、CSS、JavaScript 工作台、任务/项目/协作和额度呈现。
- `tests/`：合成网页、模型及实际 Windows WebView2 隔离验收；不存在真实账号资料。
- `build.ps1`、`src/icon.ps1`：固定并校验 WebView2 SDK，校验并原样使用两份经明确授权的图标，离线编译。
- `package-portable.ps1`：校验原 Muse 嵌入资源及权利说明、文件清单和版本，生成本机便携 ZIP；不自动上传。
- `docs/`：使用说明、第三方参考和正式发布流程。

## 构建

Windows x64、.NET Framework 4.8、PowerShell 5.1，安装 Microsoft Edge WebView2 Runtime。首次明确获取 SDK：

```powershell
.\build.ps1 -FetchSdk
# 已有完整依赖时
.\build.ps1 -Offline
```

构建核验 SDK SHA-256，输出到 app 和 build。运行 DLL 的许可/通知一并获取。不要把这些产物、日志或图像测试输出提交到 Git。

## 实际 Windows 隔离验证

```powershell
.\tests\fixtures.ps1
.\app\MuseHub.exe --smoke
.\app\MuseHub.exe --ui
.\app\MuseHub.exe --isolation
.\app\MuseHub.exe --verify
.\app\MuseHub.exe --recovery
.\app\MuseHub.exe --batch
.\app\MuseHub.exe --upgrade
.\app\MuseHub.exe --storage301
.\app\MuseHub.exe --runtime31
.\app\MuseHub.exe --product32
.\app\MuseHub.exe --product33
.\app\MuseHub.exe --ui340
.\app\MuseHub.exe --ui341
.\app\MuseHub.exe --quota341
.\app\MuseHub.exe --quota342
.\app\MuseHub.exe --quota343
.\app\MuseHub.exe --quota344
.\app\MuseHub.exe --quota345
.\app\MuseHub.exe --quota346
.\app\MuseHub.exe --quota347
.\app\MuseHub.exe --private3415
.\app\MuseHub.exe --private3415-storage
.\app\MuseHub.exe --ui3416
.\app\MuseHub.exe --shell400
.\app\MuseHub.exe --accounts400
.\app\MuseHub.exe --workspace400
.\app\MuseHub.exe --settings400
.\app\MuseHub.exe --sessions400
```

所有上述模式均在 build/sandbox 独立本机数据目录。不要同时执行同一个模式。模式保留历史名称，以回归既有行为；--quota347 包含当前实际本地同源合成订阅读取、账号/队列与按钮、周额度与额外字段隔离、日期-only、取消及旧权限。模拟成功不代表真实官网保证可用。真实服务读、发送和订阅必须仅在用户合法授权范围内，不能以真实账号作为常规开发测试。

## Node 和历史差分

```powershell
node tests/model.js
node tests/startup301-node.js
node tests/task-runtime-model.js
node tests/dispatch31-node.js
node tests/project32-node.js
node tests/roles-workflows32-node.js
node tests/artifact32-node.js
node tests/adapters33-node.js
node tests/resource33-node.js
node tests/template33-node.js
node tests/quota341-node.js
node tests/quota342-node.js
node tests/quota343-node.js
node tests/quota344-node.js
node tests/quota345-node.js
node tests/quota346-node.js
node tests/quota347-node.js
node tests/history33-node.js
node tests/privateSessions-model-node.js
node tests/privateSessions-recovery-node.js
node tests/private3415-bridge-node.js
node tests/private401-preflight-node.js
node tests/accountScope3416-node.js
node tests/accounts400-node.js
node tests/sessions40-node.js
```

差分测试需要另建未修改的公开 v3.3.0 基线源码，指定实际可用路径，不需要旧 EXE、浏览器资料或任何真实数据。

```powershell
git worktree add --detach ..\MuseHub-baseline-v3.3.0 v3.3.0
$baseline = '..\MuseHub-baseline-v3.3.0'
node tests/lean33-contracts-node.js "$baseline/src" src
node tests/lean33-dispatch-adapter-equivalence.js "$baseline"
node tests/lean33-template-merge-equivalence.js "$baseline/src"
$env:MUSEHUB_LEAN33_BASELINE_SRC = "$baseline/src"
node tests/lean33-ui-resource-equivalence.js
node tests/lean33-perf-contracts.js
```

模拟负载、历史检索和 UI 资源统计仅描述被测本地路径，不是实际模型生成或网络总体提速。迟到回复/后台渲染时序出现波动时保留首轮日志，区分失败、复跑和真实回归，不以复跑粉饰初次结果。原完整隐私、授权与未知送达不重发契约不削弱。

## 发布

参见 [贡献指南](../CONTRIBUTING.md)、[发布与回退流程](release-process.md) 及 [第三方与公开参考](third-party-notices.md)。GitHub tag/Release 只上传审查后的公开源码。公开截图只能来自实际公开构建的合成账户和模拟网页；除两份明确授权的原图标，任何真实会话、其他私人资产、个人路径和私用 ZIP 均不得入仓。

### 3.4.14 定向回归

resource33-node.js 与 --product33 验证共享只读探针超时、再次显式查询、旧迟到结果和窗口关闭；quota347-node.js 与 --quota347 验证同页短租约的已加载公开静态资源集合不变条件、未发请求时的精确预约撤销、已发或未确定时不撤销及不写错误缓存。所有这些都是隔离合成测试；不改变既有官网订阅读取协议、Windows启动设置或其他业务。

### 3.4.15 独立私聊安全门

--private3415 使用本地模拟官网控件，验证主聊天不自动新建或接入、新会话独立网页槽、新空白页面（允许尚无服务端 ID）、身份及重复保护、取消、异常、保存失败、接入未确认、群聊和原主草稿/历史保护。--private3415-storage 验证本地 v4 密文持久化、拒绝旧保存/旧恢复/高版本覆盖、兼容恢复。Node 专项验证独立会话模型、旧备份保留新增子会话和跨账号权限。要同时复现旧版迁移明确拒绝 v4，请使用独立的 v3.4.14 源码工作树并将其 src 路径传给恢复专项：

```powershell
git worktree add --detach ..\MuseHub-baseline-v3.4.14 v3.4.14
node tests/privateSessions-recovery-node.js ..\MuseHub-baseline-v3.4.14\src
```

该可选旧版源码对照无需真实数据或旧 EXE。只使用合成数据，不访问真实账号或发送真实消息。

### 3.4.16 定向账号范围与键盘可达

accountScope3416-node.js 直接验证真实账户筛选/选择函数；--ui3416 在真实隔离 Windows WebView2 上使用当前名称与状态组合、实际控件操作和固定合成处理程序记录账号范围，验证隐藏勾选保留却排除、全选/半选/零结果、接口账号以及原全局入口。另用仅测试启用的 DPI/CSS 尺寸校准与 WebView2 原生输入在 320/390 CSS 像素、宽窗分别验证抽屉关闭、正反 Tab、Esc 和 modal 优先处理及原独立主/子会话草稿；不运行真实账号请求。原两次测试夹具尺寸/键盘事件校准保留内部隔离错误证据，最终测试断言未放宽。

### 4.0 工作台重构验证

上述五项 4.0 专用隔离模式分别验证统一新建/导航、账号状态与密集列表、可达的聊天详情与原菜单控制、设置分类和群创建、会话组织与备份兼容。它们使用独立测试数据目录和合成账号，不访问真实用户账号。旧版检索、发送、授权、任务、未知送达、加密备份、主/子会话和额度回归仍是发布门；新增视觉断言须明确核对实际控件、可达性与事件回调，不能以隐藏控件的存在代替可访问。

本次隔离验收记录：

- 4.0.0 最终开发候选：当时所列 24 个 Node 检查通过；4 项历史差分通过（`lean33-contracts-node.js`、`lean33-ui-resource-equivalence.js`、`lean33-template-merge-equivalence.js`、`lean33-dispatch-adapter-equivalence.js`）。历史 UI 比较保留规范化的 8 组场景、明确的主聊天手动规则和资源超时后重读差异；模板差分覆盖 469 组，传输契约继续检查精确行为。不宣称原始 HTML 等同，也不把有意改变当作无差异。
- 最终开发候选的 10 项实际 Windows 检查：`--ui340`、`--ui341`、`--product32`、`--upgrade`、`--workspace400`、`--shell400`、`--sessions400`、`--ui3416`、`--accounts400`、`--settings400` 全部通过。前一候选的 8 项 (`--quota347`、`--private3415`、`--private3415-storage`、`--product33`、`--verify`、`--batch`、`--runtime31`、`--storage301`) 已通过，最终仅修正的聊天挂载顺序已在相关测试重新验证；不把前一候选说成同一 EXE 的再次运行。
- 发布源码从审查后的实际候选派生，公开版本保留原图标权利说明及公开构建/打包校验。确切公开构建 5 项新增 Windows 检查全部通过，分别为 `--workspace400`、`--accounts400`、`--sessions400`、`--shell400`、`--settings400`；公开 NewUser 和 Upgrade 本机包分别验证完整 11/10 个文件及 10/9 个校验目标。GitHub 仅源码，不上传本机包。
- 4.0 的模型/实际加密保存读取、备份合并和身份保护均经合成验证；不是实际进程重启、真实账号、真实额度或发送测试。实际公开截图为当前构建的直接 PNG，不复用旧版图片。

1366×768 CSS 像素合成体验对照：12 账号/20 会话，完整账号行 5、会话 7（此前评审分别为 2、5）；详情折叠后的聊天可用宽度相对展开增加超过 220 CSS 像素。窄窗口 320/390 CSS 像素的相关控件和键盘焦点也已通过实际测试。指标只描述该测试场景。

### 4.0.1 独立新建准备回归

新增 tests/private401-preflight-node.js，直接运行实际 bridge 逻辑，覆盖加载中、延迟编辑器/按钮/菜单、唯一控件、歧义、相同租约、前置只读探测、一次已核对执行及阻止盲目重试。--private3415 扩展实际隔离 Windows WebView2 延迟就绪场景，要求多次前置只读核对后只执行一次可确认创建。仍沿用 --private3415-storage 主/子会话和 v4 数据保护。当前真实官网入口是否变化尚未重新证实，不能将合成延迟测试冒称用户实际问题已定位或解决。

- 4.0.1 初版开发候选的六项隔离 Windows（独立新建、原功能回归）和原 24 项 Node 检查通过；最终生产源相同，新增并嵌入直接 bridge 测试后重复关键独立新建 Windows 专项及新增 Node，全部通过。
- 确切 4.0.1 公开构建的五项 Windows 专项 --private3415、--private3415-storage、--shell400、--ui3416、--quota347 均通过，包括三类临时未就绪场景只读等待后恰好一次创建（合成数据）。四项相关 Node 检查为 private401-preflight-node.js、private3415-bridge-node.js、privateSessions-model-node.js、privateSessions-recovery-node.js；公开 NewUser（11 文件/10 校验目标）和 Upgrade（10 文件/9 校验目标）本机 ZIP 均通过完整哈希与版本校验。只发布源码，不上传这些本机包。
- 4.0.1 布局未改变，公开示例图片保留 4.0.0 实际公开构建的七张合成截图并明确来源。当前真实官网问题未重新复现或验证，不将合成场景误报为官网自动接入成功。

### 4.0.2 独立新建安全等待回归

- 新增 `tests/private402-queue-node.js` 的 43 项确定性合成测试，以及 `tests/private402-native-ui.js` 的真实 Windows WebView2 隔离原生核对。
- 等待最长 120 秒、不跨重启持久化；先进行只读忙碌/网页槽及版本检查，按本次明确授权实施原子收起并确认空面板后才开始新建；错误目标、过期版本、已有任务、待接入、身份变化、取消等场景不干预已有操作。
- 公开构建与私版生产源一致；合成测试不调用真实官网或使用真实账号，不保证当前官网控件兼容。旧七张截图来自 4.0.0 的实际合成界面，保持原样，不冒称新截图。

- Private: 7 Windows + 26 Node; Public: 6 Windows + 3 Node, including 43 deterministic queued scenarios. Both local portable archives verified; GitHub source only.

### 4.0.4 独立空白侧聊正常入口

- 独立新建改为在该账号的独立网页槽打开已观察到的官网正常空白侧聊地址 `/thread/new`，不点击旧主聊天的切换控件；严格确认同源地址、空白编辑器、无既有历史/草稿及网页槽身份，不回退主聊天、不盲猜、不自动重试。
- 本地新侧聊有独立历史、草稿及网页绑定；同一账号共享服务商自身的上下文记忆和额度，不能将独立网页误认为服务商记忆隔离。主聊天仍手动接入，原绑定和数据保持。
- 空白侧聊可能尚无官网会话编号，本地显示已打开、首次发送后确认编号。未分配编号前仅支持用户正常文字发送，不发送附件或定时消息；软件不自动发测试消息，不新增额度请求。首条发送必须以准确新路由与对应文本证据核对编号，结果不明时停止、提示核对，不自动重发。真实首条发送与第二次发送尚未验证，合成测试不代表实际官网回应。
- 本机正式 4.0.4 实际验证：一次用户明确要求的新建操作成功建立并接入独立空白侧聊，并持续显示等待首次正常发送编号的状态。没有自动重试、测试消息或附件发送；真实首次发送未验证。
- 最近一次新建结果以有限、匿名、固定原因代码留在本地；不记录真实聊天、账号内容或凭据，不自动上传。等待其他操作自然完成的 120 秒边界及安全收起已核验空闲面板规则继续保留。

- 新增 `--direct404` 真实 Windows 隔离合成模式和 `tests/private404-direct-node.js`，覆盖两个独立空白侧聊、零旧控件点击、异常重定向拒绝、合成首条验证编号；没有真实测试发送。

- Private: final 28 Node and 9 isolated Windows (direct + legacy); Public: 7 isolated Windows and 5 related Node, both portable archives validated. No real test message; real blank side verified once on installed private exact version. GitHub release source only.
