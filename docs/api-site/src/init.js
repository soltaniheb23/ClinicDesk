// Swagger UI for docs/openapi.yaml (CD-29). Read only: supportedSubmitMethods is empty, so no
// operation gets a "Try it out" button and the page never sends a request to the API.
window.addEventListener('DOMContentLoaded', () => {
  window.ui = window.SwaggerUIBundle({
    url: 'openapi.yaml',
    dom_id: '#swagger-ui',
    deepLinking: true,
    supportedSubmitMethods: [],
    tryItOutEnabled: false,
    // Off: the default sends the spec to an online validator (an external request).
    validatorUrl: null,
    docExpansion: 'list',
    defaultModelsExpandDepth: 0,
    displayOperationId: false,
    persistAuthorization: false,
  });
});
