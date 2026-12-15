<script setup lang='ts'>
import { Grip } from 'lucide-vue-next'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from 'vue-i18n'
import { HoverTip } from '@/components/index'
import EditSeparateDialog from '@/components/NumberSeparate/EditSeparateDialog.vue'
import PageHeader from '@/components/PageHeader/index.vue'
import TemporaryNames from '@/components/TemporaryNames.vue'
import { usePrizeConfig as usePrizeStore } from '@/store/prizeConfig'
import { usePrizeConfig } from './usePrizeConfig'

const { addPrize, resetDefault, delAll, delItem, prizeList, currentPrize, selectedPrize, submitData, closePrizeSettings, changePrizeStatus, selectPrize, localImageList } = usePrizeConfig()
const { t } = useI18n()
const prizeStore = usePrizeStore()
</script>

<template>
  <div>
    <PageHeader :title="t('viewTitle.prizeManagement')">
      <template #buttons>
        <div class="flex w-full gap-3">
          <button class="btn btn-info btn-sm" @click="addPrize">
            {{ t('button.add') }}
          </button>
          <button class="btn btn-info btn-sm" @click="resetDefault">
            {{ t('button.resetDefault') }}
          </button>
          <button class="btn btn-error btn-sm" @click="delAll">
            {{ t('button.allDelete') }}
          </button>
        </div>
      </template>
      <template #alerts>
        <div role="alert" class="w-full my-4 alert alert-info">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="w-6 h-6 stroke-current shrink-0">
            <path
              stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{{ t('dialog.tipResetPrize') }}</span>
        </div>
      </template>
    </PageHeader>
    <TemporaryNames v-model="prizeStore.prizeConfig.temporaryNames" class="my-4" />
    <VueDraggable
      v-model="prizeList"
      :animation="150"
      handle=".handle"
      class="m-0 overflow-x-auto p-0"
    >
      <div
        v-for="item in prizeList" :key="item.id" class="grid min-w-[44rem] grid-cols-[auto_minmax(8rem,1fr)_minmax(7rem,9rem)_minmax(13rem,2fr)_auto_auto_auto] items-center gap-4 px-2 py-5"
        :class="currentPrize.id === item.id ? 'border border-dotted rounded-xl' : null"
      >
        <label class="flex items-center justify-center max-w-xs px-2 handle form-control">
          <Grip class="w-10 h-10 cursor-move handle" />
        </label>
        <label class="min-w-0 form-control">
          <div class="label">
            <span class="label-text">{{ t('table.prizeName') }}</span>
          </div>
          <input
            v-model="item.name" type="text" :placeholder="t('placeHolder.name')"
            class="w-full max-w-xs input-sm input input-bordered"
          >
        </label>
        <label class="min-w-0 form-control">
          <div class="label">
            <span class="label-text">{{ t('table.image') }}</span>
          </div>
          <select v-model="item.picture" class="w-full truncate select select-warning select-sm">
            <option v-if="item.picture.id" :value="{ id: '', name: '', url: '' }">❌</option>
            <option disabled selected>{{ t('table.selectPicture') }}</option>
            <option v-for="picItem in localImageList" :key="picItem.id" :title="picItem.name" class="w-full max-w-full" :value="picItem">
              <span class="truncate w-option-xs">{{ picItem.name }}</span>
            </option>
          </select>
        </label>
        <div class="min-w-0">
          <div class="label gap-2">
            <span class="label-text whitespace-normal">{{ t('table.prizeRounds') }}</span>
            <HoverTip :tip="t('tooltip.onceNumberMax')" />
          </div>
          <button
            type="button" class="flex w-full flex-wrap items-center gap-2 rounded-md p-1 text-left hover:bg-base-200 focus-visible:outline"
            :aria-label="`${item.name} · ${t('dialog.configureRounds')}`"
            @click="selectPrize(item)"
          >
            <span class="shrink-0 text-sm">
              {{ t('table.prizeRoundCount', { num: item.separateCount.countList.length || 1 }, item.separateCount.countList.length || 1) }}
            </span>
            <template v-if="item.separateCount.countList.length">
              <span
                v-for="round in item.separateCount.countList" :key="round.id"
                class="relative inline-flex min-w-8 items-center justify-center overflow-hidden rounded-sm bg-slate-600/60 px-2 py-1"
                :title="`${t('tooltip.doneCount')}${round.isUsedCount}/${round.count}`"
              >
                <span
                  class="absolute inset-y-0 left-0 bg-blue-300/40"
                  :style="{ width: `${round.count > 0 ? round.isUsedCount * 100 / round.count : 0}%` }"
                />
                <span class="relative">{{ round.count }}</span>
              </span>
            </template>
            <span v-else class="rounded-sm bg-slate-600/60 px-2 py-1">{{ item.count }}</span>
            <span class="text-sm text-secondary">{{ t('button.setting') }}</span>
          </button>
          <div class="tooltip tooltip-bottom mt-1 w-full" :data-tip="`${t('table.isDone')} ${item.isUsedCount}/${item.count}`">
            <progress class="progress w-full" :value="item.isUsedCount" :max="item.count" />
          </div>
        </div>
        <label class="flex items-center gap-2 whitespace-nowrap form-control">
          <div class="label">
            <span class="label-text">{{ t('table.isDone') }}</span>
          </div>
          <input
            type="checkbox" :checked="item.isUsed" class="border-solid checkbox checkbox-secondary border"
            @change="changePrizeStatus(item)"
          >
        </label>
        <label class="flex items-center gap-2 whitespace-nowrap form-control">
          <div class="label">
            <span class="label-text">{{ t('table.fullParticipation') }}</span>
          </div>
          <input
            type="checkbox" :checked="item.isAll" class="border-solid checkbox checkbox-secondary border"
            @change="item.isAll = !item.isAll"
          >
        </label>
        <label class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.operation') }}</span>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-error btn-xs" @click="delItem(item)">{{ t('button.delete') }}</button>
          </div>
        </label>
      </div>
    </VueDraggable>
    <EditSeparateDialog
      :total-number="selectedPrize?.count" :separated-number="selectedPrize?.separateCount.countList"
      @submit-data="submitData" @cancel="closePrizeSettings"
    />
  </div>
</template>

<style lang='scss' scoped></style>
