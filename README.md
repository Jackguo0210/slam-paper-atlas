# SLAM Atlas · 中英文 SLAM 论文研究地图

在线网站（需要先启用 GitHub Pages）：https://jackguo0210.github.io/slam-paper-atlas/

内容包括 142 条精选中英文 SLAM 研究资料、场景筛选、公开全文入口、露天矿少参照动态场景下 SLAM 研究必要性专题，以及自动更新论文索引。

## 一次性启用
1. 本仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 在 **Actions → Daily SLAM literature update → Run workflow → Run workflow** 手动运行首次同步。
3. 在 Actions 页面检查任务成功；随后访问上述网站，确认“最近成功抓取”显示北京时间。
4. 若 API 请求因配额/认证失败，在 OpenAlex 免费账户获取 API key，并在仓库 Settings → Secrets and variables → Actions 中设置仓库密钥 `OPENALEX_API_KEY`。脚本不会在网站公开密钥。

## 更新策略
GitHub Actions 定于 UTC 02:17（北京时间每天 10:17）执行，实际运行时间可能延迟。
自动从 OpenAlex 搜索中英文研究论文，去重保留最多 600 条新增索引，保留站内 142 条人工整理资料；并非自动下载受版权保护的原文，也不自动改写研究综述。中文覆盖存在数据源局限，新记录标明“待人工精读”。

工作流位置：`.github/workflows/daily-update.yml`；更新代码：`scripts/update_papers.py`；增量索引：`data/latest.json`。

**状态说明**：仓库文件上传完成并不等于 Pages 已发布。首次部署成功后才可以声称每日自动更新已生效。
