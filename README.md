# MuseHub

> 版本 3.1.0：已验收历史源码补发。GitHub Release 仅源码，不附带 EXE、私人图标、数据或私用便携包。文档所述便携包可从本目录公开源码自行构建。


**在一个 Windows 窗口里管理多个 Muse 账号，随时从私聊切换到自选成员的群聊。**

A Windows desktop client for separate Muse sign-ins, private chats and multi-agent group discussions. Built with C#, WebView2 and JavaScript. The interface is in Simplified Chinese.

[使用说明](docs/usage.md) · [开发与测试](docs/development.md) · [版本记录](CHANGELOG.md) · [MIT 许可证](LICENSE)

当前版本：3.1.0。新增可追溯的任务运行记录与统一发送调度，保留原聊天记录、本机存储恢复保护与长聊天记录渲染优化。

## 试试两个人的讨论

1. 在「账号」页分别登录两个自己有权使用的账号，在网页中完成平台要求的验证。
2. 点一位联系人即可私聊。回到「消息」点 **＋**，勾选两位成员，创建一个群。给其中一位分配策划角色，另一位负责质疑。
3. 选择「并行」，发送“我们只有一周时间验证产品需求，第一步做什么？”。两人会独立回答。想让第一位根据第二位的意见改稿，就选「交叉评审」。
4. 只想追问一人时点 **@**。需要另起讨论时，在群标题旁点「话题」，原话题的草稿和消息会保留。

| 需要做的事 | 用哪个功能 |
| --- | --- |
| 快速找到掉线成员 | 账号状态筛选、分批打开、仅重试失败项 |
| 弄清谁收到了消息 | 逐人查看发送状态、生成预览、找回已有回复、连接诊断；在任务看板打开只读运行记录 |
| 一起完成一项任务 | 主持人提出分工，用户确认后并行执行，最后汇总。任务看板可跟踪进度。 |
| 长期维护一个讨论组 | 话题切换、角色、群规则、可停用的知识条目 |
| 阅读文档、交接摘录 | 本机预览文档、选择文字、用口令加密导出可离线阅读的 HTML |
| 邀请其他模型 | 可选兼容 Chat Completions 的 HTTPS 文字接口，每次外发前确认 |

## 从源码运行

需要 Windows x64、.NET Framework 4.8、64 位 Windows PowerShell 5.1 和 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。默认离线构建，复用已有 app SDK 依赖或已缓存且校验 SHA-256 的固定版本 SDK。空白源码环境首次需要有意识地使用 `-FetchSdk` 获取固定版本；未指定此选项不会联网。请把项目放在当前用户可写的目录中。

```powershell
git clone https://github.com/zhj625/MuseHub.git
Set-Location MuseHub
.\build.ps1 -FetchSdk # 首次需要下载时；已有依赖用 -Offline
.\app\MuseHub.exe
```

也可以从 [Releases](https://github.com/zhj625/MuseHub/releases) 获取已有版本。如果取得 3.1.0 Windows 便携 ZIP，请解压到全新目录，运行 `Start-MuseHub.cmd`。已有安装升级时先结束任务、正常退出并保留旧 `app` 副本，仅替换 `app` 中发布的六项文件，不覆盖 `data`。应用依赖 `app` 中的 DLL，启动时在项目根目录的 `data` 下创建本地数据。请保留目录结构。缺少 WebView2 Runtime 时应用给出官方安装指引，不会自动下载安装。

## 使用边界

- 这是独立的第三方项目。请遵守各服务的使用条款和额度限制，只使用自己有权使用的账号。
- Muse 通过独立 WebView2 配置和网页界面工作。网页变化、网络中断或额外验证可能影响发送与读取。**看到「待核对」时先检查原对话，避免重复发送。**
- 本地发送全局最多并行 4 个活动操作；同一账号或同一会话页的一次发送操作结束后才释放对应锁。排队取消不发消息；已尝试的操作不能因此撤回，送达未知需核对。运行记录不会自动重跑。
- 启动不会代填密码、验证码或自动发消息。外部 AI 成员默认未配置，启用后可能产生服务费用。跨设备交接由用户主动选择文字并传递文件，登录信息不会同步。
- 不要提交 `data/`、浏览器配置、备份、密钥、真实聊天截图或个人日志。提交问题前请阅读 [隐私与反馈说明](SECURITY.md)。

## 许可证

本仓库代码与独立项目图标采用 [MIT](LICENSE) 许可证。第三方产品名称和商标归各自权利人所有。WebView2 SDK 由构建脚本单独获取，随其提供的许可和通知文件会复制到本地应用目录。
