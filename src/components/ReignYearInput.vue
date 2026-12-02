<script setup lang="ts">
import { computed, watch } from 'vue'
import type { CatalogRecord } from '@/types/models'
import { REIGN_TABLE, convertReignToGregorian, parseReignText } from '@/rules/reignCalendar'
import type { ValidationIssue } from '@/rules/validation'

const props = defineProps<{
  record: CatalogRecord
  issues: ValidationIssue[]
}>()

const reignNames = computed(() => [...new Set(REIGN_TABLE.map((r) => r.reign.replace(/\(.*\)$/, '')))])

const conversion = computed(() => {
  const ry = props.record.reignYear
  if (!ry || !ry.reign) return null
  return convertReignToGregorian(ry.reign, ry.year)
})

function ensureReign() {
  if (!props.record.reignYear) {
    props.record.reignYear = { reign: '乾隆', year: 1, raw: '' }
  }
}

watch(
  () => [props.record.reignYear?.reign, props.record.reignYear?.year],
  () => {
    const c = conversion.value
    // 换算成功后自动回填公元年；换算失败不动手填值，交由规则报错
    if (c?.ok && c.gregorianYear) {
      props.record.gregorianYear = c.gregorianYear
    }
  },
)

/** 从版本说明原文一键提取，如“清乾隆三十九年刻本” */
function extractFromNote() {
  const note = props.record.editionNote
  if (!note) {
    window.alert('请先在“版本说明”中填写含年号纪年的原文。')
    return
  }
  const parsed = parseReignText(note)
  if (!parsed) {
    window.alert('未能从版本说明中识别出年号纪年，请手动选择年号并填写年数。')
    return
  }
  props.record.reignYear = {
    reign: parsed.reign,
    year: parsed.year,
    raw: note,
  }
}

const dateIssues = computed(() => props.issues.filter((i) => i.field.startsWith('reignYear') || i.field === 'gregorianYear'))
</script>

<template>
  <div class="reign-box">
    <div class="reign-row">
      <div class="reign-inputs">
        <button type="button" v-if="!record.reignYear" @click="ensureReign">＋ 填写年号纪年</button>
        <template v-else>
          <select v-model="record.reignYear!.reign">
            <option v-for="n in reignNames" :key="n" :value="n">{{ n }}</option>
          </select>
          <input
            v-model.number="record.reignYear!.year"
            type="number"
            min="1"
            class="year-num"
            aria-label="年号第几年"
          />
          <span class="year-suffix">年（元年填 1）</span>
          <button type="button" class="ghost-danger" @click="record.reignYear = null">移除年号</button>
        </template>
      </div>
      <button type="button" @click="extractFromNote">从版本说明识别纪年</button>
    </div>

    <div v-if="conversion" class="convert-result" :class="{ bad: !conversion.ok }">
      <template v-if="conversion.ok">
        换算结果：<strong>{{ conversion.dynasty }}代 · 公元 {{ conversion.gregorianYear }} 年</strong>
        <span class="muted">（已自动回填公元年；改年号或年数会重新换算）</span>
      </template>
      <template v-else>
        <span class="err-text">换算失败：{{ conversion.error }}</span>
      </template>
    </div>

    <div class="gregorian-row">
      <label class="field-label">公元年（可手填，须与换算结果一致）</label>
      <input v-model.number="record.gregorianYear" type="number" placeholder="如 1774" />
    </div>

    <div v-for="msg in dateIssues" :key="msg.ruleId + msg.message" class="field-msg" :class="msg.level">
      <span>{{ msg.level === 'error' ? '✕' : '⚠' }}</span>
      <span>
        <RouterLink :to="{ name: 'rules', hash: `#${msg.ruleId}` }" class="rule-chip">{{ msg.ruleId }}</RouterLink>
        {{ msg.message }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.reign-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.reign-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.reign-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}
.reign-inputs select {
  width: 110px;
}
.year-num {
  width: 90px;
}
.year-suffix {
  color: var(--ink-faint);
  font-size: 12.5px;
}
.convert-result {
  font-size: 13px;
  background: var(--jade-soft);
  border: 1px solid #b6d4cc;
  color: var(--jade);
  padding: 8px 12px;
  border-radius: 6px;
}
.convert-result.bad {
  background: var(--err-bg);
  border-color: var(--err-line);
  color: var(--err-line);
}
.err-text {
  font-weight: 600;
}
.gregorian-row {
  max-width: 260px;
}
.rule-chip {
  font-family: ui-monospace, 'Cascadia Mono', monospace;
  background: rgba(0, 0, 0, 0.06);
  padding: 0 5px;
  border-radius: 4px;
  margin-right: 4px;
  font-size: 11px;
}
</style>
