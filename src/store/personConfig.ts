import type { Dexie, Transaction } from 'dexie'
import type { IPersonConfig, IPrizeConfig } from '@/types/storeType'
import dayjs from 'dayjs'
import { defineStore } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import { computed, ref, toRaw } from 'vue'
import { IndexDb } from '@/utils/dexie'
import { prizeLabel } from '@/utils/prize'
import { defaultPersonList } from './data'
import { usePrizeConfig } from './prizeConfig'

async function removeSeededTestParticipants(transaction: Transaction) {
    const testIds = [36, 37, 38, 39]
    for (const tableName of ['allPersonList', 'alreadyPersonList']) {
        const table = transaction.table<IPersonConfig>(tableName)
        const people = await table.bulkGet(testIds)
        const seededIds = people.flatMap((person) => {
            if (!person || person.department !== '测试组' || person.createTime !== '2026-01-01T00:00:00.000Z')
                return []
            const number = person.id - 35
            const publishedSeed = person.uid === `TEST-00${number}` && person.name === `测试用户 ${number}`
            const localSeed = person.uid === `00${number}` && person.name === `用户 ${number}`
            return publishedSeed || localSeed ? [person.id] : []
        })
        await table.bulkDelete(seededIds)
    }
}

// 获取IPersonConfig的key组成数组
export const personListKey = Object.keys(defaultPersonList[0])
export const usePersonConfig = defineStore('person', () => {
    const personDb = new IndexDb('person', ['allPersonList', 'alreadyPersonList'], 1, ['createTime'])
    const database: Dexie = personDb.dbStore
    database.version(3).stores({}).upgrade(removeSeededTestParticipants)
    // NOTE: state
    const personConfig = ref({
        allPersonList: [] as IPersonConfig[],
        alreadyPersonList: [] as IPersonConfig[],
    })
    personDb.getDataSortedByDateTime('allPersonList', 'createTime').then((data) => {
        personConfig.value.allPersonList = data
    })
    personDb.getAllData('alreadyPersonList').then((data) => {
        personConfig.value.alreadyPersonList = data
    })

    // NOTE: getter
    // 获取全部配置
    const getPersonConfig = computed(() => personConfig.value)
    // 获取全部人员名单
    const getAllPersonList = computed(() => personConfig.value.allPersonList)
    // 获取未获此奖的人员名单
    const getNotThisPrizePersonList = computed(() => {
        const currentPrize = usePrizeConfig().prizeConfig.currentPrize
        const data = personConfig.value.allPersonList.filter((item: IPersonConfig) => {
            return !item.prizeId.includes(currentPrize.id as string)
        })

        return data
    })

    // 获取已中奖人员名单
    const getAlreadyPersonList = computed(() => {
        return personConfig.value.allPersonList.filter((item: IPersonConfig) => {
            return item.isWin === true
        })
    })
    // 获取中奖人员详情
    const getAlreadyPersonDetail = computed(() => personConfig.value.alreadyPersonList)
    // 获取未中奖人员名单
    const getNotPersonList = computed(() => personConfig.value.allPersonList.filter((item: IPersonConfig) => {
        return item.isWin === false
    }))
    // NOTE: action
    // 添加全部未中奖人员
    function addNotPersonList(personList: IPersonConfig[]) {
        if (personList.length <= 0) {
            return
        }
        personList.forEach((item: IPersonConfig) => {
            personConfig.value.allPersonList.push(item)
        })
        personDb.setAllData('allPersonList', personList)
    }
    // 添加数据
    async function replacePersonList(people: IPersonConfig[]) {
        const roster = database.table<IPersonConfig>('allPersonList')
        const winners = database.table<IPersonConfig>('alreadyPersonList')
        await database.transaction('rw', roster, winners, async () => {
            await roster.clear()
            await winners.clear()
            await roster.bulkAdd(people)
        })
        personConfig.value = { allPersonList: people, alreadyPersonList: [] }
    }

    async function addOnePerson(person: IPersonConfig[]) {
        if (person.length <= 0) {
            return
        }
        if (person.length > 1) {
            console.warn('只支持添加单个用户')
            return
        }
        const [item] = person
        await personDb.setData('allPersonList', item)
        personConfig.value.allPersonList.push(item)
    }
    async function updateAvatar(id: IPersonConfig['id'], avatar: string, avatarFile?: Blob) {
        const changes = { avatar, avatarFile, updateTime: dayjs().format('YYYY-MM-DD HH:mm:ss') }
        const updated = await personDb.updateData('allPersonList', { id, ...changes })
        if (!updated)
            throw new Error('Participant no longer exists')

        const person = personConfig.value.allPersonList.find(item => item.id === id)
        if (person)
            Object.assign(person, changes)
    }
    // 添加已中奖人员
    function addAlreadyPersonList(personList: IPersonConfig[], prize: IPrizeConfig | null) {
        if (personList.length <= 0) {
            return
        }
        const state = personConfig.value
        for (const person of personList) {
            const winner = state.allPersonList.find(item => item.id === person.id) ?? person
            if (prize) {
                winner.isWin = true
                winner.prizeItems ??= []
                winner.prizeItems[winner.prizeName.length] = prizeLabel(prize.picture)
                winner.prizeName.push(prize.name)
                winner.prizeTime.push(dayjs().format('YYYY-MM-DD HH:mm:ss'))
                winner.prizeId.push(String(prize.id))
            }
            const index = state.alreadyPersonList.findIndex(item => item.id === winner.id)
            if (index < 0) {
                state.alreadyPersonList.push(winner)
            }
            else {
                state.alreadyPersonList[index] = winner
            }
            personDb.updateData('allPersonList', toRaw(winner))
            const { avatarFile: _avatarFile, ...history } = toRaw(winner)
            personDb.putData('alreadyPersonList', history)
        }
    }
    // 从已中奖移动到未中奖
    function moveAlreadyToNot(person: IPersonConfig) {
        if (person.id === undefined || person.id == null) {
            return
        }
        const alreadyPersonListLength = personConfig.value.alreadyPersonList.length
        for (let i = 0; i < personConfig.value.allPersonList.length; i++) {
            if (person.id === personConfig.value.allPersonList[i].id) {
                personConfig.value.allPersonList[i].isWin = false
                personConfig.value.allPersonList[i].prizeName = []
                personConfig.value.allPersonList[i].prizeItems = []
                personConfig.value.allPersonList[i].prizeTime = []
                personConfig.value.allPersonList[i].prizeId = []
                personDb.updateData('allPersonList', toRaw(personConfig.value.allPersonList[i]))
                break
            }
        }
        const alreadyPersonListRaw = toRaw(personConfig.value.alreadyPersonList)
        for (let i = 0; i < alreadyPersonListLength; i++) {
            personConfig.value.alreadyPersonList = alreadyPersonListRaw.filter((item: IPersonConfig) =>
                item.id !== person.id,
            )
        }
        personDb.deleteData('alreadyPersonList', person)
    }
    // 删除指定人员
    function deletePerson(person: IPersonConfig) {
        if (person.id !== undefined || person.id != null) {
            const allPersonListRaw = toRaw(personConfig.value.allPersonList)
            const alreadyPersonListRaw = toRaw(personConfig.value.alreadyPersonList)
            personConfig.value.allPersonList = allPersonListRaw.filter((item: IPersonConfig) => item.id !== person.id)
            personConfig.value.alreadyPersonList = alreadyPersonListRaw.filter((item: IPersonConfig) => item.id !== person.id)
            personDb.deleteData('allPersonList', person)
            personDb.deleteData('alreadyPersonList', person)
        }
    }
    // 删除所有人员
    function deleteAllPerson() {
        personConfig.value.allPersonList = []
        personConfig.value.alreadyPersonList = []
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }

    // 删除所有人员
    function resetPerson() {
        personConfig.value.allPersonList = []
        personConfig.value.alreadyPersonList = []
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }
    // 重置已中奖人员
    function resetAlreadyPerson() {
        // 把已中奖人员合并到未中奖人员，要验证是否已存在
        personConfig.value.allPersonList.forEach((item: IPersonConfig) => {
            item.isWin = false
            item.prizeName = []
            item.prizeItems = []
            item.prizeTime = []
            item.prizeId = []
        })
        personConfig.value.alreadyPersonList = []
        const allPersonListRaw = toRaw(personConfig.value.allPersonList)
        personDb.deleteAll('allPersonList')
        personDb.setAllData('allPersonList', allPersonListRaw)
        personDb.deleteAll('alreadyPersonList')
    }
    function setDefaultPersonList() {
        personConfig.value.allPersonList = defaultPersonList.map((item: any) => {
            item.uuid = uuidv4()
            return item
        })
        personConfig.value.alreadyPersonList = []
        personDb.setAllData('allPersonList', defaultPersonList)
        personDb.deleteAll('alreadyPersonList')
    }
    // 重置所有配置
    function reset() {
        personConfig.value = {
            allPersonList: [] as IPersonConfig[],
            alreadyPersonList: [] as IPersonConfig[],
        }
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }
    return {
        personConfig,
        getPersonConfig,
        getAllPersonList,
        getNotThisPrizePersonList,
        getAlreadyPersonList,
        getAlreadyPersonDetail,
        getNotPersonList,
        addNotPersonList,
        addOnePerson,
        replacePersonList,
        updateAvatar,
        addAlreadyPersonList,
        moveAlreadyToNot,
        deletePerson,
        deleteAllPerson,
        resetPerson,
        resetAlreadyPerson,
        setDefaultPersonList,
        reset,
    }
})
