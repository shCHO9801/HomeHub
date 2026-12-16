import {useEffect, useState} from 'react'
import {getAdminDeviceDetail, type AdminDeviceDetail, type DeviceResponse} from './api'
import DeviceRegistrationForm from './DeviceRegistrationForm'

type Props = {
    deviceId: number
    usernames: string[]
    onSaved: (device: DeviceResponse, macAddress: string) => void
    onCancel: () => void
}

export default function DeviceEditForm({deviceId, usernames, onSaved, onCancel}: Props) {
    const [detail, setDetail] = useState<AdminDeviceDetail | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        let active = true
        void getAdminDeviceDetail(deviceId).then(
            (result) => {
                if (active) setDetail(result)
            },
            () => {
                if (active) setFailed(true)
            },
        )
        return () => {
            active = false
        }
    }, [deviceId])

    if (detail !== null) {
        return <DeviceRegistrationForm
            usernames={usernames}
            detail={detail}
            onRegistered={onSaved}
            onCancel={onCancel}
        />
    }

    return (
        <div className="grid justify-items-start gap-3">
            {failed
                ? <p role="alert">장비 상세 정보를 불러오지 못했습니다.</p>
                : <p role="status">장비 상세 정보를 불러오는 중…</p>}
            <button type="button" onClick={onCancel}>취소</button>
        </div>
    )
}
