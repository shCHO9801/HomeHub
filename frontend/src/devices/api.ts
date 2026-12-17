import {getCsrfToken} from '../auth/api'

export type DeviceResponse = {
    id: number
    name: string
    wolEnabled: boolean
    status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN'
}

export async function getDevices(): Promise<DeviceResponse[]> {
    const response = await fetch('/api/devices', {
        credentials: 'include',
    })

    if(!response.ok) {
        throw new Error('장비 목록을 불러오지 못했습니다.')
    }

    const devices = await response.json()
    if (!Array.isArray(devices)) throw new Error('장비 목록 응답이 올바르지 않습니다.')
    return devices
}

export type AdminDevice = DeviceResponse & {macAddress: string}

export async function getAdminDevices(): Promise<AdminDevice[]> {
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

export type AdminDeviceDetail = DeviceRegistrationRequest & {id: number}

export async function getAdminDeviceDetail(deviceId: number): Promise<AdminDeviceDetail> {
    const response = await fetch(`/api/admin/devices/${deviceId}`, {credentials: 'include'})
    if (!response.ok) {
        throw new Error('장비 상세 정보를 불러오지 못했습니다.')
    }
    return response.json()
}

export async function updateDevice(deviceId: number, request: DeviceRegistrationRequest): Promise<DeviceResponse> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/admin/devices/${deviceId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify(request),
    })
    if (!response.ok) {
        throw new Error(response.status === 409
            ? '이미 등록된 MAC 주소입니다.'
            : '장비를 수정하지 못했습니다.')
    }
    return response.json()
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
        throw new Error(response.status === 409
            ? '이미 등록된 MAC 주소입니다.'
            : '장비를 등록하지 못했습니다.')
    }

    return response.json()
}

export type DeviceAccessSelection = {
    ownedDeviceIds: number[]
    sharedDeviceIds: number[]
}

export async function getDeviceAccessSelection(username: string): Promise<DeviceAccessSelection> {
    const response = await fetch(`/api/admin/users/${encodeURIComponent(username)}/device-access`, {
        credentials: 'include',
    })
    if (!response.ok) {
        throw new Error('공유 권한을 불러오지 못했습니다.')
    }
    return response.json()
}

export async function replaceDeviceAccess(username: string, deviceIds: number[]): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/admin/users/${encodeURIComponent(username)}/device-access`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({deviceIds}),
    })
    if (!response.ok) {
        throw new Error('공유 권한을 저장하지 못했습니다.')
    }
}

export async function deleteDevice(deviceId: number): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/admin/devices/${deviceId}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {[csrf.headerName]: csrf.token},
    })
    if (!response.ok) {
        throw new Error('장비를 삭제하지 못했습니다.')
    }
}

export async function updateDeviceWol(deviceId: number, enabled: boolean): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/admin/devices/${deviceId}/wol`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({enabled}),
    })

    if (!response.ok) {
        throw new Error('WOL 설정을 변경하지 못했습니다.')
    }
}

export async function wakeDevice(deviceId: number): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(`/api/devices/${deviceId}/wake`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            [csrf.headerName]: csrf.token,
        },
    })

    if (!response.ok) {
        throw new Error('장비 켜기 요청을 보내지 못했습니다.')
    }
}
