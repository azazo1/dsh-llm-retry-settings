/**
 * token 上限, 重复输出中止与最终可恢复错误结束后的自动恢复.
 *
 * 为什么不能走 `agent/request-error`: max-tokens 根本不是错误——适配器把 stop_reason
 * `length` 映射成 `{ kind: 'max-tokens' }`, agent-loop 只是结束回合, 请求本身是成功
 * 返回的, 所以重试链路永远看不到它.
 *
 * 为什么不在 `agent/turn-stopping` 里 steer: 该钩子 payload 只有 `{agent,turn,signal}`,
 * 拿不到结束原因, 无法区分 "正常说完" 和 "被截断", steer 会变成无限续写.
 *
 * `session/event` 是 post-commit 追加流, 构造期种子 (resume/fork/replay) 不发射, 因此
 * 重新打开一个历史上被截断过的旧会话不会触发续写.
 * @module dsh-llm-retry-settings/host/auto-continue
 */

import { createUserMessage } from '@deepseek-ai/dsh-llm/message'
import type { Context } from '@deepseek-ai/cordis'
// 类型侧导入: 它们把 `agent/status` 与 `session/event` / `session/disposed` 并进
// cordis 的 Events 表, 运行时不需要这两个包.
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { Session, SessionEvent, SessionSeq } from '@deepseek-ai/dsh-session'
import { PRODUCER_ID } from '../shared.ts'
import { recoveryPolicy, type RecoveryKind } from './recovery-policy.ts'
import type { RepetitionGuard } from './repetition/guard.ts'
import { diag } from './diag.ts'
import type { GoalRecovery } from './goal-recovery.ts'
import type { LiveConfig } from './live-config.ts'
import type { Observer } from './observation.ts'
import type { SessionModels } from './session-models.ts'

const CONTINUATION_SOURCE = `plugin:${PRODUCER_ID}` as const
declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    [CONTINUATION_SOURCE]: { readonly kind: typeof CONTINUATION_SOURCE }
  }
}

/** 会话账本上限 (防长跑进程无界增长). */
const STATE_MAX = 200

/** 最终错误结束后值得补一轮的瞬时错误码, 确定性错误不补. */
const TRANSIENT_CONTINUE_CODES = new Set([
  'PI_AI_ERROR',
  'TRANSPORT',
  'TIMEOUT',
  'SERVER',
  'EMPTY_RESPONSE',
  'STREAM_CLOSED',
  'MALFORMED_RESPONSE',
  'INVALID_RESPONSE',
  'PI_AI_NOT_WARMED',
  'UNKNOWN',
])

/** 一个会话的自动续写账本. */
interface ContinueState {
  /** 同一条恢复链分别累计, 切换原因不重置. */
  counts: Record<RecoveryKind, number>
  capped: Set<RecoveryKind>
  /** 重置后让等待中的旧投递失效. */
  generation: number
  /**
   * 已处理过的 turn/end 回合号: `session/event` 与 `agent/status` 两条触发路径共用,
   * 保证同一次截断最多续写一轮. 回合号单调递增, 所以它同时就是 "上一次已投递" 的
   * 标记——不需要额外的 pending 标志 (那玩意在只走兜底路径时会永久卡死).
   */
  lastTurn: number
}

type TurnEnd = SessionEvent<'turn/end'>['data']

/** `agent.inbox` 是否已有待处理消息 (用户自己排队/steer 的输入). */
function inboxBusy({ inbox }: Agent): boolean {
  return inbox.nextTurn.length > 0 || inbox.nextStep.length > 0
}

/**
 * 从会话日志尾部找最近一条 `turn/end`.
 *
 * 只给 `agent/status` 兜底路径用: 该钩子不带原因, 得自己回看日志. 最多回看 400 条
 * 事件——turn/end 之后紧跟的事件寥寥, 再多就说明这个会话不正常, 宁可不续写也不做
 * 全量扫描. 读取走公开的 `seq` / `eventAt()`, 不依赖 Session 内部的 log 数组.
 */
function lastTurnEnd(session: Session): TurnEnd | undefined {
  const floor = Math.max(0, session.seq - 400)
  for (let i = session.seq - 1; i >= floor; i -= 1) {
    const event = session.eventAt(i as SessionSeq)
    if (event?.type === 'turn/end') return event.data
    if (event?.type === 'turn/start' || event?.type === 'user/message') break
  }
  return undefined
}

/** 续写保留生产者身份, 不会被当作人工新消息重置恢复预算. */
function makeContinuationMessage(text: string) {
  return createUserMessage({
    content: [{ type: 'text', text }],
    source: { kind: CONTINUATION_SOURCE },
  })
}

/**
 * 回合内模型有没有输出过可见正文 (text 块非空)——**仅供诊断**.
 *
 * max-tokens 的截断点有两种: 正文被截断 (text 有内容, 历史里有可见的 "中断处") 与
 * 思考被截断 (只有 reasoning 块). 曾据此发两种不同的续写指令, 已废弃: 全量对比 75 个
 * 手动停止样本, 其中 45 个同样没有正文却照样能接上; 真正决定能否接上的是 provider /
 * model 中转是否回显上一段思考. 所以这里只把 text=yes/no 写进 host.log, 供用户自定义
 * 续写提示词时判断措辞.
 */
function visibleTextBeforeTurnEnd(session: Session, turn: number): boolean {
  const end = session.seq
  for (let i = end - 1, floor = Math.max(-1, end - 120); i > floor; i -= 1) {
    const event = session.eventAt(i as SessionSeq)
    if (event === undefined || typeof event.type !== 'string') continue
    if (event.type === 'turn/start' && event.data?.turn === turn) return false
    if (event.type === 'assistant/message') {
      if (event.data.message.content.some(part => part.type === 'text' && part.text.trim() !== '')) return true
    }
  }
  return false
}

/** 输出截断的自动续写状态机. */
export class AutoContinue {
  private readonly states = new Map<string, ContinueState>()

  /**
   * @param ctx - 插件上下文.
   * @param live - 生效配置的读取口.
   * @param models - 会话模型缓存.
   * @param observer - 观测计数.
   */
  constructor(
    private readonly ctx: Context,
    private readonly live: LiveConfig,
    private readonly models: SessionModels,
    private readonly observer: Observer,
    private readonly repetition?: RepetitionGuard,
    private readonly goals?: GoalRecovery,
  ) {}

  /** 挂上三条事件监听. */
  install(): void {
    this.ctx.on('session/event', (session, event) => {
      this.onSessionEvent(session, event)
    })
    // 兜底触发: 回合结束且没有后续工作时 agent 转 idle, 此时 turn/end 已落日志.
    // 若主路径 (session/event) 正常, lastTurn 去重会让这里直接 return.
    this.ctx.on('agent/status', ({ agent, status }) => {
      if (status === 'idle') this.onAgentIdle(agent)
    })
    // 会话离场即清账本, 避免长跑进程里 Map 无界增长.
    this.ctx.on('session/disposed', session => {
      const id = String(session.id)
      this.states.delete(id)
      this.models.forget(id)
    })
    this.ctx.on('agent/disposed', ({ agent }) => {
      this.states.delete(String(agent.session.id))
    }, { global: true })
    this.ctx.effect(() => () => { this.states.clear() }, 'dsh-llm-retry-settings: continuation state')
  }

  /** 会话账本 (按需创建, 超出上限丢最早插入的). */
  private stateOf(id: string): ContinueState {
    let state = this.states.get(id)
    if (state === undefined) {
      state = { counts: { token: 0, repeat: 0, error: 0 }, capped: new Set(), generation: 0, lastTurn: -1 }
      this.states.set(id, state)
      while (this.states.size > STATE_MAX) {
        const oldest = this.states.keys().next().value
        if (typeof oldest !== 'string') break
        this.states.delete(oldest)
      }
    }
    return state
  }

  private resetChain(state: ContinueState): void {
    state.counts = { token: 0, repeat: 0, error: 0 }
    state.capped.clear()
    state.generation += 1
  }

  private onSessionEvent(session: Session, event: SessionEvent): void {
    try {
      switch (event.type) {
        case 'user/message': {
          const state = this.stateOf(String(session.id))
          const source = event.data?.source
          const kind = source?.kind
          // 真人重新发言 = 旧截断链作废, 计数归零.
          if (kind === 'user') {
            diag(`人工发言, 重置恢复链 session=${session.id}`)
            this.resetChain(state)
            return
          }
          // 识别自己的续写消息: v4 形态 `kind='plugin:'+PRODUCER_ID`.
          if (kind === CONTINUATION_SOURCE) diag(`续写消息已入会话 session=${session.id}`)
          return
        }
        // 模型名只在请求元数据里: payload 里只有 provider, overrides 的 model 匹配全靠这里.
        case 'request/context':
        case 'request/header': {
          const meta = event.type === 'request/context' ? event.data : event.data?.header?.config
          const model = meta?.model
          if (typeof model === 'string' && model !== '') {
            this.models.remember(
              String(session.id),
              typeof meta?.provider === 'string' ? meta.provider : '',
              model,
            )
          }
          return
        }
        case 'turn/end': {
          this.handleTurnEnd(session, event.data, 'session/event')
          return
        }
        default:
          return
      }
    } catch (error) {
      diag(`自动续写处理异常（session/event）：${error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error)}`)
      this.ctx.logger.warn('[dsh-llm-retry-settings] 自动续写处理失败', error)
    }
  }

  private onAgentIdle(agent: Agent): void {
    try {
      // 三类恢复独立控制, 不能仅用 token 开关关闭 idle 兜底.
      const config = this.live.current()
      if (!config.autoContinue && !config.errorContinue && config.repeatMode !== 'continue') return
      const session = agent.session
      if (this.ctx.agents.get(session.id) !== agent) return
      const end = lastTurnEnd(session)
      if (end === undefined) return
      this.handleTurnEnd(session, end, 'agent/status')
    } catch (error) {
      diag(`自动续写处理异常（agent/status）：${String(error)}`)
    }
  }

  /**
   * 一次 turn/end 的唯一处理入口, 两条触发路径共用.
   * @param session - 会话.
   * @param via - 触发路径 (诊断用).
   */
  private handleTurnEnd(
    session: Session,
    { turn, reason }: TurnEnd,
    via: string,
  ): void {
    const { kind } = reason
    const config = this.live.current()
    const state = this.stateOf(String(session.id))
    if (state.lastTurn === turn) return
    state.lastTurn = turn
    const repeated = this.repetition?.take(String(session.id), turn, reason) === true
    const truncation = kind === 'max-tokens'
    const transientFailure = kind === 'error' && TRANSIENT_CONTINUE_CODES.has(reason.error.code)
    const recovery: RecoveryKind | undefined = repeated ? 'repeat' : truncation ? 'token' : transientFailure ? 'error' : undefined
    if (recovery === undefined) {
      // 仅正常完成重置, 手动中止及不可恢复错误不提供新的自动恢复预算.
      if (kind === 'completed') this.resetChain(state)
      return
    }
    const policy = recoveryPolicy(config, recovery)
    diag(`turn/end via=${via} session=${session.id} turn=${turn} kind=${kind}`
      + ` recovery=${recovery} enabled=${policy.enabled} count=${state.counts[recovery]}/${policy.limit}`)
    if (!policy.enabled) return
    if (state.counts[recovery] >= policy.limit) {
      if (!state.capped.has(recovery)) {
        state.capped.add(recovery)
        this.observer.hitCap(turn)
        diag(`bail via=${via}: 恢复次数触顶 recovery=${recovery} count=${state.counts[recovery]}/${policy.limit} session=${session.id}`)
        this.ctx.logger.info(`[dsh-llm-retry-settings] ${recovery} 自动恢复已达上限 ${policy.limit}, session=${String(session.id)}`)
      }
      return
    }
    const agent = this.ctx.agents.get(session.id)
    if (!agent || agent.session.id !== session.id) return
    // 用户自己排了消息 (或 steer) 时不再补续写: 那条消息本身就是 "继续".
    if (inboxBusy(agent)) {
      this.observer.skippedByUser(turn)
      diag(`bail via=${via}: inbox 已有待处理消息，跳过自动续写 session=${String(session.id)}`)
      return
    }
    // —— 关键: 必须等 agent 真正空闲后再投递 ——
    //
    // 两道坑:
    //
    // (1) `session/event` 是在 `Session.append()` 内部**同步**派发的, 而 append 有重入
    //     保护, 见已置位即抛 "session append cannot reenter while another append is
    //     being published"; followup 做的第一件事就是 session.append, 所以在监听器里
    //     同步 followup 必然自撞.
    //
    // (2) 挪进微任务之后死在第二道: turn/end 时驱动还在收尾, phase.kind 仍是
    //     "running", 而 wakeDriver 只在 maintenance / wakeAfterAbort 时才 latch
    //     wakeRequested, 否则直接 return——消息确实插进了 next-turn 队列, 唤醒却被
    //     丢弃. 表现就是 "进了排队但永远发不出去".
    //
    // 正解是官方给的 `whenIdle()`: `await this.activityDone` 直到驱动边界 settle.
    // 截断点分型只用于诊断 (text=yes/no), 判定必须发生在投递前, 通过公开的
    // `seq` / `eventAt` 读取当前会话事件.
    const goalTicket = repeated ? this.goals?.ticket(agent, turn) : undefined
    if (!repeated) this.goals?.clear(agent)
    const hasVisibleText = visibleTextBeforeTurnEnd(session, turn)
    const generation = state.generation
    const sessionId = String(session.id)
    void agent.whenIdle().then(() => {
      // 一个 id 可以先后对应不同 Agent 和恢复链, 不能向后来者投递旧任务.
      if (state.lastTurn !== turn || state.generation !== generation || this.states.get(sessionId) !== state
        || this.ctx.agents.get(session.id) !== agent || agent.status !== 'idle') {
        diag(`放弃过期投递 via=${via} session=${sessionId} turn=${turn}`)
        return
      }
      if (inboxBusy(agent)) {
        this.observer.skippedByUser(turn)
        return
      }
      const fresh = recoveryPolicy(this.live.current(), recovery)
      if (!fresh.enabled || state.counts[recovery] >= fresh.limit) return
      const message = makeContinuationMessage(fresh.prompt)
      if (goalTicket) {
        if (!this.goals?.recover(agent, goalTicket, message)) {
          diag(`放弃 goal 恢复 session=${sessionId} turn=${turn}: 目标已变化或轮次耗尽`)
          return
        }
      } else {
        agent.followup(message)
      }
      state.counts[recovery] += 1
      const known = this.models.of(sessionId)
      this.observer.continued({ turn, provider: known?.provider, model: known?.model })
      diag(`续写已投递 via=${via} session=${sessionId} turn=${turn}`
        + ` recovery=${recovery} prompt=${fresh.custom ? 'custom' : 'default'}`
        + ` text=${hasVisibleText ? 'yes' : 'no'} count=${state.counts[recovery]}/${fresh.limit}`)
    }).catch(error => {
      diag(`续写投递失败 via=${via} session=${sessionId} turn=${turn}: ${String(error)}`)
    })
  }
}
