import React, { useState, useEffect, useRef } from 'react';
import { notificationsAPI } from '../api';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3003';

function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  useEffect(() => {
    loadNotifications();
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const loadNotifications = async () => {
    try {
      const response = await notificationsAPI.getAll(50);
      setNotifications(response.data.notifications || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const connectWebSocket = () => {
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'NOTIFICATION') {
          setNotifications(prev => [data.notification, ...prev]);
        } else if (data.type === 'INITIAL_NOTIFICATIONS') {
          setNotifications(data.notifications);
        } else if (data.type === 'NOTIFICATION_READ') {
          setNotifications(prev =>
            prev.map(n => n.id === data.notificationId ? { ...n, read: true } : n)
          );
        } else if (data.type === 'ALL_NOTIFICATIONS_READ') {
          setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } else if (data.type === 'NOTIFICATIONS_CLEARED') {
          setNotifications([]);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setConnected(false);
      // Attempt to reconnect after 3 seconds
      setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    wsRef.current = ws;
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to clear all notifications?')) {
      try {
        await notificationsAPI.clearAll();
        setNotifications([]);
      } catch (error) {
        console.error('Error clearing notifications:', error);
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading notifications...</div>;
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2>Notifications ({notifications.length})</h2>
            {unreadCount > 0 && (
              <p style={{ color: '#666', marginTop: '0.5rem' }}>
                {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{ 
              padding: '0.5rem 1rem', 
              background: connected ? '#e8f5e9' : '#ffebee',
              color: connected ? '#4caf50' : '#f44336',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}>
              {connected ? '🟢 Live' : '🔴 Disconnected'}
            </span>
            {unreadCount > 0 && (
              <button className="button" onClick={handleMarkAllAsRead}>
                Mark All Read
              </button>
            )}
            <button className="button button-danger" onClick={handleClearAll}>
              Clear All
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="empty-state">
            <p>No notifications yet. They will appear here in real-time!</p>
          </div>
        ) : (
          <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            {notifications.map(notification => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={handleMarkAsRead}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NotificationItem({ notification, onMarkAsRead }) {
  const typeIcons = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    error: '❌',
  };

  const typeColors = {
    info: '#2196f3',
    success: '#4caf50',
    warning: '#ff9800',
    error: '#f44336',
  };

  return (
    <div
      className={`notification notification-${notification.type}`}
      style={{
        opacity: notification.read ? 0.6 : 1,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '1.25rem' }}>
              {typeIcons[notification.type]}
            </span>
            <strong style={{ color: typeColors[notification.type] }}>
              {notification.title}
            </strong>
            {!notification.read && (
              <span style={{
                background: '#667eea',
                color: 'white',
                padding: '0.125rem 0.5rem',
                borderRadius: '12px',
                fontSize: '0.75rem',
                fontWeight: '500'
              }}>
                NEW
              </span>
            )}
          </div>
          <p style={{ marginBottom: '0.5rem', color: '#333' }}>
            {notification.message}
          </p>
          <div style={{ fontSize: '0.875rem', color: '#666' }}>
            {new Date(notification.timestamp).toLocaleString()}
          </div>
          {Object.keys(notification.data).length > 0 && (
            <details style={{ marginTop: '0.5rem' }}>
              <summary style={{ cursor: 'pointer', color: '#667eea', fontSize: '0.875rem' }}>
                View Details
              </summary>
              <pre style={{
                marginTop: '0.5rem',
                fontSize: '0.75rem',
                background: 'white',
                padding: '0.5rem',
                borderRadius: '4px',
                overflow: 'auto'
              }}>
                {JSON.stringify(notification.data, null, 2)}
              </pre>
            </details>
          )}
        </div>
        {!notification.read && (
          <button
            className="button"
            onClick={() => onMarkAsRead(notification.id)}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
          >
            Mark Read
          </button>
        )}
      </div>
    </div>
  );
}

export default NotificationsPage;
