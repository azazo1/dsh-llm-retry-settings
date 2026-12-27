import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installRetryPolicy } from '../src/host/policy.ts'
import { LiveConfig } from '../src/host/live-config.ts'
import { SessionModels } from '../src/host/session-models.ts'
import { Observer } from '../src/host/observation.ts'

test('仅对失败请求应用当前模型的覆盖和 Retry-After, 只统计实际重试', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-retry-'))
  try {
    const observer = new Observer(directory)
    const live = new LiveConfig({ enabled: true, overrides: [{ provider: '*', model: 'current',
      maxRetries: 3, initialDelayMs: 500, maxDelayMs: 200, jitterRatio: 0 }] })
    const listeners = new Map()
    installRetryPolicy({ on: (key, fn) => listeners.set(key, fn) }, live, new SessionModels(), observer)
    const finish = listeners.get('agent/request-finish')
    const original = Object.freeze({ mode: 'normal', maxRetries: 1, retryableCodes: ['CUSTOM'] })
    const event = { config: { provider: 'test', model: 'current' }, agent: { id: 's' },
      turn: 1, signal: new AbortController().signal, retryPolicy: original }
    for (const kind of ['stop', 'max-tokens', 'tool-calls']) {
      const payload = { ...event, reason: { kind } }
      assert.equal(await finish(payload, async () => undefined), undefined)
      assert.equal(payload.retryPolicy, original)
    }
    const failure = Object.freeze({ code: 'RATE_LIMIT', providerRetryAfterMs: 70000 })
    const failed = { ...event, reason: { kind: 'error', failure } }
    const action = { kind: 'retry' }
    assert.equal(await finish(failed, async () => action), action)
    assert.equal(failed.reason.failure.providerRetryAfterMs, 60000)
    assert.equal(failed.retryPolicy.maxDelayMs, 60000)
    assert.equal(failed.retryPolicy.initialDelayMs, 200)
    assert.equal(failed.retryPolicy.maxRetries, 3)
    assert.ok(failed.retryPolicy.retryableCodes.includes('CUSTOM'))
    await finish(failed, async () => undefined)
    assert.equal(new Observer(directory).lifetime()?.retries, 1)
    const attempt = async (step: number, hint: number) => {
      const payload = { ...event, step, reason: { kind: 'error', failure: { code: 'RATE_LIMIT', providerRetryAfterMs: hint } } }
      return finish(payload, async () => payload.retryPolicy.maxRetries > 0 ? action : undefined)
    }
    for (const hint of [4000, 8000, 12000]) assert.equal(await attempt(2, hint), action)
    assert.equal(await attempt(2, 16000), undefined)
    assert.equal(await attempt(3, 16000), action)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
