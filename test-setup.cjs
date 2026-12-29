const Module = require('node:module');
const path = require('node:path');

const distRoot = path.resolve(__dirname, '.test-dist');
const originalLoad = Module._load;

const reactNativeMock = {
  Platform: { OS: 'ios' },
  Linking: {
    openURL: async () => undefined,
  },
};

Module._load = function (request, parent, isMain) {
  if (request === 'react-native') {
    return reactNativeMock;
  }
  if (request.startsWith('@/')) {
    const resolved = path.join(distRoot, request.slice(2));
    return originalLoad.call(this, resolved, parent, isMain);
  }
  return originalLoad.call(this, request, parent, isMain);
};

