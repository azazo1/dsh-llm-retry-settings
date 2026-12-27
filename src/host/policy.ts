/** 在内核处理失败请求前覆盖其重试策略, 由内核负责计数, 等待和重发. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type { PolicyOverride } from '../shared.ts'
import { diag } from './diag.ts'
import type { LiveConfig } from './live-config.ts'
import type { Observer } from './observation.ts'
import type { SessionModels } from './session-models.ts'

/** 通配匹配的编译缓存. */
const globCache = new Map<string, RegExp>()

/** 通配匹配: 空串与 `*` 都是 "任意", 其余支持 `*` (大小写不敏感). */
export function globMatch(pattern: string, value: string): boolean {
  const normalized = (pattern ?? '').trim().toLowerCase()
  if (normalized === '' || normalized === '*') return true
  const candidate = (value ?? '').toLowerCase()
  if (!normalized.includes('*')) return normalized === candidate
  let compiled = globCache.get(normalized)
  if (compiled === undefined) {
    const escaped = normalized
      .split('*')
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*')
    compiled = new RegExp(`^${escaped}$`)
    if (globCache.size > 64) globCache.clear()
    globCache.set(normalized, compiled)
  }
  return compiled.test(candidate)
}

/** 按用户设置的顺序选择第一条匹配项. */
export function matchOverride(rows: PolicyOverride[], provider: string, model: string): PolicyOverride | undefined {
  return rows.find((row) => {
    if (!row || !globMatch(row.provider, provider)) return false
    const pattern = (row.model ?? '').trim()
    return pattern === '' || pattern === '*' || (model !== '' && globMatch(pattern, model))
  })
}

export function installRetryPolicy(
  ctx: Context,
  live: LiveConfig,
  models: SessionModels,
  observer: Observer,
): void {
  // 内核把最大退避时间计入策略键. 同一步收到不同 Retry-After 时, 还要限制跨键总次数.
  const budgets = new WeakMap<object, { turn: number; step: number; count: number }>()
  ctx.on('agent/request-finish', async (payload, next) => {
    const { reason, retryPolicy: policy, config: { provider, model } } = payload
    models.remember(payload.agent.id, provider, model)
    // 新事件也会在成功, 工具调用和输出截断时发出. 这些请求绝不能按失败重发.
    if (reason.kind !== 'error' && reason.kind !== 'aborted') return next()
    const config = live.current()
    if (!config.enabled || !policy || payload.signal.aborted) return next()
    const { code, providerRetryAfterMs: hint } = reason.failure
    const row = matchOverride(config.overrides, provider, model)
    const value = (key: 'maxRetries' | 'initialDelayMs' | 'maxDelayMs' | 'jitterRatio') =>
      row && row[key] >= 0 ? row[key] : config[key]
    const maxDelayMs = value('maxDelayMs')
    const used = config.honorProviderRetryAfter && hint !== undefined && Number.isFinite(hint) && hint > 0
      ? Math.min(hint, config.maxProviderRetryAfterMs) : undefined
    const backoff = {
      initialDelayMs: Math.min(value('initialDelayMs'), maxDelayMs),
      maxDelayMs: Math.max(maxDelayMs, used ?? 0),
      jitterRatio: value('jitterRatio'),
    }
    // 只调整本次事件的等待提示, 不修改已写入会话历史的失败对象.
    if (used !== undefined && used !== hint) {
      payload.reason = { ...reason, failure: { ...reason.failure, providerRetryAfterMs: used } }
    }
    const previous = budgets.get(payload.agent)
    const count = previous && previous.turn === payload.turn && previous.step === payload.step ? previous.count : 0
    const maxRetries = value('maxRetries')
    payload.retryPolicy = policy.mode === 'normal'
      ? { ...policy, ...backoff, maxRetries: count >= maxRetries ? 0 : maxRetries, retryableCodes: [...new Set([...policy.retryableCodes, ...config.retryableCodes])] }
      : { ...policy, ...backoff }
    diag(`request-finish code=${code} provider=${provider} model=${model} retryAfter=${hint ?? '-'} applied=${used ?? '-'}`)
    const action = await next()
    if (action?.kind === 'retry') {
      if (policy.mode === 'normal') budgets.set(payload.agent, { turn: payload.turn, step: payload.step, count: count + 1 })
      observer.retry({ code, provider, model, turn: payload.turn, delayMs: used ?? backoff.initialDelayMs })
    }
    return action
  }, { prepend: true })
}
