import * as XLSX from 'xlsx'
import { addOtherInfo, participantUid } from '@/utils'

const allowedHeaders = new Set(['uid', 'name', 'avatar', 'department', 'identity'])

globalThis.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
    try {
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        if (!sheet) {
            globalThis.postMessage({ type: 'error', message: 'emptyRoster' })
            return
        }

        const [headers = []] = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, blankrows: false })
        if (!headers.includes('uid') || !headers.includes('name')
          || new Set(headers).size !== headers.length || headers.some(header => !allowedHeaders.has(header))) {
            globalThis.postMessage({ type: 'error', message: 'excelFileError' })
            return
        }

        const people = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { raw: false })
        if (!people.length) {
            globalThis.postMessage({ type: 'error', message: 'emptyRoster' })
            return
        }
        const seen = new Set<string>()
        for (const person of people) {
            const uid = participantUid(person.uid)
            if (!uid || !person.name?.trim()) {
                globalThis.postMessage({ type: 'error', message: 'incompleteRoster' })
                return
            }
            if (seen.has(uid)) {
                globalThis.postMessage({ type: 'error', message: 'duplicatePersonUid' })
                return
            }
            seen.add(uid)
            person.uid = person.uid.trim()
        }
        globalThis.postMessage({ type: 'done', data: addOtherInfo(people) })
    }
    catch {
        globalThis.postMessage({ type: 'error', message: 'importFail' })
    }
}
