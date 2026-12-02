<script setup lang="ts">
import { computed } from 'vue'
import { getRuleSpec } from '@/rules/ruleCatalog'

const props = defineProps<{ ruleId: string }>()
const spec = computed(() => getRuleSpec(props.ruleId))
</script>

<template>
  <RouterLink v-if="spec" :to="{ name: 'rules', hash: `#${ruleId}` }" class="rule-link" :title="spec.title">
    {{ ruleId }}
  </RouterLink>
  <span v-else>{{ ruleId }}</span>
</template>

<style scoped>
.rule-link {
  font-family: ui-monospace, 'Cascadia Mono', monospace;
  font-size: 12px;
  background: rgba(156, 47, 36, 0.08);
  padding: 0 6px;
  border-radius: 4px;
  white-space: nowrap;
}
</style>
