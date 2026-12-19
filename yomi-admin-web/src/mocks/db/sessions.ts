import { seedTime } from './constants'
import type { MockSession } from './types'
import { users } from './users'

export const sessions: MockSession[] = [
  {
    sessionId: 'mock-session-current',
    userId: users[0]!.id,
    username: users[0]!.username,
    nickname: users[0]!.nickname,
    clientType: 'admin',
    loginIp: '127.0.0.1',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
    loginAt: seedTime - 15 * 60_000,
    expireAt: seedTime + 105 * 60_000,
  },
  {
    sessionId: 'mock-session-phone',
    userId: users[0]!.id,
    username: users[0]!.username,
    nickname: users[0]!.nickname,
    clientType: 'admin',
    loginIp: '192.168.1.24',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
    loginAt: seedTime - 40 * 60_000,
    expireAt: seedTime + 80 * 60_000,
  },
  {
    sessionId: 'mock-session-user002',
    userId: users[1]!.id,
    username: users[1]!.username,
    nickname: users[1]!.nickname,
    clientType: 'admin',
    loginIp: '10.0.0.8',
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36',
    loginAt: seedTime - 5 * 60_000,
    expireAt: seedTime + 115 * 60_000,
  },
]
