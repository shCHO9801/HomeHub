import {getCsrfToken} from '../auth/api'

export type WidgetWidth = 1 | 2 | 4
export type WidgetKind = 'SERVER' | 'NAS' | 'DOCKER' | 'PORTS' | 'SERVICES' | 'INCIDENTS'
export type WidgetMetric = 'CPU' | 'MEMORY' | 'STORAGE'
export type BoardTile = (
    | {type: 'LINK'; label: string; url: string; inLibrary?: true}
    | {type: 'DEVICE'; deviceId: number}
    | {type: 'WIDGET'; widget: WidgetKind; metric?: WidgetMetric}
) & {cell?: number; width?: WidgetWidth}

const endpoint = '/api/dashboard/board'
export const MAX_BOARD_TILES = 50

export function isShortcutUrl(value: string) {
    try {
        const url = new URL(value.trim())
        return /^https?:\/\//i.test(value.trim()) && !/\s/.test(value.trim())
            && (url.protocol === 'https:' || url.protocol === 'http:')
            && Boolean(url.hostname) && !url.username && !url.password
    } catch {
        return false
    }
}

export function normalizeShortcutUrl(value: string): string | null {
    const address = value.trim()
    if (!address || address.startsWith('/') || address.includes('\\')) return null

    const url = /^[a-z][a-z0-9+.-]*:\/\//i.test(address) ? address : `https://${address}`
    return url.length <= 2048 && isShortcutUrl(url) ? url : null
}

export async function getDashboardBoard(): Promise<BoardTile[] | null> {
    const response = await fetch(endpoint, {credentials: 'include'})
    if (!response.ok) throw new Error('홈 보드를 불러오지 못했습니다.')

    const board = await response.json() as {tiles?: BoardTile[] | null}
    if (board?.tiles !== null && !Array.isArray(board?.tiles)) {
        throw new Error('홈 보드 응답이 올바르지 않습니다.')
    }
    return board.tiles
}

export async function saveDashboardBoard(tiles: BoardTile[]): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch(endpoint, {
        method: 'PUT',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({tiles}),
    })
    if (!response.ok) {
        throw new Error(response.status === 404
            ? '접근 권한이 변경된 장비가 있습니다. 페이지를 새로고침해 주세요.'
            : '홈 보드를 저장하지 못했습니다.')
    }
}
