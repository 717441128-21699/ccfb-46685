<script setup lang="ts">
import { computed } from 'vue'
import type { CatalogRecord, VolumeStatus } from '@/types/models'
import { genId } from '@/utils/id'
import { buildFullVolumeEntries } from '@/utils/recordFactory'
import type { ValidationIssue } from '@/rules/validation'

const props = defineProps<{
  record: CatalogRecord
  issues: ValidationIssue[]
}>()

const STATUSES: VolumeStatus[] = ['存', '缺', '残']

const entryIssues = computed(() =>
  props.issues.filter((i) => i.field.startsWith('volumeEntries')),
)

function issueAt(index: number): ValidationIssue[] {
  return entryIssues.value.filter((i) => i.field.includes(`[${index}]`))
}

function addEntry() {
  const nextNo = (props.record.volumeEntries.reduce((m, v) => Math.max(m, v.volumeNo), 0) || 0) + 1
  props.record.volumeEntries.push({ id: genId('vol'), volumeNo: nextNo, status: '存', note: '' })
}

function removeEntry(index: number) {
  props.record.volumeEntries.splice(index, 1)
}

function autoFill() {
  const total = props.record.totalVolumes
  if (!total) {
    window.alert('请先填写总卷数，再按总卷数生成存缺卷。')
    return
  }
  props.record.volumeEntries = buildFullVolumeEntries(total, props.record.volumeEntries)
}

function clearAll() {
  if (window.confirm('清空全部存缺卷条目？')) props.record.volumeEntries.splice(0)
}

const statCount = computed(() => {
  const c: Record<VolumeStatus, number> = { 存: 0, 缺: 0, 残: 0 }
  for (const v of props.record.volumeEntries) c[v.status] = (c[v.status] ?? 0) + 1
  return c
})
</script>

<template>
  <div>
    <div class="vol-toolbar">
      <button type="button" @click="autoFill">按总卷数生成（保留已填状态）</button>
      <button type="button" @click="addEntry">＋ 手动加一条</button>
      <button type="button" class="ghost-danger" @click="clearAll">清空</button>
      <span class="muted stat">
        已登记 {{ record.volumeEntries.length }} 条 ·
        存 {{ statCount.存 }} / 缺 {{ statCount.缺 }} / 残 {{ statCount.残 }}
      </span>
    </div>

    <div v-for="msg in entryIssues.filter((i) => i.field === 'volumeEntries')" :key="msg.ruleId" class="field-msg" :class="msg.level">
      <span>{{ msg.level === 'error' ? '✕' : '⚠' }}</span>
      <span><RouterLink :to="{ name: 'rules', hash: `#${msg.ruleId}` }" class="rule-chip">{{ msg.ruleId }}</RouterLink>{{ msg.message }}</span>
    </div>

    <div class="table-wrap">
      <table class="grid vol-table">
        <thead>
          <tr>
            <th style="width: 60px">序号</th>
            <th style="width: 140px">卷号</th>
            <th style="width: 130px">存缺状态</th>
            <th>册次 / 备注</th>
            <th style="width: 80px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(v, i) in record.volumeEntries" :key="v.id" :class="{ 'row-err': issueAt(i).length }">
            <td class="muted">{{ i + 1 }}</td>
            <td>
              <input
                v-model.number="v.volumeNo"
                type="number"
                min="1"
                :class="{ 'input-error': issueAt(i).some((x) => x.ruleId === 'R-VOL-01' || x.ruleId === 'R-VOL-02') }"
              />
              <div v-for="msg in issueAt(i)" :key="msg.ruleId" class="cell-msg" :class="msg.level">
                <RouterLink :to="{ name: 'rules', hash: `#${msg.ruleId}` }" class="rule-chip">{{ msg.ruleId }}</RouterLink>
                {{ msg.message }}
              </div>
            </td>
            <td>
              <select v-model="v.status">
                <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
              </select>
            </td>
            <td><input v-model="v.note" placeholder="如：第 3 册；卷一二合订" /></td>
            <td><button type="button" class="ghost-danger" @click="removeEntry(i)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="record.volumeEntries.length === 0" class="empty-tip">尚未登记存缺卷，可点击“按总卷数生成”一键建表</p>
  </div>
</template>

<style scoped>
.vol-toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.vol-toolbar .stat {
  font-size: 12px;
}
.vol-table {
  margin-top: 8px;
}
.row-err {
  background: var(--err-bg);
}
.input-error {
  border-color: var(--err-line) !important;
  background: var(--err-bg);
}
.cell-msg {
  font-size: 11.5px;
  margin-top: 3px;
  line-height: 1.4;
}
.cell-msg.error {
  color: var(--err-line);
}
.cell-msg.warning {
  color: #9a6b18;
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
