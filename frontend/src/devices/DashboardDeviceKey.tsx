import type {DeviceResponse} from './api'
import DeviceWakeButton from './DeviceWakeButton'

export default function DashboardDeviceKey({device, status, wide = false, preview = false}: {
    wide?: boolean
    preview?: boolean
    device: DeviceResponse
    status: {label: string; dotClass: string}
}) {
    const kind = /nas|synology/i.test(device.name) ? 'nas'
        : /서버|server|미니|mini/i.test(device.name) ? 'server' : 'desktop'
    const label = device.name.replace(/[- ]desktop$/i, '') || device.name

    return (
        <div className={`relative grid h-full w-full min-w-0 content-center justify-items-center gap-0.5 px-1 py-1 sm:px-2 ${preview ? "" : "rounded-xl border border-slate-200 bg-white shadow-sm"}`}
            title={`${device.name} · ${status.label}`}>
            <span role="img" aria-label={status.label} className={`absolute top-2 right-2 size-2 rounded-full ${status.dotClass}`}/>
            <span aria-hidden="true" className="hidden h-6 items-start text-slate-700 sm:flex">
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
            <span className="w-full truncate text-center text-[10px] font-semibold sm:text-xs">{wide ? device.name : label}</span>
            {wide && <span className="truncate text-[10px] text-slate-600 sm:text-xs">{status.label}</span>}
            {preview ? (
                <span aria-hidden="true" className={`grid h-6 w-full place-items-center rounded-lg text-base sm:h-8 ${device.wolEnabled && device.status === 'OFFLINE' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}>⏻</span>
            ) : <DeviceWakeButton device={device} compact/>}
        </div>
    )
}
