import fp from 'fastify-plugin';
import { formAssistRoutes, type FormAssistRouteOptions } from './routes.js';

export const formAssistPlugin = fp<FormAssistRouteOptions>(async (app, opts) => {
  await app.register(formAssistRoutes, opts);
});

export type { FormAssistRouteOptions };
