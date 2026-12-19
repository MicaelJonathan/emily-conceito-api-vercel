import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Product } from './product.entity.js';

@Entity('product_variants')
@Unique('UQ_product_variants_sku', ['sku'])
export class ProductVariant {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'product_id', type: 'varchar', length: 36 })
  productId: string;

  @Column({ name: 'sku', type: 'varchar', length: 64 })
  sku: string;

  @Column({ name: 'color', type: 'varchar', length: 60 })
  color: string;

  @Column({ name: 'size', type: 'varchar', length: 40 })
  size: string;

  @Column({ name: 'price', type: 'int', unsigned: true })
  price: number;

  @Column({
    name: 'compare_at_price',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  compareAtPrice: number | null;

  @Column({
    name: 'cost_price',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  costPrice: number | null;

  @Column({ name: 'stock', type: 'int', unsigned: true })
  stock: number;

  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
