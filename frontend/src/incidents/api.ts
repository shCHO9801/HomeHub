export type ExternalIncidentResponse = {
    id: string
    detectedAt: string
    recoveredAt: string | null
}

export async function getExternalIncidents(): Promise<ExternalIncidentResponse[]> {
    const response = await fetch('/api/monitoring/incidents/external', {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('외부 접속 장애 이력을 불러오지 못했습니다.')
    }

    const incidents: unknown = await response.json()

    if (!Array.isArray(incidents)) {
        throw new Error('외부 접속 장애 이력 응답 형식이 올바르지 않습니다.')
    }

    return incidents as ExternalIncidentResponse[]
}