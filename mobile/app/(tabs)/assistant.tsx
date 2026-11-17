import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AssistantConfigError, AssistantScopeError, runLocalAssistant, type AssistantTurn } from '@/ai/agent';
import { MenuButton } from '@/components/MenuButton';
import { useCalendar } from '@/store/calendar';
import { colors } from '@/theme';

type ChatTone = 'normal' | 'refusal' | 'notice';

type ChatItem = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tone: ChatTone;
};

const SUGGESTIONS = ['내일 오후 3시에 팀 회의 추가해줘', '이번 주 일정 보여줘', '업무 카테고리 만들어줘'];

function nextId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function AssistantScreen() {
  const { openPanel, isCalendarReady, calendarGateway } = useCalendar();
  const [draft, setDraft] = useState('');
  const [items, setItems] = useState<ChatItem[]>([]);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const send = async (rawText?: string) => {
    const text = (rawText ?? draft).trim();
    if (text.length === 0 || busy || !isCalendarReady) {
      return;
    }

    const userItem: ChatItem = { id: nextId(), role: 'user', content: text, tone: 'normal' };
    const history: AssistantTurn[] = [...items, userItem]
      .filter((item) => item.tone !== 'notice')
      .map((item) => ({ role: item.role, content: item.content }));

    setItems((current) => [...current, userItem]);
    setDraft('');
    setBusy(true);

    try {
      const reply = await runLocalAssistant({ messages: history, gateway: calendarGateway });
      setItems((current) => [...current, { id: nextId(), role: 'assistant', content: reply, tone: 'normal' }]);
    } catch (error) {
      const refusal = error instanceof AssistantScopeError;
      const content =
        error instanceof AssistantScopeError || error instanceof AssistantConfigError
          ? error.message
          : error instanceof Error && error.message === '할 일을 입력해 주세요.'
            ? error.message
            : '도우미에 연결하지 못했습니다. 네트워크와 API 키를 확인해 주세요.';
      setItems((current) => [
        ...current,
        { id: nextId(), role: 'assistant', content, tone: refusal ? 'refusal' : 'notice' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <View style={styles.header}>
          <MenuButton onPress={openPanel} />
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>ON DEVICE</Text>
            <Text style={styles.title}>일정 도우미</Text>
          </View>
        </View>

        <Text style={styles.hint}>
          이 기기에서 자연어로 일정을 조회하고 추가, 수정, 삭제합니다. 그 외 질문은 받지 않습니다.
        </Text>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {items.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>이렇게 말해 보세요</Text>
              {SUGGESTIONS.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  accessibilityRole="button"
                  disabled={busy || !isCalendarReady}
                  onPress={() => setDraft(suggestion)}
                  style={styles.suggestion}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {items.map((item) => (
            <View
              key={item.id}
              style={[
                styles.bubble,
                item.role === 'user' ? styles.userBubble : styles.assistantBubble,
                item.tone === 'refusal' && styles.refusalBubble,
                item.tone === 'notice' && styles.noticeBubble,
              ]}
            >
              <Text style={[styles.bubbleText, item.role === 'user' && styles.userText]}>{item.content}</Text>
            </View>
          ))}

          {busy ? (
            <View style={styles.pending}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.pendingText}>일정을 확인하고 있습니다</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="도우미에게 할 말"
            editable={!busy && isCalendarReady}
            multiline
            onChangeText={setDraft}
            onSubmitEditing={() => void send()}
            placeholder={isCalendarReady ? '일정에 대해 말해 주세요' : '일정을 불러오는 중'}
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={draft}
          />
          <Pressable
            accessibilityRole="button"
            disabled={busy || !isCalendarReady || draft.trim().length === 0}
            onPress={() => void send()}
            style={[styles.send, (busy || draft.trim().length === 0) && styles.sendDisabled]}
          >
            <Text style={styles.sendLabel}>보내기</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  thread: {
    flexGrow: 1,
    padding: 16,
  },
  empty: {
    gap: 8,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  suggestion: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionText: {
    color: colors.text,
    fontSize: 14,
  },
  bubble: {
    borderRadius: 14,
    marginBottom: 10,
    maxWidth: '88%',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
  },
  refusalBubble: {
    borderColor: colors.border,
    borderWidth: 1,
  },
  noticeBubble: {
    backgroundColor: '#F3E4DC',
  },
  bubbleText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  userText: {
    color: colors.todayText,
  },
  pending: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  pendingText: {
    color: colors.muted,
    fontSize: 13,
  },
  composer: {
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    maxHeight: 120,
    minHeight: 44,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  send: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sendDisabled: {
    opacity: 0.45,
  },
  sendLabel: {
    color: colors.todayText,
    fontSize: 14,
    fontWeight: '700',
  },
});
