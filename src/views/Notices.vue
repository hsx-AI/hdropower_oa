<script setup lang="ts">
import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import NoticesPage from './NoticesPage';

const host = ref<HTMLElement | null>(null);
let root: Root | undefined;

onMounted(() => {
  if (!host.value) return;
  root = createRoot(host.value);
  root.render(createElement(NoticesPage));
});
onBeforeUnmount(() => root?.unmount());
</script>
<template>
  <section ref="host"></section>
</template>
