import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, ActionSheet, Toast } from 'antd-mobile';
import { BackupService } from '../services/backup';
import { Loading } from '../components/Loading';
import { formatDateTime, formatFileSize } from '../utils';
import { BackupData } from '../types';

export const BackupPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [backups, setBackups] = useState<{ name: string; size: number; modifiedAt: number }[]>([]);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const list = await BackupService.listBackups();
      setBackups(list);
    } catch (error) {
      Toast.show({ content: '加载失败', icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const fileName = await BackupService.exportToFile();
      Toast.show({ content: `导出成功: ${fileName}`, icon: 'success' });
      loadBackups();
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (mode: 'merge' | 'replace') => {
    if (!selectedFile) return;
    setLoading(true);
    try {
      const result = await BackupService.importFromFile(`backups/${selectedFile}`, mode);
      Toast.show({ 
        content: `导入成功：${result.imported} 条数据，跳过 ${result.skipped} 条`, 
        icon: 'success' 
      });
      loadBackups();
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    } finally {
      setLoading(false);
      setShowActionSheet(false);
      setSelectedFile(null);
    }
  };

  const handleDelete = async (fileName: string) => {
    setLoading(true);
    try {
      await BackupService.deleteBackup(fileName);
      Toast.show({ content: '删除成功', icon: 'success' });
      loadBackups();
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (fileName: string) => {
    try {
      const data = await BackupService.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      Toast.show({ content: '文件已下载', icon: 'success' });
    } catch (error) {
      Toast.show({ content: '分享失败', icon: 'fail' });
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as BackupData;
      
      Dialog.confirm({
        title: '选择导入方式',
        content: '请选择数据导入方式：\n\n合并：保留现有数据，新增备份数据\n替换：清除现有数据，仅保留备份数据',
        confirmText: '合并导入',
        cancelText: '替换导入',
        onConfirm: async () => {
          await BackupService.importData(data, 'merge');
          Toast.show({ content: '导入成功', icon: 'success' });
          loadBackups();
        },
        onCancel: async () => {
          await BackupService.importData(data, 'replace');
          Toast.show({ content: '导入成功', icon: 'success' });
          loadBackups();
        },
      });
    } catch (error) {
      Toast.show({ content: '文件格式错误', icon: 'fail' });
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">数据备份与恢复</h1>
        <div className="w-10" />
      </div>

      <div className="px-4 py-6">
        <div className="bg-white rounded-2xl p-6 mb-4">
          <div className="flex items-center mb-4">
            <span className="text-3xl mr-4">💾</span>
            <div>
              <h3 className="text-gray-800 font-bold">本地备份</h3>
              <p className="text-gray-500 text-sm">数据存储在设备本地，不上传云端</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleExport}
              disabled={loading}
              className="flex flex-col items-center justify-center p-6 bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors"
            >
              <span className="text-3xl mb-2">📤</span>
              <span className="text-primary-600 font-medium">导出备份</span>
            </button>
            <label className="flex flex-col items-center justify-center p-6 bg-green-50 rounded-xl hover:bg-green-100 transition-colors cursor-pointer">
              <span className="text-3xl mb-2">📥</span>
              <span className="text-green-600 font-medium">导入文件</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileImport}
              />
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6">
          <h3 className="text-gray-800 font-bold mb-4">备份文件 ({backups.length})</h3>
          
          {loading && backups.length === 0 ? (
            <Loading text="加载中..." />
          ) : backups.length === 0 ? (
            <div className="text-center py-8">
              <span className="text-5xl mb-4 block opacity-50">📁</span>
              <p className="text-gray-400">暂无备份文件</p>
            </div>
          ) : (
            <div className="space-y-3">
              {backups.map((backup) => (
                <div
                  key={backup.name}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                >
                  <div className="flex items-center flex-1 min-w-0">
                    <span className="text-2xl mr-3">📄</span>
                    <div className="min-w-0">
                      <p className="text-gray-800 font-medium truncate">{backup.name}</p>
                      <p className="text-gray-500 text-xs">
                        {formatDateTime(backup.modifiedAt)} · {formatFileSize(backup.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleShare(backup.name)}
                      className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"
                      title="分享"
                    >
                      ⬆️
                    </button>
                    <button
                      onClick={() => {
                        setSelectedFile(backup.name);
                        setShowActionSheet(true);
                      }}
                      className="p-2 text-green-500 hover:bg-green-50 rounded-lg"
                      title="恢复"
                    >
                      🔄
                    </button>
                    <button
                      onClick={() => handleDelete(backup.name)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 bg-yellow-50 rounded-2xl p-4">
          <h4 className="text-yellow-800 font-medium mb-2">⚠️ 注意事项</h4>
          <ul className="text-yellow-700 text-sm space-y-1">
            <li>• 备份文件存储在应用私有目录，卸载应用会丢失</li>
            <li>• 建议定期导出备份文件到其他位置</li>
            <li>• 替换导入会清除所有现有数据，请谨慎操作</li>
          </ul>
        </div>
      </div>

      <ActionSheet
        visible={showActionSheet}
        actions={[
          { text: '合并恢复（保留现有数据）', key: 'merge', onClick: () => handleImport('merge') },
          { text: '替换恢复（清除现有数据）', key: 'replace', onClick: () => handleImport('replace'), danger: true },
        ]}
        cancelText="取消"
        onClose={() => {
          setShowActionSheet(false);
          setSelectedFile(null);
        }}
      />

      {loading && <Loading fullScreen text="处理中..." />}
    </div>
  );
};
