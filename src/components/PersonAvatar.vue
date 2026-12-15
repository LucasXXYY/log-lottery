<script setup lang='ts'>
import { useObjectUrl } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

const props = defineProps<{ avatar?: string, file?: Blob }>()
const fileUrl = useObjectUrl(() => props.file)
const src = computed(() => fileUrl.value || props.avatar)
const failed = ref(false)
watch(src, () => {
    failed.value = false
})
</script>

<template>
  <span class="inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-base-200 align-middle text-base-content/50">
    <img v-if="src && !failed" :key="src" :src="src" alt="" class="size-full object-cover" @error="failed = true">
    <span v-else>–</span>
  </span>
</template>
