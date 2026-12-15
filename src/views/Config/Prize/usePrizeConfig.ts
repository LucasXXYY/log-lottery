import type { IPrizeConfig, Separate } from '@/types/storeType'
import localforage from 'localforage'
import { cloneDeep } from 'lodash-es'
import { storeToRefs } from 'pinia'
import { onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toast-notification'
import i18n from '@/locales/i18n'
import useStore from '@/store'
import { confirmedPrizeCount } from '@/views/Home/participants'

export function usePrizeConfig() {
    const toast = useToast()
    const imageDbStore = localforage.createInstance({
        name: 'imgStore',
    })
    const { globalConfig, personConfig, prizeConfig } = useStore()
    const { getPrizeConfig: localPrizeList, getCurrentPrize: currentPrize } = storeToRefs(prizeConfig)

    const { getImageList: localImageList } = storeToRefs(globalConfig)
    const imgList = ref<any[]>([])

    const prizeList = ref(cloneDeep(localPrizeList.value))
    const selectedPrize = ref<IPrizeConfig | null>()

    function hasConfirmedWinners(item: IPrizeConfig) {
        return confirmedPrizeCount(personConfig.getAllPersonList, item.id) > 0
          || confirmedPrizeCount(personConfig.getAlreadyPersonDetail, item.id) > 0
    }

    function drawSettingsLocked(item: IPrizeConfig) {
        if (item.isUsedCount === 0 && !hasConfirmedWinners(item))
            return false
        toast.warning(i18n.global.t('error.prizeDrawLocked'))
        return true
    }

    function selectPrize(item: IPrizeConfig) {
        if (!drawSettingsLocked(item))
            selectedPrize.value = item
    }

    function closePrizeSettings() {
        selectedPrize.value = null
    }

    function changePrizeStatus(item: IPrizeConfig, event: Event) {
        if (hasConfirmedWinners(item)) {
            (event.target as HTMLInputElement).checked = item.isUsed
            toast.warning(i18n.global.t('error.prizeDrawLocked'))
            return
        }
        item.isUsed ? item.isUsedCount = 0 : item.isUsedCount = item.count
        item.separateCount.countList = []
        item.isUsed = !item.isUsed
    }

    function submitData(total: number, rounds: Separate[]) {
        const prize = selectedPrize.value
        if (!prize || drawSettingsLocked(prize)) {
            closePrizeSettings()
            return
        }

        const savedRounds = prize.separateCount.countList
        const currentCounts = savedRounds.length ? savedRounds.map(round => round.count) : [prize.count]
        const changed = total !== prize.count
          || rounds.length !== currentCounts.length
          || rounds.some((round, index) => round.count !== currentCounts[index])
        if (changed) {
            Object.assign(prize, {
                count: total,
                isUsedCount: 0,
                isUsed: false,
                separateCount: { enable: true, countList: rounds },
            })
        }
        closePrizeSettings()
    }

    async function getImageDbStore() {
        const keys = await imageDbStore.keys()
        if (keys.length > 0) {
            imageDbStore.iterate((value, key) => {
                imgList.value.push({
                    key,
                    value,
                })
            })
        }
    }

    function delItem(item: IPrizeConfig) {
        prizeList.value = prizeList.value.filter(prize => prize.id !== item.id)
        toast.success(i18n.global.t('error.deleteSuccess'))
    }
    function addPrize() {
        const defaultPrizeCOnfig: IPrizeConfig = {
            id: new Date().getTime().toString(),
            name: i18n.global.t('data.prizeName'),
            sort: 0,
            isAll: false,
            count: 1,
            isUsedCount: 0,
            picture: {
                id: '',
                name: '',
                url: '',
            },
            separateCount: {
                enable: false,
                countList: [],
            },
            desc: '',
            isUsed: false,
            isShow: true,
            frequency: 1,
        }
        prizeList.value.push(defaultPrizeCOnfig)
        toast.success(i18n.global.t('error.success'))
    }
    function resetDefault() {
        prizeConfig.resetDefault()
        prizeList.value = cloneDeep(localPrizeList.value)
        toast.success(i18n.global.t('error.success'))
    }
    async function delAll() {
        prizeList.value = []
        toast.success(i18n.global.t('error.success'))
    }
    onMounted(() => {
        getImageDbStore()
    })
    watch(() => prizeList.value, (val: IPrizeConfig[]) => {
        prizeConfig.setPrizeConfig(val)
    }, { deep: true })

    return {
        addPrize,
        resetDefault,
        delAll,
        delItem,
        prizeList,
        currentPrize,
        selectedPrize,
        submitData,
        closePrizeSettings,
        changePrizeStatus,
        selectPrize,
        localImageList,
    }
}
