<script setup lang='ts'>
import { ref } from 'vue'

const visible = ref(false)
function showDrawer() {
    visible.value = true
}
function closeDrawer() {
    visible.value = false
}
defineExpose({
    showDrawer,
    closeDrawer,
})
</script>

<template>
  <div class="drawer drawer-end h-0 w-0">
    <input id="my-drawer-1" v-model="visible" type="checkbox" class="drawer-toggle">
    <div class="drawer-side">
      <label for="my-drawer-1" aria-label="close sidebar" class="drawer-overlay" />
      <div v-if="visible" class="menu bg-base-200 min-h-full w-80 p-4">
        <slot name="content" />
      </div>
    </div>
  </div>
</template>

<style scoped>

</style>
