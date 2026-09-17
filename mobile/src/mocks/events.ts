import { addDays, startOfDay, startOfWeek } from '@/lib/date';
import type { CalendarEvent, EventCategory } from '@/types';

const USER_ID = '00000000-0000-0000-0000-000000000001';

export const mockCategories: EventCategory[] = [
  { id: 'cat-work', user_id: USER_ID, name: '업무', color: '#3A6EA5' },
  { id: 'cat-personal', user_id: USER_ID, name: '개인', color: '#3E7C59' },
  { id: 'cat-study', user_id: USER_ID, name: '공부', color: '#8A5CB8' },
  { id: 'cat-health', user_id: USER_ID, name: '건강', color: '#B85C38' },
];

type Seed = {
  dayOffset: number;
  hour: number;
  durationHours: number;
  title: string;
  categoryId: string | null;
  location: string | null;
};

/** 이번 주 일요일을 기준으로 삼아, 어느 날 실행하든 화면이 비지 않도록 한다. */
const WEEK_START = startOfWeek(new Date());

const SEEDS: Seed[] = [
  { dayOffset: 1, hour: 9, durationHours: 1, title: '주간 스탠드업', categoryId: 'cat-work', location: '회의실 A' },
  { dayOffset: 1, hour: 12, durationHours: 1, title: '점심 약속', categoryId: 'cat-personal', location: '을지로' },
  { dayOffset: 1, hour: 15, durationHours: 2, title: '디자인 리뷰', categoryId: 'cat-work', location: '회의실 B' },
  { dayOffset: 2, hour: 7, durationHours: 1, title: '아침 러닝', categoryId: 'cat-health', location: '한강공원' },
  { dayOffset: 2, hour: 14, durationHours: 3, title: 'API 설계 작업', categoryId: 'cat-work', location: null },
  { dayOffset: 3, hour: 10, durationHours: 2, title: '스터디 발표 준비', categoryId: 'cat-study', location: '카페' },
  { dayOffset: 3, hour: 19, durationHours: 2, title: '알고리즘 스터디', categoryId: 'cat-study', location: '강남' },
  { dayOffset: 4, hour: 11, durationHours: 1, title: '치과 예약', categoryId: 'cat-health', location: '역삼' },
  { dayOffset: 4, hour: 16, durationHours: 1, title: '1:1 미팅', categoryId: 'cat-work', location: '회의실 C' },
  { dayOffset: 5, hour: 9, durationHours: 8, title: '워크숍', categoryId: 'cat-work', location: '판교' },
  { dayOffset: 6, hour: 13, durationHours: 2, title: '장보기', categoryId: 'cat-personal', location: '마트' },
  { dayOffset: 8, hour: 10, durationHours: 1, title: '스프린트 회고', categoryId: 'cat-work', location: '회의실 A' },
  { dayOffset: 9, hour: 18, durationHours: 2, title: '요가 클래스', categoryId: 'cat-health', location: '스튜디오' },
  { dayOffset: 12, hour: 14, durationHours: 3, title: '포트폴리오 정리', categoryId: 'cat-study', location: null },
  { dayOffset: 15, hour: 11, durationHours: 1, title: '부모님 통화', categoryId: 'cat-personal', location: null },
  { dayOffset: 18, hour: 9, durationHours: 2, title: '분기 계획 회의', categoryId: 'cat-work', location: '대회의실' },
  { dayOffset: 22, hour: 20, durationHours: 2, title: '친구 생일', categoryId: 'cat-personal', location: '홍대' },
  { dayOffset: 26, hour: 15, durationHours: 1, title: '건강검진', categoryId: 'cat-health', location: '병원' },
  { dayOffset: -4, hour: 10, durationHours: 2, title: '지난주 리뷰', categoryId: 'cat-work', location: '회의실 A' },
  { dayOffset: -10, hour: 19, durationHours: 2, title: '독서 모임', categoryId: 'cat-study', location: '북카페' },
  { dayOffset: -24, hour: 13, durationHours: 4, title: '이사 준비', categoryId: 'cat-personal', location: null },
  { dayOffset: 40, hour: 10, durationHours: 6, title: '컨퍼런스 참석', categoryId: 'cat-study', location: '코엑스' },
  { dayOffset: 75, hour: 9, durationHours: 2, title: '반기 평가', categoryId: 'cat-work', location: '회의실 B' },
  { dayOffset: 120, hour: 18, durationHours: 3, title: '연말 모임', categoryId: null, location: '시청' },
  { dayOffset: -60, hour: 11, durationHours: 2, title: '팀 워크숍', categoryId: 'cat-work', location: '양평' },
];

function buildEvent(seed: Seed, index: number): CalendarEvent {
  const day = startOfDay(addDays(WEEK_START, seed.dayOffset));
  const start = new Date(day);
  start.setHours(seed.hour, 0, 0, 0);
  const end = new Date(start);
  end.setHours(start.getHours() + seed.durationHours);

  return {
    id: `mock-event-${index + 1}`,
    user_id: USER_ID,
    category_id: seed.categoryId,
    title: seed.title,
    description: null,
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    location: seed.location,
  };
}

export const mockEvents: CalendarEvent[] = SEEDS.map(buildEvent);

export function categoryColorOf(categoryId: string | null): string {
  return mockCategories.find((category) => category.id === categoryId)?.color ?? '#69716B';
}

export function categoryNameOf(categoryId: string | null): string {
  return mockCategories.find((category) => category.id === categoryId)?.name ?? '미분류';
}
