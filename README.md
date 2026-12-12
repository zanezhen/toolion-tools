# Toolion Tools

> **88 free, privacy-first web utilities that run entirely in your browser.** No accounts, no uploads, no backend, no build step — clone the repo, open a folder, and every tool just works.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Live version](https://img.shields.io/badge/live-www.toolion.cn%2Fen-2f6fed)](https://www.toolion.cn/en/)

**Live English build:** <https://www.toolion.cn/en/> &nbsp;·&nbsp; **中文版:** <https://www.toolion.cn/>

Toolion is a collection of small, single-purpose tools: calculators, format converters, PDF/image utilities, developer helpers and a handful of mini-games. Everything is plain static HTML / JS / CSS and every file can be read and understood in a minute.

## Why developers keep this repo around

- **Private by default** — file, text and image processing happens locally in the browser. Nothing is uploaded, because there is no server to upload to.
- **Works offline** — drop it on any static host (GitHub Pages, Netlify, an intranet share) or open it from disk.
- **Zero build step** — no bundler, no framework, no `npm install` needed to use the tools.
- **English-first demo** — the GitHub Pages demo serves the English build of every tool; the hosted edition at [www.toolion.cn] also offers Simplified Chinese.
- **MIT licensed** — fork it, rebrand it, embed it in your own product.

## Quick start

```bash
# 1. clone
git clone https://github.com/zanezhen/toolion-tools.git
cd toolion-tools

# 2a. serve with npm (any static server works)
npm start            # -> http://localhost:5173

# 2b. ...or with Python, if you prefer
python3 -m http.server 5173
```

Then open <http://localhost:5173/> for the tool index, or jump straight to a tool,
e.g. <http://localhost:5173/tools/word-count/>.

> Serving over HTTP matters: some tools use `fetch` for their own local assets, which browsers block on the `file://` protocol.

## What's inside — 88 tools

### Calculators & Converters (17)

| Tool | 中文名 | Path |
|---|---|---|
| Age Calculator | 年龄计算器 | [`tools/age-calculator/`](tools/age-calculator/) |
| Area Converter | area-converter | [`tools/area-converter/`](tools/area-converter/) |
| Length Converter | length-converter | [`tools/length-converter/`](tools/length-converter/) |
| Temperature Converter | temperature-converter | [`tools/temperature-converter/`](tools/temperature-converter/) |
| Volume Converter | volume-converter | [`tools/volume-converter/`](tools/volume-converter/) |
| Weight Converter | weight-converter | [`tools/weight-converter/`](tools/weight-converter/) |
| Currency Exchange | 汇率查询 | [`tools/currency-exchange/`](tools/currency-exchange/) |
| Unix Timestamp | Unix 时间戳转换 | [`tools/unix-timestamp/`](tools/unix-timestamp/) |
| Week Calculator | 周数查询 | [`tools/week-calculator/`](tools/week-calculator/) |
| Date Interval | 日期间隔计算器 | [`tools/date-interval/`](tools/date-interval/) |
| Sleep Calculator | 睡眠计算器 | [`tools/sleep-calculator/`](tools/sleep-calculator/) |
| Countdown | 倒数日/纪念日 | [`tools/countdown/`](tools/countdown/) |
| World Clock | 世界时钟 | [`tools/world-clock/`](tools/world-clock/) |
| Encode Decode | 加密/解密器，支持各种编码 | [`tools/encode-decode/`](tools/encode-decode/) |
| Random Generator | 随机密码/用户名/API Key 生成器 | [`tools/random-generator/`](tools/random-generator/) |
| Team Random Group | 团队随机分组器 | [`tools/team-random-group/`](tools/team-random-group/) |
| Decision Wheel | 决策转盘 / 随机抽签 | [`tools/decision-wheel/`](tools/decision-wheel/) |

### Finance & Loans (16)

| Tool | 中文名 | Path |
|---|---|---|
| Loan Calculator | 贷款计算器 | [`tools/loan-calculator/`](tools/loan-calculator/) |
| Loan Compare | loan-compare | [`tools/loan-compare/`](tools/loan-compare/) |
| Amortization Table | amortization-table | [`tools/amortization-table/`](tools/amortization-table/) |
| Apr Calculator | apr-calculator | [`tools/apr-calculator/`](tools/apr-calculator/) |
| Compound Calculator | 复利计算器 | [`tools/compound-calculator/`](tools/compound-calculator/) |
| Target Compound Calculator | 目标反推复利计算器 | [`tools/target-compound-calculator/`](tools/target-compound-calculator/) |
| Prepayment Calculator | prepayment-calculator | [`tools/prepayment-calculator/`](tools/prepayment-calculator/) |
| Prepayment Strategy | 提前还款策略对比器 | [`tools/prepayment-strategy/`](tools/prepayment-strategy/) |
| Irr Calculator | 车贷/消费贷真实年化（IRR）反算器 | [`tools/irr-calculator/`](tools/irr-calculator/) |
| Combo Loan Payoff | 组合贷先还哪一笔 | [`tools/combo-loan-payoff/`](tools/combo-loan-payoff/) |
| Deposit Compare | 存款“平替”收益对比器 | [`tools/deposit-compare/`](tools/deposit-compare/) |
| Bonus Tax | 年终奖“二选一”对比计算器 | [`tools/bonus-tax/`](tools/bonus-tax/) |
| Lpr Repricing | LPR 重定价模拟器 | [`tools/lpr-repricing/`](tools/lpr-repricing/) |
| Pension Account | 个人养老金账户节税与收益计算器 | [`tools/pension-account/`](tools/pension-account/) |
| Flexible Employment Social Security | 灵活就业社保回本计算器 | [`tools/flexible-employment-social-security/`](tools/flexible-employment-social-security/) |
| Bookkeeping | 记账（轻量版） | [`tools/bookkeeping/`](tools/bookkeeping/) |

### PDF & Images (11)

| Tool | 中文名 | Path |
|---|---|---|
| Pdf Merge Split | PDF 合并 / 拆分 | [`tools/pdf-merge-split/`](tools/pdf-merge-split/) |
| Pdf Compress | PDF 压缩 | [`tools/pdf-compress/`](tools/pdf-compress/) |
| Pdf Img Convert | PDF 转图片 / 图片转 PDF | [`tools/pdf-img-convert/`](tools/pdf-img-convert/) |
| Pdf Encrypt Rotate | PDF 加密 / 旋转 | [`tools/pdf-encrypt-rotate/`](tools/pdf-encrypt-rotate/) |
| Image To Pdf | 图片批量转 PDF | [`tools/image-to-pdf/`](tools/image-to-pdf/) |
| Heic Webp To Jpg | heic-webp-to-jpg | [`tools/heic-webp-to-jpg/`](tools/heic-webp-to-jpg/) |
| Imagecraft Pure | imagecraft-pure | [`tools/imagecraft-pure/`](tools/imagecraft-pure/) |
| Imageflow Pure | imageflow-pure | [`tools/imageflow-pure/`](tools/imageflow-pure/) |
| Qr Art Decode | 二维码美化与批量解码 | [`tools/qr-art-decode/`](tools/qr-art-decode/) |
| Color Blindness Simulator | 色盲模拟器 | [`tools/color-blindness-simulator/`](tools/color-blindness-simulator/) |
| Color Picker | 颜色选择器 / 调色板生成器 | [`tools/color-picker/`](tools/color-picker/) |

### Developer & Text (15)

| Tool | 中文名 | Path |
|---|---|---|
| Json Format | JSON 格式化 / 压缩 / 转义 | [`tools/json-format/`](tools/json-format/) |
| Json Convert | JSON ↔ YAML ↔ CSV 互转 | [`tools/json-convert/`](tools/json-convert/) |
| Json Diff | JSON Diff（对比两个 JSON 的差异） | [`tools/json-diff/`](tools/json-diff/) |
| Regex Tester | 正则表达式测试器 / 解释器 | [`tools/regex-tester/`](tools/regex-tester/) |
| Cron Expression | Cron 表达式可视化生成器 | [`tools/cron-expression/`](tools/cron-expression/) |
| Gitignore Generator | .gitignore 生成器（按语言/框架勾选） | [`tools/gitignore-generator/`](tools/gitignore-generator/) |
| Git Cheatsheet | Git 命令速查 / 交互式解释器 | [`tools/git-cheatsheet/`](tools/git-cheatsheet/) |
| Conventional Commits | Conventional Commits 提交信息生成器 | [`tools/conventional-commits/`](tools/conventional-commits/) |
| Mock Data Generator | API 调试辅助 | [`tools/mock-data-generator/`](tools/mock-data-generator/) |
| Uuid Generator | UUID 生成器 | [`tools/uuid-generator/`](tools/uuid-generator/) |
| Text Diff | 文本 Diff 对比 | [`tools/text-diff/`](tools/text-diff/) |
| Word Count | 字数统计 | [`tools/word-count/`](tools/word-count/) |
| Typing Test | 打字测试工具 | [`tools/typing-test/`](tools/typing-test/) |
| Contrast Checker | 对比度检查器 | [`tools/contrast-checker/`](tools/contrast-checker/) |
| Css Gradient Generator | CSS 渐变生成器 | [`tools/css-gradient-generator/`](tools/css-gradient-generator/) |

### Productivity & Batch (15)

| Tool | 中文名 | Path |
|---|---|---|
| Pomo Board | pomo-board | [`tools/pomo-board/`](tools/pomo-board/) |
| Ocr Text | OCR 文字识别 | [`tools/ocr-text/`](tools/ocr-text/) |
| Electronic Pet | 电子宠物养成小游戏 | [`tools/electronic-pet/`](tools/electronic-pet/) |
| Everyone Draw | everyone-draw | [`tools/everyone-draw/`](tools/everyone-draw/) |
| Link Up | link-up | [`tools/link-up/`](tools/link-up/) |
| Batch Workspace | batch-workspace | [`tools/batch-workspace/`](tools/batch-workspace/) |
| Batch Finance Workspace | batch-finance-workspace | [`tools/batch-finance-workspace/`](tools/batch-finance-workspace/) |
| Batch Image Studio | batch-image-studio | [`tools/batch-image-studio/`](tools/batch-image-studio/) |
| Batch Ocr Studio | batch-ocr-studio | [`tools/batch-ocr-studio/`](tools/batch-ocr-studio/) |
| Batch Copy Studio | batch-copy-studio | [`tools/batch-copy-studio/`](tools/batch-copy-studio/) |
| Batch Sku Studio | batch-sku-studio | [`tools/batch-sku-studio/`](tools/batch-sku-studio/) |
| Batch Profit Studio | batch-profit-studio | [`tools/batch-profit-studio/`](tools/batch-profit-studio/) |
| Batch Reconciliation Studio | batch-reconciliation-studio | [`tools/batch-reconciliation-studio/`](tools/batch-reconciliation-studio/) |
| Batch Compliance Studio | batch-compliance-studio | [`tools/batch-compliance-studio/`](tools/batch-compliance-studio/) |
| Batch Data Masking Studio | batch-data-masking-studio | [`tools/batch-data-masking-studio/`](tools/batch-data-masking-studio/) |

### Games (14)

| Tool | 中文名 | Path |
|---|---|---|
| 2048 | 2048 | [`tools/2048/`](tools/2048/) |
| Tetris | tetris | [`tools/tetris/`](tools/tetris/) |
| Snake | snake | [`tools/snake/`](tools/snake/) |
| Sokoban | sokoban | [`tools/sokoban/`](tools/sokoban/) |
| Sudoku | sudoku | [`tools/sudoku/`](tools/sudoku/) |
| Minesweeper | minesweeper | [`tools/minesweeper/`](tools/minesweeper/) |
| Flappy Bird | flappy-bird | [`tools/flappy-bird/`](tools/flappy-bird/) |
| Breakout | breakout | [`tools/breakout/`](tools/breakout/) |
| Match 3 | match-3 | [`tools/match-3/`](tools/match-3/) |
| Memory Match | memory-match | [`tools/memory-match/`](tools/memory-match/) |
| Lights Out | lights-out | [`tools/lights-out/`](tools/lights-out/) |
| Schulte | schulte | [`tools/schulte/`](tools/schulte/) |
| Sliding Puzzle | sliding-puzzle | [`tools/sliding-puzzle/`](tools/sliding-puzzle/) |
| Whack A Mole | whack-a-mole | [`tools/whack-a-mole/`](tools/whack-a-mole/) |

## Repository layout

```
toolion-tools/
├── assets/              # shared runtime: theme, i18n dictionary, sfx, icons
├── tools/
│   └── <tool-name>/     # one self-contained folder per tool
│       ├── index.html   # the tool itself
│       └── ...           # optional local JS / assets
├── index.html           # landing page listing every tool
├── package.json         # only used for the local dev server
├── CONTRIBUTING.md
└── LICENSE
```

Each tool lives at `/tools/<name>/index.html` and pulls shared helpers with a relative
`../../assets/...` path, so the whole site can be moved to any sub-path without edits.

## Adding a tool

1. `mkdir tools/my-tool && cd tools/my-tool`
2. Create `index.html`, link `../../assets/theme.js` and `../../assets/i18n.js`.
3. Add an entry to `index.html` (the landing page).
4. Open a PR — that's it, there is no build to run.

## Deploying

Any static host works. A GitHub Pages setup only needs the repository root published as-is;
relative asset paths mean no configuration is required for a project sub-path.

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Security notes are in the same file; please do not open public issues for vulnerabilities.

## License

MIT © 2026 Toolion. See [LICENSE](LICENSE).

## Hosted version

A hosted build with additional server-backed tools (short links, RSS, batch image pipelines) is
available in **English at <https://www.toolion.cn/en/>** (Simplified Chinese: <https://www.toolion.cn/>).
