import {useEffect, useState} from 'react'
import {deleteDevice, getAdminDevices, type AdminDevice} from './api'
import DeviceWolToggle from './DeviceWolToggle'
import DeviceSharingForm from './DeviceSharingForm'
import DeviceEditForm from './DeviceEditForm'

export default function DeviceAccessForm({usernames, registrationCount, showList, showSharing}: {
    usernames: string[]
    registrationCount: number
    showList: boolean
    showSharing: boolean
}) {
    const [devices, setDevices] = useState<AdminDevice[] | null>(null)
    const [loadFailed, setLoadFailed] = useState(false)
    const [editingDeviceId, setEditingDeviceId] = useState<number | null>(null)
    const [editMessage, setEditMessage] = useState('')
    const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState('')
    const [deleteMessage, setDeleteMessage] = useState('')

    useEffect(() => {
        let active = true
        void getAdminDevices().then(
            (result) => {
                if (active) {
                    setDevices(result)
                    setLoadFailed(false)
                }
            },
            () => {
                if (active) setLoadFailed(true)
            },
        )
        return () => {
            active = false
        }
    }, [registrationCount])

    async function handleDelete(device: AdminDevice) {
        setDeleting(true)
        setDeleteError('')
        try {
            await deleteDevice(device.id)
            setDevices((current) => current?.filter((item) => item.id !== device.id) ?? null)
            setDeleteTarget(null)
            setDeleteMessage(`${device.name} 장비를 삭제했습니다.`)
        } catch (error) {
            setDeleteError(error instanceof Error ? error.message : '장비를 삭제하지 못했습니다.')
        } finally {
            setDeleting(false)
        }
    }

    return (
        <>
            <div hidden={!showList}>
                {loadFailed && <p role="alert">관리자 장비 목록을 불러오지 못했습니다.</p>}
                {!loadFailed && devices === null && <p role="status">등록된 장비를 불러오는 중…</p>}
                {!loadFailed && devices?.length === 0 && <p>등록된 장비가 없습니다.</p>}
                {!loadFailed && devices !== null && devices.length > 0 && (
                    <section className="mb-6">
                        <div className="divide-y divide-slate-200">
                            {devices.map((device) => (
                                <div key={device.id} className="py-2">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <DeviceWolToggle
                                                device={device}
                                                onChanged={(deviceId, enabled) => {
                                                    setDevices((current) => current?.map((item) =>
                                                        item.id === deviceId ? {...item, wolEnabled: enabled} : item,
                                                    ) ?? null)
                                                }}
                                            />
                                            <p className="mt-1 font-mono text-xs text-slate-600">MAC {device.macAddress}</p>
                                        </div>
                                        <div className="flex gap-2">
                                        <button
                                            type="button"
                                            aria-label={`${device.name} 수정`}
                                            disabled={editingDeviceId !== null || deleteTarget !== null}
                                            onClick={() => {
                                                setEditMessage('')
                                                setEditingDeviceId(device.id)
                                            }}
                                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50"
                                        >
                                            수정
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`${device.name} 삭제`}
                                            disabled={editingDeviceId !== null || deleteTarget !== null}
                                            onClick={() => {
                                                setDeleteError('')
                                                setDeleteMessage('')
                                                setDeleteTarget(device.id)
                                            }}
                                            className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 disabled:opacity-50"
                                        >
                                            삭제
                                        </button>
                                        </div>
                                    </div>
                                    {deleteTarget === device.id && (
                                        <div className="my-3 rounded-lg border border-red-200 bg-red-50 p-4">
                                            <p className="text-sm font-medium">{device.name} 장비와 공유 권한을 삭제할까요?</p>
                                            {deleteError && <p role="alert" className="mt-2 text-sm text-red-700">{deleteError}</p>}
                                            <div className="mt-3 flex gap-2">
                                                <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)}
                                                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                                                    취소
                                                </button>
                                                <button type="button" disabled={deleting} onClick={() => void handleDelete(device)}
                                                    className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50">
                                                    {deleting ? '삭제 중…' : '장비 삭제'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                    {editingDeviceId === device.id && (
                                        <div className="my-3 rounded-lg bg-slate-50 p-4">
                                            <DeviceEditForm
                                                deviceId={device.id}
                                                usernames={usernames}
                                                onCancel={() => setEditingDeviceId(null)}
                                                onSaved={(savedDevice, macAddress) => {
                                                    setDevices((current) => current?.map((item) =>
                                                        item.id === savedDevice.id ? {...item, name: savedDevice.name, macAddress} : item,
                                                    ) ?? null)
                                                    setEditingDeviceId(null)
                                                    setEditMessage(`${savedDevice.name} 수정이 완료됐습니다.`)
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        {editMessage && <p role="status">{editMessage}</p>}
                    </section>
                )}
                {deleteMessage && <p role="status" className="mb-4">{deleteMessage}</p>}
            </div>
            {showSharing && (
                loadFailed ? <p role="alert">관리자 장비 목록을 불러오지 못했습니다.</p>
                    : devices === null ? <p role="status">공유할 장비 목록을 불러오는 중…</p>
                    : devices.length === 0 ? <p>공유할 장비를 먼저 등록해 주세요.</p>
                    : <DeviceSharingForm devices={devices} usernames={usernames}/>
            )}
        </>
    )
}
