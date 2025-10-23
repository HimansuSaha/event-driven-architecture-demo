const Redis = require('ioredis');

class EventBus {
  constructor(redisUrl = 'redis://localhost:6379') {
    this.publisher = new Redis(redisUrl);
    this.subscriber = new Redis(redisUrl);
    this.handlers = new Map();
    this.isConnected = false;
    
    this.subscriber.on('message', (channel, message) => {
      this.handleMessage(channel, message);
    });

    this.subscriber.on('connect', () => {
      this.isConnected = true;
      console.log('EventBus subscriber connected to Redis');
    });

    this.publisher.on('connect', () => {
      console.log('EventBus publisher connected to Redis');
    });
  }

  async publish(eventType, data) {
    const event = {
      id: this.generateId(),
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
      version: 1
    };

    const message = JSON.stringify(event);
    await this.publisher.publish(eventType, message);
    console.log(`Published event: ${eventType}`, event.id);
    
    return event;
  }

  async subscribe(eventType, handler) {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
      await this.subscriber.subscribe(eventType);
      console.log(`Subscribed to event: ${eventType}`);
    }
    
    this.handlers.get(eventType).push(handler);
  }

  async unsubscribe(eventType, handler) {
    if (this.handlers.has(eventType)) {
      const handlers = this.handlers.get(eventType);
      const index = handlers.indexOf(handler);
      
      if (index > -1) {
        handlers.splice(index, 1);
      }
      
      if (handlers.length === 0) {
        this.handlers.delete(eventType);
        await this.subscriber.unsubscribe(eventType);
        console.log(`Unsubscribed from event: ${eventType}`);
      }
    }
  }

  handleMessage(channel, message) {
    try {
      const event = JSON.parse(message);
      const handlers = this.handlers.get(channel) || [];
      
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`Error in event handler for ${channel}:`, error);
        }
      });
    } catch (error) {
      console.error('Error parsing event message:', error);
    }
  }

  generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async close() {
    await this.publisher.quit();
    await this.subscriber.quit();
  }
}

module.exports = EventBus;
