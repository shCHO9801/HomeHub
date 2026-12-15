import {getCsrfToken} from '../auth/api'

export type DeviceResponse = {
    id: number
    name: string
}

export async function getDevices(): Promise<DeviceResponse[]> {
    const response = await fetch('/api/devices', {
        credentials: 'include',
    })

    if(!response.ok) {
        throw new Error('장비 목록을 불러오지 못했습니다.')
    }

    return response.json()
}

export async function getAdminDevices(): Promise<DeviceResponse[]> {
    const response = await fetch('/api/admin/devices', {credentials: 'include'})
    if (!response.ok) {
        throw new Error('관리자 장비 목록을 불러오지 못했습니다.')
    }
    return response.json()
}

type DeviceRegistrationRequest = {
    name: string
    macAddress: string
    ownerUsername: string
}

export async function registerDevice(
    request: DeviceRegistrationRequest,
): Promise<DeviceResponse> {
    const csrf = await getCsrfToken()
    const response = await fetch('/api/devices', {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify(request),
    })

    if (!response.ok) {
        throw new Error('장비를 등록하지 못했습니다.')
    }

    return response.json()
}

export async function grantDeviceAccess(
    deviceId: number,
    username: string,
): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/devices/${deviceId}/access`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({username: username.trim()}),
    })

    if (!response.ok) {
        throw new Error('장비 접근 권한을 부여하지 못했습니다.')
    }
}
