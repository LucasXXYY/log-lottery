<script setup lang="ts">
import type { Separate } from '@/types/storeType'
import { useVirtualList } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { SINGLE_TIME_MAX_PERSON_COUNT } from '@/constant/config'

const props = withDefaults(defineProps<{
    totalNumber?: number
    separatedNumber?: Separate[]
}>(), {
    separatedNumber: () => [],
})
const emit = defineEmits<{
    submitData: [total: number, rounds: Separate[]]
    cancel: []
}>()
const { t } = useI18n()
const dialog = ref<HTMLDialogElement>()
const winnerCount = ref(1)
const roundCounts = ref<(number | string)[]>([])
const rowHeight = 48
const { list, containerProps, wrapperProps } = useVirtualList(roundCounts, { itemHeight: rowHeight })

const totalAssigned = computed(() => roundCounts.value.reduce<number>((sum, count) => sum + Number(count), 0))
const canSave = computed(() => roundCounts.value.length > 0
  && roundCounts.value.every(count => typeof count === 'number' && Number.isInteger(count) && count > 0)
  && totalAssigned.value === winnerCount.value)

function setRoundCount(event: Event) {
    const input = event.target as HTMLInputElement
    if (!input.validity.valid) {
        input.value = String(roundCounts.value.length)
        return
    }
    const rounds = input.valueAsNumber
    if (rounds === roundCounts.value.length)
        return

    distributeWinners(winnerCount.value, rounds)
}

function distributeWinners(total: number, rounds: number) {
    const base = Math.floor(total / rounds)
    const remainder = total % rounds
    roundCounts.value = Array.from({ length: rounds }, (_, index) => base + Number(index < remainder))
}

function setWinnerCount(event: Event) {
    const input = event.target as HTMLInputElement
    if (!input.validity.valid) {
        input.value = String(winnerCount.value)
        return
    }
    const total = input.valueAsNumber
    if (total === winnerCount.value)
        return

    winnerCount.value = total
    distributeWinners(total, Math.min(total, roundCounts.value.length))
}

function cancel() {
    emit('cancel')
    dialog.value?.close()
}

function save() {
    if (!canSave.value)
        return

    emit('submitData', winnerCount.value, roundCounts.value.map((count, index) => ({
        id: String(index + 1),
        count: Number(count),
        isUsedCount: 0,
    })))
    dialog.value?.close()
}

watch(() => props.totalNumber, (total) => {
    if (total === undefined)
        return

    const initialTotal = Number.isInteger(total) && total > 0 ? total : 1
    winnerCount.value = initialTotal
    const savedCounts = props.separatedNumber.map(item => item.count)
    roundCounts.value = savedCounts.length ? savedCounts : [initialTotal]
    const remainder = initialTotal - totalAssigned.value
    if (remainder > 0)
        roundCounts.value.unshift(remainder)
    dialog.value?.showModal()
})
</script>

<template>
  <dialog ref="dialog" class="modal" aria-labelledby="configure-rounds-title" @cancel.prevent="cancel">
    <form class="modal-box flex max-h-[80vh] flex-col" @submit.prevent="save">
      <h3 id="configure-rounds-title" class="text-lg font-bold">
        {{ t('dialog.configureRounds') }}
      </h3>
      <div class="mt-4 grid shrink-0 grid-cols-2 gap-4">
        <label class="grid gap-1 text-sm font-medium">
          {{ t('dialog.roundCount') }}
          <input
            :value="roundCounts.length" class="input input-bordered w-full" type="number"
            min="1" :max="winnerCount" step="1" required @change="setRoundCount"
          >
        </label>
        <label class="grid gap-1 text-sm font-medium">
          {{ t('dialog.totalWinners') }}
          <input
            :value="winnerCount" class="input input-bordered w-full" type="number"
            min="1" step="1" required @change="setWinnerCount"
          >
        </label>
      </div>
      <div class="mt-4 grid shrink-0 grid-cols-2 gap-4 border-b border-base-300 py-2 text-sm font-medium" aria-hidden="true">
        <span>{{ t('dialog.roundColumn') }}</span>
        <span>{{ t('dialog.winnersInRound') }}</span>
      </div>
      <div
        v-bind="containerProps" class="min-h-0 overflow-y-auto"
        :style="{ height: `${Math.min(roundCounts.length, 6) * rowHeight}px` }"
      >
        <div v-bind="wrapperProps">
          <label
            v-for="{ index } in list" :key="index"
            class="grid grid-cols-2 items-center gap-4 border-b border-base-300/60"
            :style="{ height: `${rowHeight}px` }"
          >
            <span>{{ t('dialog.round', { number: index + 1 }) }}</span>
            <input
              v-model.number="roundCounts[index]" class="input input-bordered input-sm w-full" type="number"
              min="1" :max="winnerCount" step="1" required
              :aria-label="`${t('dialog.round', { number: index + 1 })} ${t('dialog.winnersInRound')}`"
            >
          </label>
        </div>
      </div>
      <p class="mt-3 shrink-0 text-sm" :class="{ 'text-error': !canSave }" aria-live="polite">
        {{ t('dialog.roundWinnersTotal', { assigned: totalAssigned, total: winnerCount }) }}
      </p>
      <p class="mt-1 shrink-0 text-xs opacity-70">
        {{ t('dialog.dialogSingleDrawLimit', { max: SINGLE_TIME_MAX_PERSON_COUNT }) }}
      </p>
      <div class="modal-action shrink-0">
        <button type="button" class="btn" @click="cancel">
          {{ t('button.cancel') }}
        </button>
        <button type="submit" class="btn btn-primary" :disabled="!canSave">
          {{ t('button.confirm') }}
        </button>
      </div>
    </form>
  </dialog>
</template>
