import React, { useState, useEffect } from 'react';
import { ordersAPI, inventoryAPI } from '../api';

function DashboardPage() {
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    totalProducts: 0,
    lowStockProducts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [ordersRes, inventoryRes] = await Promise.all([
        ordersAPI.getAll(),
        inventoryAPI.getAll(),
      ]);

      const orders = ordersRes.data.orders || [];
      const inventory = inventoryRes.data.items || [];

      setStats({
        totalOrders: orders.length,
        pendingOrders: orders.filter(o => o.status === 'PENDING').length,
        confirmedOrders: orders.filter(o => o.status === 'CONFIRMED').length,
        totalProducts: inventory.length,
        lowStockProducts: inventory.filter(i => i.available <= i.lowStockThreshold).length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="card">
        <h2>Dashboard Overview</h2>
        <div className="grid">
          <StatCard
            title="Total Orders"
            value={stats.totalOrders}
            icon="📦"
            color="#667eea"
          />
          <StatCard
            title="Pending Orders"
            value={stats.pendingOrders}
            icon="⏳"
            color="#f39c12"
          />
          <StatCard
            title="Confirmed Orders"
            value={stats.confirmedOrders}
            icon="✅"
            color="#4caf50"
          />
          <StatCard
            title="Total Products"
            value={stats.totalProducts}
            icon="📊"
            color="#2196f3"
          />
          <StatCard
            title="Low Stock Products"
            value={stats.lowStockProducts}
            icon="⚠️"
            color="#f44336"
          />
        </div>
      </div>

      <div className="card">
        <h2>Event-Driven Architecture Features</h2>
        <div className="grid">
          <FeatureCard
            title="Event Sourcing"
            description="All state changes are stored as events, enabling full audit trails and time-travel debugging"
            icon="📝"
          />
          <FeatureCard
            title="CQRS Pattern"
            description="Separate read and write models for optimized performance and scalability"
            icon="⚡"
          />
          <FeatureCard
            title="Pub/Sub Messaging"
            description="Loosely coupled microservices communicating through Redis event bus"
            icon="📡"
          />
          <FeatureCard
            title="Real-time Updates"
            description="WebSocket connections for instant notifications and live data updates"
            icon="🔔"
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="card" style={{ borderTop: `4px solid ${color}` }}>
      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{icon}</div>
      <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color }}>{value}</div>
      <div style={{ color: '#666', marginTop: '0.5rem' }}>{title}</div>
    </div>
  );
}

function FeatureCard({ title, description, icon }) {
  return (
    <div className="card">
      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{icon}</div>
      <h3 style={{ marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ color: '#666', lineHeight: '1.5' }}>{description}</p>
    </div>
  );
}

export default DashboardPage;
