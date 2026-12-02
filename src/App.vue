<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { apiMode } from '@/api'
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <RouterLink to="/" class="brand">
          <span class="seal">籍</span>
          <span>
            <strong>古籍普查著录工作台</strong>
            <small>古籍普查登记 · 在线著录系统</small>
          </span>
        </RouterLink>
        <nav class="nav">
          <RouterLink to="/" exact-active-class="active">著录列表</RouterLink>
          <RouterLink to="/records/new" active-class="active">新建著录</RouterLink>
          <RouterLink to="/rules" active-class="active">规则说明</RouterLink>
        </nav>
        <span class="api-mode" :title="apiMode === 'mock' ? '当前使用本地模拟接口（localStorage）' : '当前连接真实后端接口'">
          接口：{{ apiMode === 'mock' ? '本地模拟' : '远程 HTTP' }}
        </span>
      </div>
    </header>

    <main class="page">
      <RouterView v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <footer class="footer">
      前端演示环境 · 著录草稿自动保存在本机浏览器 · 切换 VITE_API_MODE=http 后对接真实后端
    </footer>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.topbar {
  background: linear-gradient(135deg, #3a2f25, #544233);
  color: #f3ead9;
  position: sticky;
  top: 0;
  z-index: 20;
  box-shadow: 0 2px 10px rgba(40, 30, 20, 0.25);
}
.topbar-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 10px 24px;
  display: flex;
  align-items: center;
  gap: 28px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #f3ead9;
}
.brand:hover {
  text-decoration: none;
}
.brand .seal {
  width: 38px;
  height: 38px;
  border-radius: 7px;
  background: var(--vermilion);
  color: #fff6ea;
  font-family: var(--font-serif);
  font-size: 22px;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 2px rgba(255, 240, 220, 0.35);
}
.brand strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 17px;
  letter-spacing: 1px;
}
.brand small {
  display: block;
  font-size: 11px;
  color: #c9b89e;
}
.nav {
  display: flex;
  gap: 4px;
  flex: 1;
}
.nav a {
  color: #d9cbb4;
  padding: 7px 14px;
  border-radius: 6px;
  font-size: 13.5px;
}
.nav a:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
  text-decoration: none;
}
.nav a.active {
  color: #fff6ea;
  background: rgba(255, 255, 255, 0.14);
}
.api-mode {
  font-size: 12px;
  color: #c9b89e;
  border: 1px solid rgba(201, 184, 158, 0.4);
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.page {
  flex: 1;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 22px 24px 40px;
}
.footer {
  text-align: center;
  color: var(--ink-faint);
  font-size: 12px;
  padding: 16px;
  border-top: 1px solid var(--line-soft);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
