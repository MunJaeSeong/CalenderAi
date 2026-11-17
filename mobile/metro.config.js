const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const langsmithShim = path.resolve(__dirname, 'shims/langsmith.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // langsmith 본체를 묶으면 개발 서버가 RunTree 초기화 전에 그 클래스를 읽어 앱이 죽습니다.
  if (moduleName === 'langsmith' || moduleName.startsWith('langsmith/')) {
    return { type: 'sourceFile', filePath: langsmithShim };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
