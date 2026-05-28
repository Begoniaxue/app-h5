import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, Toast, List } from 'antd-mobile';
import { useConfirm } from '../hooks/useCommon';
import { Preferences } from '@capacitor/preferences';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { visible, config, show, hide, handleConfirm, handleCancel } = useConfirm();
  const [showAbout, setShowAbout] = useState(false);

  const menuItems = [
    { icon: '🎯', title: '预算设置', path: '/budget', desc: '设置月度预算，控制支出' },
    { icon: '📁', title: '分类管理', path: '/categories', desc: '管理收支分类和子分类' },
    { icon: '📅', title: '日历视图', path: '/calendar', desc: '按日历查看账单记录' },
    { icon: '📑', title: '模板管理', path: '/templates', desc: '管理快捷记账模板' },
    { icon: '💾', title: '数据备份与恢复', path: '/backup', desc: '导出、导入、管理备份文件' },
    { icon: '📊', title: '数据统计', path: '/stats', desc: '查看收支统计分析' },
  ];

  const secondaryItems = [
    {
      icon: '🔄',
      title: '清除所有数据',
      desc: '删除所有账单记录，此操作不可恢复',
      danger: true,
      action: () => {
        show({
          title: '确认清除数据',
          message: '此操作将删除所有账单记录，且无法恢复。确定要继续吗？',
          onConfirm: async () => {
            try {
              await Preferences.clear();
              localStorage.clear();
              Toast.show({ content: '数据已清除', icon: 'success' });
            } catch (error) {
              Toast.show({ content: '清除失败', icon: 'fail' });
            }
          },
        });
      },
    },
    {
      icon: 'ℹ️',
      title: '关于',
      desc: '版本信息、使用说明',
      action: () => setShowAbout(true),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-gradient-to-br from-primary-500 to-primary-700 text-white px-6 pt-12 pb-8 rounded-b-3xl">
        <h1 className="text-2xl font-bold mb-2">我的</h1>
        <p className="text-primary-100">轻松记账 · 本地存储 · 隐私安全</p>
      </div>

      <div className="px-4 -mt-4">
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm mb-4">
          <List>
            {menuItems.map((item) => (
              <List.Item
                key={item.path}
                onClick={() => navigate(item.path)}
                prefix={<span className="text-2xl">{item.icon}</span>}
                description={item.desc}
                extra={<span className="text-gray-300">›</span>}
              >
                <span className="text-gray-800 font-medium">{item.title}</span>
              </List.Item>
            ))}
          </List>
        </div>

        <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
          <List>
            {secondaryItems.map((item) => (
              <List.Item
                key={item.title}
                onClick={item.action}
                prefix={<span className="text-2xl">{item.icon}</span>}
                description={item.desc}
              >
                <span className={`font-medium ${item.danger ? 'text-red-500' : 'text-gray-800'}`}>
                  {item.title}
                </span>
              </List.Item>
            ))}
          </List>
        </div>

        <div className="text-center mt-8 text-gray-400 text-sm">
          <p>版本 1.0.0</p>
          <p className="mt-1">© 2024 轻松记账</p>
        </div>
      </div>

      <Dialog
        visible={visible}
        title={config?.title || ''}
        content={config?.message || ''}
        closeOnAction
        onClose={hide}
        actions={[
          { key: 'cancel', text: '取消', onClick: handleCancel },
          { key: 'confirm', text: '确定', danger: true, onClick: handleConfirm },
        ]}
      />

      <Dialog
        visible={showAbout}
        title="关于轻松记账"
        content="轻松记账是一款轻量化的本地记账App，所有数据存储在您的设备本地，不上传云端，保护您的隐私安全。

核心功能：
• 快捷记收支
• 多维度统计分析
• 月度预算管理
• 本地数据备份

数据安全承诺：
所有数据仅存储在您的设备上，我们不会收集或上传任何个人数据。"
        closeOnAction
        onClose={() => setShowAbout(false)}
        actions={[{ key: 'confirm', text: '知道了', onClick: () => setShowAbout(false) }]}
      />
    </div>
  );
};
