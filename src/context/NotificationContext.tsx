import React, { createContext, useContext, useState, useEffect } from 'react';
import { NotificationItem } from '../types.ts';
import { useAuth } from './AuthContext.tsx';
import { safeFetchJson } from '../lib/safeFetch.ts';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: number) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  addLocalAlert: (title: string, body: string, type?: NotificationItem['type']) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const { user, token } = useAuth();

  const refreshNotifications = async () => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (user) {
        headers['x-demo-uid'] = user.uid;
        headers['x-demo-role'] = user.role;
      }
      const data = await safeFetchJson<{ notifications?: NotificationItem[] }>('/api/notifications', { headers });
      if (data && data.notifications) {
        setNotifications(data.notifications);
      }
    } catch (e) {
      console.warn('Notifications fetch error:', e);
    }
  };

  useEffect(() => {
    refreshNotifications();
    const interval = setInterval(refreshNotifications, 15000);
    return () => clearInterval(interval);
  }, [user, token]);

  const markAsRead = async (id: number) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const addLocalAlert = (title: string, body: string, type: NotificationItem['type'] = 'order') => {
    const newNotif: NotificationItem = {
      id: Date.now(),
      userId: 1,
      title,
      body,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        refreshNotifications,
        addLocalAlert,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};
