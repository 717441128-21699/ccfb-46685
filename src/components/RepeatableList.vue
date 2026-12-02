<script setup lang="ts" generic="T extends { id: string }">
import type { ValidationIssue } from '@/rules/validation'

defineProps<{
  items: T[]
  issues: ValidationIssue[]
  fieldPrefix: string
  columns: Array<{
    key: keyof T | string
    label: string
    placeholder?: string
    type?: 'text' | 'number' | 'select' | 'textarea'
    options?: string[]
    width?: string
  }>
  addLabel: string
  createRow: () => T
}>()

const emit = defineEmits<{
  (e: 'add'): void
  (e: 'remove', index: number): void
}>()
</script>

<template>
  <div>
    <div class="table-wrap">
      <table class="grid rep-table">
        <thead>
          <tr>
            <th style="width: 52px">序号</th>
            <th v-for="c in columns" :key="String(c.key)" :style="c.width ? { width: c.width } : {}">
              {{ c.label }}
            </th>
            <th style="width: 72px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in items"
            :key="row.id"
            :class="{ 'row-err': issues.some((x) => x.field.startsWith(`${fieldPrefix}[${i}]`)) }"
          >
            <td class="muted">{{ i + 1 }}</td>
            <td v-for="c in columns" :key="String(c.key)">
              <select v-if="c.type === 'select'" v-model="(row as Record<string, unknown>)[c.key as string] as string">
                <option value="" disabled>请选择</option>
                <option v-for="opt in c.options" :key="opt" :value="opt">{{ opt }}</option>
              </select>
              <textarea
                v-else-if="c.type === 'textarea'"
                v-model="(row as Record<string, unknown>)[c.key as string] as string"
                :placeholder="c.placeholder"
                rows="2"
              />
              <input
                v-else
                v-model="(row as Record<string, unknown>)[c.key as string] as string"
                :type="c.type === 'number' ? 'number' : 'text'"
                :placeholder="c.placeholder"
              />
            </td>
            <td><button type="button" class="ghost-danger" @click="emit('remove', i)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="items.length === 0" class="muted empty">暂无条目</p>
    <button type="button" class="add-line" @click="emit('add')">＋ {{ addLabel }}</button>

    <div
      v-for="msg in issues.filter((x) => x.field.startsWith(fieldPrefix))"
      :key="msg.ruleId + msg.field"
      class="field-msg"
      :class="msg.level"
    >
      <span>{{ msg.level === 'error' ? '✕' : '⚠' }}</span>
      <span>
        <RouterLink :to="{ name: 'rules', hash: `#${msg.ruleId}` }" class="rule-chip">{{ msg.ruleId }}</RouterLink>
        {{ msg.message }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.add-line {
  margin-top: 8px;
  border-style: dashed;
  color: var(--bronze);
}
.empty {
  padding: 12px 0 4px;
  font-size: 12.5px;
}
.row-err {
  background: var(--err-bg);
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
