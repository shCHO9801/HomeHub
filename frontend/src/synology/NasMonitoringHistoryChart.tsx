import type { NasMonitoringHistoryResponse } from './api'

const USAGE = [
    { key: 'cpuUsagePercent', label: 'CPU', color: '#14b8a6' },
    { key: 'memoryUsagePercent', label: '메모리', color: '#6366f1' },
] as const

const TEMPERATURE = [
    { key: 'temperatureCelsius', label: '시스템 온도', color: '#f59e0b' },
] as const

const WIDTH = 800
const HEIGHT = 220
const LEFT = 52
const RIGHT = 780
const TOP = 16
const BOTTOM = 184
const MAX_GAP_MS = 7.5 * 60 * 1000
const timeFormat = new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
})

type Sample = NasMonitoringHistoryResponse & { time: number }

function HistoryPlot({ samples, series, unit, label }: {
    samples: Sample[]
    series: readonly (typeof USAGE[number] | typeof TEMPERATURE[number])[]
    unit: '%' | '°C'
    label: string
}) {
    const values = series.flatMap(({ key }) =>
        samples.map((sample) => sample[key]).filter((value): value is number => value !== null),
    )
    const min = unit === '%' ? 0 : Math.floor(Math.min(0, ...values) / 20) * 20
    const max = unit === '%' ? 100 : Math.ceil(Math.max(60, ...values) / 20) * 20
    const start = samples[0].time
    const end = samples[samples.length - 1].time
    const toX = (time: number) => start === end
        ? (LEFT + RIGHT) / 2
        : LEFT + (time - start) / (end - start) * (RIGHT - LEFT)
    const toY = (value: number) => BOTTOM - (value - min) / (max - min) * (BOTTOM - TOP)
    const timeTicks = start === end ? [start] : [start, (start + end) / 2, end]

    return (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold">{label}</h3>
            <ul className="my-3 flex flex-wrap gap-4 text-xs text-slate-600">
                {series.map(({ key, label, color }) => (
                    <li key={key} className="flex items-center gap-2">
                        <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: color }}/>
                        {label}
                    </li>
                ))}
            </ul>
            {values.length === 0 ? (
                <p className="text-sm text-slate-500">수집된 값이 없습니다.</p>
            ) : (
                <div className="overflow-x-auto">
                    <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full min-w-[480px]">
                        {[0, 1, 2, 3, 4].map((index) => {
                            const value = min + (max - min) * index / 4
                            const y = toY(value)

                            return (
                                <g key={value}>
                                    <line x1={LEFT} x2={RIGHT} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4"/>
                                    <text x={LEFT - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-xs">{value}{unit}</text>
                                </g>
                            )
                        })}
                        {timeTicks.map((time, index) => (
                            <text key={time} x={toX(time)} y={HEIGHT - 12}
                                textAnchor={start === end || index === 1 ? 'middle' : index === 0 ? 'start' : 'end'}
                                className="fill-slate-500 text-xs">
                                {timeFormat.format(time)}
                            </text>
                        ))}
                        {series.map(({ key, label, color }) => (
                            <g key={key}>
                                {samples.map((sample, index) => {
                                    const value = sample[key]
                                    if (value === null) return null

                                    const previous = samples[index - 1]
                                    const previousValue = previous?.[key]
                                    const x = toX(sample.time)
                                    const y = toY(value)

                                    return (
                                        <g key={sample.collectedAt}>
                                            {previous && previousValue != null && sample.time - previous.time <= MAX_GAP_MS && (
                                                <line x1={toX(previous.time)} y1={toY(previousValue)} x2={x} y2={y}
                                                    stroke={color} strokeWidth={2.5} strokeLinecap="round"/>
                                            )}
                                            <circle cx={x} cy={y} r={4} fill={color}>
                                                <title>{label} {value}{unit} · {timeFormat.format(sample.time)}</title>
                                            </circle>
                                        </g>
                                    )
                                })}
                            </g>
                        ))}
                    </svg>
                </div>
            )}
        </section>
    )
}

export default function NasMonitoringHistoryChart({ history }: {
    history: NasMonitoringHistoryResponse[]
}) {
    const samples = history
        .map((sample) => ({ ...sample, time: Date.parse(sample.collectedAt) }))
        .filter((sample) => Number.isFinite(sample.time))
        .sort((a, b) => a.time - b.time)

    if (samples.length === 0) {
        return <p className="text-sm text-slate-500">아직 수집된 NAS 이력이 없습니다.</p>
    }

    return (
        <div className="space-y-4">
            <HistoryPlot samples={samples} series={USAGE} unit="%" label="CPU·메모리 사용률"/>
            <HistoryPlot samples={samples} series={TEMPERATURE} unit="°C" label="시스템 온도"/>
        </div>
    )
}
