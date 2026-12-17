# ContribTour 决策审计 · 2026-12-18

基线为 27c7aae。逐项对照[原决策](contribution-atlas-decisions.md)和[验收设计](contribtour-design.md)。下表记录开工时的差距，不能用计划替代交付。已有表示代码路径存在，实际验收单列。A、B、C 分别指本轮三批工作。候选项不转为默认功能。

| 决策 | 基线与证据入口 | 处理或边界 |
|---|---|---|
| Q1 | 已有访客入口 site/main | C 核对理解任务 |
| Q2 | 已有外部仓库 github.collect | 暂不改变平台和受众 |
| Q3 | 已有案例卡与图谱 main | B 联动 |
| Q4 | 部分，player.facts 与手工导览 | A 工程案例模板和逐句引用 |
| Q5 | 部分，editor.publish 与 project | A 保护已改文案，更新必须复核 |
| Q6 | 部分，player.plan 三种篇幅 | B 受众与节奏 |
| Q7 | 已有单案例和组合 overview | B 使用相同文档 |
| Q8 | 部分，audio、motion、captions、voice | B 自动合成和时序，数字人暂缓 |
| Q9 | 部分，editor、mixer、subtitles | B 批量编辑、镜头与分支 |
| Q10 | 部分，research 手动选材 | B 有预算的研究代理与回退 |
| Q11 | 已有选区锁和临时对话 | B 不跨锁，持久协作待验证 |
| Q12 | 部分，paths、变更队列 | A 增量建议 |
| Q13 | 已有统计和对照表 | B 保持受控动作 |
| Q14 | 部分，history 主题计数 | C 带分母与来源的实践画像 |
| Q15 | 部分，core.stats | C 可复算权重，暂不做跨人排名 |
| Q16 | 部分，growth 目标与分享 | C 历史只用有日期的事实 |
| Q17 | 已有 report 与 activity 导出 | 岗位自动评价暂缓 |
| Q18 | 部分，github.ts 有界拉取 | A 加深文件、评审、讨论与提交 |
| Q19 | 部分，checkpoint 与 index-store | A 限制公开材料，保留版本 |
| Q20 | 部分，revision 与 outdated | A 分句与增量复核 |
| Q21 | 部分，步骤级 citations | A 逐句检查器 |
| Q22 | 部分，actors 与 authors | A 区分提交、共同署名、讨论和评审 |
| Q23 | 部分，claims 与 checkedAnswer | A 区分机器核验与人工意见，B 工具边界 |
| Q24 | 部分，Activity 与 Tour | A 具名锚点，C 事件线 |
| Q25 | 部分，provenance 与主题规则 | A 推断不得升格为事实 |
| Q26 | 已有本地 SQLite、FTS 与静态包 | C 不引入常驻数据库 |
| Q27 | 已有 publish 和 network | A 复核新增字段的排除和撤回 |
| Q28 | 已有 charts 懒加载与列表 | B 保持视图共享选择 |
| Q29 | 部分，URL 与 saved | B 研究动作可逆 |
| Q30 | 已有响应式布局与减弱动态 | C 模拟视口和真机分列 |
| Q31 | 已有稳定步骤、分支和恢复 | B 编辑后仍可回放 |
| Q32 | 已有本地及静态 Studio | B 静态版不调用作者服务 |
| Q33 | 部分，Chat Completions 与 Magpie | C 扩展协议，显式配置 |
| Q34 | 部分，路由检查、限额与中止 | B 研究预算，C 新端点默认关闭 |
| Q35 | 部分，rank、索引和 refine | B 图关系和本地工具优先 |
| Q36 | 部分，director 单轮排序 | A 增量文案，B 规划与校验 |
| Q37 | 已有静态、Worker 示例、device | C 自托管，公网推理保持关闭 |
| Q38 | 已有 TS 单仓和共享包 | 沿用当前结构 |
| Q39 | 部分，recovery 与单份草稿 | A 可回退修订，音频单独备份 |
| Q40 | 已有模板及六小时 Pages | C 检查静态包 |
| Q41 | 部分，worker.ts | C 独立自托管入口 |
| Q42 | 已定 ContribTour | 不更名 |
| Q43 | 已有 Apache-2.0、NOTICE | 不改变授权 |
| Q44 | 部分，四个运行入口已存在 | C 按任务验收 |
| Q45 | 部分，acceptance、browser | C T01–T12 与性能证据分级 |
| Q46 | 部分，paired 公开成绩 | 已曝光题不再作盲测 |
| Q47 | 未验收 | 不冒充真实作者与访客，不自动招募 |
| Q48 | 分批执行 | 每阶段独立提交，可逐次回退 |

回退时先关闭新增模型服务，保留原始导览和私有草稿副本。撤回公开材料需按当前权限重建，不能简单回发含撤回内容的旧快照。
