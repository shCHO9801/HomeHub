import {useEffect, useState} from 'react'
import {getEnabledUsernames} from '../users/api'
import DeviceAccessForm from './DeviceAccessForm'
import DeviceRegistrationForm from './DeviceRegistrationForm'

export default function AdminDeviceManagement() {
    const [registrationCount, setRegistrationCount] = useState(0)
    const [usernames, setUsernames] = useState<string[] | null>(null)
    const [loadFailed, setLoadFailed] = useState(false)

    useEffect(() => {
        let active = true
        void getEnabledUsernames().then(
            (result) => {
                if (active) setUsernames(result)
            },
            () => {
                if (active) setLoadFailed(true)
            },
        )
        return () => {
            active = false
        }
    }, [])

    if (loadFailed) return <p role="alert">계정 목록을 불러오지 못했습니다.</p>
    if (usernames === null) return <p role="status">계정 목록을 불러오는 중…</p>
    if (usernames.length === 0) return <p>선택할 수 있는 활성 계정이 없습니다.</p>

    return (
        <div className="grid gap-6">
            <DeviceRegistrationForm
                usernames={usernames}
                onRegistered={() => setRegistrationCount((count) => count + 1)}
            />
            <DeviceAccessForm usernames={usernames} registrationCount={registrationCount}/>
        </div>
    )
}
