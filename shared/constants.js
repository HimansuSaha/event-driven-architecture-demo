// Event Types
const EventTypes = {
  // Order Events
  ORDER_CREATED: 'ORDER_CREATED',
  ORDER_CONFIRMED: 'ORDER_CONFIRMED',
  ORDER_CANCELLED: 'ORDER_CANCELLED',
  ORDER_SHIPPED: 'ORDER_SHIPPED',
  ORDER_DELIVERED: 'ORDER_DELIVERED',
  
  // Inventory Events
  INVENTORY_RESERVED: 'INVENTORY_RESERVED',
  INVENTORY_RELEASED: 'INVENTORY_RELEASED',
  INVENTORY_UPDATED: 'INVENTORY_UPDATED',
  INVENTORY_LOW: 'INVENTORY_LOW',
  
  // Notification Events
  NOTIFICATION_SENT: 'NOTIFICATION_SENT',
  EMAIL_SENT: 'EMAIL_SENT',
};

// Aggregate Types
const AggregateTypes = {
  ORDER: 'Order',
  INVENTORY: 'Inventory',
  NOTIFICATION: 'Notification',
};

// Order Status
const OrderStatus = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
};

module.exports = {
  EventTypes,
  AggregateTypes,
  OrderStatus,
};
