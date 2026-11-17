import './polyfills';

import { AIMessage, type BaseMessage, HumanMessage, SystemMessage, ToolMessage } from '@langchain/core/messages';
import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod';

import type { CalendarGateway, LocalCalendarState } from '@/ai/calendarState';
import { formatInTimeZone } from '@/ai/calendarState';
import {
  buildAssistantPrompt,
  buildScopePrompt,
  OUT_OF_SCOPE_MESSAGE,
  OUT_OF_SCOPE_TOKEN,
} from '@/ai/prompts';
import { buildCalendarTools, toolResultText } from '@/ai/tools';

const MAX_TOOL_ROUNDS = 5;
const MAX_HISTORY = 12;

export type AssistantTurn = {
  role: 'user' | 'assistant';
  content: string;
};

export class AssistantScopeError extends Error {
  readonly code = 'OUT_OF_SCOPE' as const;

  constructor() {
    super(OUT_OF_SCOPE_MESSAGE);
    this.name = 'AssistantScopeError';
  }
}

export class AssistantConfigError extends Error {
  readonly code = 'NOT_CONFIGURED' as const;

  constructor() {
    super('OpenAI API 키가 없습니다. mobile/.env에 EXPO_PUBLIC_OPENAI_API_KEY를 넣은 뒤 앱을 다시 시작하세요.');
    this.name = 'AssistantConfigError';
  }
}

const ScopeSchema = z.object({
  in_scope: z.boolean(),
  reason: z.string(),
});

function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul';
}

function createModel(maxTokens: number): ChatOpenAI {
  const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new AssistantConfigError();
  }

  // 각 기기가 모델을 직접 호출한다. 앱 서버를 거치면 사용자가 늘 때 그 서버가 병목이 된다.
  return new ChatOpenAI({
    model: process.env.EXPO_PUBLIC_OPENAI_MODEL?.trim() || 'gpt-4.1-mini',
    apiKey,
    temperature: 0,
    maxTokens,
    maxRetries: 1,
    timeout: 30_000,
    configuration: {
      dangerouslyAllowBrowser: true,
    },
  });
}

function messageText(content: unknown): string {
  if (typeof content === 'string') {
    return content.trim();
  }
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }
      if (part !== null && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
        return part.text;
      }
      return '';
    })
    .join('')
    .trim();
}

function describeSnapshot(state: LocalCalendarState): string {
  const categories =
    state.categories.map((category) => `- ${category.id} | ${category.name} | ${category.color}`).join('\n') ||
    '(카테고리 없음)';
  const events = [...state.events].sort((left, right) => left.start_time.localeCompare(right.start_time));
  const shown = events.slice(0, 40);
  const eventLines =
    shown
      .map((event) => {
        const category = state.categories.find((item) => item.id === event.category_id)?.name ?? '미분류';
        return `- ${event.id} | ${event.title} | ${event.start_time} | ${event.end_time} | ${event.location ?? ''} | ${category}`;
      })
      .join('\n') || '(일정 없음)';
  const rest = events.length > shown.length ? `\n외 ${events.length - shown.length}건은 list_events로 조회한다.` : '';
  return `카테고리:\n${categories}\n일정 ${events.length}건:\n${eventLines}${rest}`;
}

function toChatMessages(turns: AssistantTurn[]) {
  return turns.map((turn) => (turn.role === 'user' ? new HumanMessage(turn.content) : new AIMessage(turn.content)));
}

type ModelToolCall = {
  name: string;
  args: Record<string, unknown>;
  id?: string;
};

type InvocableTool = {
  invoke: (input: Record<string, unknown>) => Promise<unknown>;
};

function readToolCalls(message: AIMessage): ModelToolCall[] {
  return (message.tool_calls ?? []).flatMap((call) => {
    if (typeof call.name !== 'string') {
      return [];
    }
    const args =
      call.args !== null && typeof call.args === 'object' ? (call.args as Record<string, unknown>) : {};
    return [{ name: call.name, args, id: call.id }];
  });
}

/**
 * 기기 안에서 자연어를 기능 범위로 거르고, 범위 안이면 일정 CRUD 도구를 실행한다.
 * 모델 호출은 이 함수를 실행한 기기에서 OpenAI로 직접 나간다.
 */
export async function runLocalAssistant(input: {
  messages: AssistantTurn[];
  gateway: CalendarGateway;
}): Promise<string> {
  const recent = input.messages.slice(-MAX_HISTORY);
  const latest = recent[recent.length - 1];
  if (!latest || latest.role !== 'user' || latest.content.trim().length === 0) {
    throw new Error('할 일을 입력해 주세요.');
  }

  const model = createModel(800);
  const history = toChatMessages(recent);
  const decision = await model.withStructuredOutput(ScopeSchema, { name: 'scope_decision' }).invoke([
    new SystemMessage(buildScopePrompt()),
    ...history,
  ]);

  if (!decision.in_scope) {
    throw new AssistantScopeError();
  }

  const timeZone = deviceTimeZone();
  const now = new Date();
  const tools = buildCalendarTools(input.gateway, timeZone);
  const toolsByName = new Map<string, InvocableTool>();
  for (const item of tools) {
    toolsByName.set(item.name, item as unknown as InvocableTool);
  }
  const agent = createModel(900).bindTools(tools);
  const conversation: BaseMessage[] = [
    new SystemMessage(
      buildAssistantPrompt({
        nowIso: now.toISOString(),
        nowLabel: formatInTimeZone(now.toISOString(), timeZone),
        timeZone,
        snapshot: describeSnapshot(input.gateway.read()),
      }),
    ),
    ...history,
  ];

  let usedTools = false;
  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    const reply = await agent.invoke(conversation);
    conversation.push(reply);
    const calls = readToolCalls(reply);
    if (calls.length === 0) {
      const text = messageText(reply.content);
      if (!usedTools && text.includes(OUT_OF_SCOPE_TOKEN)) {
        throw new AssistantScopeError();
      }
      return text.split(OUT_OF_SCOPE_TOKEN).join('').trim() || '처리했습니다.';
    }

    usedTools = true;
    for (const [index, call] of calls.entries()) {
      const selected = toolsByName.get(call.name);
      const toolCallId = call.id ?? `call_${round}_${index}`;
      let content: string;
      if (!selected) {
        content = JSON.stringify({ ok: false, error: `알 수 없는 도구입니다: ${call.name}` });
      } else {
        try {
          content = toolResultText(await selected.invoke(call.args));
        } catch (error) {
          const message = error instanceof Error ? error.message : '도구 실행에 실패했습니다.';
          content = JSON.stringify({ ok: false, error: message });
        }
      }
      conversation.push(new ToolMessage({ content, tool_call_id: toolCallId }));
    }
  }

  return '요청을 끝까지 처리하지 못했습니다. 일정 이름과 시간을 더 구체적으로 말해 주세요.';
}
