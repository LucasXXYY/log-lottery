<script setup lang='ts'>
import { ref } from 'vue'
import OfficialPrizeList from './parts/OfficialPrizeList/index.vue'
import OperationButton from './parts/OperationButton.vue'
import TemporaryDialog from './parts/TemporaryDialog.vue'
import { usePrizeList } from './usePrizeList'

const temporaryPrizeRef = ref()
const {
    temporaryPrizes,
    activatePrize,
    draft,
    localImageList,
    addTemporaryPrize,
    submitTemporaryPrize,
    deleteTemporaryPrize,
    prizeShow,
    currentPrize,
    localPrizeList,
    isMobile,
} = usePrizeList(temporaryPrizeRef)
</script>

<template>
  <div class="flex h-2/3 items-center overflow-hidden">
    <TemporaryDialog
      ref="temporaryPrizeRef"
      v-model:temporary-prize="draft"
      :local-image-list="localImageList"
      :submit-temporary-prize="submitTemporaryPrize"
    />
    <OfficialPrizeList
      v-if="prizeShow && !isMobile"
      :local-prize-list="localPrizeList"
      :temporary-prizes="temporaryPrizes"
      :current-prize="currentPrize"
      @activate="activatePrize"
      @edit="addTemporaryPrize"
      @remove="deleteTemporaryPrize"
    />
    <OperationButton v-model:prize-show="prizeShow" :add-temporary-prize="addTemporaryPrize" />
  </div>
</template>

<style lang='scss' scoped>
@use "./index.scss";
</style>
