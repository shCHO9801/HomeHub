import type {DeviceResponse} from './api'
import DeviceWakeButton from './DeviceWakeButton'

export default function DashboardDeviceKey({device, status, wide = false}: {
    wide?: boolean
    device: DeviceResponse
    status: {label: string; dotClass: string}
}) {
    const kind = /nas|synology/i.test(device.name) ? 'nas'
        : /서버|server|미니|mini/i.test(device.name) ? 'server' : 'desktop'
    const label = device.name.replace(/[- ]desktop$/i, '') || device.name

    return (
        <div className="relative grid h-full min-w-0 content-start justify-items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 pt-3 pb-2 shadow-sm"
            title={`${device.name} · ${status.label}`}>
            <span role="img" aria-label={status.label} className={`absolute top-2 right-2 size-2 rounded-full ${status.dotClass}`}/>
            <span aria-hidden="true" className="flex h-6 items-start text-slate-700">
                {kind === 'desktop' ? (
                    <span className="relative h-4 w-6 rounded-sm border-2 border-current after:absolute after:-bottom-1.5 after:left-1/2 after:h-0.5 after:w-3 after:-translate-x-1/2 after:bg-current"/>
                ) : (
                    <span className={`flex gap-0.5 rounded-sm border-2 border-current p-0.5 ${kind === 'nas' ? 'h-5 w-6' : 'mt-1 h-3.5 w-6'}`}>
                        <span className="flex-1 rounded-xs bg-slate-400"/>
                        <span className="flex-1 rounded-xs bg-slate-400"/>
                        {kind === 'nas' && <span className="flex-1 rounded-xs bg-slate-400"/>}
                    </span>
                )}
            </span>
            <span className="w-full truncate text-center text-xs font-semibold">{wide ? device.name : label}</span>
            {wide && <span className="text-xs text-slate-600">{status.label}</span>}
            <DeviceWakeButton device={device} compact/>
        </div>
    )
}
