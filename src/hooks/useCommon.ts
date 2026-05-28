import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';
import { dbService } from '../services/database';
import { localStorageDB } from '../services/localStorage';

export const useDatabaseInit = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        
        if (Capacitor.isNativePlatform()) {
          await dbService.init();
        } else {
          await localStorageDB.init();
        }
        
        setInitialized(true);
      } catch (err) {
        console.error('Database init error:', err);
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  return { loading, error, initialized };
};

export const useConfirm = () => {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<{
    title: string;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  } | null>(null);

  const show = useCallback((newConfig: typeof config) => {
    setConfig(newConfig);
    setVisible(true);
  }, []);

  const hide = useCallback(() => {
    setVisible(false);
    setConfig(null);
  }, []);

  const handleConfirm = useCallback(() => {
    config?.onConfirm?.();
    hide();
  }, [config, hide]);

  const handleCancel = useCallback(() => {
    config?.onCancel?.();
    hide();
  }, [config, hide]);

  return { visible, config, show, hide, handleConfirm, handleCancel };
};

export const useToast = () => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'success' | 'error' | 'info'>('info');

  const show = useCallback((msg: string, msgType: 'success' | 'error' | 'info' = 'info') => {
    setMessage(msg);
    setType(msgType);
    setVisible(true);
    setTimeout(() => setVisible(false), 2000);
  }, []);

  return { visible, message, type, show };
};
