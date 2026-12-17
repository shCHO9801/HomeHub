import {useRef, useState} from 'react'
import type {DeviceResponse} from '../devices/api'
import {isShortcutUrl, MAX_BOARD_TILES, type BoardTile} from './api'

type DraftTile = {key: number; tile: BoardTile}

type Props = {
    initialTiles: BoardTile[]
    devices: DeviceResponse[]
    onCancel: () => void
    onSave: (tiles: BoardTile[]) => Promise<void>
}

const buttonClass = 'min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium disabled:opacity-50'
const fieldClass = 'min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm'

export default function DashboardBoardEditor({initialTiles, devices, onCancel, onSave}: Props) {
    const [draft, setDraft] = useState<DraftTile[]>(() => initialTiles.map((tile, key) => ({key, tile})))
    const nextKey = useRef(initialTiles.length)
    const [deviceId, setDeviceId] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const full = draft.length >= MAX_BOARD_TILES
    const availableDevices = devices.filter(({id}) => !draft.some(({tile}) => tile.type === 'DEVICE' && tile.deviceId === id))

    function add(tile: BoardTile) {
        const key = nextKey.current++
        setDraft((current) => [...current, {key, tile}])
    }

    function move(index: number, offset: number) {
        setDraft((current) => {
            const reordered = [...current]
            const [entry] = reordered.splice(index, 1)
            reordered.splice(index + offset, 0, entry)
            return reordered
        })
    }

    function updateLink(key: number, tile: BoardTile) {
        setDraft((current) => current.map((entry) => entry.key === key ? {key, tile} : entry))
    }

    async function save() {
        setError('')
        const next = draft.map(({tile}) => tile.type === 'LINK'
            ? {...tile, label: tile.label.trim(), url: tile.url.trim()} : tile)
        const invalidLink = next.findIndex((tile) => tile.type === 'LINK' && (!tile.label || !isShortcutUrl(tile.url)))
        if (invalidLink !== -1) {
            setError('바로가기 이름과 올바른 http 또는 https 주소를 입력해 주세요.')
            return
        }

        setSaving(true)
        try {
            await onSave(next)
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : '홈 보드를 저장하지 못했습니다.')
            setSaving(false)
        }
    }

    return (
        <fieldset disabled={saving} className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <legend className="px-1 text-sm font-semibold">보드 편집</legend>
            <ol className="grid gap-2">
                {draft.map(({key, tile}, index) => (
                    <li key={key} className="grid min-w-0 gap-2 rounded-lg border border-slate-200 bg-white p-2.5">
                        {tile.type === 'LINK' ? (
                            <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                                <input aria-label={`타일 ${index + 1} 이름`} placeholder="바로가기 이름"
                                    className={fieldClass} value={tile.label} maxLength={80}
                                    onChange={(event) => updateLink(key, {...tile, label: event.target.value})}/>
                                <input aria-label={`타일 ${index + 1} 주소`} type="url" placeholder="https://"
                                    className={fieldClass} value={tile.url} maxLength={2048}
                                    onChange={(event) => updateLink(key, {...tile, url: event.target.value})}/>
                            </div>
                        ) : (
                            <p className="text-sm font-medium">{devices.find(({id}) => id === tile.deviceId)?.name}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className={buttonClass} disabled={index === 0} onClick={() => move(index, -1)}
                                aria-label={`타일 ${index + 1} 앞으로`}>앞으로</button>
                            <button type="button" className={buttonClass} disabled={index === draft.length - 1} onClick={() => move(index, 1)}
                                aria-label={`타일 ${index + 1} 뒤로`}>뒤로</button>
                            <button type="button" className={buttonClass} aria-label={`타일 ${index + 1} 삭제`}
                                onClick={() => setDraft((current) => current.filter((entry) => entry.key !== key))}>삭제</button>
                        </div>
                    </li>
                ))}
            </ol>
            <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={buttonClass} disabled={full}
                    onClick={() => add({type: 'LINK', label: '', url: ''})}>바로가기 추가</button>
                <select aria-label="추가할 장비" className={fieldClass} value={deviceId} disabled={full || !availableDevices.length}
                    onChange={(event) => setDeviceId(event.target.value)}>
                    <option value="">장비 선택</option>
                    {availableDevices.map(({id, name}) => <option key={id} value={id}>{name}</option>)}
                </select>
                <button type="button" className={buttonClass} disabled={full || !deviceId} onClick={() => {
                    add({type: 'DEVICE', deviceId: Number(deviceId)})
                    setDeviceId('')
                }}>장비 추가</button>
            </div>
            {full && <p className="text-xs text-slate-600">타일은 최대 {MAX_BOARD_TILES}개까지 저장할 수 있어요.</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex gap-2">
                <button type="button" className="min-h-9 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white" onClick={() => void save()}>
                    {saving ? '저장 중…' : '보드 저장'}
                </button>
                <button type="button" className={buttonClass} onClick={onCancel}>취소</button>
            </div>
        </fieldset>
    )
}
