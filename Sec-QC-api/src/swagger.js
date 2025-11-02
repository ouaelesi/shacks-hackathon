const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Quebec Blacklist API',
      version: '1.0.0',
      description: 'Lookup & report suspicious phone numbers, emails, and URLs in Quebec.'
    },
    servers: [{ url: '/'}],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-api-key'
        }
      }
    },
    security: [{ ApiKeyAuth: [] }]
  },
  apis: ['./src/routes/*.js']
};

function mountSwagger(app) {
  const specs = swaggerJsdoc(options);
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs, { explorer: true }));
  app.get('/openapi.json', (_, res) => res.json(specs));
}

module.exports = mountSwagger;
