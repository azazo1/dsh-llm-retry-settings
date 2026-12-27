/**
 * dsh-llm-retry-settings 宿主半区的对外类型面.
 *
 * 手写维护: 构建脚本只产 lib/index.js 与 lib/client.js, 不发声明文件; 这里与
 * src/shared.ts 的 Config / PolicyOverride 保持一致, 改动时同步.
 */
import type { Context } from '@deepseek-ai/cordis'

/** 单条 provider/model 覆盖; 数值字段为 -1 时继承全局值. */
export interface PolicyOverride {
  provider: string
  model: string
  maxRetries: number
  initialDelayMs: number
  maxDelayMs: number
  jitterRatio: number
}

/** 生效配置的形状. */
export interface Config {
  enabled: boolean
  honorProviderRetryAfter: boolean
  maxProviderRetryAfterMs: number
  maxRetries: number
  initialDelayMs: number
  maxDelayMs: number
  jitterRatio: number
  retryableCodes: string[]
  autoContinue: boolean
  maxContinuations: number
  continuationPrompt: string
  configVersion: number
  errorContinue: boolean
  errorMaxContinuations: number
  errorContinuationPrompt: string
  repeatMode: 'off' | 'stop' | 'continue'
  repeatMaxContinuations: number
  continueOnError?: boolean
  repeatDetection?: boolean
  repeatMinRepeats: number
  repeatMinChars: number
  repeatContinuationPrompt: string
  overrides: PolicyOverride[]
  logPath: string
}

/** 卡片渲染用的配置视图: `logPath` 缺席时由卡片自行兜底. */
export type ConfigView = Omit<Config, 'logPath'> & { logPath?: string }

export declare const name = "dsh-llm-retry-settings"
export declare const inject: string[]
export type RetryConfig = Config
export declare const DEFAULTS: Readonly<Omit<Config, 'logPath' | 'continueOnError' | 'repeatDetection'>>
/** schemastery schema; 每个可编辑字段都标了 `.volatile()`. */
export declare const Config: unknown
export declare function apply(ctx: Context, config: Partial<Config> | undefined): void
