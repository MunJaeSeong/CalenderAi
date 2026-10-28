/** 가로로 넘기는 소개 한 장. 마지막 장만 앱을 여는 선택을 둔다. */
export type IntroSlide = {
  key: string;
  kicker: string;
  title: string;
  body: string;
};

/**
 * 실제 앱에 있는 보기·카테고리·하루 화면을 순서대로 설명한다.
 * 마지막 슬라이드에서만 게스트 또는 이메일 연동으로 들어갈 수 있다.
 */
export const INTRO_SLIDES: IntroSlide[] = [
  {
    key: 'welcome',
    kicker: 'CALENDER AI',
    title: '일정을 한곳에서',
    body: 'CalenderAI는 하루의 약속을 모아 보여주는 캘린더입니다. 슬라이드를 넘기며 앱이 무엇을 하는지 살펴본 뒤 들어갈 수 있습니다.',
  },
  {
    key: 'views',
    kicker: '보기',
    title: '주, 월, 년으로 보기',
    body: '같은 일정을 주간 시간표, 한 달 달력, 일 년 흐름으로 바꿔 볼 수 있습니다. 헤더에서 보기를 바꾸고 이전·다음으로 기간을 이동합니다.',
  },
  {
    key: 'day',
    kicker: '하루',
    title: '색으로 나누는 하루',
    body: '업무, 개인, 공부, 건강처럼 카테고리 색으로 일정을 거르고, 하루 화면에서 고른 날짜의 약속만 확인할 수 있습니다.',
  },
  {
    key: 'start',
    kicker: '시작',
    title: '캘린더를 열 준비',
    body: '게스트로 바로 시작하거나, 이메일로 계정을 연동한 뒤 앱을 열 수 있습니다. 연동한 계정은 이 기기에 저장됩니다.',
  },
];

/** 선택 버튼이 있는 마지막 슬라이드의 인덱스. */
export const LAST_SLIDE_INDEX = INTRO_SLIDES.length - 1;
