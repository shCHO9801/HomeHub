export type ServiceHealthStatus = 'AVAILABLE' | 'DEGRADED' | 'UNAVAILABLE'

export type ServiceHealthResponse = {
    name: string
    status: ServiceHealthStatus
    statusCode: number | null
    responseTimeMillis: number | null
    checkedAt: string
}

export async function getServiceStatuses(): Promise<ServiceHealthResponse[]> {
    try {
        const response = await fetch('/api/monitoring/services', {
            credentials: 'include',
        })

        if (!response.ok) {
            throw new Error()
        }

        const services: unknown = await response.json()

        if (!Array.isArray(services)) {
            throw new Error()
        }

        return services as ServiceHealthResponse[]
    } catch {
        throw new Error('서비스 상태를 불러오지 못했습니다.')
    }
}
