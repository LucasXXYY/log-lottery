import type { IPrizeConfig } from '@/types/storeType'
import { storeToRefs } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import { ref } from 'vue'
import i18n from '@/locales/i18n'

import useStore from '@/store'
import { defaultTemporaryPrize } from '@/store/data'

export function usePrizeList(temporaryPrizeRef: any) {
    const prizeConfig = useStore().prizeConfig
    const globalConfig = useStore().globalConfig
    const system = useStore().system
    const {
        getPrizeConfig: localPrizeList,
        getCurrentPrize: currentPrize,
        getTemporaryPrizes: temporaryPrizes,
    } = storeToRefs(prizeConfig)
    const {
        getIsShowPrizeList: isShowPrizeList,
        getImageList: localImageList,
    }
        = storeToRefs(globalConfig)
    const { getIsMobile: isMobile } = storeToRefs(system)

    function createDraft(prize = defaultTemporaryPrize) {
        const nextBatch = prize.separateCount.countList.find(batch => batch.count > batch.isUsedCount)
        return {
            ...prize,
            batchSize: prize.batchSize ?? (nextBatch ? nextBatch.count - nextBatch.isUsedCount : 1),
            participantIds: prize.participantIds?.slice() ?? [],
            separateCount: {
                ...prize.separateCount,
                countList: prize.separateCount.countList.map(batch => ({ ...batch })),
            },
        }
    }
    const draft = ref<IPrizeConfig>(createDraft())
    const prizeShow = ref(structuredClone(isShowPrizeList.value))

    function addTemporaryPrize(prize = defaultTemporaryPrize) {
        draft.value = createDraft(prize)
        temporaryPrizeRef.value.showDialog()
    }

    function submitTemporaryPrize() {
        if (!draft.value.name.trim() || !Number.isInteger(draft.value.count) || draft.value.count <= draft.value.isUsedCount) {
            // eslint-disable-next-line no-alert
            alert(i18n.global.t('error.completeInformation'))
            return false
        }
        const prize = draft.value
        prize.name = prize.name.trim()
        if (!prize.isShow) {
            prize.id = uuidv4()
        }
        prize.isShow = true
        prizeConfig.saveTemporaryPrize(prize)
        prizeShow.value = true
        return true
    }
    prizeConfig.restoreCurrentPrize()

    return {
        temporaryPrizes,
        draft,
        currentPrize,
        localImageList,
        addTemporaryPrize,
        submitTemporaryPrize,
        deleteTemporaryPrize: prizeConfig.deleteTemporaryPrize,
        activatePrize: prizeConfig.setCurrentPrize,
        prizeShow,
        localPrizeList,
        isMobile,
    }
}
