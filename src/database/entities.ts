import { Category } from '../categories/entities/category.entity.js';
import { Product } from '../products/entities/product.entity.js';
import { ProductImage } from '../products/entities/product-image.entity.js';
import { ProductVariant } from '../products/entities/product-variant.entity.js';
import { User } from '../users/entities/user.entity.js';

export const entities = [
  User,
  Category,
  Product,
  ProductVariant,
  ProductImage,
];
