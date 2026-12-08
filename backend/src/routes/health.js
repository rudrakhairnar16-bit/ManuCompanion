'use strict';

/**
 * Health check route for the Manu backend.
 * Returns server status and configuration info (without secrets).
 */

function createHealthRoute(config) {
  return async (request, reply) => {
    const xaiConfigured = Boolean(config.xai.apiKey && config.xai.apiKey.length > 10);

    return {
      status: 'ok',
      service: 'manu-backend',
      version: '1.0.0',
      environment: process.env.VERCEL === '1' ? 'vercel' : 'local',
      timestamp: new Date().toISOString(),
      xai: {
        configured: xaiConfigured,
        model: config.xai.model,
      },
      server: {
        host: config.server.host,
        port: config.server.port,
      },
    };
  };
}

module.exports = createHealthRoute;