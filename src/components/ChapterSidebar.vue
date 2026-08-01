<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { chapters } from '../data/chapters'

const route = useRoute()
const activeChapters = computed(() => chapters.filter((chapter) => chapter.status === 'active'))
const currentChapterNumber = computed(() => {
  const index = activeChapters.value.findIndex((chapter) => chapter.path === route.path)
  return index >= 0 ? index + 1 : 1
})
const chapterTotal = computed(() => activeChapters.value.length)
const progressPercent = computed(() => currentChapterNumber.value / chapterTotal.value * 100)

const props = defineProps<{
  open: boolean
}>()

const chapterTree = ref<HTMLElement | null>(null)

watch(
  [() => route.path, () => props.open],
  async () => {
    await nextTick()
    const activeLink = chapterTree.value?.querySelector<HTMLElement>('.chapter-link-active')
    activeLink?.scrollIntoView?.({ block: 'nearest' })
  },
  { immediate: true },
)

defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="sidebar-layer" :class="{ open }">
    <button class="sidebar-backdrop" type="button" aria-label="关闭章节目录" @click="$emit('close')" />

    <aside class="sidebar" aria-label="课程章节目录">
      <header class="brand-block">
        <div class="brand-row">
          <div class="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <button class="close-button" type="button" aria-label="关闭章节目录" @click="$emit('close')">
            ×
          </button>
        </div>
        <p class="brand-name">BITCRAFT</p>
        <p class="brand-subtitle">从光到 CPU 的计算机实验</p>
      </header>

      <nav ref="chapterTree" class="chapter-tree">
        <div class="chapter-index-label">
          <span>CHAPTER INDEX</span>
          <span aria-hidden="true">[{{ String(chapterTotal).padStart(2, '0') }}]</span>
        </div>

        <ul class="chapter-list">
          <li v-for="chapter in chapters" :key="chapter.id">
            <RouterLink
              v-if="chapter.status === 'active'"
              :to="chapter.path"
              class="chapter-link"
              active-class="chapter-link-active"
              @click="$emit('close')"
            >
              <span class="branch" aria-hidden="true">&gt;</span>
              <span class="chapter-number">{{ chapter.number }}</span>
              <span class="chapter-title">{{ chapter.title }}</span>
              <span class="active-cursor" aria-hidden="true">▮</span>
            </RouterLink>
          </li>
        </ul>
      </nav>

      <footer class="sidebar-footer">
        <div class="progress-copy">
          <span>学习进度</span>
          <span>{{ String(currentChapterNumber).padStart(2, '0') }} / {{ String(chapterTotal).padStart(2, '0') }}</span>
        </div>
        <div class="progress-track" :aria-label="`课程进度 ${Math.round(progressPercent)}%`">
          <span :style="{ width: `${progressPercent}%` }" />
        </div>
        <p>SYS.READY · 本地实验模式</p>
      </footer>
    </aside>
  </div>
</template>

<style scoped>
.sidebar-layer,
.sidebar {
  min-height: 100svh;
}

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 50;
  width: 280px;
  display: flex;
  flex-direction: column;
  color: #aab4aa;
  border-right: 2px solid #38463b;
  background: #090c0f;
  box-shadow: 6px 0 0 rgba(0, 0, 0, 0.36);
}

.sidebar::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.14;
  background: repeating-linear-gradient(0deg, transparent 0 3px, rgba(118, 151, 124, 0.14) 4px);
}

.brand-block,
.chapter-tree,
.sidebar-footer {
  position: relative;
  z-index: 1;
}

.brand-block {
  flex: 0 0 auto;
  padding: 32px 26px 28px;
  border-bottom: 1px solid #283229;
}

.brand-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.brand-mark {
  width: 32px;
  height: 32px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 3px;
  transform: rotate(45deg);
}

.brand-mark span {
  background: #d99a42;
  box-shadow: 0 0 12px rgba(217, 154, 66, 0.35);
}

.brand-mark span:nth-child(2),
.brand-mark span:nth-child(3) {
  background: #6f8c70;
}

.brand-name {
  margin-top: 22px;
  color: #ecd39c;
  font: 800 22px/1 var(--font-mono);
  letter-spacing: 0.16em;
}

.brand-subtitle {
  margin-top: 9px;
  color: #687469;
  font: 500 11px/1.5 var(--font-mono);
  letter-spacing: 0.08em;
}

.close-button {
  display: none;
  width: 34px;
  height: 34px;
  color: #c9ad78;
  border: 1px solid #38463b;
  font: 400 23px/1 var(--font-mono);
}

.chapter-tree {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-color: #566658 #101511;
  scrollbar-width: thin;
  padding: 30px 18px;
}

.chapter-tree::-webkit-scrollbar {
  width: 8px;
}

.chapter-tree::-webkit-scrollbar-track {
  background: #101511;
}

.chapter-tree::-webkit-scrollbar-thumb {
  border: 2px solid #101511;
  background: #566658;
}

.chapter-index-label {
  display: flex;
  justify-content: space-between;
  color: #718074;
  font: 700 10px/1 var(--font-mono);
  letter-spacing: 0.18em;
}

.chapter-index-label span:last-child {
  color: #465348;
  letter-spacing: 0;
}

.chapter-list {
  margin-top: 18px;
}

.chapter-link {
  min-height: 54px;
  display: grid;
  grid-template-columns: auto auto 1fr auto;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  color: #738076;
  border: 1px solid transparent;
  text-decoration: none;
}

.chapter-link:hover,
.chapter-link:focus-visible {
  color: #e2c27f;
  border-color: #39463b;
  outline: none;
}

.chapter-link-active {
  color: #f1ca76;
  border-color: #6e5834;
  background: #19160f;
  box-shadow: inset 3px 0 #d99a42;
}

.branch {
  color: #3d4a3f;
  font: 400 12px/1 var(--font-mono);
}

.chapter-number {
  color: #849087;
  font: 700 10px/1 var(--font-mono);
}

.chapter-title {
  font: 600 13px/1.2 var(--font-cn);
  letter-spacing: 0.04em;
}

.active-cursor {
  color: #e6a341;
  animation: cursor-blink 1.2s steps(1) infinite;
}

.sidebar-footer {
  flex: 0 0 auto;
  padding: 22px 24px 26px;
  border-top: 1px solid #283229;
}

.progress-copy {
  display: flex;
  justify-content: space-between;
  color: #7b887d;
  font: 700 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.progress-track {
  height: 6px;
  margin-top: 10px;
  border: 1px solid #354137;
  background: #111613;
}

.progress-track span {
  display: block;
  width: 100%;
  height: 100%;
  background: #758d6e;
}

.sidebar-footer p {
  margin-top: 18px;
  color: #48544a;
  font: 600 9px/1 var(--font-mono);
  letter-spacing: 0.12em;
}

.sidebar-backdrop {
  display: none;
}

@keyframes cursor-blink {
  50% {
    opacity: 0;
  }
}

@media (max-width: 900px) {
  .sidebar-layer {
    position: fixed;
    inset: 0;
    z-index: 60;
    pointer-events: none;
  }

  .sidebar {
    transform: translateX(-105%);
    transition: transform 180ms steps(4, end);
  }

  .sidebar-layer.open {
    pointer-events: auto;
  }

  .sidebar-layer.open .sidebar {
    transform: translateX(0);
  }

  .sidebar-backdrop {
    position: absolute;
    inset: 0;
    display: block;
    opacity: 0;
    border: 0;
    background: rgba(0, 0, 0, 0.7);
    transition: opacity 160ms ease;
  }

  .sidebar-layer.open .sidebar-backdrop {
    opacity: 1;
  }

  .close-button {
    display: block;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sidebar,
  .sidebar-backdrop {
    transition: none;
  }

  .active-cursor {
    animation: none;
  }
}
</style>
