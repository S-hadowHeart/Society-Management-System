const env = require('../config/env');

const bearerAuth = [{ bearerAuth: [] }];

function pathItem(summary, tag, extra = {}) {
  return { summary, tags: [tag], security: bearerAuth, ...extra };
}

const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
];

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };

const jsonBody = (schemaRef) => ({
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${schemaRef}` } } },
});

const spec = {
  openapi: '3.0.0',
  info: {
    title: 'Society Management System API',
    version: '1.0.0',
    description:
      'REST API for managing a residential society: residents, committee members, complaints, service requests, maintenance billing, payments, announcements, dashboards, reports, and audit logs. All endpoints except /auth/login, /auth/refresh-token, /auth/forgot-password and /auth/reset-password require a Bearer access token.',
  },
  servers: [{ url: `${env.appUrl}/api/v1` }],
  tags: [
    { name: 'Auth' },
    { name: 'Residents' },
    { name: 'Committee' },
    { name: 'Announcements' },
    { name: 'Complaints' },
    { name: 'Service Requests' },
    { name: 'Bills' },
    { name: 'Payments' },
    { name: 'Dashboard' },
    { name: 'Reports' },
    { name: 'Audit Logs' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
      },
      CreateResident: {
        type: 'object',
        required: ['email', 'password', 'name', 'phone', 'flatNumber', 'building'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string', minLength: 8 },
          name: { type: 'string' },
          phone: { type: 'string', example: '9876543210' },
          flatNumber: { type: 'string' },
          building: { type: 'string' },
          familyMembers: { type: 'integer', default: 1 },
          occupation: { type: 'string' },
          photo: { type: 'string' },
        },
      },
      CreateCommitteeMember: {
        type: 'object',
        required: ['email', 'password', 'name', 'phone'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string', minLength: 8 },
          name: { type: 'string' },
          phone: { type: 'string' },
          designation: { type: 'string' },
          canPublishAnnouncement: { type: 'boolean', default: false },
        },
      },
      CreateAnnouncement: {
        type: 'object',
        required: ['title', 'description'],
        properties: { title: { type: 'string' }, description: { type: 'string' } },
      },
      CreateComplaint: {
        type: 'object',
        required: ['title', 'description', 'category'],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string' },
          priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
          images: { type: 'array', items: { type: 'string', format: 'binary' } },
        },
      },
      CreateServiceRequest: {
        type: 'object',
        required: ['type'],
        properties: { type: { type: 'string' }, description: { type: 'string' } },
      },
      CreateBill: {
        type: 'object',
        required: ['residentId', 'month', 'amount', 'dueDate'],
        properties: {
          residentId: { type: 'integer' },
          month: { type: 'string', example: '2026-07' },
          amount: { type: 'number' },
          dueDate: { type: 'string', format: 'date' },
          penalty: { type: 'number', default: 0 },
        },
      },
      CreatePayment: {
        type: 'object',
        required: ['billId', 'amount', 'paymentMode'],
        properties: {
          billId: { type: 'integer' },
          amount: { type: 'number' },
          paymentMode: { type: 'string', enum: ['CASH', 'UPI', 'CARD', 'NET_BANKING', 'CHEQUE'] },
          transactionId: { type: 'string' },
          paymentDate: { type: 'string', format: 'date-time' },
          status: { type: 'string', enum: ['SUCCESS', 'PENDING', 'FAILED'] },
        },
      },
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          statusCode: { type: 'integer' },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
    },
  },
  paths: {
    '/auth/login': {
      post: {
        ...pathItem('Login with email/password', 'Auth'),
        security: [],
        requestBody: jsonBody('LoginRequest'),
        responses: { 200: { description: 'Access token + user' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/logout': { post: pathItem('Logout (clears refresh token)', 'Auth') },
    '/auth/refresh-token': {
      post: { ...pathItem('Get a new access token', 'Auth'), security: [] },
    },
    '/auth/forgot-password': {
      post: { ...pathItem('Request a password reset email', 'Auth'), security: [] },
    },
    '/auth/reset-password': {
      post: { ...pathItem('Reset password using emailed token', 'Auth'), security: [] },
    },
    '/auth/change-password': { post: pathItem('Change password (logged in)', 'Auth') },
    '/auth/me': { get: pathItem('Get current authenticated user', 'Auth') },

    '/residents': {
      post: {
        ...pathItem('Create a resident (Admin)', 'Residents'),
        requestBody: jsonBody('CreateResident'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List residents (Admin, Committee)', 'Residents'), parameters: paginationParams },
    },
    '/residents/{id}': {
      get: { ...pathItem('Get a resident by id', 'Residents'), parameters: [idParam] },
      put: { ...pathItem('Update a resident', 'Residents'), parameters: [idParam] },
      delete: { ...pathItem('Delete a resident (Admin)', 'Residents'), parameters: [idParam] },
    },

    '/committee': {
      post: {
        ...pathItem('Create a committee member (Admin)', 'Committee'),
        requestBody: jsonBody('CreateCommitteeMember'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List committee members (Admin)', 'Committee'), parameters: paginationParams },
    },
    '/committee/{id}': {
      get: { ...pathItem('Get committee member by id', 'Committee'), parameters: [idParam] },
      put: { ...pathItem('Update committee member (Admin)', 'Committee'), parameters: [idParam] },
      delete: { ...pathItem('Remove committee member (Admin)', 'Committee'), parameters: [idParam] },
    },

    '/announcements': {
      post: {
        ...pathItem('Publish an announcement (Admin, permitted Committee)', 'Announcements'),
        requestBody: jsonBody('CreateAnnouncement'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List announcements', 'Announcements'), parameters: paginationParams },
    },
    '/announcements/{id}': {
      get: { ...pathItem('Get announcement by id', 'Announcements'), parameters: [idParam] },
      put: { ...pathItem('Update announcement', 'Announcements'), parameters: [idParam] },
      delete: { ...pathItem('Delete announcement', 'Announcements'), parameters: [idParam] },
    },

    '/complaints': {
      post: {
        ...pathItem('Create a complaint with optional images (Resident)', 'Complaints'),
        requestBody: { content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/CreateComplaint' } } } },
        responses: { 201: { description: 'Created' } },
      },
      get: {
        ...pathItem('List complaints (scoped by role)', 'Complaints'),
        parameters: [
          ...paginationParams,
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'priority', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
      },
    },
    '/complaints/{id}': { get: { ...pathItem('Get complaint by id', 'Complaints'), parameters: [idParam] } },
    '/complaints/{id}/assign': {
      put: { ...pathItem('Assign complaint to a committee member (Admin)', 'Complaints'), parameters: [idParam] },
    },
    '/complaints/{id}/status': {
      put: { ...pathItem('Update complaint status (Admin, assigned Committee)', 'Complaints'), parameters: [idParam] },
    },

    '/services': {
      post: {
        ...pathItem('Create a service request (Resident)', 'Service Requests'),
        requestBody: jsonBody('CreateServiceRequest'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List service requests (scoped by role)', 'Service Requests'), parameters: paginationParams },
    },
    '/services/{id}': { get: { ...pathItem('Get service request by id', 'Service Requests'), parameters: [idParam] } },
    '/services/{id}/status': {
      put: { ...pathItem('Approve/reject/complete a request', 'Service Requests'), parameters: [idParam] },
    },

    '/bills': {
      post: {
        ...pathItem('Create a maintenance bill (Admin)', 'Bills'),
        requestBody: jsonBody('CreateBill'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List bills (scoped by role)', 'Bills'), parameters: paginationParams },
    },
    '/bills/{id}': {
      get: { ...pathItem('Get bill by id', 'Bills'), parameters: [idParam] },
      put: { ...pathItem('Update a bill (Admin)', 'Bills'), parameters: [idParam] },
      delete: { ...pathItem('Delete a bill (Admin)', 'Bills'), parameters: [idParam] },
    },

    '/payments': {
      post: {
        ...pathItem('Record a payment (Admin)', 'Payments'),
        requestBody: jsonBody('CreatePayment'),
        responses: { 201: { description: 'Created' } },
      },
      get: { ...pathItem('List payments (scoped by role)', 'Payments'), parameters: paginationParams },
    },
    '/payments/{id}': { get: { ...pathItem('Get payment by id', 'Payments'), parameters: [idParam] } },

    '/dashboard': { get: pathItem('Role-specific dashboard summary', 'Dashboard') },

    '/reports/monthly-collection': { get: pathItem('Monthly payment collection (Admin)', 'Reports') },
    '/reports/pending-bills': { get: pathItem('Outstanding bills report (Admin)', 'Reports') },
    '/reports/resolved-complaints': { get: pathItem('Complaint resolution report (Admin)', 'Reports') },
    '/reports/active-residents': { get: pathItem('Active/inactive residents report (Admin)', 'Reports') },
    '/reports/complaint-statistics': { get: pathItem('Complaint stats by status/priority (Admin)', 'Reports') },

    '/audit-logs': { get: { ...pathItem('List audit log entries (Admin)', 'Audit Logs'), parameters: paginationParams } },
  },
};

module.exports = spec;
