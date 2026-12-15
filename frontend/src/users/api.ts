import { getCsrfToken } from '../auth/api'

export async function createMember(username: string, password: string): Promise<void> {
    const csrf = await getCsrfToken()
    const response = await fetch('/api/admin/users', {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
        },
        body: JSON.stringify({ username: username.trim(), password }),
    })

    if (!response.ok) {
        throw new Error('계정을 만들지 못했습니다.')
    }
}

export async function getEnabledUsernames(): Promise<string[]> {
    const response = await fetch('/api/admin/users', {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error('계정 목록을 불러오지 못했습니다.')
    }

    const usernames: unknown = await response.json()
    if (!Array.isArray(usernames) || !usernames.every((username) => typeof username === 'string')) {
        throw new Error('계정 목록 응답 형식이 올바르지 않습니다.')
    }
    return usernames
}
