import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const currentUser = {
  id: 59,
  username: 'sunghyun-admin',
  role: 'ADMIN',
}

const csrfToken = {
  headerName: 'X-CSRF-TOKEN',
  parameterName: '_csrf',
  token: 'csrf-token',
}

const serverStatus = {
  status: 'ONLINE',
  cpuUsagePercent: 12.5,
  logicalProcessorCount: 8,
  memory: {
    totalBytes: 16_000,
    usedBytes: 8_000,
    availableBytes: 8_000,
    usagePercent: 50,
  },
  disk: {
    totalBytes: 100_000,
    usedBytes: 40_000,
    availableBytes: 60_000,
    usagePercent: 40,
  },
  uptimeSeconds: 90_061,
  collectedAt: '2026-11-12T17:00:00+09:00',
}

const dockerContainers = [
  {
    id: 'abc123',
    name: 'homehub-backend',
    image: 'homehub-backend:latest',
    state: 'RUNNING',
    statusDetail: 'Up 2 hours (healthy)',
    ports: '127.0.0.1:8080->8080/tcp',
    composeProject: 'homehub',
  },
]

const ports = [
  {
    protocol: 'TCP',
    port: 22,
    bindAddress: '0.0.0.0',
    exposure: 'ALL_INTERFACES',
    processName: 'sshd',
  },
  {
    protocol: 'TCP',
    port: 8100,
    bindAddress: '127.0.0.1',
    exposure: 'LOOPBACK',
    processName: 'docker-proxy',
  },
]

const synologyStorage = {
  status: 'AVAILABLE',
  stale: false,
  volumes: [
    {
      name: 'Volume 1',
      path: '/volume1',
      totalBytes: 3_829_365_997_568,
      usedBytes: 784_113_881_088,
      availableBytes: 3_045_252_116_480,
      usagePercent: 20.48,
    },
  ],
  storageItems: [
    {
      name: 'Volume 1',
      type: 'VOLUME',
      health: 'HEALTHY',
    },
    {
      name: 'Storage Pool 1',
      type: 'STORAGE_POOL',
      health: 'HEALTHY',
    },
  ],
  collectedAt: '2026-11-23T14:47:03Z',
}

const monitoringHistory = [
  {
    cpuUsagePercent: 12.5,
    memoryUsagePercent: 45.5,
    diskUsagePercent: 20.4,
    collectedAt: '2026-11-24T00:00:00Z',
  },
  {
    cpuUsagePercent: 18.2,
    memoryUsagePercent: 47.1,
    diskUsagePercent: 20.5,
    collectedAt: '2026-11-24T00:05:00Z',
  },
]

const normalAlertSummary = {
  status: 'NORMAL',
  alerts: [],
  checkedAt: '2026-11-24T08:00:00Z',
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

function emptyResponse(status = 204): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
  } as Response
}

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function mockAuthenticatedDashboard(
  alertSummary: unknown,
) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input) => {
      const url = String(input)

      if (url === '/api/auth/me') {
        return jsonResponse(currentUser)
      }

      if (url === '/api/dashboard/board') return jsonResponse({tiles: null})

      if (url === '/api/monitoring/alerts') {
        return jsonResponse(alertSummary)
      }

      if (url === '/api/monitoring/history?hours=24') {
        return jsonResponse([])
      }

      if (url === '/api/monitoring/docker/containers') {
        return jsonResponse(dockerContainers)
      }

      if (url === '/api/monitoring/ports') {
        return jsonResponse(ports)
      }

      return jsonResponse(serverStatus)
    })
}

afterEach(() => {
  vi.restoreAllMocks()
})

it.each([
  {role: 'ADMIN', canManage: true, path: '/devices'},
  {role: 'MEMBER', canManage: false, path: '/admin/devices'},
])('$role의 관리 메뉴 접근을 확인한다', async ({role, canManage, path}) => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse({...currentUser, role})
    if (input === '/api/devices' || input === '/api/admin/devices') return jsonResponse([])
    if (input === '/api/admin/users') return jsonResponse(['member-a'])
    return jsonResponse(serverStatus)
  })
  renderApp(path)
  await screen.findByText('접근할 수 있는 장비가 없습니다.')

  const managementLinks = screen.queryAllByRole('link', {name: '관리'})
  if (canManage) {
    fireEvent.click(managementLinks[0])
    expect(await screen.findByRole('button', {name: '계정 만들기'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: '장비 등록'})).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', {name: '장비 관리'}))
    expect(await screen.findByRole('button', {name: '등록된 장비'})).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', {name: '등록하기'})).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', {name: '장비 등록'}))
    expect(screen.getByRole('button', {name: '등록하기'})).toBeInTheDocument()
  } else {
    expect(managementLinks).toHaveLength(0)
    expect(screen.queryByRole('button', {name: '장비 등록'})).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: '계정 만들기'})).not.toBeInTheDocument()
  }
})

it('관리자가 계정을 생성하면 CSRF 토큰과 입력한 비밀번호를 보내고 폼을 비운다', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/devices' || input === '/api/admin/devices') return jsonResponse([])
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/admin/users') return emptyResponse(201)
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/accounts')

  const username = await screen.findByLabelText(/^로그인 이름$/)
  const password = screen.getByLabelText('초기 비밀번호')
  fireEvent.change(username, {target: {value: '  test-member  '}})
  fireEvent.change(password, {target: {value: ' test-only-password '}})
  fireEvent.click(screen.getByRole('button', {name: '계정 만들기'}))

  expect(await screen.findByText('test-member 계정을 만들었습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/users', expect.objectContaining({
    method: 'POST',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
    body: JSON.stringify({username: 'test-member', password: ' test-only-password '}),
  }))
  expect(username).toHaveValue('')
  expect(password).toHaveValue('')
})

it('관리자는 같은 계정 목록에서 등록할 장비의 소유자와 공유받을 계정을 선택한다', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/admin/users') return jsonResponse(['member-a', 'member-b'])
    if (input === '/api/devices' && init?.method === 'POST') {
      return jsonResponse({id: 43, name: '등록 PC'}, 201)
    }
    if (input === '/api/devices') return jsonResponse([])
    if (input === '/api/admin/devices') return jsonResponse([
      {id: 42, name: 'A방 PC'}, {id: 43, name: 'B방 PC'}, {id: 44, name: '공용 PC'},
    ])
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/admin/users/member-b/device-access') return init?.method === 'PUT'
      ? emptyResponse()
      : jsonResponse({ownedDeviceIds: [43], sharedDeviceIds: [42]})
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/devices')
  fireEvent.click(await screen.findByRole('button', {name: '장비 등록'}))
  const owner = await screen.findByRole('combobox', {name: '소유자'})
  expect(fetchMock.mock.calls.filter(([input]) => input === '/api/admin/users')).toHaveLength(1)
  expect(owner).toHaveTextContent('member-a')
  expect(screen.queryByRole('combobox', {name: '공유받을 계정'})).not.toBeInTheDocument()

  fireEvent.change(screen.getByLabelText('장비 이름'), {target: {value: '등록 PC'}})
  fireEvent.change(screen.getByLabelText('MAC 주소'), {target: {value: '020000000001'}})
  expect(screen.getByLabelText('MAC 주소')).toHaveValue('02:00:00:00:00:01')
  fireEvent.change(owner, {target: {value: 'member-a'}})
  fireEvent.click(screen.getByRole('button', {name: '등록하기'}))
  expect(await screen.findByText('등록 PC 등록이 완료됐습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/devices', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({name: '등록 PC', macAddress: '02:00:00:00:00:01', ownerUsername: 'member-a'}),
  }))

  fireEvent.click(screen.getByRole('button', {name: '공유 권한'}))
  const recipient = await screen.findByRole('combobox', {name: '공유받을 계정'})
  fireEvent.change(recipient, {target: {value: 'member-b'}})
  const shared = await screen.findByRole('checkbox', {name: 'A방 PC'})
  expect(shared).toBeChecked()
  expect(screen.getByRole('checkbox', {name: /B방 PC/})).toBeDisabled()
  fireEvent.click(shared)
  fireEvent.click(screen.getByRole('checkbox', {name: '공용 PC'}))
  fireEvent.click(screen.getByRole('button', {name: '공유 권한 저장'}))

  expect(await screen.findByText('공유 권한을 저장했습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/users/member-b/device-access', expect.objectContaining({
    method: 'PUT',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
    body: JSON.stringify({deviceIds: [44]}),
  }))
})

it.each([
  {status: 200, message: '선택할 수 있는 활성 계정이 없습니다.'},
  {status: 503, message: '계정 목록을 불러오지 못했습니다.'},
])('계정 목록 응답이 $status이면 장비 관리 폼을 표시하지 않는다', async ({status, message}) => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/admin/users') return jsonResponse([], status)
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/devices')

  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(screen.queryByRole('button', {name: '장비 등록'})).not.toBeInTheDocument()
  expect(screen.queryByRole('button', {name: '접근 권한 부여'})).not.toBeInTheDocument()
})

it.each([204, 503])('WOL 저장 요청의 응답이 %s이면 성공한 설정만 화면에 반영한다', async (status) => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/admin/users') return jsonResponse(['member-a'])
    if (input === '/api/admin/devices') {
      return jsonResponse([
        {id: 42, name: 'A방 PC', wolEnabled: false},
        {id: 43, name: 'B방 PC', wolEnabled: false},
      ])
    }
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/admin/devices/42/wol') return emptyResponse(status)
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/devices')

  const toggle = await screen.findByRole('switch', {name: 'A방 PC WOL'})
  expect(toggle).not.toBeChecked()
  fireEvent.click(toggle)
  expect(toggle).toBeDisabled()
  await waitFor(() => expect(toggle).toBeEnabled())

  expect(fetchMock).toHaveBeenCalledWith('/api/admin/devices/42/wol', expect.objectContaining({
    method: 'PATCH',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
    body: JSON.stringify({enabled: true}),
  }))
  expect(screen.getByRole('switch', {name: 'B방 PC WOL'})).not.toBeChecked()
  if (status === 204) {
    expect(toggle).toBeChecked()
  } else {
    expect(toggle).not.toBeChecked()
    expect(screen.getByText('WOL 설정을 변경하지 못했습니다.')).toBeInTheDocument()
  }
})

it('내 장비에서 온라인, 응답 없음, 상태 확인 불가를 구분해 표시한다', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/devices') {
      return jsonResponse([
        {id: 1, name: 'A방 PC', status: 'ONLINE'},
        {id: 2, name: 'B방 PC', status: 'OFFLINE'},
        {id: 3, name: 'NAS', status: 'UNKNOWN'},
      ])
    }
    return jsonResponse(serverStatus)
  })
  renderApp('/devices')

  expect(await screen.findByText('A방 PC')).toBeInTheDocument()
  expect(screen.getByText('A방 PC').closest('li')).toHaveTextContent('온라인')
  expect(screen.getByText('B방 PC').closest('li')).toHaveTextContent('응답 없음')
  expect(screen.getByText('상태 확인 불가').closest('li')).toHaveTextContent('NAS')
})

it('WOL을 허용한 오프라인 장비만 켜기 요청을 보낼 수 있다', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/devices/2/wake') return emptyResponse()
    if (input === '/api/devices') {
      return jsonResponse([
        {id: 1, name: '온라인 PC', status: 'ONLINE', wolEnabled: true},
        {id: 2, name: '오프라인 PC', status: 'OFFLINE', wolEnabled: true},
        {id: 3, name: '상태 미확인 PC', status: 'UNKNOWN', wolEnabled: true},
        {id: 4, name: 'WOL 미설정 PC', status: 'OFFLINE', wolEnabled: false},
      ])
    }
    return jsonResponse(serverStatus)
  })
  renderApp('/devices')

  const wake = await screen.findByRole('button', {name: '오프라인 PC 켜기'})
  expect(wake).toBeEnabled()
  expect(screen.getByRole('button', {name: '온라인 PC 켜기'})).toBeDisabled()
  expect(screen.getByRole('button', {name: '상태 미확인 PC 켜기'})).toBeDisabled()
  expect(screen.getByRole('button', {name: 'WOL 미설정 PC 켜기'})).toBeDisabled()
  expect(screen.getByText('WOL 설정 꺼짐')).toBeInTheDocument()

  fireEvent.click(wake)
  expect(await screen.findByText('켜기 요청을 보냈습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/devices/2/wake', expect.objectContaining({
    method: 'POST',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
  }))
})

it('상태를 새로고침하면 온라인이 된 장비의 켜기 버튼을 비활성화한다', async () => {
  let status = 'OFFLINE'
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/devices') return jsonResponse([{id: 2, name: '테스트 PC', status, wolEnabled: true}])
    return jsonResponse(serverStatus)
  })
  renderApp('/devices')

  expect(await screen.findByRole('button', {name: '테스트 PC 켜기'})).toBeEnabled()
  status = 'ONLINE'
  const refresh = screen.getByRole('button', {name: '상태 새로고침'})
  fireEvent.click(refresh)
  expect(refresh).toBeDisabled()

  expect(await screen.findByRole('button', {name: '테스트 PC 켜기'})).toBeDisabled()
  expect(screen.getByText('테스트 PC').closest('li')).toHaveTextContent('온라인')
  expect(refresh).toBeEnabled()
})

it('관리자는 기존 장비 정보를 불러와 수정하고 공유 목록에서 바뀐 이름을 확인한다', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/admin/users') return jsonResponse(['member-a', 'member-b'])
    if (input === '/api/admin/devices') return jsonResponse([{id: 42, name: '기존 PC', wolEnabled: true, macAddress: '02:00:00:00:00:01'}])
    if (input === '/api/admin/users/member-a/device-access') return jsonResponse({ownedDeviceIds: [], sharedDeviceIds: []})
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/admin/devices/42') {
      return init?.method === 'PATCH'
        ? jsonResponse({id: 42, name: '수정한 PC', wolEnabled: true})
        : jsonResponse({id: 42, name: '기존 PC', macAddress: '02:00:00:00:00:01', ownerUsername: 'member-a'})
    }
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/devices')
  fireEvent.click(await screen.findByRole('button', {name: '기존 PC 수정'}))
  expect(screen.getByText('MAC 02:00:00:00:00:01')).toBeInTheDocument()
  const save = await screen.findByRole('button', {name: '변경 저장'})
  const form = within(save.closest('form')!)
  expect(form.getByLabelText('장비 이름')).toHaveValue('기존 PC')
  expect(form.getByLabelText('MAC 주소')).toHaveValue('02:00:00:00:00:01')
  expect(form.getByLabelText('소유자')).toHaveValue('member-a')

  fireEvent.change(form.getByLabelText('장비 이름'), {target: {value: '수정한 PC'}})
  fireEvent.change(form.getByLabelText('MAC 주소'), {target: {value: '02-00-00-00-00-02'}})
  expect(form.getByLabelText('MAC 주소')).toHaveValue('02:00:00:00:00:02')
  fireEvent.change(form.getByLabelText('소유자'), {target: {value: 'member-b'}})
  fireEvent.click(save)

  expect(await screen.findByText('수정한 PC 수정이 완료됐습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/devices/42', expect.objectContaining({
    method: 'PATCH',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
    body: JSON.stringify({name: '수정한 PC', macAddress: '02:00:00:00:00:02', ownerUsername: 'member-b'}),
  }))
  expect(screen.getByText('MAC 02:00:00:00:00:02')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', {name: '공유 권한'}))
  fireEvent.change(screen.getByRole('combobox', {name: '공유받을 계정'}), {target: {value: 'member-a'}})
  expect(await screen.findByRole('checkbox', {name: '수정한 PC'})).toBeInTheDocument()
})

it('장비 삭제를 확인한 뒤에만 요청하고 성공하면 공유 목록에서도 제거한다', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    if (input === '/api/auth/me') return jsonResponse(currentUser)
    if (input === '/api/admin/users') return jsonResponse(['member-a'])
    if (input === '/api/admin/devices') return jsonResponse([
      {id: 42, name: '삭제할 PC', wolEnabled: true},
      {id: 43, name: '다른 PC', wolEnabled: false},
    ])
    if (input === '/api/admin/users/member-a/device-access') return jsonResponse({ownedDeviceIds: [], sharedDeviceIds: []})
    if (input === '/api/auth/csrf') return jsonResponse(csrfToken)
    if (input === '/api/admin/devices/42') return emptyResponse()
    return jsonResponse(serverStatus)
  })
  renderApp('/admin/devices')
  const remove = await screen.findByRole('button', {name: '삭제할 PC 삭제'})
  fireEvent.click(remove)
  fireEvent.click(screen.getByRole('button', {name: '취소'}))
  expect(fetchMock).not.toHaveBeenCalledWith('/api/admin/devices/42', expect.anything())

  fireEvent.click(remove)
  fireEvent.click(screen.getByRole('button', {name: '장비 삭제'}))

  expect(await screen.findByText('삭제할 PC 장비를 삭제했습니다.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/admin/devices/42', expect.objectContaining({
    method: 'DELETE',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
  }))
  expect(screen.queryByRole('button', {name: '삭제할 PC 삭제'})).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', {name: '공유 권한'}))
  fireEvent.change(screen.getByRole('combobox', {name: '공유받을 계정'}), {target: {value: 'member-a'}})
  expect(await screen.findByRole('checkbox', {name: '다른 PC'})).toBeInTheDocument()
  expect(screen.queryByRole('checkbox', {name: '삭제할 PC'})).not.toBeInTheDocument()
})

describe('App 인증 흐름', () => {
  it('로그인 상태를 확인하는 동안 로딩 상태를 표시한다', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise<Response>(() => {}),
    )

    renderApp()

    expect(
      screen.getByText('로그인 상태 확인 중…'),
    ).toBeInTheDocument()
  })

  it('미인증 사용자에게 로그인 화면을 표시한다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({}, 401))

    renderApp()

    expect(
      await screen.findByRole('heading', {
        name: 'My Home Hub',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByLabelText('사용자명'),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/me',
      { credentials: 'include' },
    )
  })

  it('로그인에 성공하면 현재 사용자를 표시한다', async () => {
    let currentUserRequestCount = 0

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          currentUserRequestCount++

          return currentUserRequestCount === 1
            ? jsonResponse({}, 401)
            : jsonResponse(currentUser)
        }

        if (url === '/api/auth/csrf') {
          return jsonResponse(csrfToken)
        }

        if (url === '/api/auth/login') {
          return emptyResponse()
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp()

    fireEvent.change(
      await screen.findByLabelText('사용자명'),
      { target: { value: 'sunghyun-admin' } },
    )
    fireEvent.change(screen.getByLabelText('비밀번호'), {
      target: { value: 'strong-password' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: '로그인' }),
    )

    expect(
      await screen.findAllByText('sunghyun-admin'),
    ).toHaveLength(2)
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('로그인 실패 메시지를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse({}, 401)
        }

        if (url === '/api/auth/csrf') {
          return jsonResponse(csrfToken)
        }

        return jsonResponse(
          {
            message: '아이디 또는 비밀번호가 올바르지 않습니다.',
          },
          401,
        )
      },
    )

    renderApp()

    fireEvent.change(
      await screen.findByLabelText('사용자명'),
      { target: { value: 'sunghyun-admin' } },
    )
    fireEvent.change(screen.getByLabelText('비밀번호'), {
      target: { value: 'wrong-password' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: '로그인' }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      '아이디 또는 비밀번호가 올바르지 않습니다.',
    )
  })

  it('로그아웃하면 로그인 화면으로 돌아간다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/auth/csrf') {
          return jsonResponse(csrfToken)
        }

        if (url === '/api/auth/logout') {
          return emptyResponse()
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp()

    const logoutButtons = await screen.findAllByRole(
      'button',
      { name: '로그아웃' },
    )

    expect(logoutButtons).toHaveLength(2)
    fireEvent.click(logoutButtons[0])

    expect(
      await screen.findByLabelText('사용자명'),
    ).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })
})

describe('App 서버 상태', () => {
  it('인증된 사용자에게 백엔드 온라인 상태를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp()

    expect(
      await screen.findByText('서버 온라인'),
    ).toBeInTheDocument()
  })

  it('백엔드 상태 요청이 실패하면 연결 실패를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        if (String(input) === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        throw new TypeError('Network error')
      },
    )

    renderApp()

    expect(
      await screen.findByText(
        '서버 모니터링 정보를 불러오지 못했습니다.',
      ),
    ).toBeInTheDocument()
  })
})

it('홈에서 장비를 깨우고 포트 검색을 페이지 이동 없이 연다', async () => {
  const dialogPrototype = HTMLDialogElement.prototype
  Object.defineProperties(dialogPrototype, {
    showModal: {configurable: true, value(this: HTMLDialogElement) { this.open = true }},
    close: {configurable: true, value(this: HTMLDialogElement) { this.open = false }},
  })

  try {
    const fetchMock = mockAuthenticatedDashboard(normalAlertSummary)
    const defaultFetch = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation((input, init) => {
      if (input === '/api/devices') {
        return Promise.resolve(jsonResponse([
          {id: 10, name: '작업 PC', status: 'OFFLINE', wolEnabled: true},
          {id: 11, name: '업무 PC', status: 'ONLINE', wolEnabled: true},
        ]))
      }
      if (input === '/api/auth/csrf') return Promise.resolve(jsonResponse(csrfToken))
      if (input === '/api/devices/10/wake') return Promise.resolve(emptyResponse())
      return defaultFetch(input, init)
    })

    const app = renderApp()
    try {
      const wake = await screen.findByRole('button', {name: '작업 PC 켜기'})
      expect(screen.getByRole('button', {name: '업무 PC 켜기'})).toBeDisabled()
      fireEvent.click(wake)
      expect(await screen.findByText('켜기 요청을 보냈습니다.')).toBeInTheDocument()
      expect(fetchMock).toHaveBeenCalledWith('/api/devices/10/wake', expect.objectContaining({method: 'POST'}))

      fireEvent.click(screen.getByRole('button', {name: /^포트/}))
      const drawer = screen.getByRole('dialog', {name: '포트'})
      const search = await within(drawer).findByRole('searchbox', {name: '포트 검색'})
      fireEvent.change(search, {target: {value: '8100'}})
      expect(within(drawer).getByText('8100')).toBeInTheDocument()
      expect(within(drawer).queryByText('sshd')).not.toBeInTheDocument()
      fireEvent.click(within(drawer).getByRole('button', {name: '닫기'}))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByRole('button', {name: '작업 PC 켜기'})).toBeInTheDocument()
    } finally {
      app.unmount()
    }
  } finally {
    Reflect.deleteProperty(dialogPrototype, 'showModal')
    Reflect.deleteProperty(dialogPrototype, 'close')
  }
})

it('크기와 빈칸을 포함한 보드를 저장하고 다시 열면 같은 위치가 유지된다', async () => {
  let saved: unknown = null
  const fetchMock = mockAuthenticatedDashboard(normalAlertSummary)
  const defaultFetch = fetchMock.getMockImplementation()!
  fetchMock.mockImplementation((input, init) => {
    if (input === '/api/dashboard/board') {
      if (init?.method === 'PUT') {
        saved = JSON.parse(String(init.body)).tiles
        return Promise.resolve(emptyResponse())
      }
      return Promise.resolve(jsonResponse({tiles: saved}))
    }
    if (input === '/api/devices') {
      return Promise.resolve(jsonResponse([{id: 10, name: '작업 PC', status: 'OFFLINE', wolEnabled: true}]))
    }
    if (input === '/api/auth/csrf') return Promise.resolve(jsonResponse(csrfToken))
    return defaultFetch(input, init)
  })

  const app = renderApp()
  await screen.findByRole('button', {name: '작업 PC 켜기'})
  fireEvent.click(screen.getByRole('button', {name: '보드 편집'}))
  const grid = within(screen.getByRole('list', {name: '편집 중인 위젯'}))
  fireEvent.click(grid.getByRole('button', {name: '미니 PC 이동'}))
  expect(grid.getByRole('button', {name: '2행 1열'})).toBeDisabled()
  expect(grid.getByRole('button', {name: '4행 4열'})).toBeDisabled()
  fireEvent.click(grid.getByRole('button', {name: '4행 2열'}))
  expect(grid.getByRole('button', {name: 'NAS 이동'}).closest('li')).toHaveStyle({gridRow: '1'})

  fireEvent.click(screen.getByRole('button', {name: '위젯 추가'}))
  fireEvent.click(screen.getByRole('button', {name: '링크 추가'}))
  fireEvent.change(screen.getByRole('textbox', {name: '바로가기 이름'}), {target: {value: 'DSM'}})
  fireEvent.change(screen.getByRole('textbox', {name: '바로가기 주소'}), {target: {value: 'https://nas.example.com/'}})
  fireEvent.click(screen.getByRole('button', {name: '링크 위젯 생성'}))
  fireEvent.click(screen.getByRole('button', {name: 'DSM 2×1 가져오기'}))
  expect(screen.queryByRole('region', {name: '추가할 위젯'})).not.toBeInTheDocument()
  expect(grid.getByRole('button', {name: 'DSM 이동'}).closest('li')).toHaveStyle({gridColumn: '1 / span 2', gridRow: '1'})
  fireEvent.click(screen.getByRole('button', {name: '편집 완료'}))

  await screen.findByRole('link', {name: /DSM/})
  expect(fetchMock).toHaveBeenCalledWith('/api/dashboard/board', expect.objectContaining({
    method: 'PUT',
    headers: expect.objectContaining({[csrfToken.headerName]: csrfToken.token}),
  }))
  expect(saved).toEqual(expect.arrayContaining([
    {type: 'LINK', label: 'DSM', url: 'https://nas.example.com/', cell: 0, width: 2},
    {type: 'WIDGET', widget: 'SERVER', cell: 13, width: 2},
    {type: 'WIDGET', widget: 'NAS', cell: 2, width: 2},
  ]))

  app.unmount()
  renderApp()
  const dsm = await screen.findByRole('link', {name: /DSM/})
  expect(dsm.closest('li')).toHaveStyle({gridColumn: '1 / span 2', gridRow: '1'})
  expect(screen.getByRole('button', {name: /^미니 PC/}).closest('li')).toHaveStyle({gridColumn: '2 / span 2', gridRow: '4'})
  await screen.findByRole('button', {name: '작업 PC 켜기'})
  fireEvent.click(screen.getByRole('button', {name: '보드 편집'}))
  fireEvent.click(screen.getByRole('button', {name: 'DSM 이동'}))
  fireEvent.click(screen.getByRole('button', {name: '위젯 제거'}))
  fireEvent.click(screen.getByRole('button', {name: '편집 취소'}))
  expect(screen.getByRole('link', {name: /DSM/})).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', {name: '보드 편집'}))
  fireEvent.click(screen.getByRole('button', {name: 'DSM 이동'}))
  fireEvent.click(screen.getByRole('button', {name: '위젯 제거'}))
  fireEvent.click(screen.getByRole('button', {name: '위젯 추가'}))
  const cpuPreview = screen.getByRole('button', {name: 'NAS CPU 1×1 가져오기'})
  expect(within(cpuPreview).getByRole('img', {name: /^CPU/})).toBeInTheDocument()
  fireEvent.click(cpuPreview)
  const edited = within(screen.getByRole('list', {name: '편집 중인 위젯'}))
  expect(screen.queryByRole('region', {name: '추가할 위젯'})).not.toBeInTheDocument()
  fireEvent.click(edited.getByRole('button', {name: 'NAS CPU 이동'}))
  fireEvent.click(screen.getByRole('button', {name: '편집 완료'}))
  await screen.findByRole('button', {name: /^NAS CPU/})
  expect(saved).toEqual(expect.arrayContaining([
    {type: 'LINK', label: 'DSM', url: 'https://nas.example.com/', inLibrary: true},
    {type: 'WIDGET', widget: 'NAS', metric: 'CPU', cell: 0, width: 1},
  ]))
  expect(screen.queryByRole('link', {name: /DSM/})).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', {name: '보드 편집'}))
  fireEvent.click(screen.getByRole('button', {name: '위젯 추가'}))
  expect(screen.getByRole('button', {name: 'DSM 1×1 가져오기'})).toBeInTheDocument()
  expect(screen.queryByRole('button', {name: 'NAS CPU 1×1 가져오기'})).not.toBeInTheDocument()
})

it('보드가 가득 차면 위젯을 추가하지 않고 목록을 열어 둔다', async () => {
  const fetchMock = mockAuthenticatedDashboard(normalAlertSummary)
  const defaultFetch = fetchMock.getMockImplementation()!
  fetchMock.mockImplementation((input, init) => {
    if (input === '/api/devices') return Promise.resolve(jsonResponse([]))
    if (input === '/api/dashboard/board') {
      return Promise.resolve(jsonResponse({
        tiles: Array.from({length: 50}, (_, cell) => ({
          type: 'LINK', label: `링크 ${cell}`, url: 'https://example.com/', cell, width: 1,
        })),
      }))
    }
    return defaultFetch(input, init)
  })

  renderApp()
  await screen.findByRole('link', {name: /^링크 0/})
  const edit = screen.getByRole('button', {name: '보드 편집'})
  await waitFor(() => expect(edit).toBeEnabled())
  fireEvent.click(edit)
  fireEvent.click(screen.getByRole('button', {name: '위젯 추가'}))
  fireEvent.click(screen.getByRole('button', {name: '서비스 상태 1×1 가져오기'}))
  expect(screen.getByRole('alert')).toHaveTextContent('최대 50개')
  expect(screen.getByRole('region', {name: '추가할 위젯'})).toBeInTheDocument()
  expect(screen.queryByRole('button', {name: '서비스 상태 이동'})).not.toBeInTheDocument()
})

describe('App 모니터링 경고', () => {
  it('경고가 없으면 현재 상태가 정상임을 표시한다', async () => {
    const fetchMock = mockAuthenticatedDashboard(
      normalAlertSummary,
    )

    renderApp()

    const summary = await screen.findByText('경고 없음')
    expect(summary.closest('details')).not.toHaveAttribute('open')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/monitoring/alerts',
      { credentials: 'include' },
    )
  })

  it('주의 경고가 있으면 확인이 필요한 항목을 표시한다', async () => {
    mockAuthenticatedDashboard({
      status: 'WARNING',
      alerts: [
        {
          source: 'SERVER',
          status: 'WARNING',
          title: '디스크 사용률 경고',
          message: '디스크 사용률이 90.0%입니다.',
        },
      ],
      checkedAt: '2026-11-24T08:00:00Z',
    })

    renderApp()

    const summary = await screen.findByText('경고 1건')
    expect(summary.closest('details')).not.toHaveAttribute('open')
    fireEvent.click(summary)
    expect(summary.closest('details')).toHaveAttribute('open')
    expect(
      screen.getByText('디스크 사용률 경고'),
    ).toBeInTheDocument()
    expect(screen.getByText('서버')).toBeInTheDocument()
  })

  it('위험 경고가 있으면 즉시 확인이 필요함을 표시한다', async () => {
    mockAuthenticatedDashboard({
      status: 'CRITICAL',
      alerts: [
        {
          source: 'DOCKER',
          status: 'CRITICAL',
          title: 'Docker 컨테이너 비정상',
          message: 'backend 컨테이너가 비정상 상태입니다.',
        },
      ],
      checkedAt: '2026-11-24T08:00:00Z',
    })

    renderApp()

    const summary = await screen.findByText('위험 경고 1건')
    expect(summary.closest('details')).not.toHaveAttribute('open')
    fireEvent.click(summary)
    expect(summary.closest('details')).toHaveAttribute('open')
    expect(
      screen.getByText('Docker 컨테이너 비정상'),
    ).toBeInTheDocument()
    expect(screen.getByText('backend 컨테이너가 비정상 상태입니다.')).toBeInTheDocument()
  })
})

describe('App 서버 모니터링 이력', () => {
  it('최근 24시간 서버 자원 사용률 그래프를 표시한다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/history?hours=24') {
          return jsonResponse(monitoringHistory)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp('/server')

    expect(
      await screen.findByRole('img', {
        name: '최근 24시간 서버 자원 사용률',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('CPU')).toHaveLength(2)
    expect(screen.getByText('메모리')).toBeInTheDocument()
    expect(screen.getByText('디스크')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/monitoring/history?hours=24',
      { credentials: 'include' },
    )
  })

  it('수집된 이력이 없으면 빈 상태를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/history?hours=24') {
          return jsonResponse([])
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/server')

    expect(
      await screen.findByText(
        '아직 수집된 서버 모니터링 이력이 없습니다.',
      ),
    ).toBeInTheDocument()
  })
})

describe('App Docker 모니터링', () => {
  it('인증된 사용자에게 Docker 컨테이너 목록을 표시한다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp('/docker')

    expect(
      await screen.findByText('homehub-backend'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('127.0.0.1:8080->8080/tcp'),
    ).toBeInTheDocument()
    expect(screen.getByText('실행 중')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/monitoring/docker/containers',
      { credentials: 'include' },
    )
  })

  it('Docker 컨테이너 요청 실패를 서버 상태와 구분해 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse({}, 500)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/docker')

    expect(
      await screen.findByText(
        'Docker 컨테이너 정보를 불러오지 못했습니다.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('서버 온라인'),
    ).not.toBeInTheDocument()
  })
})

describe('App 포트 현황', () => {
  it('인증된 사용자에게 사용 중인 포트를 표시한다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp('/ports')

    expect(
      await screen.findByRole('heading', {
        name: '사용 중인 포트',
      }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText('sshd'),
    ).toBeInTheDocument()
    expect(screen.getByText('docker-proxy')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/monitoring/ports',
      { credentials: 'include' },
    )
  })

  it('공개 범위 필터로 포트 목록을 좁힌다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/ports')

    await screen.findByText('sshd')

    fireEvent.click(
      screen.getByRole('button', { name: '로컬 전용' }),
    )

    expect(screen.queryByText('sshd')).not.toBeInTheDocument()
    expect(screen.getByText('docker-proxy')).toBeInTheDocument()
  })

  it('포트 요청 실패를 다른 모니터링 정보와 구분해 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse({}, 500)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/ports')

    expect(
      await screen.findByText(
        '사용 중인 포트 정보를 불러오지 못했습니다.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('서버 온라인'),
    ).not.toBeInTheDocument()
  })
})

describe('App Synology NAS 저장공간', () => {
  it('인증된 사용자에게 NAS 저장공간과 건강 상태를 표시한다', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/synology/storage') {
          return jsonResponse(synologyStorage)
        }

        if (url === '/api/synology/history?hours=24') {
          return jsonResponse([])
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      })

    renderApp('/nas')

    expect(
      await screen.findByText('아직 수집된 NAS 이력이 없습니다.'),
    ).toBeInTheDocument()

    expect(
      await screen.findByRole('heading', {
        name: '저장공간 정상',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Volume 1')).toHaveLength(2)
    expect(screen.getByText('20.5%')).toBeInTheDocument()
    expect(screen.getByText('Storage Pool 1')).toBeInTheDocument()
    expect(screen.getAllByText('정상')).toHaveLength(2)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/synology/storage',
      { credentials: 'include' },
    )
  })

  it('NAS 수집에 실패하면 상태 확인 불가를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/synology/storage') {
          return jsonResponse({
            status: 'UNAVAILABLE',
            stale: false,
            volumes: [],
            storageItems: [],
            collectedAt: null,
          })
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/nas')

    expect(
      await screen.findByRole('heading', {
        name: '상태 확인 불가',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'NAS 저장공간 정보를 수집하지 못했습니다.',
      ),
    ).toBeInTheDocument()
  })

  it('이전 수집 데이터를 표시할 때 stale 상태를 안내한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (input) => {
        const url = String(input)

        if (url === '/api/auth/me') {
          return jsonResponse(currentUser)
        }

        if (url === '/api/synology/storage') {
          return jsonResponse({
            ...synologyStorage,
            status: 'UNAVAILABLE',
            stale: true,
          })
        }

        if (url === '/api/monitoring/docker/containers') {
          return jsonResponse(dockerContainers)
        }

        if (url === '/api/monitoring/ports') {
          return jsonResponse(ports)
        }

        return jsonResponse(serverStatus)
      },
    )

    renderApp('/nas')

    expect(
      await screen.findByText(
        '현재 수집에 실패해 마지막 정상 정보를 표시합니다.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('20.5%')).toBeInTheDocument()
  })
})
