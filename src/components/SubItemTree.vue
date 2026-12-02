<script setup lang="ts">
import { computed } from 'vue'
import type { SubItem } from '@/types/models'
import { genId } from '@/utils/id'
import type { ValidationIssue } from '@/rules/validation'

const props = defineProps<{
  items: SubItem[]
  depth: number
  issues: ValidationIssue[]
}>()

const emit = defineEmits<{ (e: 'update:items', v: SubItem[]): void }>()

function patch(index: number, value: Partial<SubItem>) {
  const next = props.items.map((it, i) => (i === index ? { ...it, ...value } : it))
  emit('update:items', next)
}

function addChild(parent?: SubItem) {
  const node: SubItem = {
    id: genId('sub'),
    title: '',
    volumes: null,
    author: '',
    children: [],
    note: '',
  }
  if (!parent) {
    emit('update:items', [...props.items, node])
  } else {
    parent.children.push(node)
    emit('update:items', [...props.items])
  }
}

function remove(target: SubItem) {
  const walk = (list: SubItem[]): SubItem[] =>
    list
      .filter((it) => it.id !== target.id)
      .map((it) => ({ ...it, children: walk(it.children) }))
  emit('update:items', walk(props.items))
}

/** 叶子卷数合计（与校验引擎同一算法，页面实时显示） */
const leafSum = computed(() => {
  const walk = (list: SubItem[]): number =>
    list.reduce(
      (acc, it) => acc + (it.children.length ? walk(it.children) : (it.volumes ?? 0)),
      0,
    )
  return walk(props.items)
})
defineExpose({ leafSum })

function issuesFor(path: string): ValidationIssue[] {
  return props.issues.filter((i) => i.field.startsWith(path))
}
</script>

<template>
  <div class="sub-tree" :style="{ marginLeft: depth ? 18 : 0 }">
    <div v-for="(it, i) in items" :key="it.id" class="sub-row card-flat">
      <div class="sub-fields">
        <div :class="{ 'field-error': issuesFor(`subItems`).some((x) => x.field.includes(`[${i}].title`)) }">
          <input v-model="it.title" :placeholder="depth === 0 ? '子目题名（如：尚书今古文注疏）' : '下级子目题名'" />
        </div>
        <input
          v-model.number="it.volumes"
          type="number"
          min="0"
          class="vol-input"
          placeholder="卷数"
          :class="{
            'input-error': issuesFor('subItems').some((x) => x.field.includes(`[${i}].volumes`)),
          }"
        />
        <input v-model="it.author" placeholder="著者（可空）" />
        <input v-model="it.note" placeholder="备注（可空）" />
        <div class="sub-ops">
          <button type="button" @click="addChild(it)">＋ 下级</button>
          <button type="button" class="ghost-danger" @click="remove(it)">删除</button>
        </div>
      </div>
      <SubItemTree
        v-if="it.children.length"
        :items="it.children"
        :depth="depth + 1"
        :issues="issues"
        @update:items="(v: SubItem[]) => patch(i, { children: v })"
      />
    </div>
    <button type="button" class="add-line" @click="addChild()">
      ＋ {{ depth === 0 ? '添加一级子目' : '添加下级子目' }}
    </button>
  </div>
</template>

<style scoped>
.sub-tree {
  border-left: 2px solid var(--line-soft);
  padding-left: 10px;
}
.sub-tree:not(:has(.sub-tree)) {
  border-left-color: transparent;
}
.sub-row {
  margin: 8px 0;
}
.sub-fields {
  display: grid;
  grid-template-columns: 2.2fr 0.7fr 1.2fr 1.4fr auto;
  gap: 8px;
  align-items: center;
}
.vol-input {
  text-align: center;
}
.input-error {
  border-color: var(--err-line) !important;
  background: var(--err-bg);
}
.sub-ops {
  display: flex;
  gap: 6px;
  white-space: nowrap;
}
.add-line {
  margin: 6px 0 2px;
  border-style: dashed;
  color: var(--bronze);
}
</style>
