const mongoose = require('mongoose');

class EventStore {
  constructor(mongoUri) {
    this.mongoUri = mongoUri;
    this.Event = null;
  }

  async connect() {
    try {
      await mongoose.connect(this.mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      
      // Define Event Schema
      const eventSchema = new mongoose.Schema({
        aggregateId: { type: String, required: true, index: true },
        aggregateType: { type: String, required: true, index: true },
        eventType: { type: String, required: true, index: true },
        eventData: { type: mongoose.Schema.Types.Mixed, required: true },
        metadata: {
          userId: String,
          correlationId: String,
          causationId: String,
        },
        version: { type: Number, required: true },
        timestamp: { type: Date, default: Date.now, index: true },
      }, { timestamps: true });

      // Compound index for aggregate queries
      eventSchema.index({ aggregateId: 1, version: 1 });

      this.Event = mongoose.model('Event', eventSchema);
      console.log('EventStore connected to MongoDB');
    } catch (error) {
      console.error('EventStore connection error:', error);
      throw error;
    }
  }

  async saveEvent(aggregateId, aggregateType, eventType, eventData, metadata = {}) {
    try {
      // Get the current version for this aggregate
      const lastEvent = await this.Event
        .findOne({ aggregateId })
        .sort({ version: -1 })
        .limit(1);

      const version = lastEvent ? lastEvent.version + 1 : 1;

      const event = new this.Event({
        aggregateId,
        aggregateType,
        eventType,
        eventData,
        metadata,
        version,
      });

      await event.save();
      console.log(`Event saved: ${eventType} for ${aggregateType}:${aggregateId} (v${version})`);
      
      return event.toObject();
    } catch (error) {
      console.error('Error saving event:', error);
      throw error;
    }
  }

  async getEvents(aggregateId, fromVersion = 1) {
    try {
      const events = await this.Event
        .find({
          aggregateId,
          version: { $gte: fromVersion },
        })
        .sort({ version: 1 });

      return events.map(e => e.toObject());
    } catch (error) {
      console.error('Error retrieving events:', error);
      throw error;
    }
  }

  async getAllEvents(aggregateType, limit = 100, skip = 0) {
    try {
      const events = await this.Event
        .find({ aggregateType })
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip);

      return events.map(e => e.toObject());
    } catch (error) {
      console.error('Error retrieving all events:', error);
      throw error;
    }
  }

  async getEventsByType(eventType, limit = 100) {
    try {
      const events = await this.Event
        .find({ eventType })
        .sort({ timestamp: -1 })
        .limit(limit);

      return events.map(e => e.toObject());
    } catch (error) {
      console.error('Error retrieving events by type:', error);
      throw error;
    }
  }

  async rebuildAggregate(aggregateId) {
    const events = await this.getEvents(aggregateId);
    return events;
  }

  async getEventCount(aggregateType) {
    return await this.Event.countDocuments({ aggregateType });
  }
}

module.exports = EventStore;
