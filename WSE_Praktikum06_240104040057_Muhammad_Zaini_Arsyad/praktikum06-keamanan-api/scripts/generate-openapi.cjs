const fs = require('node:fs');
const response = (description) => ({ description });
const errors = {
  '400': response('Input tidak valid'), '401': response('Tidak terautentikasi'),
  '403': response('Tidak memiliki izin'), '404': response('Buku tidak ditemukan'),
  '413': response('Body terlalu besar'), '415': response('Tipe body tidak didukung'),
  '429': response('Terlalu banyak percobaan'), '500': response('Kesalahan internal')
};
const book = { type: 'object', required: ['id', 'judul', 'tersedia'],
  properties: { id: { type: 'integer', example: 1 },
    judul: { type: 'string', example: 'Dasar Web Service' },
    tersedia: { type: 'boolean', example: true } } };
const input = { type: 'object', additionalProperties: false,
  required: ['judul', 'tersedia'],
  properties: { judul: { type: 'string', minLength: 1, maxLength: 120 },
    tersedia: { type: 'boolean' } } };
const jsonInput = (schema) => ({ required: true,
  content: { 'application/json': { schema } } });
const params = [{ name: 'id', in: 'path', required: true,
  schema: { type: 'integer', minimum: 1 } }];
const doc = {
  openapi: '3.1.0', info: { title: 'Katalog Perpustakaan - Praktikum 06',
    version: '1.0.0', description: 'API pembelajaran dengan API key, Bearer token, RBAC, dan TLS lokal.' },
  servers: [{ url: 'https://localhost:3443', description: 'TLS lokal: sertifikat harus dipercaya oleh client' }],
  components: {
    securitySchemes: {
      ClientApiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
      BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'opaque' }
    }, schemas: { Book: book, BookInput: input }
  },
  paths: {
    '/health': { get: { summary: 'Memeriksa server', responses: { '200': response('Sehat') } } },
    '/auth/login': { post: { summary: 'Login dan memperoleh Bearer token',
      security: [{ ClientApiKey: [] }],
      requestBody: jsonInput({ type: 'object', required: ['username', 'password'],
        properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } } }),
      responses: { '200': response('Token diterbitkan'), '400': errors[400],
        '401': errors[401], '429': errors[429] } } },
    '/auth/logout': { post: { summary: 'Mencabut token sesi aktif',
      security: [{ BearerAuth: [] }], responses: { '204': response('Sesi dicabut'), '401': errors[401] } } },
    '/api/buku': {
      get: { summary: 'Daftar buku (reader/admin)', security: [{ BearerAuth: [] }],
        parameters: [{ name: 'q', in: 'query', schema: { type: 'string', maxLength: 80 } }],
        responses: { '200': response('Daftar buku'), '400': errors[400], '401': errors[401] } },
      post: { summary: 'Tambah buku (admin)', security: [{ BearerAuth: [] }],
        requestBody: jsonInput(input),
        responses: { '201': response('Buku baru; header Location'),
          '400': errors[400], '401': errors[401], '403': errors[403],
          '413': errors[413], '415': errors[415] } }
    },
    '/api/buku/{id}': {
      get: { summary: 'Detail buku (reader/admin)', security: [{ BearerAuth: [] }],
        parameters: params, responses: { '200': response('Detail'), '400': errors[400],
          '401': errors[401], '404': errors[404] } },
      put: { summary: 'Ganti buku (admin)', security: [{ BearerAuth: [] }],
        parameters: params, requestBody: jsonInput(input),
        responses: { '200': response('Buku diperbarui'), '400': errors[400],
          '401': errors[401], '403': errors[403], '404': errors[404],
          '413': errors[413], '415': errors[415] } },
      delete: { summary: 'Hapus buku (admin)', security: [{ BearerAuth: [] }],
        parameters: params, responses: { '204': response('Terhapus tanpa body'),
          '400': errors[400], '401': errors[401], '403': errors[403], '404': errors[404] } }
    }
  }
};
// Lengkapi respons yang dapat diperiksa langsung di Swagger UI.
const json = schema => ({ 'application/json': { schema } });
const result = schema => json({
  type: 'object', required: ['success','data'],
  properties: { success: { const: true }, data: schema }
});
const paths = doc.paths;
const item = { $ref: '#/components/schemas/Book' };
const failure = json({
  type: 'object', required: ['success','error'],
  properties: { success: { const: false }, error: {
    type: 'object', required: ['code','message'],
    properties: { code: { type: 'string' }, message: { type: 'string' } }
  } }
});
for (const error of Object.values(errors)) error.content = failure;
paths['/health'].get.responses[200].content = json({ type: 'object', properties: { status: { const: 'ok' } } });
Object.assign(paths['/auth/login'].post.responses, { 413: errors[413], 415: errors[415] });
paths['/auth/login'].post.responses[200].content = result({
  type: 'object', properties: {
    access_token: { type: 'string', description: 'Rahasia sesi. Jangan simpan di log.' },
    token_type: { const: 'Bearer' }, expires_in: { const: 900 }, role: { enum: ['admin','reader'] }
  }
});
paths['/api/buku'].get.responses[200].content = result({ type: 'array', items: item });
Object.assign(paths['/api/buku'].post.responses[201], {
  content: result(item), headers: { Location: { description: 'URL relatif buku', schema: { type: 'string' } } }
});
for (const verb of ['get','put']) paths['/api/buku/{id}'][verb].responses[200].content = result(item);
paths['/openapi.json'] = { get: { summary: 'Spesifikasi publik untuk latihan lokal',
  responses: { 200: response('OpenAPI 3.1.0'), 503: response('Dokumen belum dibuat') } } };

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/openapi.json', JSON.stringify(doc, null, 2) + '\n');
console.log('Dokumentasi tersimpan: docs/openapi.json');
