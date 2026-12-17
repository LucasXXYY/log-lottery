import type { IPrizeConfig } from '@/types/storeType'
import { defineStore } from 'pinia'
import { defaultCurrentPrize, defaultPrizeList, refreshDefaultPrizeImage } from './data'

function initialPrizes() {
    const prizeList = structuredClone(defaultPrizeList)
    return {
        prizeList,
        currentPrize: prizeList[0] ?? defaultCurrentPrize,
        temporaryPrizes: [] as IPrizeConfig[],
        temporaryNames: ['游戏一', '游戏二', '游戏三', '活动一', '活动二', '活动三'],
        lastOfficialId: prizeList[0]?.id,
        // 兼容旧版只保存一个临时奖项的本地数据
        temporaryPrize: undefined as IPrizeConfig | undefined,
    }
}

export const usePrizeConfig = defineStore('prize', {
    state: () => ({ prizeConfig: initialPrizes() }),
    getters: {
    // 获取全部配置
        getPrizeConfigAll(state) {
            return state.prizeConfig
        },
        // 获取奖品列表
        getPrizeConfig(state) {
            return state.prizeConfig.prizeList
        },
        prizesById({ prizeConfig }) {
            const prizes = [...prizeConfig.prizeList, ...prizeConfig.temporaryPrizes]
            if (prizeConfig.temporaryPrize?.isShow) {
                prizes.push(prizeConfig.temporaryPrize)
            }
            return new Map(prizes.map(prize => [String(prize.id), prize]))
        },
        // 根据id获取配置
        getPrizeConfigById(state) {
            return (id: number | string) => {
                return state.prizeConfig.prizeList.find(item => item.id === id)
            }
        },
        // 获取当前奖项
        getCurrentPrize(state) {
            return state.prizeConfig.currentPrize
        },
        // 获取临时的奖项
        getTemporaryPrizes(state) {
            return state.prizeConfig.temporaryPrizes
        },

    },
    actions: {
        refreshDefaultImages() {
            const { currentPrize, prizeList, temporaryPrizes } = this.prizeConfig
            for (const prize of [...prizeList, ...temporaryPrizes, currentPrize]) {
                const picture = refreshDefaultPrizeImage(prize.picture)
                if (picture === prize.picture)
                    continue
                prize.picture = picture
                if (prize.id === '005' && prize.name === '特别奖' && prize.desc === '特别奖') {
                    prize.name = '特等奖'
                    prize.desc = '特等奖'
                }
            }
        },
        // 设置奖项
        setPrizeConfig(prizeList: IPrizeConfig[]) {
            const state = this.prizeConfig
            const currentId = state.currentPrize.id
            const wasOfficial = state.prizeList.some(item => item.id === currentId)
            state.prizeList = prizeList
            if (wasOfficial && !prizeList.some(item => item.id === currentId)) {
                this.resumePrize()
            }
        },
        // 添加奖项
        addPrizeConfig(prizeConfigItem: IPrizeConfig) {
            this.prizeConfig.prizeList.push(prizeConfigItem)
        },
        // 删除奖项
        deletePrizeConfig(prizeConfigItemId: number | string) {
            this.prizeConfig.prizeList = this.prizeConfig.prizeList.filter(item => item.id !== prizeConfigItemId)
        },
        deleteAllPrizeConfig() {
            this.prizeConfig.prizeList = []
        },
        setCurrentPrize(prize: IPrizeConfig) {
            const state = this.prizeConfig
            if (state.prizeList.some(item => item.id === prize.id)) {
                state.lastOfficialId = prize.id
            }
            state.currentPrize = prize
        },
        // 从持久化数据恢复时，当前奖项需要重新指向列表中的同一个对象。
        restoreCurrentPrize() {
            const state = this.prizeConfig
            const legacy = state.temporaryPrize
            if (legacy?.isShow && !state.temporaryPrizes.some(item => item.id === legacy.id)) {
                state.temporaryPrizes.push(legacy)
                state.currentPrize = legacy
            }
            delete state.temporaryPrize
            for (const prize of state.temporaryPrizes) {
                prize.participantIds ??= []
                if (!prize.separateCount.countList.length) {
                    prize.batchSize ??= 1
                }
            }
            const current = [...state.prizeList, ...state.temporaryPrizes]
                .find(item => item.id === state.currentPrize.id && !item.isUsed)
            if (current) {
                this.setCurrentPrize(current)
                return
            }
            this.resumePrize()
        },
        resumePrize() {
            const { prizeList, temporaryPrizes, lastOfficialId } = this.prizeConfig
            const next = prizeList.find(item => item.id === lastOfficialId && !item.isUsed)
              ?? prizeList.find(item => !item.isUsed)
              ?? temporaryPrizes.find(item => !item.isUsed)
              ?? prizeList[0] ?? temporaryPrizes[0]
            this.setCurrentPrize(next ?? { ...defaultCurrentPrize, id: '', isUsed: true })
        },
        updatePrizeConfig(prize: IPrizeConfig) {
            if (prize.isUsed) {
                this.resumePrize()
            }
        },
        saveTemporaryPrize(prize: IPrizeConfig) {
            const list = this.prizeConfig.temporaryPrizes
            const index = list.findIndex(item => item.id === prize.id)
            if (index < 0) {
                list.unshift(prize)
            }
            else {
                list[index] = prize
            }
            if (index < 0 || this.getCurrentPrize.id === prize.id) {
                this.setCurrentPrize(prize)
            }
        },
        deleteTemporaryPrize(id: IPrizeConfig['id']) {
            const state = this.prizeConfig
            state.temporaryPrizes = state.temporaryPrizes.filter(item => item.id !== id)
            if (state.currentPrize.id === id) {
                this.resumePrize()
            }
        },
        resetDefault() {
            this.prizeConfig = initialPrizes()
        },
    },
    persist: {
        enabled: true,
        strategies: [
            {
                // 如果要存储在localStorage中
                storage: localStorage,
                key: 'prizeConfig',
            },
        ],
    },
})
