/** 달력 메인 화면에서 전환할 수 있는 보기 단위. */
export type ViewMode = 'week' | 'month' | 'year';

/** 백엔드 `EventResponse`와 필드명을 맞춘다. 나중에 API로 교체할 때 화면 코드를 고치지 않기 위함. */
export type CalendarEvent = {
  id: string;
  user_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
};

/** 백엔드 `event_categories` 테이블과 동일한 모양. */
export type EventCategory = {
  id: string;
  user_id: string;
  name: string;
  color: string;
};
