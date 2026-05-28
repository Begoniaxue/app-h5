import React from 'react';
import { ConfigProvider } from 'antd-mobile';
import zhCN from 'antd-mobile/es/locales/zh-CN';
import { AppRouter } from './router';
import { useDatabaseInit } from './hooks/useCommon';
import { Loading } from './components/Loading';
import './index.css';

const App: React.FC = () => {
  const { loading, error, initialized } = useDatabaseInit();

  if (loading) {
    return <Loading fullScreen text="初始化中..." />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <span className="text-6xl mb-4 block">⚠️</span>
          <h2 className="text-xl font-bold text-gray-800 mb-2">初始化失败</h2>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-primary-500 text-white rounded-lg"
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  return (
    <ConfigProvider locale={zhCN}>
      <div className="max-w-lg mx-auto min-h-screen bg-gray-50 overflow-y-auto">
        <AppRouter />
      </div>
    </ConfigProvider>
  );
};

export default App;
