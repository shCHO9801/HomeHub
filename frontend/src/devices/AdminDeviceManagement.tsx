import {useEffect, useState} from 'react'
import {getEnabledUsernames} from '../users/api'
import DeviceAccessForm from './DeviceAccessForm'
import DeviceRegistrationForm from './DeviceRegistrationForm'

const deviceTabs = [
    {id: 'list', label: '등록된 장비'},
    {id: 'registration', label: '장비 등록'},
    {id: 'sharing', label: '공유 권한'},
] as const

export default function AdminDeviceManagement() {
    const [activeTab, setActiveTab] = useState<(typeof deviceTabs)[number]['id']>('list')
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
        <div className="grid gap-5">
            <nav aria-label="장비 관리 메뉴" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                {deviceTabs.map(({id, label}) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={activeTab === id}
                        onClick={() => setActiveTab(id)}
                        className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 aria-pressed:bg-slate-900 aria-pressed:text-white"
                    >
                        {label}
                    </button>
                ))}
            </nav>
            {activeTab === 'registration' && (
                <DeviceRegistrationForm
                    usernames={usernames}
                    onRegistered={() => setRegistrationCount((count) => count + 1)}
                />
            )}
            <DeviceAccessForm
                usernames={usernames}
                registrationCount={registrationCount}
                showList={activeTab === 'list'}
                showSharing={activeTab === 'sharing'}
            />
        </div>
    )
}
