import {useEffect, useState} from 'react'
import {getDevices, type DeviceResponse} from './api'

export const deviceStatuses = {
    ONLINE: {label: '온라인', dotClass: 'bg-emerald-500'},
    OFFLINE: {label: '응답 없음', dotClass: 'bg-slate-400'},
    UNKNOWN: {label: '상태 확인 불가', dotClass: 'bg-slate-300'},
} satisfies Record<DeviceResponse['status'], {label: string; dotClass: string}>

export function useDevices() {
    const [devices, setDevices] = useState<DeviceResponse[] | null>(null)
    const [failed, setFailed] = useState(false)
    const [refreshCount, setRefreshCount] = useState(0)

    useEffect(() => {
        let active = true

        void getDevices().then(
            (result) => {
                if (active) {
                    setDevices(result)
                    setFailed(false)
                }
            },
            () => {
                if (active) setFailed(true)
            },
        )

        return () => { active = false }
    }, [refreshCount])

    function refresh() {
        setDevices(null)
        setFailed(false)
        setRefreshCount((count) => count + 1)
    }

    return {devices, failed, refresh}
}
