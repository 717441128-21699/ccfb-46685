import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  // hash 路由：纯前端静态部署（file:// 或任意静态目录）都能直接跑
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'list',
      component: () => import('@/views/RecordListView.vue'),
      meta: { title: '著录列表' },
    },
    {
      path: '/records/new',
      name: 'record-new',
      component: () => import('@/views/RecordEditorView.vue'),
      meta: { title: '新建著录' },
    },
    {
      path: '/records/:id',
      name: 'record-edit',
      component: () => import('@/views/RecordEditorView.vue'),
      props: true,
      meta: { title: '著录编辑' },
    },
    {
      path: '/rules',
      name: 'rules',
      component: () => import('@/views/RulesView.vue'),
      meta: { title: '著录规则说明' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.afterEach((to) => {
  document.title = `${(to.meta.title as string) ?? ''} · 古籍普查著录工作台`
})

export default router
