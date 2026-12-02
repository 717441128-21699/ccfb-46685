# 古籍普查著录工作台

面向图书馆古籍普查的前端著录工作台：字段随版本类型 / 装帧动态显隐、丛书子目逐层录入、
题跋印章逐条添加、按普查规范**实时校验**、草稿自动保存可关闭浏览器后恢复。
后端未就绪阶段使用本地模拟接口，切换环境变量即可对接真实后端，**页面代码无需改动**。

## 技术栈

Vue 3（`<script setup>`）+ TypeScript + Vite + Pinia + Vue Router（hash 模式）+ Vitest

## 快速开始

```bash
npm install
npm run dev        # 开发，默认 http://127.0.0.1:5173
npm run test       # 30 个单元/集成测试
npm run build      # 类型检查 + 生产构建，产物在 dist/
npm run preview    # 预览生产构建
```

## 三个页面（带路由）

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `#/` | 著录列表页 | 关键词 / 版本类型 / 装帧 / 状态筛选、分页、删除、草稿恢复入口、重置演示数据 |
| `#/records/new`、`#/records/:id` | 著录编辑页 | 八大分区动态表单 + 实时校验 + 草稿自动保存 |
| `#/rules` | 规则说明页 | 16 条规则目录（可搜索）、字段显隐对照表、年号纪年换算表，支持 `#规则号` 锚点定位 |

## 接口层如何切换（重点）

页面与 store 只依赖 `src/api/types.ts` 中的 `CatalogApi` 契约：

```
src/api/
├── types.ts        # 统一接口契约 + 约定 URL
├── mockBackend.ts  # 本地模拟实现：localStorage 持久化、280ms 模拟延迟、分页筛选、编号查重
├── httpBackend.ts  # 真实后端实现：同契约的 fetch 封装
└── index.ts        # 唯一出口，按 VITE_API_MODE 选择实现
```

- `.env` 设 `VITE_API_MODE=mock`（默认）→ 走 `mockBackend`
- 后端就绪后设 `VITE_API_MODE=http` 与 `VITE_API_BASE=https://...` → 走 `httpBackend`，页面零改动

约定的 REST 形态（`ApiResponse<T> = { code, message, data }` 包装）：

```
GET    /records?keyword&editionType&binding&status&page&pageSize
GET    /records/:id
POST   /records
PUT    /records/:id
DELETE /records/:id
```

## 校验规则（src/rules/，每条问题带规则号与规范条文）

| 规则号 | 级别 | 内容 |
| --- | --- | --- |
| R-BASE-01 | error | 题名、总卷数、版本类型、装帧、普查编号等必备项 |
| R-VOL-01 | error | 存缺卷卷号不得超出总卷数 |
| R-VOL-02 | error | 存缺卷卷号不得重复 |
| R-VOL-03 | warning | 总卷数内逐卷覆盖，未登记卷次列出清单 |
| R-ED-01 | warning | 刻本须著录刻工 |
| R-ED-02 | error | 刻本须填牌记；确无牌记须在备注写“未见牌记” |
| R-ED-03 | error | 抄本/稿本须著录抄写人 |
| R-ED-04 | warning | 活字本须注明材质 |
| R-DATE-01 | error | 年号纪年换算公元年，并校验年号行用年数（如康熙仅 61 年） |
| R-DATE-02 | error | 手填公元年与换算结果须一致 |
| R-DATE-03 | warning | 版本年与著者生卒年核对（早于生年 / 晚于卒年分别提示） |
| R-SER-01 | error | 丛书**叶子子目**卷数之和须等于丛书总卷数（支持多级嵌套） |
| R-SER-02 | error | 子目题名完整、卷数合法 |
| R-ITM-01/02 | error | 题跋、印章残条不得提交 |
| R-LAY-01 | error | 版式数值为正整数 |

- error 阻断“校验并提交”；warning 仅提示。规则号可点击跳转规则说明页对应条文。
- 年号换算表见 `src/rules/reignCalendar.ts`（唐宋元明清 40 余个年号），支持“三十九”式中文纪年解析，
  并可从“清乾隆三十九年刻本”这类版本说明原文一键识别。

## 动态显隐与数据保留

显隐配置集中在 `src/rules/fieldVisibility.ts`。模板用 `v-if` 控制显隐，
**隐藏字段的值始终保留在 record 中**：刻本填了刻工、牌记后切到抄本，字段收起但数据不丢，
切回刻本原样恢复；提交数据同样完整。抄本/稿本改显抄写人、稿本类型；活字本显活字材质。

## 草稿机制

编辑页对记录做深度监听，停止输入 0.8 秒后自动写入 `localStorage`（`guji.draft.<recordId>`）。
重新进入该记录时顶部弹出“恢复草稿 / 放弃草稿”选择条；列表页顶部汇总所有未提交草稿。
正式提交成功后草稿自动清除。

## 演示数据

`src/api/seedData.ts` 内置 18 部模拟古籍，覆盖刻本、木/铜活字本、抄本、手稿/修改稿本、
石印本、影印本、铅印本，含 4 部丛书（其中 1 部两级嵌套子目）。
其中 4 部草稿**故意保留校验问题**用于演示：

- `JG-0002` 刻本无牌记（R-ED-02）
- `JG-0014` 丛书子目合计 108 ≠ 总卷数 110（R-SER-01）
- `JG-0017` 康熙六十五年越界（R-DATE-01）
- `JG-0018` 卷号 33 超界、卷号 5 重复（R-VOL-01/02）

列表页“重置演示数据”可一键恢复初始状态。

## 目录结构

```
src/
├── api/            # 接口契约、mock 与 http 两套实现、18 部种子数据
├── components/     # ValidField / VolumeTable / SubItemTree / RepeatableList / ReignYearInput
├── rules/          # 纯函数规则引擎：校验、年号换算、字段显隐、规则目录
├── stores/         # Pinia：列表查询、编辑态与草稿
├── types/          # 与后端约定的著录数据模型
├── views/          # 三个路由页面
└── utils/          # 空白记录工厂、id 工具
tests/              # Vitest：换算 8 例、校验 17 例、接口层 5 例
```
