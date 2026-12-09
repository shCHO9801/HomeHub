import type { NasMonitoringHistoryResponse } from './api'

const metrics = [
    { key: 'cpuUsagePercent', label: 'CPU 사용률', unit: '%' },
    { key: 'memoryUsagePercent', label: '메모리 사용률', unit: '%' },
    { key: 'temperatureCelsius', label: '시스템 온도', unit: '°C' },
] as const

const WIDTH = 480
const HEIGHT = 100
const PADDING = 8
const MAX_GAP_MS = 7.5 * 60 * 1000

export default function NasMonitoringHistoryChart({
    history,
}: {
    history: NasMonitoringHistoryResponse[]
}) {
    if (history.length === 0) {
        return <p className="text-sm text-slate-500">아직 수집된 NAS 이력이 없습니다.</p>
    }

    const samples = history.map((sample) => ({
        ...sample,
        time: Date.parse(sample.collectedAt),
    }))
    const start = samples[0].time
    const span = Math.max(samples[samples.length - 1].time - start, 1)

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            {metrics.map(({ key, label, unit }) => {
                const values = samples
                    .map((sample) => sample[key])
                    .filter((value): value is number => value !== null)

                const min = unit === '%' ? 0 : Math.min(0, ...values)
                const max = unit === '%' ? 100 : Math.max(50, ...values)
                const points = samples.map((sample) => {
                    const value = sample[key]
                    if (value === null) return null

                    return {
                        time: sample.time,
                        value,
                        x: PADDING + (sample.time - start) / span * (WIDTH - 2 * PADDING),
                        y: HEIGHT - PADDING - (value - min) / (max - min) * (HEIGHT - 2 * PADDING),
                    }
                })

                return (
                    <section key={key} className="rounded-xl border border-slate-200 bg-white p-4">
                        <h3 className="text-sm font-semibold">{label}</h3>
                        {values.length === 0 ? (
                            <p className="mt-3 text-sm text-slate-500">수집된 값이 없습니다.</p>
                        ) : (
                            <svg
                                role="img"
                                aria-label={`${label} 추이 (${unit})`}
                                viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                                className="mt-3 w-full rounded-lg bg-slate-50"
                            >
                                {points.map((point, index) => {
                                    if (!point) return null
                                    const previous = points[index - 1]

                                    return (
                                        <g key={index} className="text-teal-600">
                                            {previous && point.time - previous.time <= MAX_GAP_MS && (
                                                <line
                                                    x1={previous.x}
                                                    y1={previous.y}
                                                    x2={point.x}
                                                    y2={point.y}
                                                    stroke="currentColor"
                                                    strokeWidth={2}
                                                />
                                            )}
                                            <circle cx={point.x} cy={point.y} r={2} fill="currentColor">
                                                <title>
                                                    {new Date(point.time).toLocaleString('ko-KR')}
                                                    {' · '}{point.value}{unit}
                                                </title>
                                            </circle>
                                        </g>
                                    )
                                })}
                            </svg>
                        )}
                    </section>
                )
            })}
        </div>
    )
}