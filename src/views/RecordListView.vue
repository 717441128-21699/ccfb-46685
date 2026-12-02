<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useRecordsStore } from '@/stores/records'
import { useEditorStore } from '@/stores/editor'
import type { BindingType, EditionType } from '@/types/models'

const store = useRecordsStore()
const editor = useEditorStore()
const router = useRouter()
const { records, total, query, loading, error, totalPages } = storeToRefs(store)

const EDITIONS: EditionType[] = ['刻本', '活字本', '抄本', '稿本', '石印本', '影印本', '铅印本', '其他']
const BINDINGS: BindingType[] = ['线装', '平装', '精装', '经折装', '蝴蝶装', '包背装', '卷轴装', '其他']

const drafts = computed(() => editor.listDrafts())

onMounted(() => {
  void store.fetchList()
})

function open(id: string) {
  void router.push({ name: 'record-edit', params: { id } })
}

function resumeDraft(recordId: string) {
  void router.push({ name: 'record-edit', params: { id: recordId } })
}

async function remove(id: string, title: string) {
  if (!window.confirm(`确认删除《${title}》？该操作不可恢复。`)) return
  try {
    await store.remove(id)
  } catch (e) {
    window.alert(e instanceof Error ? e.message : '删除失败')
  }
}

async function resetMock() {
  if (!window.confirm('将清空本地模拟数据并恢复 18 部种子古籍，确认？')) return
  localStorage.removeItem('guji.draft.index')
  Object.keys(localStorage)
    .filter((k) => k.startsWith('guji.draft.'))
    .forEach((k) => localStorage.removeItem(k))
  const { mockBackend } = await import('@/api')
  mockBackend.reset()
  await store.fetchList()
}
</script>

<template>
  <div class="list-view">
    <div class="page-head">
      <div>
        <h2>著录列表</h2>
        <p class="muted">共 {{ total }} 部古籍，第 {{ query.page }} / {{ totalPages }} 页</p>
      </div>
      <div class="head-actions">
        <button class="ghost-danger" @click="resetMock">重置演示数据</button>
        <RouterLink class="btn-new" to="/records/new"><button class="primary">＋ 新建著录</button></RouterLink>
      </div>
    </div>

    <div v-if="drafts.length" class="draft-banner card">
      <span class="draft-icon">✎</span>
      <div class="draft-text">
        检测到 {{ drafts.length }} 份未提交的本地草稿（关闭浏览器前自动保存）：
        <a v-for="d in drafts.slice(0, 5)" :key="d.recordId" @click="resumeDraft(d.recordId)">
          {{ d.censusNo }}《{{ d.title }}》
        </a>
        <span v-if="drafts.length > 5" class="muted">等 {{ drafts.length }} 份</span>
      </div>
    </div>

    <div class="filters card">
      <input
        v-model="query.keyword"
        placeholder="搜索题名 / 普查编号 / 索书号 / 著者"
        @keyup.enter="store.fetchList()"
      />
      <select v-model="query.editionType" @change="store.fetchList()">
        <option value="">全部版本类型</option>
        <option v-for="e in EDITIONS" :key="e" :value="e">{{ e }}</option>
      </select>
      <select v-model="query.binding" @change="store.fetchList()">
        <option value="">全部装帧</option>
        <option v-for="b in BINDINGS" :key="b" :value="b">{{ b }}</option>
      </select>
      <select v-model="query.status" @change="store.fetchList()">
        <option value="">全部状态</option>
        <option value="draft">草稿</option>
        <option value="submitted">已提交</option>
      </select>
      <button @click="store.fetchList()">查询</button>
    </div>

    <div class="card table-wrap">
      <p v-if="error" class="empty-tip" style="color: var(--err-line)">{{ error }}</p>
      <p v-else-if="loading" class="empty-tip">加载中…</p>
      <p v-else-if="records.length === 0" class="empty-tip">没有符合条件的著录记录</p>
      <table v-else class="grid">
        <thead>
          <tr>
            <th>普查编号</th>
            <th>题名</th>
            <th>卷数</th>
            <th>著者</th>
            <th>版本类型</th>
            <th>装帧</th>
            <th>状态</th>
            <th>更新时间</th>
            <th style="width: 130px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in records" :key="r.id" @click="open(r.id)" class="row-link">
            <td>{{ r.censusNo }}</td>
            <td class="title-cell">
              {{ r.title }}
              <span v-if="r.isSeries" class="series-tag">丛书</span>
            </td>
            <td>{{ r.totalVolumes ?? '—' }}</td>
            <td>{{ r.authors.map((a) => a.name).join('、') || '—' }}</td>
            <td>{{ r.editionType }}</td>
            <td>{{ r.binding.type }}</td>
            <td>
              <span class="badge" :class="r.meta.status">
                {{ r.meta.status === 'draft' ? '草稿' : '已提交' }}
              </span>
            </td>
            <td class="muted">{{ new Date(r.meta.updatedAt).toLocaleString('zh-CN', { hour12: false }) }}</td>
            <td class="ops" @click.stop>
              <button @click="open(r.id)">编辑</button>
              <button class="ghost-danger" @click="remove(r.id, r.title)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="pager">
      <button :disabled="query.page <= 1" @click="store.setPage(query.page - 1); store.fetchList()">上一页</button>
      <span class="muted">第 {{ query.page }} / {{ totalPages }} 页</span>
      <button :disabled="query.page >= totalPages" @click="store.setPage(query.page + 1); store.fetchList()">
        下一页
      </button>
    </div>
  </div>
</template>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 16px;
}
.page-head h2 {
  font-size: 22px;
}
.head-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}
.btn-new:hover {
  text-decoration: none;
}
.draft-banner {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 16px;
  margin-bottom: 14px;
  border-color: var(--warn-line);
  background: var(--warn-bg);
  font-size: 13px;
}
.draft-icon {
  color: var(--bronze);
  font-size: 16px;
}
.draft-text a {
  margin: 0 8px 0 2px;
  cursor: pointer;
  white-space: nowrap;
}
.filters {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr auto;
  gap: 10px;
  padding: 14px 16px;
  margin-bottom: 14px;
}
.row-link {
  cursor: pointer;
}
.title-cell {
  font-family: var(--font-serif);
  font-weight: 600;
}
.series-tag {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--jade);
  border: 1px solid #b6d4cc;
  background: var(--jade-soft);
  border-radius: 4px;
  padding: 0 5px;
  margin-left: 6px;
}
.ops {
  display: flex;
  gap: 6px;
}
.ops button {
  padding: 4px 10px;
}
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 18px;
}
</style>
