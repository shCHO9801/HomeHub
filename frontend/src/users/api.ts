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