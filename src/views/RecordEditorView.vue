<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useEditorStore } from '@/stores/editor'
import { validateRecord, getBlockingIssues, type ValidationIssue } from '@/rules/validation'
import { EDITION_TYPE_HINTS, isFieldGroupVisible } from '@/rules/fieldVisibility'
import type {
  Artisan,
  BindingType,
  Colophon,
  EditionType,
  Inscription,
  InscriptionKind,
  ManuscriptKind,
  MovableTypeMaterial,
  Seal,
  SealKind,
  SubItem,
} from '@/types/models'
import { genId } from '@/utils/id'
import ValidField from '@/components/ValidField.vue'
import VolumeTable from '@/components/VolumeTable.vue'
import RepeatableList from '@/components/RepeatableList.vue'
import SubItemTree from '@/components/SubItemTree.vue'
import ReignYearInput from '@/components/ReignYearInput.vue'

const route = useRoute()
const router = useRouter()
const store = useEditorStore()
const { record, loading, pendingDraft, lastSavedAt } = storeToRefs(store)

const EDITIONS: EditionType[] = ['刻本', '活字本', '抄本', '稿本', '石印本', '影印本', '铅印本', '其他']
const BINDINGS: BindingType[] = ['线装', '平装', '精装', '经折装', '蝴蝶装', '包背装', '卷轴装', '其他']
const MATERIALS: MovableTypeMaterial[] = ['木活字', '铜活字', '泥活字', '锡活字', '磁活字']
const MS_KINDS: ManuscriptKind[] = ['手稿本', '清稿本', '修改稿本', '底稿本']
const INSCRIPTION_KINDS: InscriptionKind[] = ['题', '跋', '题跋', '观款', '校记']
const SEAL_KINDS: SealKind[] = ['名号印', '斋馆印', '藏书印', '鉴赏印', '官印', '闲章']

const isNew = computed(() => route.name === 'record-new')

// ---- 初始化 ----
void (async () => {
  if (isNew.value) {
    store.beginNew()
  } else {
    await store.load(String(route.params.id))
  }
})()

// ---- 实时校验 ----
// 模板最外层 v-if="!record" 已保证非空；r 为非空别名，避免模板内反复空值收窄
const r = computed(() => record.value as NonNullable<typeof record.value>)
const issues = computed<ValidationIssue[]>(() => (record.value ? validateRecord(record.value) : []))
const blocking = computed(() => getBlockingIssues(issues.value))
const errorCount = computed(() => issues.value.filter((i) => i.level === 'error').length)
const warnCount = computed(() => issues.value.filter((i) => i.level === 'warning').length)

function fieldIssues(field: string): ValidationIssue[] {
  return issues.value.filter((i) => i.field === field || i.field.startsWith(`${field}[`) || i.field.startsWith(`${field}.`))
}

// ---- 草稿防抖自动保存 ----
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  record,
  () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => store.saveDraft(), 800)
  },
  { deep: true },
)
onUnmounted(() => {
  if (timer) clearTimeout(timer)
})

function saveNow() {
  store.saveDraft()
}

// ---- 动态显隐 ----
function visible(groupKey: string): boolean {
  return r.value ? isFieldGroupVisible(groupKey, r.value.editionType) : false
}
const editionHint = computed(() => (r.value ? EDITION_TYPE_HINTS[r.value.editionType] : ''))

function onEditionChange() {
  // 不删除任何已填字段；刻本→抄本时刻工/牌记仅隐藏，切回即恢复
}

// ---- 重复条目增删 ----
function addAuthor() {
  r.value?.authors.push({ name: '', dynasty: '', birthYear: null, deathYear: null, role: '撰' })
}
function removeAuthor(i: number) {
  r.value?.authors.splice(i, 1)
}

function addArtisan() {
  r.value?.artisans.push({ id: genId('art'), name: '', scope: '' } as Artisan)
}
function addColophon() {
  r.value?.colophons.push({ id: genId('col'), text: '', position: '' } as Colophon)
}
function addInscription() {
  r.value?.inscriptions.push(createInscriptionRow())
}
function addSeal() {
  r.value?.seals.push(createSealRow())
}
function createInscriptionRow(): Inscription {
  return { id: genId('ins'), kind: '跋', author: '', content: '', dateText: '' }
}
function createSealRow(): Seal {
  return { id: genId('seal'), kind: '藏书印', text: '', position: '', owner: '' }
}

// ---- 丛书 ----
function setSeries(v: boolean) {
  if (!r.value) return
  r.value.isSeries = v
  if (v && r.value.subItems.length === 0) {
    r.value.subItems.push({ id: genId('sub'), title: '', volumes: null, author: '', children: [], note: '' })
  }
}
function updateSubItems(items: SubItem[]) {
  if (r.value) r.value.subItems = items
}
const leafSum = computed(() => {
  const walk = (list: SubItem[]): number =>
    list.reduce((acc, it) => acc + (it.children.length ? walk(it.children) : (it.volumes ?? 0)), 0)
  return r.value ? walk(r.value.subItems) : 0
})
const seriesIssue = computed(() => issues.value.find((i) => i.ruleId === 'R-SER-01'))

// ---- 提交 ----
const submitError = ref('')
async function doSubmit(status: 'draft' | 'submitted') {
  submitError.value = ''
  if (status === 'submitted' && blocking.value.length > 0) {
    submitError.value = `存在 ${blocking.value.length} 条阻断性错误（error），请先按规范修正；警告（warning）不阻断。`
    document.querySelector('.issue-panel')?.scrollIntoView({ behavior: 'smooth' })
    return
  }
  try {
    const saved = await store.submit(status)
    if (status === 'submitted') {
      window.alert(`《${saved.title || '未题名'}》已提交，普查编号 ${saved.censusNo}`)
    }
    void router.push({ name: 'list' })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : '保存失败'
  }
}
</script>

<template>
  <div v-if="loading" class="empty-tip">记录加载中…</div>
  <div v-else-if="!record" class="empty-tip">
    记录不存在或已被删除。<RouterLink to="/">返回列表</RouterLink>
  </div>

  <div v-else class="editor">
    <!-- 恢复草稿提示 -->
    <div v-if="pendingDraft" class="recover-bar card">
      <span>✎ 检测到本机于 {{ new Date(pendingDraft.savedAt).toLocaleString('zh-CN', { hour12: false }) }} 自动保存的草稿《{{ pendingDraft.title }}》，是否恢复上次填写内容？</span>
      <div>
        <button class="primary" @click="store.restoreDraft()">恢复草稿</button>
        <button @click="store.discardDraft()">放弃草稿，用服务器版本</button>
      </div>
    </div>

    <div class="editor-head">
      <div>
        <h2>{{ isNew ? '新建著录' : '著录编辑' }}
          <span class="muted serif-normal">{{ r.censusNo }}</span>
        </h2>
        <p class="muted">
          字段随版本类型 / 装帧动态显隐；隐藏字段数据保留不丢。修改后 0.8 秒自动存草稿。
          <template v-if="lastSavedAt">最近自动保存：{{ new Date(lastSavedAt).toLocaleTimeString('zh-CN', { hour12: false }) }}</template>
        </p>
      </div>
      <div class="head-btns">
        <button @click="saveNow">立即存草稿</button>
        <button @click="doSubmit('draft')">存为草稿</button>
        <button class="primary" @click="doSubmit('submitted')">校验并提交</button>
      </div>
    </div>

    <p v-if="submitError" class="submit-err">{{ submitError }}</p>

    <!-- 问题总览 -->
    <div class="issue-panel card">
      <div class="issue-summary">
        <span class="badge err" v-if="errorCount">错误 {{ errorCount }}</span>
        <span class="badge draft" v-if="warnCount">警告 {{ warnCount }}</span>
        <span v-if="!errorCount && !warnCount" class="all-ok">✓ 当前无校验问题</span>
        <span class="muted issue-tip">点击规则号可跳转规则说明页对应条文</span>
      </div>
      <ul v-if="issues.length" class="issue-list">
        <li v-for="(it, idx) in issues" :key="it.ruleId + idx" :class="it.level">
          <RouterLink :to="{ name: 'rules', hash: `#${it.ruleId}` }">{{ it.ruleId }}</RouterLink>
          <em>{{ it.level === 'error' ? '错误' : '警告' }}</em>
          <span>{{ it.message }}</span>
        </li>
      </ul>
    </div>

    <!-- 一、基本信息 -->
    <section class="card block">
      <div class="section-title"><h3>一、基本信息</h3><span class="hint">R-BASE-01</span></div>
      <div class="grid-form">
        <ValidField label="普查编号" required :issues="fieldIssues('censusNo')">
          <input v-model="r.censusNo" placeholder="如 JG-0019" />
        </ValidField>
        <ValidField label="索书号" :issues="[]">
          <input v-model="r.callNo" placeholder="如 善/01234" />
        </ValidField>
        <ValidField label="正题名" required :issues="fieldIssues('title')">
          <input v-model="r.title" placeholder="如 十三经注疏" />
        </ValidField>
        <ValidField label="总卷数" required :issues="fieldIssues('totalVolumes')" hint="不可考填 0">
          <input v-model.number="r.totalVolumes" type="number" min="0" />
        </ValidField>
      </div>

      <div class="sub-head">
        <h4>著者（可多条）</h4>
        <button type="button" @click="addAuthor">＋ 加著者</button>
      </div>
      <div v-for="(a, i) in r.authors" :key="i" class="grid-form author-row">
        <ValidField :label="`著者 ${i + 1} 姓名`" required :issues="fieldIssues(`authors[${i}].name`)">
          <input v-model="a.name" placeholder="如 阮元" />
        </ValidField>
        <label class="plain-label">朝代<input v-model="a.dynasty" placeholder="如 清" /></label>
        <label class="plain-label">生年（公元，可空）<input v-model.number="a.birthYear" type="number" placeholder="如 1764" /></label>
        <label class="plain-label">卒年（公元，可空）<input v-model.number="a.deathYear" type="number" placeholder="如 1849" /></label>
        <label class="plain-label">责任方式
          <select v-model="a.role">
            <option v-for="role in ['撰', '注', '疏', '辑', '校', '编', '译', '传', '校刻', '总纂']" :key="role">{{ role }}</option>
          </select>
        </label>
        <button type="button" class="ghost-danger" @click="removeAuthor(i)">删除</button>
      </div>
      <p v-if="r.authors.length === 0" class="muted empty">暂无著者，点击“加著者”添加</p>
    </section>

    <!-- 二、版本项 -->
    <section class="card block">
      <div class="section-title">
        <h3>二、版本项</h3>
        <span class="hint">字段随版本类型动态显隐，收起不丢数据</span>
      </div>

      <div class="grid-form">
        <ValidField label="版本类型" required :issues="fieldIssues('editionType')">
          <select v-model="r.editionType" @change="onEditionChange">
            <option v-for="e in EDITIONS" :key="e" :value="e">{{ e }}</option>
          </select>
        </ValidField>
        <ValidField label="版本说明" :issues="[]">
          <input v-model="r.editionNote" placeholder="如 清乾隆三十九年武英殿刻本" />
        </ValidField>
      </div>
      <p class="edition-hint">▸ {{ editionHint }}</p>

      <ReignYearInput :record="r" :issues="issues" />

      <!-- 刻本：刻工 + 牌记 -->
      <div v-if="visible('artisans')" class="dyn-group">
        <div class="sub-head">
          <h4>刻工 <span class="muted">（仅刻本显示；切走后数据保留）</span></h4>
          <button type="button" @click="addArtisan">＋ 加刻工</button>
        </div>
        <RepeatableList
          :items="r.artisans"
          :issues="fieldIssues('artisans')"
          field-prefix="artisans"
          :add-label="'加刻工'"
          :create-row="() => ({ id: genId('art'), name: '', scope: '' })"
          :columns="[
            { key: 'name', label: '刻工姓名', placeholder: '如 陶南星', width: '180px' },
            { key: 'scope', label: '所刻卷次', placeholder: '如 卷一至卷五十' },
          ]"
          @add="addArtisan"
          @remove="(i: number) => r.artisans.splice(i, 1)"
        />
      </div>

      <div v-if="visible('colophons')" class="dyn-group">
        <div class="sub-head">
          <h4>牌记 <span class="muted">（R-ED-02：无牌记须在备注写明“未见牌记”）</span></h4>
          <button type="button" @click="addColophon">＋ 加牌记</button>
        </div>
        <RepeatableList
          :items="r.colophons"
          :issues="fieldIssues('colophons')"
          field-prefix="colophons"
          :add-label="'加牌记'"
          :create-row="() => ({ id: genId('col'), text: '', position: '' })"
          :columns="[
            { key: 'text', label: '牌记全文', placeholder: '如 嘉庆二十年冬十月南昌府学开雕', type: 'textarea' },
            { key: 'position', label: '所在位置', placeholder: '如 卷末 / 目录后', width: '160px' },
          ]"
          @add="addColophon"
          @remove="(i: number) => r.colophons.splice(i, 1)"
        />
      </div>

      <!-- 活字本 -->
      <div v-if="visible('movableType')" class="dyn-group grid-form">
        <ValidField label="活字材质" :issues="fieldIssues('movableType')">
          <select v-model="r.movableType">
            <option value="" disabled>请选择材质</option>
            <option v-for="m in MATERIALS" :key="m" :value="m">{{ m }}</option>
          </select>
        </ValidField>
      </div>

      <!-- 抄本 / 稿本：抄写人 -->
      <div v-if="visible('copyist')" class="dyn-group grid-form">
        <ValidField label="抄写人" required :issues="fieldIssues('copyist')" hint="无考填“抄写人无考”">
          <input v-model="r.copyist" placeholder="如 赵一清；抄写人无考" />
        </ValidField>
        <label class="plain-label">抄稿年（公元，可空）
          <input v-model.number="r.copyYear" type="number" placeholder="如 1754" />
        </label>
      </div>

      <!-- 稿本类型 -->
      <div v-if="visible('manuscriptKind')" class="dyn-group grid-form">
        <ValidField label="稿本类型" :issues="fieldIssues('manuscriptKind')">
          <select v-model="r.manuscriptKind">
            <option value="" disabled>请选择</option>
            <option v-for="k in MS_KINDS" :key="k" :value="k">{{ k }}</option>
          </select>
        </ValidField>
      </div>

      <!-- 刊刻地 / 出版者 -->
      <div v-if="visible('publishPlace')" class="dyn-group grid-form">
        <label class="plain-label">刊刻地 / 出版地<input v-model="r.publishPlace" placeholder="如 南昌" /></label>
        <label class="plain-label">刊刻者 / 出版者<input v-model="r.publisher" placeholder="如 江西南昌府学" /></label>
      </div>
    </section>

    <!-- 三、版式与装帧 -->
    <section class="card block">
      <div class="section-title"><h3>三、版式与装帧</h3><span class="hint">R-LAY-01</span></div>
      <div class="grid-form">
        <ValidField label="半叶行数" :issues="fieldIssues('layout.halfFoldRows')">
          <input v-model.number="r.layout.halfFoldRows" type="number" min="1" placeholder="如 10" />
        </ValidField>
        <ValidField label="每行字数" :issues="fieldIssues('layout.charsPerRow')">
          <input v-model.number="r.layout.charsPerRow" type="number" min="1" placeholder="如 20" />
        </ValidField>
        <label class="plain-label">版框尺寸（高×宽 cm）<input v-model="r.layout.frameSize" placeholder="如 19.2×14.5" /></label>
        <label class="plain-label">版心<input v-model="r.layout.banxin" placeholder="如 白口 单鱼尾" /></label>
        <label class="plain-label">边栏<input v-model="r.layout.border" placeholder="如 左右双边" /></label>
      </div>
      <div class="grid-form" style="margin-top: 12px">
        <ValidField label="装帧形式" required :issues="fieldIssues('binding.type')">
          <select v-model="r.binding.type">
            <option v-for="b in BINDINGS" :key="b" :value="b">{{ b }}</option>
          </select>
        </ValidField>
        <label class="plain-label">册数<input v-model.number="r.binding.volumes" type="number" min="1" /></label>
        <label class="plain-label">开本（高×宽 cm）<input v-model="r.binding.size" placeholder="如 27.8×17.2" /></label>
        <label class="plain-label">装帧备注<input v-model="r.binding.note" placeholder="破损、函套、重装情况" /></label>
      </div>
    </section>

    <!-- 四、存缺卷 -->
    <section class="card block">
      <div class="section-title">
        <h3>四、存缺卷</h3>
        <span class="hint">R-VOL-01/02/03：卷号不超总卷数、不重复、逐卷覆盖</span>
      </div>
      <VolumeTable :record="r" :issues="issues" />
    </section>

    <!-- 五、丛书子目 -->
    <section class="card block">
      <div class="section-title"><h3>五、丛书与子目</h3><span class="hint">R-SER-01/02</span></div>
      <div class="series-switch">
        <label><input type="radio" :checked="r.isSeries" @change="setSeries(true)" /> 该书为丛书（逐层著录子目）</label>
        <label><input type="radio" :checked="!r.isSeries" @change="setSeries(false)" /> 非丛书</label>
      </div>
      <template v-if="r.isSeries">
        <SubItemTree :items="r.subItems" :depth="0" :issues="fieldIssues('subItems')" @update:items="updateSubItems" />
        <div class="series-sum" :class="{ bad: seriesIssue }">
          叶子子目卷数合计：<strong>{{ leafSum }}</strong> 卷 ｜ 丛书总卷数：
          <strong>{{ r.totalVolumes ?? '未填' }}</strong> 卷
          <span v-if="seriesIssue" class="sum-err">✕ {{ seriesIssue.message }}</span>
          <span v-else class="sum-ok">✓ 合计一致</span>
        </div>
      </template>
    </section>

    <!-- 六、题跋 -->
    <section class="card block">
      <div class="section-title"><h3>六、题跋</h3><span class="hint">R-ITM-01：逐条著录</span></div>
      <RepeatableList
        :items="r.inscriptions"
        :issues="fieldIssues('inscriptions')"
        field-prefix="inscriptions"
        :add-label="'加题跋'"
        :create-row="createInscriptionRow"
        :columns="[
          { key: 'kind', label: '类型', type: 'select', options: INSCRIPTION_KINDS, width: '110px' },
          { key: 'author', label: '作者', placeholder: '如 傅增湘', width: '150px' },
          { key: 'dateText', label: '纪年原文', placeholder: '如 壬申孟冬', width: '150px' },
          { key: 'content', label: '内容 / 摘要', placeholder: '题跋原文或摘要', type: 'textarea' },
        ]"
        @add="addInscription"
        @remove="(i: number) => r.inscriptions.splice(i, 1)"
      />
    </section>

    <!-- 七、印章 -->
    <section class="card block">
      <div class="section-title"><h3>七、印章</h3><span class="hint">R-ITM-02：逐条著录</span></div>
      <RepeatableList
        :items="r.seals"
        :issues="fieldIssues('seals')"
        field-prefix="seals"
        :add-label="'加印章'"
        :create-row="createSealRow"
        :columns="[
          { key: 'kind', label: '类型', type: 'select', options: SEAL_KINDS, width: '110px' },
          { key: 'text', label: '印文', placeholder: '如 海源阁藏', width: '170px' },
          { key: 'owner', label: '印主', placeholder: '如 傅增湘', width: '130px' },
          { key: 'position', label: '钤印位置', placeholder: '如 卷端首叶' },
        ]"
        @add="addSeal"
        @remove="(i: number) => r.seals.splice(i, 1)"
      />
    </section>

    <!-- 八、备注 -->
    <section class="card block">
      <div class="section-title"><h3>八、备注与破损情况</h3></div>
      <textarea v-model="r.remark" rows="3" placeholder="如 未见牌记；卷一书口破损；刻工无考……" />
    </section>

    <div class="editor-foot">
      <RouterLink to="/">返回列表（草稿已自动保存）</RouterLink>
      <div class="head-btns">
        <button @click="doSubmit('draft')">存为草稿</button>
        <button class="primary" @click="doSubmit('submitted')">校验并提交</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.editor-head,
.editor-foot {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}
.editor-head h2 {
  font-size: 22px;
}
.serif-normal {
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  margin-left: 8px;
}
.head-btns {
  display: flex;
  gap: 8px;
}
.recover-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  border-color: var(--warn-line);
  background: var(--warn-bg);
  flex-wrap: wrap;
}
.recover-bar div {
  display: flex;
  gap: 8px;
}
.submit-err {
  color: var(--err-line);
  background: var(--err-bg);
  border: 1px solid var(--err-line);
  border-radius: 6px;
  padding: 10px 14px;
}
.issue-panel {
  padding: 12px 16px;
}
.issue-summary {
  display: flex;
  align-items: center;
  gap: 10px;
}
.issue-tip {
  font-size: 12px;
}
.all-ok {
  color: var(--jade);
  font-weight: 600;
}
.issue-list {
  margin: 10px 0 0;
  padding-left: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 220px;
  overflow: auto;
}
.issue-list li {
  font-size: 12.5px;
  display: flex;
  gap: 8px;
  align-items: baseline;
}
.issue-list li em {
  font-style: normal;
  font-size: 11px;
  border-radius: 4px;
  padding: 0 6px;
  white-space: nowrap;
}
.issue-list li.error em {
  background: var(--err-bg);
  color: var(--err-line);
}
.issue-list li.warning em {
  background: var(--warn-bg);
  color: #9a6b18;
}
.block {
  padding: 4px 16px 16px;
}
.grid-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px 16px;
}
.plain-label {
  display: block;
  font-size: 12.5px;
  color: var(--ink-soft);
  font-weight: 600;
}
.plain-label input,
.plain-label select {
  margin-top: 4px;
  font-weight: 400;
}
.sub-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 18px 0 8px;
}
.sub-head h4 {
  font-size: 14px;
}
.author-row {
  margin-bottom: 8px;
  align-items: end;
}
.author-row button {
  height: 34px;
}
.empty {
  padding: 8px 0;
}
.edition-hint {
  margin: 10px 0;
  padding: 8px 12px;
  background: #f1e9da;
  border-radius: 6px;
  font-size: 12.5px;
  color: var(--ink-soft);
}
.dyn-group {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}
.series-switch {
  display: flex;
  gap: 24px;
  margin-bottom: 10px;
}
.series-switch label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}
.series-switch input[type='radio'] {
  width: auto;
}
.series-sum {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 6px;
  background: var(--jade-soft);
  color: var(--jade);
  font-size: 13px;
}
.series-sum.bad {
  background: var(--err-bg);
  color: var(--err-line);
}
.sum-err {
  margin-left: 8px;
  font-weight: 600;
}
.sum-ok {
  margin-left: 8px;
  font-weight: 600;
}
.editor-foot {
  border-top: 1px solid var(--line-soft);
  padding-top: 14px;
}
</style>
