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