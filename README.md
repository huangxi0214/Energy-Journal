# 能源与气候文献中心 · Energy Journal

**[进入在线文献中心 →](https://huangxi0214.github.io/Energy-Journal/)**　·　[查看日报](reports/)　·　[查看更新记录](https://github.com/huangxi0214/Energy-Journal/actions/workflows/daily.yml)

订阅 29 本期刊，按 25 个研究主题整理文章。打开网页就能查阅，无需在电脑上安装或运行程序。

| 重点方向 | 检索内容举例 |
| --- | --- |
| [电力系统](https://huangxi0214.github.io/Energy-Journal/?topic=电力系统) | 电网韧性、电力保供、机组组合、经济调度 |
| [风电与光伏](https://huangxi0214.github.io/Energy-Journal/?topic=风电与光伏) | 风电、光伏、风光资源与发电 |
| [极端天气](https://huangxi0214.github.io/Energy-Journal/?topic=极端天气) | 热浪、低风速事件、复合极端事件 |
| [数据中心用电](https://huangxi0214.github.io/Energy-Journal/?topic=数据中心用电) | 算力用电、冷却负荷、需求响应、算电协同 |
| [可再生能源制氢](https://huangxi0214.github.io/Energy-Journal/?topic=可再生能源制氢) | 绿氢、风电制氢、光伏制氢、可再生电力耦合制氢 |
| [电解水制氢](https://huangxi0214.github.io/Energy-Journal/?topic=电解水制氢) | 碱性、PEM、AEM、高温蒸汽电解及电解槽 |

保留能源转型与低碳技术、电力系统与风光资源、能源地理与全球空间布局、气候变化与极端天气、城市与环境空间建模、氢氨醇等新燃料等原有主题。完整词表和期刊清单见 [config.json](config.json)。

## 阅读和导出

- 点主题卡片，配合期刊、日期、相关性和阅读状态缩小范围。按 `/` 可搜索题名、作者、摘要、期刊、DOI 或自己的笔记。
- 打开文章查看命中词、摘要和原文链接。点击收藏、标记已读或写笔记。已隐藏的条目可在“已隐藏”中恢复。
- “导出与备份”可把当前筛选结果导出为 RIS，导入 Zotero 等工具。笔记可导出为 Markdown。
- **个人阅读记录仅保存在当前浏览器中**，不会随日报提交至公开仓库，也不会自动跨设备同步。清理浏览器数据或更换设备前，请先备份为 JSON，再在新浏览器导入。请妥善保存备份，避免上传到公开仓库。

## 期刊和数据

[GitHub Actions](.github/workflows/daily.yml) 计划每天北京时间 07:30 运行，实际时间取决于队列。使用 RSS、OpenAlex 和 Crossref 查询书目数据，按 DOI 合并，缺少 DOI 时使用题名辅助去重。常规回查 3 天，停更后自动扩大检索窗口。需要补查时，在 Actions → Energy Journal → Run workflow 中填写回查天数。

[日报](reports/) 记录各次检索的覆盖情况，网页另载有原项目的公开历史条目。发现日期和期刊标注的出版日期可能不同，部分论文会提前上线。来源可能缺失摘要、只返回首批记录或暂时不可用。历史摘要和作者列表可能有截断，请在引用前核对 DOI 原文。主题可以重叠，相关性分级根据标题和摘要的关键词命中情况计算，不能用于评价论文质量。

默认无须密钥。支持在仓库 Settings → Secrets and variables → Actions 设置可选的 `OPENALEX_API_KEY` 和 `DEEPL_AUTH_KEY`，分别用于扩展检索和机器翻译。未启用翻译服务时展示已有中文译题和原文。无需将密钥写入任何文件。

## 维护

修改 `config.json` 中的 `journals` 与 `keywords` 可调整订阅。修改会在后续检索中生效。每日更新由云端完成，下面的命令只供开发测试使用。

```sh
python -m unittest discover -s tests
python run.py --once --no-push
python run.py --cards
```

## 来源与许可

基于 [manyanjiang/Journal-learning](https://github.com/manyanjiang/Journal-learning/tree/9d2251f3875d2153aab62114fc903a21e265b544) 改编，沿用 [MIT 许可证](LICENSE)，保留原作者版权声明。历史元数据由 [导入脚本](tools/import_archive.py) 从该版本的公开日报整理。论文及摘要的权利归各自的权利人所有。
