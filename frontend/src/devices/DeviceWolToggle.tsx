import {useState} from 'react'
import {updateDeviceWol, type DeviceResponse} from './api'

type Props = {
    device: DeviceResponse
    onChanged: (deviceId: number, enabled: boolean) => void
}

export default function DeviceWolToggle({device, onChanged}: Props) {
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    async function changeSetting(enabled: boolean) {
        setSaving(true)
        setError('')
        try {
            await updateDeviceWol(device.id, enabled)
            onChanged(device.id, enabled)
        } catch {
            setError('WOL 설정을 변경하지 못했습니다.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="py-2">
            <label className="flex items-center justify-between gap-4">
                <span>{device.name} WOL</span>
                <input
                    type="checkbox"
                    role="switch"
                    checked={device.wolEnabled}
                    disabled={saving}
                    onChange={(event) => void changeSetting(event.currentTarget.checked)}
                />
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        </div>
    )
}