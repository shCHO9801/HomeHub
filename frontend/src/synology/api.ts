export type SynologyConnectionStatus =
    | 'AVAILABLE'
    | 'UNAVAILABLE'

export type SynologyStorageHealth =
    | 'HEALTHY'
    | 'WARNING'
    | 'CRITICAL'
    | 'UNKNOWN'

export type SynologyStorageItemType =
    | 'VOLUME'
    | 'STORAGE_POOL'
    | 'UNKNOWN'

export type SynologyVolumeResponse = {
    name: string
    path: string
    totalBytes: number
    usedBytes: number
    availableBytes: number
    usagePercent: number
}

export type SynologyStorageItemResponse = {
    name: string
    type: SynologyStorageItemType
    health: SynologyStorageHealth
}

export type SynologyStorageResponse = {
    status: SynologyConnectionStatus
    stale: boolean
    volumes: SynologyVolumeResponse[]
    storageItems: SynologyStorageItemResponse[]
    collectedAt: string | null
    system?: {
        cpuUsagePercent: number | null
        memoryUsagePercent: number | null
        temperatureCelsius: number | null
    } | null
}

export async function getSynologyStorageStatus():
    Promise<SynologyStorageResponse> {
    try {
        const response = await fetch(
            '/api/synology/storage',
            {
                credentials: 'include',
            },
        )

        if (!response.ok) {
            throw new Error()
        }

        return (await response.json()) as SynologyStorageResponse
    } catch {
        throw new Error(
            'NAS 저장공간 정보를 불러오지 못했습니다.',
        )
    }
}

export type NasMonitoringHistoryResponse = {
    cpuUsagePercent: number | null
    memoryUsagePercent: number | null
    temperatureCelsius: number | null
    collectedAt: string
}

export async function getNasMonitoringHistory(
    hours = 24,
): Promise<NasMonitoringHistoryResponse[]> {
    const response = await fetch(`/api/synology/history?hours=${hours}`, {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('NAS 모니터링 이력을 불러오지 못했습니다.')
    }

    const history: unknown = await response.json()

    if (!Array.isArray(history)) {
        throw new Error('NAS 이력 응답 형식이 올바르지 않습니다.')
    }

    return history as NasMonitoringHistoryResponse[]
}

export type NasIncidentResponse = {
    id: number
    detectedAt: string
    recoveredAt: string | null
}

export async function getNasIncidents(
    hours: number | null = 24,
): Promise<NasIncidentResponse[]> {
    const url = hours === null
        ? '/api/synology/incidents/all'
        : `/api/synology/incidents?hours=${hours}`

    const response = await fetch(url, {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('NAS 장애 이력을 불러오지 못했습니다.')
    }

    const incidents: unknown = await response.json()

    if (!Array.isArray(incidents)) {
        throw new Error('NAS 장애 이력 응답 형식이 올바르지 않습니다.')
    }

    return incidents as NasIncidentResponse[]
}
