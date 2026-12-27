/**
 * dsh-llm-retry-settings — 宿主半区入口.
 *
 * 本插件做四件事:
 *  1. 把配置挂进内核的设置表单 (`settings.configure`), 命名空间 = profile 条目 id.
 *  2. 在 `agent/request-finish` 的失败分支用 prepend 改写 retryPolicy,
 *     额外 retryableCodes 与 provider 内置列表取并集. `enabled=false` 时完全旁路.
 *  3. 根据独立策略恢复 token 上限, 重复中止和最终可恢复错误.
 *  4. 两条只读观测路由, 经 `/api` 通道暴露内存计数与 host.log 尾部.
 *
 * 配置页在浏览器半区 (src/client), 注册到插件管理页本 bundle 的详情页上.
 * @module dsh-llm-retry-settings
 */

import type { Context } from '@deepseek-ai/cordis'
import { DEFAULTS, type Config as RetryConfig } from './shared.ts'
import { AutoContinue } from './host/auto-continue.ts'
import { Config as ConfigSchema, LOG_DIR } from './host/config.ts'
import { DIAG_TAG, diag, summaryOf } from './host/diag.ts'
import { GoalRecovery } from './host/goal-recovery.ts'
import { LiveConfig } from './host/live-config.ts'
import { installObservationRoutes, Observer } from './host/observation.ts'
import { installRetryPolicy } from './host/policy.ts'
import { RepetitionGuard } from './host/repetition/guard.ts'
import { SessionModels } from './host/session-models.ts'
import { installSettings } from './host/settings.ts'

export const name = 'dsh-llm-retry-settings'

/** 硬依赖: 设置表单, agent 注册表与 session 事件流. */
export const inject = ['settings', 'agents', 'sessions']

export { ConfigSchema as Config, DEFAULTS }
// 配置形状的类型只能换个名字导出: 同一个模块里 `Config` 这个名字已经被 schema 值占了
// (内核按运行时模块的 `.Config` 取 schema).
export type { RetryConfig }
export type { ConfigView, PolicyOverride } from './shared.ts'

/**
 * 装配插件.
 * @param ctx - 插件上下文.
 * @param config - Loader 解析出的 Config (volatile 字段写入会原地改这个对象).
 */
export function apply(ctx: Context, config: Partial<RetryConfig> | undefined): void {
  const live = new LiveConfig(config)
  const models = new SessionModels()
  const observer = new Observer(LOG_DIR)
  diag(`activate ${DIAG_TAG} pid=${process.pid} inject=[${inject.join(',')}] ${summaryOf(live.value)}`)

  installSettings(ctx, live, config)
  installRetryPolicy(ctx, live, models, observer)
  const goals = new GoalRecovery(ctx)
  goals.install()
  const repetition = new RepetitionGuard(ctx, live, models, observer, goals)
  repetition.install()
  new AutoContinue(ctx, live, models, observer, repetition, goals).install()
  installObservationRoutes(ctx, observer, {
    config: () => live.current(),
    models: () => models.snapshot(),
  })
}
