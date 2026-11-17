/**
 * Metro의 Fast Refresh가 langsmith의 순환 import에서 깨진다.
 * 일정 도우미는 LangSmith 추적을 쓰지 않으므로, 호출부가 기대하는 껍데기만 둔다.
 */

export class RunTree {
  constructor(config = {}) {
    Object.assign(this, config);
    this.events = this.events ?? [];
    this.child_runs = this.child_runs ?? [];
  }

  end() {}

  createChild(config) {
    return new RunTree(config);
  }

  postRun() {
    return Promise.resolve();
  }

  patchRun() {
    return Promise.resolve();
  }
}

export class Client {
  constructor() {}

  createRun() {
    return Promise.resolve();
  }

  updateRun() {
    return Promise.resolve();
  }
}

export function isRunTree(value) {
  return value instanceof RunTree;
}

export function getCurrentRunTree() {
  return undefined;
}

export function isTraceableFunction() {
  return false;
}

export function convertToDottedOrderFormat(startTime, runId) {
  const millis = typeof startTime === 'number' ? startTime : Date.now();
  const stamp = new Date(millis).toISOString().replace(/[-:.]/g, '');
  return {
    dottedOrder: `${stamp}${runId ?? ''}`,
    microsecondPrecisionDatestring: new Date(millis).toISOString(),
  };
}
