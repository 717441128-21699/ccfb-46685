<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { RULE_CATALOG } from '@/rules/ruleCatalog'
import { EDITION_FIELD_GROUPS } from '@/rules/fieldVisibility'
import { REIGN_TABLE } from '@/rules/reignCalendar'

const route = useRoute()
const keyword = ref('')
const levelFilter = ref<'' | 'error' | 'warning'>('')

const filtered = computed(() =>
  RULE_CATALOG.filter((r) => {
    if (levelFilter.value && r.level !== levelFilter.value) return false
    if (!keyword.value.trim()) return true
    const kw = keyword.value.trim()
    return (
      r.ruleId.toLowerCase().includes(kw.toLowerCase()) ||
      r.title.includes(kw) ||
      r.spec.includes(kw) ||
      r.appliesTo.includes(kw)
    )
  }),
)

async function jumpHash() {
  await nextTick()
  const hash = route.hash.replace('#', '')
  if (hash) {
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
onMounted(jumpHash)
watch(() => route.hash, jumpHash)

const reigns = computed(() => REIGN_TABLE)
</script>

<template>
  <div class="rules-view">
    <div class="page-head">
      <h2>著录规则说明</h2>
      <p class="muted">
        工作台全部校验规则与《古籍普查规范》条文依据；编辑页字段旁的规则号即链接到本页对应条文。
      </p>
    </div>

    <div class="card block">
      <div class="section-title"><h3>一、字段动态显隐说明</h3></div>
      <p class="muted intro">
        版本类型切换时，下表“不显示”的字段从表单收起，但<strong>已填数据始终保留在记录中</strong>，
        切回原版本类型即原样恢复；提交到后端的数据也包含这些字段，不会因切换而丢失。
      </p>
      <div class="table-wrap">
        <table class="grid">
          <thead>
            <tr>
              <th>字段组</th>
              <th>显示的版本类型</th>
              <th>著录要求</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in EDITION_FIELD_GROUPS" :key="g.key">
              <td><strong>{{ g.label }}</strong></td>
              <td>{{ g.visibleFor.join('、') }}</td>
              <td class="muted">{{ g.hint }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card block">
      <div class="section-title"><h3>二、校验规则目录</h3></div>
      <div class="rule-filters">
        <input v-model="keyword" placeholder="搜索规则号 / 标题 / 规范条文 / 适用范围" />
        <select v-model="levelFilter" style="width: 150px">
          <option value="">全部级别</option>
          <option value="error">error（阻断提交）</option>
          <option value="warning">warning（提示不阻断）</option>
        </select>
      </div>
      <div v-for="r in filtered" :id="r.ruleId" class="rule-item" :class="r.level">
        <div class="rule-head">
          <span class="rule-id-chip">{{ r.ruleId }}</span>
          <strong>{{ r.title }}</strong>
          <span class="badge" :class="r.level === 'error' ? 'err' : 'draft'">
            {{ r.level === 'error' ? 'error · 阻断' : 'warning · 提示' }}
          </span>
          <span class="muted applies">适用：{{ r.appliesTo }}</span>
        </div>
        <p class="rule-spec">{{ r.spec }}</p>
      </div>
      <p v-if="filtered.length === 0" class="empty-tip">没有匹配的规则</p>
    </div>

    <div class="card block">
      <div class="section-title"><h3>三、年号纪年换算表（R-DATE-01 依据）</h3></div>
      <p class="muted intro">
        著录年号纪年时按本表换算公元年；纪年数超过“行用年数”即判错。例：乾隆三十九年 = 1736 + 39 − 1 =
        <strong>1774 年</strong>。换算结果再与著者生卒年核对（R-DATE-03）。
      </p>
      <div class="table-wrap reign-table">
        <table class="grid">
          <thead>
            <tr>
              <th>朝代</th>
              <th>年号</th>
              <th>元年（公元）</th>
              <th>末年（公元）</th>
              <th>行用年数</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reigns" :key="r.reign">
              <td>{{ r.dynasty }}</td>
              <td>{{ r.reign.replace(/\(.*\)$/, '') }}</td>
              <td>{{ r.startYear }}</td>
              <td>{{ r.endYear }}</td>
              <td>{{ r.endYear - r.startYear + 1 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-head h2 {
  font-size: 22px;
  margin-bottom: 6px;
}
.block {
  padding: 4px 18px 18px;
  margin-bottom: 16px;
}
.intro {
  font-size: 13px;
  margin: 6px 0 12px;
}
.rule-filters {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}
.rule-item {
  border: 1px solid var(--line-soft);
  border-left-width: 4px;
  border-radius: 6px;
  padding: 10px 14px;
  margin-bottom: 10px;
  scroll-margin-top: 80px;
  background: #fffef9;
}
.rule-item.error {
  border-left-color: var(--err-line);
}
.rule-item.warning {
  border-left-color: var(--warn-line);
}
.rule-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.rule-id-chip {
  font-family: ui-monospace, 'Cascadia Mono', monospace;
  font-weight: 700;
  color: var(--vermilion);
  background: var(--vermilion-soft);
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12.5px;
}
.applies {
  font-size: 12px;
}
.rule-spec {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--ink-soft);
}
.reign-table {
  max-height: 420px;
  overflow-y: auto;
}
</style>
