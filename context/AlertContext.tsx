import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import AlertModal, { AlertConfig, AlertButton, AlertType } from '@/components/AlertModal';

interface AlertContextType {
  showAlert: (config: AlertConfig) => void;
  showError: (title: string, message: string) => void;
  showSuccess: (title: string, message: string) => void;
  showInfo: (title: string, message: string) => void;
  showConfirm: (
    title: string,
    message: string,
    onConfirm: () => void,
    options?: {
      confirmText?: string;
      cancelText?: string;
      destructive?: boolean;
    }
  ) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

interface AlertProviderProps {
  children: ReactNode;
}

export function AlertProvider({ children }: AlertProviderProps) {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<AlertConfig | null>(null);

  const showAlert = useCallback((alertConfig: AlertConfig) => {
    setConfig(alertConfig);
    setVisible(true);
  }, []);

  const hideAlert = useCallback(() => {
    setVisible(false);
    // Clear config after animation
    setTimeout(() => setConfig(null), 200);
  }, []);

  const showError = useCallback((title: string, message: string) => {
    showAlert({
      title,
      message,
      type: 'error',
      buttons: [{ text: 'OK', style: 'default' }],
    });
  }, [showAlert]);

  const showSuccess = useCallback((title: string, message: string) => {
    showAlert({
      title,
      message,
      type: 'success',
      buttons: [{ text: 'OK', style: 'default' }],
    });
  }, [showAlert]);

  const showInfo = useCallback((title: string, message: string) => {
    showAlert({
      title,
      message,
      type: 'info',
      buttons: [{ text: 'OK', style: 'default' }],
    });
  }, [showAlert]);

  const showConfirm = useCallback((
    title: string,
    message: string,
    onConfirm: () => void,
    options?: {
      confirmText?: string;
      cancelText?: string;
      destructive?: boolean;
    }
  ) => {
    const { confirmText = 'Confirm', cancelText = 'Cancel', destructive = false } = options || {};
    showAlert({
      title,
      message,
      type: destructive ? 'warning' : 'info',
      buttons: [
        { text: cancelText, style: 'cancel' },
        { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
      ],
    });
  }, [showAlert]);

  const value: AlertContextType = {
    showAlert,
    showError,
    showSuccess,
    showInfo,
    showConfirm,
  };

  return (
    <AlertContext.Provider value={value}>
      {children}
      <AlertModal
        visible={visible}
        config={config}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
}
