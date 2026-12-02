<script setup lang="ts">
import { computed } from 'vue'
import type { ValidationIssue } from '@/rules/validation'

const props = defineProps<{
  label: string
  issues?: ValidationIssue[]
  required?: boolean
  hint?: string
}>()

const first = computed(() => props.issues?.[0])
const stateClass = computed(() => {
  if (!first.value) return ''
  return first.value.level === 'error' ? 'field-error' : 'field-warning'
})
</script>

<template>
  <div class="valid-field" :class="stateClass">
    <label class="field-label">
      {{ label }}<span v-if="required" class="req">*</span>
      <span v-if="hint" class="field-hint">（{{ hint }}）</span>
    </label>
    <slot />
    <div v-for="it in issues ?? []" :key="it.ruleId + it.message" class="field-msg" :class="it.level">
      <span>{{ it.level === 'error' ? '✕' : '⚠' }}</span>
      <span>
        <RouterLink :to="{ name: 'rules', hash: `#${it.ruleId}` }" class="rule-id">{{ it.ruleId }}</RouterLink>
        {{ it.message }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.valid-field {
  min-width: 0;
}
.field-hint {
  font-weight: 400;
  color: var(--ink-faint);
}
.rule-id {
  text-decoration: underline dotted;
}
.rule-id:hover {
  background: rgba(156, 47, 36, 0.12);
}
</style>
