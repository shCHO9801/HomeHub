import {useEffect, useState} from 'react'
import {getServiceStatuses, type ServiceHealthResponse} from './api'

const statusLabels = {
    AVAILABLE: '정상',
    DEGRADED: '응답 느림',
    UNAVAILABLE: '사용 불가',
}

export default function ServiceHealthPanel() {
    const [services, setServices] = useState<ServiceHealthResponse[] | null>(null)
    const [hasError, setHasError] = useState(false)

    useEffect(() => {
        let active = true

        getServiceStatuses()
            .then((statuses) => {
                if (active) setServices(statuses)
            })
            .catch(() => {
                if (active) setHasError(true)
            })

        return () => {
            active = false
        }
    }, [])

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-semibold">서비스 상태</h2>

            {hasError ? (
                <p role="alert">서비스 상태를 불러오지 못했습니다.</p>
            ) : services === null ? (
                <p role="status">서비스 상태 확인 중…</p>
            ) : services.length === 0 ? (
                <p>등록된 서비스가 없습니다.</p>
            ) : (
                <ul className="mt-4 divide-y divide-slate-200">
                    {services.map((service, index) => (
                        <li key={index} className="flex flex-wrap justify-between gap-2 py-3">
                            <span className="font-medium">{service.name}</span>
                            <span>
                                {statusLabels[service.status]}
                                {service.responseTimeMillis !== null &&
                                    ` · ${service.responseTimeMillis} ms`}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}