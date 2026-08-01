<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ChapterSidebar from './components/ChapterSidebar.vue'

const route = useRoute()
const sidebarOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  },
)
</script>

<template>
  <div class="app-shell">
    <ChapterSidebar :open="sidebarOpen" @close="sidebarOpen = false" />

    <section class="workspace-shell">
      <header class="mobile-header">
        <button
          class="menu-button"
          type="button"
          aria-label="打开章节目录"
          :aria-expanded="sidebarOpen"
          @click="sidebarOpen = true"
        >
          <span aria-hidden="true">☰</span>
          目录
        </button>
        <span class="mobile-brand">BITCRAFT // {{ route.meta.chapterNumber ?? '01' }}</span>
      </header>

      <main class="workspace" tabindex="-1">
        <RouterView />
      </main>
    </section>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100svh;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
}

.workspace-shell {
  min-width: 0;
  min-height: 100svh;
  background:
    linear-gradient(rgba(255, 255, 255, 0.018) 1px, transparent 1px),
    #0b0e12;
  background-size: 100% 4px;
}

.workspace {
  min-height: 100svh;
  overflow: hidden;
}

.mobile-header {
  display: none;
}

@media (max-width: 900px) {
  .app-shell {
    display: block;
  }

  .mobile-header {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    padding: 0 16px;
    border-bottom: 2px solid #253029;
    background: rgba(8, 11, 15, 0.96);
    backdrop-filter: blur(8px);
  }

  .menu-button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #d8ae68;
    font: 700 12px/1 var(--font-mono);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .mobile-brand {
    color: #6d7d70;
    font: 700 10px/1 var(--font-mono);
    letter-spacing: 0.12em;
  }

  .workspace {
    min-height: calc(100svh - 56px);
  }
}
</style>
