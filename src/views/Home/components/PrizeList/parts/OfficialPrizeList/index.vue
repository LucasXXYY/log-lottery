<script setup lang="ts">
import type { IPrizeConfig } from '@/types/storeType'
import { useScroll } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import defaultPrizeImage from '@/assets/images/龙.png'

const props = defineProps<{
    localPrizeList: IPrizeConfig[]
    temporaryPrizes: IPrizeConfig[]
    currentPrize: IPrizeConfig
}>()
const emit = defineEmits<{
    activate: [prize: IPrizeConfig]
    edit: [prize: IPrizeConfig]
    remove: [id: IPrizeConfig['id']]
}>()
const { t } = useI18n()
const list = ref<HTMLElement>()
const { arrivedState, measure } = useScroll(list)
const entries = computed(() => [
    ...props.temporaryPrizes.map(prize => ({ prize, temporary: true })),
    ...props.localPrizeList.filter(prize => prize.isShow).map(prize => ({ prize, temporary: false })),
])
watch([list, entries, () => props.currentPrize.id], () => {
    const container = list.value
    if (!container)
        return
    const active = container.querySelector<HTMLElement>('.current-prize')
    if (active && (active.offsetTop < container.scrollTop || active.offsetTop + active.offsetHeight > container.scrollTop + container.clientHeight)) {
        container.scrollTop = active.offsetTop
    }
    measure()
}, { flush: 'post' })
</script>

<template>
  <div v-if="entries.length" class="flex max-h-full flex-col items-center">
    <button v-show="!arrivedState.top" class="btn btn-ghost btn-sm" aria-label="↑" @click="list?.scrollBy({ top: -180, behavior: 'smooth' })">
      <SvgIcon name="chevron-up" size="24px" />
    </button>
    <ul ref="list" class="relative flex min-h-0 flex-col gap-2 overflow-y-auto rounded-xl bg-slate-500/50 p-2">
      <li
        v-for="{ prize, temporary } in entries" :key="prize.id"
        class="flex shrink-0 rounded-2xl p-[3px]" :class="{ 'current-prize': currentPrize.id === prize.id }"
      >
        <div class="relative flex w-64 items-center gap-2 rounded-2xl bg-base-100 px-3 shadow-xl">
          <button
            class="flex h-20 min-w-0 flex-1 items-center gap-3 text-left enabled:cursor-pointer disabled:opacity-60"
            :aria-pressed="currentPrize.id === prize.id" :disabled="prize.isUsed" :title="prize.name"
            @click="emit('activate', prize)"
          >
            <span class="h-10 w-10 shrink-0 overflow-hidden rounded-xl">
              <ImageSync v-if="prize.picture.url" :img-item="prize.picture" />
              <img v-else :src="defaultPrizeImage" alt="" class="h-full object-cover">
            </span>
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate font-bold">{{ prize.name }}</span>
              <span class="flex justify-between text-xs">
                <span>{{ temporary ? t('dialog.temporary') : t('dialog.official') }}</span>
                <span>{{ prize.isUsedCount }}/{{ prize.count }}</span>
              </span>
              <progress class="progress progress-primary mt-1 w-full" :value="prize.isUsedCount" :max="prize.count" />
            </span>
          </button>
          <div v-if="temporary" class="flex flex-col">
            <button v-if="!prize.isUsed" class="btn btn-ghost btn-sm btn-square" :aria-label="t('tooltip.edit')" @click="emit('edit', prize)">
              <SvgIcon name="edit" />
            </button>
            <button class="btn btn-ghost btn-sm btn-square" :aria-label="t('tooltip.delete')" @click="emit('remove', prize.id)">
              <SvgIcon name="delete" />
            </button>
          </div>
        </div>
      </li>
    </ul>
    <button v-show="!arrivedState.bottom" class="btn btn-ghost btn-sm" aria-label="↓" @click="list?.scrollBy({ top: 180, behavior: 'smooth' })">
      <SvgIcon name="chevron-down" size="24px" />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use "./index.scss";
</style>
