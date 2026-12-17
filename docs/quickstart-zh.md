# ContribTour 快速使用

[打开中文演示](https://wufei-png.github.io/contribtour/#lang=zh) · [使用模板](https://github.com/wufei-png/contribtour/generate)

## 直接发布

1. 用模板创建自己的仓库。在 `content/config.json` 把 `user` 改成 GitHub 登录名。组织账号请指定要展示的个人账号。
2. 检查公开范围。具名协作视图默认开启，`network` 设为 false 可以关闭按人聚合。可选 `repos` 数组限定仓库，格式为 owner/repo。将账号加入 `excludedAccounts` 可过滤角色列表。此操作不能擦除其他公开文本中的署名。
3. 在 GitHub 的 Settings → Pages 中选择 GitHub Actions。打开 Actions，运行 ContribTour Pages。默认每六小时刷新，长时间无活动时 GitHub 可能停用定时任务。以站点同步时间和工作流记录为准。
4. 访客无需密钥。默认展示公开数据，原始记录的更新时间和采集范围可能有差异。出现“覆盖缺口”时请查看原始 PR。

## 本地使用

安装 Node.js 24.15 或更新版本。真实采集还需要已登录的 GitHub CLI。首次执行以下命令。

```sh
npm ci --ignore-scripts
npm run build
npm run studio
```

访问 [本地工作台](http://127.0.0.1:4218/) 和 [作品集](http://127.0.0.1:4218/preview/)。本地默认使用合成数据。要换成自己的资料，修改账号后重新构建。也可按 [README](../README.md) 的环境变量示例在忽略目录里保留单独快照。

选中活动后点 Add case，修改步骤、时长及来源。Save draft 保存私人草稿备份。确认全部材料可公开后，Export approved tours 会下载精简版。复核文件并替换 `content/tours.json`，重新构建后再决定是否提交。浏览器本地副本不能替代备份，不要把私人草稿放进公开仓库。

## 撤回和恢复

将记录的完整 ID 或 owner/repo#编号放入配置的 `withdraw` 数组，移除相关公开文案并重新部署，复核发布的数据和原链接。若采集失败而内容需立即撤下，请先停用公开站点和 Ask 服务。撤回不会清除原 Git 历史或访客已下载的副本。

升级时先备份配置、草稿和已批准文档，比较新旧格式，在本地重新构建和检查，再发布。不要为恢复旧版本撤销新的隐私限制。

## 演示与创作

点“演示”进入专注视图，拖动进度条可定位到步骤内的时间点。空格暂停，左右方向键切换步骤，Esc 退出。切到后台会暂停。Studio 中先搜索记录，点“加入案例”或“单步”。可拖拽排序、复制、撤销、重做，按步骤修改中英文、镜头类别和证据来源。编辑后需重新复核。

已安装 Magpie 且明确希望启用本机 AI 时，用 `npm run studio:magpie` 代替普通启动命令。该预设要求回环地址，选择 `codex/gpt-6-luna` 和 medium，核对响应路由。工作台和本机预览可提问，静态 Pages 不会获得模型地址或密钥。实际提问可能消耗上游额度，网关在本机不代表推理不离开本机。详见 [Ask 配置](ask.md)。
