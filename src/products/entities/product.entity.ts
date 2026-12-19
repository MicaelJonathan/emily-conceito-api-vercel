import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from '../../categories/entities/category.entity.js';
import type { ProductOrigin } from '../enums/product-origin.enum.js';
import { ProductStatus } from '../enums/product-status.enum.js';
import type { ProductUnit } from '../enums/product-unit.enum.js';
import { ProductImage } from './product-image.entity.js';
import { ProductVariant } from './product-variant.entity.js';

@Entity('products')
@Unique('UQ_products_slug', ['slug'])
export class Product {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'name', type: 'varchar', length: 160 })
  name: string;

  @Column({ name: 'slug', type: 'varchar', length: 180 })
  slug: string;

  @Column({ name: 'description', type: 'text' })
  description: string;

  @Column({ name: 'brand', type: 'varchar', length: 120 })
  brand: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ProductStatus,
    default: ProductStatus.DRAFT,
  })
  status: ProductStatus;

  @Column({ name: 'ncm', type: 'char', length: 8, nullable: true })
  ncm: string | null;

  @Column({ name: 'origin', type: 'char', length: 1, nullable: true })
  origin: ProductOrigin | null;

  @Column({ name: 'unit', type: 'varchar', length: 6, nullable: true })
  unit: ProductUnit | null;

  @Column({ name: 'cfop', type: 'char', length: 4, nullable: true })
  cfop: string | null;

  @Column({ name: 'cest', type: 'char', length: 7, nullable: true })
  cest: string | null;

  @Column({
    name: 'weight_grams',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  weight: number | null;

  @Column({ name: 'height_cm', type: 'int', unsigned: true, nullable: true })
  height: number | null;

  @Column({ name: 'width_cm', type: 'int', unsigned: true, nullable: true })
  width: number | null;

  @Column({ name: 'length_cm', type: 'int', unsigned: true, nullable: true })
  length: number | null;

  @ManyToMany(() => Category)
  @JoinTable({
    name: 'product_categories',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories: Relation<Category[]>;

  @OneToMany(() => ProductVariant, (variant) => variant.product)
  variants: Relation<ProductVariant[]>;

  @OneToMany(() => ProductImage, (image) => image.product)
  images: Relation<ProductImage[]>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
