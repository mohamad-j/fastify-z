import fp from 'fastify-plugin';
import EventEmitter from 'events';

export default fp(async function (app) {
  // Dispatcher plugin logic goes here
  const subscribers = new Map();
  const emitter = new EventEmitter();

  app.decorate('dispatcher', {
    subscribe(event, handler) {
      if (!subscribers.has(event)) {
        subscribers.set(event, []);
      }
      subscribers.get(event).push(handler);
      emitter.on(event, handler);
    },

    unsubscribe(event, handler) {
      if (subscribers.has(event)) {
        const handlers = subscribers.get(event).filter(h => h !== handler);
        subscribers.set(event, handlers);
        emitter.off(event, handler);
      }
    },

    dispatch(event, data) {
      emitter.emit(event, data);
    }
  });
});