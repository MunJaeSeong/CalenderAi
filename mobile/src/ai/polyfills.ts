import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import { ReadableStream as ReadableStreamPolyfill } from 'web-streams-polyfill';

// LangChain이 스트림 구현을 찾을 수 있게, 런타임에 없을 때만 채운다.
if (typeof globalThis.ReadableStream === 'undefined') {
  globalThis.ReadableStream = ReadableStreamPolyfill as typeof globalThis.ReadableStream;
}
