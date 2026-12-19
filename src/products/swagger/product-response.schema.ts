import { ProductOrigin } from '../enums/product-origin.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import { ProductUnit } from '../enums/product-unit.enum.js';

export const productCategorySummaryOpenApiSchema = {
  type: 'object',
  required: ['id', 'name', 'slug'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Perfumes' },
    slug: { type: 'string', example: 'perfumes' },
  },
};

export const productImageOpenApiSchema = {
  type: 'object',
  required: ['id', 'url', 'position'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    url: {
      type: 'string',
      format: 'uri',
      example:
        'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/vestido-midi.jpg',
    },
    position: {
      type: 'integer',
      minimum: 0,
      description: '0-based image order. Position 0 is the primary image.',
      example: 0,
    },
  },
};

export const adminProductVariantOpenApiSchema = {
  type: 'object',
  required: [
    'id',
    'sku',
    'color',
    'size',
    'price',
    'compareAtPrice',
    'costPrice',
    'stock',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: { type: 'string', format: 'uuid' },
    sku: { type: 'string', example: 'VM-PRETO-M' },
    color: { type: 'string', example: 'Preto' },
    size: { type: 'string', example: 'M' },
    price: {
      type: 'integer',
      minimum: 0,
      description: 'Sale price in cents.',
      example: 24990,
    },
    compareAtPrice: {
      type: 'integer',
      minimum: 0,
      nullable: true,
      description: 'Original price in cents before discount.',
      example: 29990,
    },
    costPrice: {
      type: 'integer',
      minimum: 0,
      nullable: true,
      description: 'Internal unit cost in cents (admin only).',
      example: 11000,
    },
    stock: { type: 'integer', minimum: 0, example: 5 },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const adminProductResponseOpenApiSchema = {
  type: 'object',
  required: [
    'id',
    'name',
    'slug',
    'description',
    'brand',
    'status',
    'ncm',
    'origin',
    'unit',
    'cfop',
    'cest',
    'weight',
    'height',
    'width',
    'length',
    'categories',
    'images',
    'variants',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Vestido Midi' },
    slug: { type: 'string', example: 'vestido-midi' },
    description: {
      type: 'string',
      example: 'Vestido midi em tecido leve com acabamento premium.',
    },
    brand: { type: 'string', example: 'Emily Conceito' },
    status: { type: 'string', enum: Object.values(ProductStatus) },
    ncm: { type: 'string', nullable: true, example: '62044300' },
    origin: {
      type: 'string',
      enum: Object.values(ProductOrigin),
      nullable: true,
      example: '0',
    },
    unit: {
      type: 'string',
      enum: Object.values(ProductUnit),
      nullable: true,
      example: 'UN',
    },
    cfop: { type: 'string', nullable: true, example: '5102' },
    cest: { type: 'string', nullable: true, example: '2806000' },
    weight: {
      type: 'integer',
      minimum: 1,
      nullable: true,
      description: 'Package weight in grams.',
      example: 350,
    },
    height: {
      type: 'integer',
      minimum: 1,
      nullable: true,
      description: 'Package height in centimeters.',
      example: 10,
    },
    width: {
      type: 'integer',
      minimum: 1,
      nullable: true,
      description: 'Package width in centimeters.',
      example: 25,
    },
    length: {
      type: 'integer',
      minimum: 1,
      nullable: true,
      description: 'Package length in centimeters.',
      example: 30,
    },
    categories: {
      type: 'array',
      items: productCategorySummaryOpenApiSchema,
    },
    images: {
      type: 'array',
      items: productImageOpenApiSchema,
    },
    variants: {
      type: 'array',
      items: adminProductVariantOpenApiSchema,
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const publicProductVariantOpenApiSchema = {
  type: 'object',
  required: [
    'id',
    'sku',
    'color',
    'size',
    'price',
    'compareAtPrice',
    'stock',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    id: { type: 'string', format: 'uuid' },
    sku: { type: 'string', example: 'VM-PRETO-M' },
    color: { type: 'string', example: 'Preto' },
    size: { type: 'string', example: 'M' },
    price: {
      type: 'integer',
      minimum: 0,
      description: 'Sale price in cents.',
      example: 24990,
    },
    compareAtPrice: {
      type: 'integer',
      minimum: 0,
      nullable: true,
      description: 'Original price in cents before discount.',
      example: 29990,
    },
    stock: { type: 'integer', minimum: 0, example: 5 },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const publicProductResponseOpenApiSchema = {
  ...adminProductResponseOpenApiSchema,
  properties: {
    ...adminProductResponseOpenApiSchema.properties,
    variants: {
      type: 'array',
      items: publicProductVariantOpenApiSchema,
    },
  },
};

export const paginationMetaOpenApiSchema = {
  type: 'object',
  required: ['page', 'limit', 'total', 'totalPages'],
  properties: {
    page: { type: 'integer', minimum: 1, example: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100, example: 20 },
    total: { type: 'integer', minimum: 0, example: 42 },
    totalPages: { type: 'integer', minimum: 0, example: 3 },
  },
};

export const paginatedPublicProductsOpenApiSchema = {
  type: 'object',
  required: ['items', 'meta'],
  properties: {
    items: {
      type: 'array',
      items: publicProductResponseOpenApiSchema,
    },
    meta: paginationMetaOpenApiSchema,
  },
};

export const paginatedAdminProductsOpenApiSchema = {
  type: 'object',
  required: ['items', 'meta'],
  properties: {
    items: {
      type: 'array',
      items: adminProductResponseOpenApiSchema,
    },
    meta: paginationMetaOpenApiSchema,
  },
};
