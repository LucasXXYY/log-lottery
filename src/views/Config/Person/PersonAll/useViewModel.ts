import type { Ref } from 'vue'
import type { IPersonConfig } from '@/types/storeType'
import { storeToRefs } from 'pinia'
import { inject, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'vue-toast-notification'
import * as XLSX from 'xlsx'
import { loadingKey } from '@/components/Loading'
import i18n from '@/locales/i18n'
import useStore from '@/store'
import { addOtherInfo, participantUid } from '@/utils'
import { winnerPrizes } from '@/utils/prize'
import { tableColumns } from './columns'
import ImportExcelWorker from './importExcel.worker?worker'

export type PersonDraft = Pick<IPersonConfig, 'uid' | 'name' | 'department' | 'identity' | 'avatar' | 'avatarFile'>

export function useViewModel({ exportInputFileRef, personDrawer }: {
    exportInputFileRef: Ref<HTMLInputElement>
    personDrawer: Ref<{ showDrawer: () => void, closeDrawer: () => void } | undefined>
}) {
    const { t } = useI18n()
    const baseUrl = import.meta.env.BASE_URL.replace('./', '/')
    const toast = useToast()
    let importing = false
    const loading = inject(loadingKey)
    const { personConfig, prizeConfig } = useStore()
    const { getAllPersonList: allPersonList, getAlreadyPersonList: alreadyPersonList } = storeToRefs(personConfig)
    const tableColumnList = tableColumns({ handleDeletePerson: delPersonItem, handleEditAvatar: openPersonDrawer })
    const editingPersonId = ref<IPersonConfig['id']>()
    const saving = ref(false)
    const singlePersonData = ref<PersonDraft>({
        uid: '',
        name: '',
        department: '',
        avatar: '',
        identity: '',
    })
    async function handleFileChange(event: Event) {
        const file = (event.target as HTMLInputElement).files?.[0]
        if (!file || importing)
            return

        importing = true
        loading?.show()
        let worker: Worker | undefined
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
            const data = await file.arrayBuffer()
            const importer = worker = new ImportExcelWorker()
            const result = await new Promise<{ type: 'done', data: IPersonConfig[] } | { type: 'error', message: string }>((resolve, reject) => {
                timer = setTimeout(() => reject(new Error('Excel import timed out')), 30000)
                importer.onmessage = event => resolve(event.data)
                importer.onerror = reject
                importer.onmessageerror = reject
                importer.postMessage(data, [data])
            })
            if (result.type === 'error') {
                toast.error(t(`error.${result.message}`))
                return
            }
            await personConfig.replacePersonList(result.data)
            toast.success(t('error.importSuccess'))
        }
        catch {
            toast.error(t('error.importFail'))
        }
        finally {
            clearTimeout(timer)
            worker?.terminate()
            clearFileInput()
            loading?.hide()
            importing = false
        }
    }
    // 清空file input
    function clearFileInput() {
        if (exportInputFileRef.value) {
            exportInputFileRef.value.value = ''
        }
    }
    function downloadTemplate() {
        // 下载
        const templateFileName = i18n.global.t('data.xlsxName')
        const fileUrl = `${baseUrl}${templateFileName}`
        fetch(fileUrl)
            .then(res => res.blob())
            .then((blob) => {
                const url = window.URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = templateFileName
                a.click()
                toast.open({
                    message: t('error.downloadSuccess'),
                    type: 'success',
                    position: 'top-right',
                })
            })
    }
    // 导出数据
    function exportData() {
        let data = JSON.parse(JSON.stringify(allPersonList.value))
        // 排除一些字段
        for (let i = 0; i < data.length; i++) {
            delete data[i].x
            delete data[i].y
            delete data[i].id
            delete data[i].createTime
            delete data[i].updateTime
            delete data[i].avatarFile
            data[i].prizeItems = winnerPrizes(data[i], prizeConfig.prizesById).join(',')
            delete data[i].prizeId
            // 修改字段名称
            if (data[i].isWin) {
                data[i].isWin = i18n.global.t('data.yes')
            }
            else {
                data[i].isWin = i18n.global.t('data.no')
            }
            // 格式化数组为
            data[i].prizeTime = data[i].prizeTime.join(',')
            data[i].prizeName = data[i].prizeName.join(',')
        }
        let dataString = JSON.stringify(data)
        dataString = dataString
            .replaceAll(/uid/g, i18n.global.t('data.number'))
            .replaceAll(/isWin/g, i18n.global.t('data.isWin'))
            .replaceAll(/department/g, i18n.global.t('data.department'))
            .replaceAll(/name/g, i18n.global.t('data.name'))
            .replaceAll(/identity/g, i18n.global.t('data.identity'))
            .replaceAll(/prizeName/g, i18n.global.t('dialog.drawName'))
            .replaceAll(/prizeItems/g, i18n.global.t('dialog.prize'))
            .replaceAll(/prizeTime/g, i18n.global.t('data.prizeTime'))

        data = JSON.parse(dataString)

        if (data.length > 0) {
            const dataBinary = XLSX.utils.json_to_sheet(data)
            const dataBinaryBinary = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(dataBinaryBinary, dataBinary, 'Sheet1')
            XLSX.writeFile(dataBinaryBinary, 'data.xlsx')
            toast.open({
                message: t('error.exportSuccess'),
                type: 'success',
                position: 'top-right',
            })
        }
    }

    function resetData() {
        personConfig.resetAlreadyPerson()
    }

    function deleteAll() {
        personConfig.deleteAllPerson()
    }

    function delPersonItem(row: IPersonConfig) {
        personConfig.deletePerson(row)
    }
    function openPersonDrawer(person?: IPersonConfig) {
        if (saving.value)
            return
        editingPersonId.value = person?.id
        singlePersonData.value = {
            uid: person?.uid ?? '',
            name: person?.name ?? '',
            department: person?.department ?? '',
            identity: person?.identity ?? '',
            avatar: person?.avatar ?? '',
            avatarFile: person?.avatarFile,
        }
        personDrawer.value?.showDrawer()
    }

    async function savePerson() {
        if (saving.value)
            return
        saving.value = true
        const draft = { ...singlePersonData.value, avatar: singlePersonData.value.avatar.trim() }
        try {
            if (editingPersonId.value === undefined) {
                draft.uid = draft.uid.trim()
                const uid = participantUid(draft.uid)
                if (!uid || !draft.name.trim()) {
                    toast.error(t('error.incompleteRoster'))
                    return
                }
                if (allPersonList.value.some(person => participantUid(person.uid) === uid)) {
                    toast.error(t('error.duplicatePersonUid'))
                    return
                }
                await personConfig.addOnePerson(addOtherInfo([draft]))
            }
            else {
                await personConfig.updateAvatar(editingPersonId.value, draft.avatar, draft.avatarFile)
            }
            personDrawer.value?.closeDrawer()
            toast.success(t('error.success'))
        }
        catch {
            toast.error(t('error.fail'))
        }
        finally {
            saving.value = false
        }
    }
    return {
        resetData,
        deleteAll,
        handleFileChange,
        exportData,
        alreadyPersonList,
        allPersonList,
        tableColumnList,
        openPersonDrawer,
        savePerson,
        editingPersonId,
        saving,
        singlePersonData,
        downloadTemplate,
    }
}
