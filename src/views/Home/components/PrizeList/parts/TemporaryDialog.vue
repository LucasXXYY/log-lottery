<script setup lang='ts'>
import type { IImage, IPersonConfig, IPrizeConfig } from '@/types/storeType'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import ImageSync from '@/components/ImageSync/index.vue'
import TemporaryNames from '@/components/TemporaryNames.vue'
import { SINGLE_TIME_MAX_PERSON_COUNT } from '@/constant/config'
import useStore from '@/store'
import { prizeLabel } from '@/utils/prize'
import { eligibleParticipants } from '../../../participants'

const props = defineProps<{
    localImageList: IImage[]
    submitTemporaryPrize: () => boolean
}>()
const { t } = useI18n()
const dialogRef = ref<HTMLDialogElement | null>(null)
const temporaryPrize = defineModel<IPrizeConfig>('temporaryPrize', { required: true })
const { personConfig, prizeConfig } = useStore()
const maxBatch = computed(() => Math.min(temporaryPrize.value.count, SINGLE_TIME_MAX_PERSON_COUNT))
const invalidBatch = computed(() => {
    const size = temporaryPrize.value.batchSize
    return !size || !Number.isInteger(size) || size < 1 || size > maxBatch.value
})

function winCount(person: IPersonConfig) {
    return person.prizeId?.length || person.prizeName?.length || 1
}

function updateBatch(event: Event) {
    const input = event.target as HTMLInputElement
    if (!/^\d*$/.test(input.value)) {
        input.value = String(temporaryPrize.value.batchSize ?? '')
        return
    }
    temporaryPrize.value.batchSize = input.value ? Number(input.value) : undefined
    temporaryPrize.value.separateCount.countList = []
}

const managingNames = ref(false)
const search = ref('')
const selectedOnly = ref(false)
const roster = ref<HTMLElement>()
const eligibleIds = computed(() => new Set(eligibleParticipants(personConfig.getAllPersonList, {
    ...temporaryPrize.value,
    participantIds: undefined,
}).map(person => String(person.id))))
const selectedIds = computed({
    get: () => (temporaryPrize.value.participantIds ?? []).filter(id => eligibleIds.value.has(id)),
    set: (ids: string[]) => {
        temporaryPrize.value.participantIds = ids
    },
})
const matches = computed(() => {
    const query = search.value.trim().toLowerCase()
    return personConfig.getAllPersonList.filter(person =>
        [person.name, person.uid, person.department].some(field => String(field ?? '').toLowerCase().includes(query)),
    )
})
const visiblePeople = computed(() => {
    if (!selectedOnly.value)
        return matches.value
    const selected = new Set(selectedIds.value)
    return matches.value.filter(person => selected.has(String(person.id)))
})
watch([search, selectedOnly], () => {
    if (roster.value)
        roster.value.scrollTop = 0
})
watch(selectedIds, (ids) => {
    if (!ids.length)
        selectedOnly.value = false
})
const remaining = computed(() => Math.max(0, temporaryPrize.value.count - temporaryPrize.value.isUsedCount))
const insufficient = computed(() => !selectedIds.value.length || selectedIds.value.length < remaining.value)

watch(() => temporaryPrize.value.isAll, (allowed) => {
    if (!allowed)
        temporaryPrize.value.participantIds = selectedIds.value
})

function selectMatches() {
    const selected = new Set(selectedIds.value)
    for (const person of matches.value) {
        if (eligibleIds.value.has(String(person.id))) {
            selected.add(String(person.id))
        }
    }
    selectedIds.value = [...selected]
}
function confirm() {
    if (invalidBatch.value || insufficient.value)
        return
    temporaryPrize.value.participantIds = selectedIds.value
    if (props.submitTemporaryPrize()) {
        dialogRef.value?.close()
    }
}
function showDialog() {
    managingNames.value = false
    search.value = ''
    selectedOnly.value = false
    if (roster.value)
        roster.value.scrollTop = 0
    dialogRef.value?.showModal()
}
defineExpose({
    showDialog,
})
</script>

<template>
  <dialog id="temporary-prize-dialog" ref="dialogRef" class="border-none modal">
    <div class="modal-box draw-dialog">
      <h3 class="text-lg font-bold">
        {{ t('dialog.titleTemporary') }}
      </h3>
      <div class="draw-body">
        <div class="flex flex-col gap-1 text-sm">
          <div class="flex items-center justify-between gap-2">
            <label for="activity-name" class="font-medium">{{ t('dialog.drawName') }}</label>
            <button type="button" class="link link-secondary text-xs" :aria-expanded="managingNames" @click="managingNames = !managingNames">
              {{ t(managingNames ? 'dialog.doneNames' : 'dialog.manageNames') }}
            </button>
          </div>
          <input id="activity-name" v-model="temporaryPrize.name" :placeholder="t('dialog.enterName')" class="input input-sm w-full">
        </div>
        <TemporaryNames v-if="managingNames" v-model="prizeConfig.prizeConfig.temporaryNames" />
        <div v-else-if="prizeConfig.prizeConfig.temporaryNames.length" class="flex flex-wrap gap-2">
          <button
            v-for="name in prizeConfig.prizeConfig.temporaryNames" :key="name" type="button"
            class="badge badge-primary h-auto max-w-full cursor-pointer break-all py-1"
            :class="{ 'badge-outline': temporaryPrize.name !== name }"
            :aria-pressed="temporaryPrize.name === name" @click="temporaryPrize.name = name"
          >
            {{ name }}
          </button>
        </div>
        <div class="draw-field">
          <label for="temporary-prize" class="font-medium">{{ t('dialog.prize') }}</label>
          <select id="temporary-prize" v-model="temporaryPrize.picture" class="select select-sm min-w-0 flex-1">
            <option :value="temporaryPrize.picture.url ? { id: '', name: '', url: '' } : temporaryPrize.picture">
              {{ t('dialog.defaultImage') }}
            </option>
            <option v-for="picture in localImageList" :key="picture.id" :value="picture">
              {{ prizeLabel(picture) }}
            </option>
          </select>
          <ImageSync
            v-if="temporaryPrize.picture.url"
            :img-item="temporaryPrize.picture" class="size-9 shrink-0 rounded-lg object-contain"
          />
        </div>
        <label class="draw-field">
          <span>{{ t('dialog.totalWinners') }}</span>
          <input
            v-model="temporaryPrize.count" :disabled="temporaryPrize.isUsedCount > 0"
            type="number" min="1" step="1" class="input input-sm w-full"
            @input="temporaryPrize.separateCount.countList = []"
          >
        </label>
        <label class="draw-field">
          <span>{{ t('dialog.batchSize') }}</span>
          <input
            :value="temporaryPrize.batchSize" inputmode="numeric" pattern="[0-9]*"
            class="input input-sm w-full" :aria-invalid="invalidBatch" @input="updateBatch"
          >
        </label>
        <p v-if="invalidBatch && maxBatch > 0" class="text-sm text-error">
          {{ t('dialog.batchRange', { max: maxBatch }) }}
        </p>
        <section class="draw-participants flex min-w-0 flex-col gap-2">
          <header class="flex flex-col items-start gap-2">
            <h4 class="font-semibold">
              {{ t('dialog.chooseParticipants') }}
            </h4>
            <label class="flex cursor-pointer items-center gap-2">
              <input v-model="temporaryPrize.isAll" type="checkbox" class="checkbox checkbox-sm checkbox-secondary">
              {{ t('dialog.allowPrevious') }}
            </label>
          </header>
          <div class="flex flex-wrap items-center gap-2">
            <input v-model="search" type="search" class="input input-sm w-full" :placeholder="t('dialog.searchPeople')">
            <button class="btn btn-xs" :disabled="!eligibleIds.size" @click="selectedIds = [...eligibleIds]">
              {{ t('dialog.selectAll') }}
            </button>
            <button class="btn btn-xs" :disabled="!search.trim() || !matches.length" @click="selectMatches">
              {{ t('dialog.selectMatches') }}
            </button>
            <button class="btn btn-xs" :disabled="!selectedIds.length" @click="selectedIds = []">
              {{ t('dialog.clearPeople') }}
            </button>
            <button
              class="btn btn-xs ml-auto" :class="{ 'btn-secondary': selectedOnly }"
              :aria-pressed="selectedOnly" :disabled="!selectedIds.length" @click="selectedOnly = !selectedOnly"
            >
              {{ t('dialog.selectedOnly') }}
            </button>
          </div>
          <div ref="roster" class="roster grid grid-cols-1 gap-1.5" tabindex="0" role="group" :aria-label="t('dialog.chooseParticipants')">
            <label
              v-for="person in visiblePeople" :key="person.id"
              class="person-row flex min-w-0 items-center gap-2 rounded-lg border border-base-300 px-2"
              :title="[person.name, person.uid, person.department].filter(Boolean).join(' · ')"
            >
              <input
                v-model="selectedIds" type="checkbox" :value="String(person.id)"
                :disabled="!eligibleIds.has(String(person.id))" class="checkbox checkbox-sm checkbox-secondary"
              >
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ person.name }}</span>
                <span v-if="person.uid || person.department" class="block truncate text-xs opacity-70">
                  {{ [person.uid, person.department].filter(Boolean).join(' · ') }}
                </span>
              </span>
              <span
                v-if="person.isWin" class="avatar-group win-marks" role="img"
                :title="t('dialog.winCount', { count: winCount(person) })"
                :aria-label="t('dialog.winCount', { count: winCount(person) })"
              >
                <span v-for="n in winCount(person)" :key="n" class="avatar" aria-hidden="true">
                  {{ t('dialog.winMark') }}
                </span>
              </span>
              <span v-else class="badge badge-sm shrink-0">{{ t('dialog.notWon') }}</span>
            </label>
            <p v-if="!visiblePeople.length" class="col-span-full py-5 text-center text-sm">
              {{ t('dialog.noMatches') }}
            </p>
          </div>
        </section>
      </div>
      <div class="modal-action mt-0 flex-wrap items-center gap-2 border-t border-base-300 pt-3">
        <p v-if="selectedIds.length" class="mr-auto text-sm font-medium" :class="{ 'text-error': insufficient }" aria-live="polite">
          {{ t('dialog.selectionSummary', { count: selectedIds.length, remaining }) }}
        </p>
        <form method="dialog" class="flex gap-3">
          <button type="button" class="btn btn-sm btn-primary" :disabled="insufficient || invalidBatch" @click="confirm">
            {{ t('button.confirm') }}
          </button>
          <button class="btn btn-sm">
            {{ t('button.cancel') }}
          </button>
        </form>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.draw-dialog {
  display: flex;
  flex-direction: column;
  width: min(94vw, 36rem);
  max-width: none;
  max-height: 94dvh;
  gap: 1rem;
  overflow: hidden;
}

.draw-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem;
}

.draw-field {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.875rem;
  font-weight: 500;
}

.draw-field > input, .draw-field > select {
  flex: 1;
  min-width: 0;
}

.draw-field > label, .draw-field > span {
  width: 7em;
}

.draw-participants {
  border-top: 1px solid var(--color-base-300);
  padding-top: 0.75rem;
}

.draw-body > *, .draw-dialog > :not(.draw-body) {
  flex-shrink: 0;
}

.roster {
  grid-auto-rows: minmax(3rem, auto);
  max-height: clamp(9.75rem, 94dvh - 34rem, 19.875rem);
  scrollbar-gutter: stable;
  scrollbar-color: var(--color-base-content) var(--color-base-200);
  scrollbar-width: thin;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.person-row:not(:has(:disabled)) {
  cursor: pointer;
}

.person-row:hover {
  background: var(--color-base-200);
}

.person-row:has(:checked) {
  border-color: var(--color-secondary);
  background: color-mix(in srgb, var(--color-secondary) 10%, transparent);
}

.win-marks {
  flex-wrap: wrap;
  justify-content: flex-end;
  max-width: 55%;
  padding: 0.25rem 0.375rem 0.25rem 0;
}

.win-marks .avatar {
  width: 1.75rem;
  height: 1.75rem;
  margin-right: -0.375rem;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-base-100);
  border-radius: 50%;
  background: #dc2626;
  color: white;
  font-size: 0.875rem;
  font-weight: 700;
}

.person-row:has(:disabled) > :not(.win-marks) {
  opacity: 0.65;
}

@media (max-width: 32rem) {
  .draw-dialog {
    padding: 1rem;
  }

  .draw-field {
    flex-wrap: wrap;
  }
}
</style>
