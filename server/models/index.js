/**
 * Mongoose models, one per collection (database: the name at the end of MONGODB_URI).
 * Each document keeps the app's own text ID (productId "PRD-00000001", orderId, ...),
 * so the API and frontend work exactly as before. MongoDB's own _id is internal only.
 * Field names match the JSON files, so `npm run import-json` copies them unchanged.
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;
const Mixed = Schema.Types.Mixed;
// strict:false keeps any extra field the services save; minimize:false keeps empty objects.
const opts = { strict: false, versionKey: false, minimize: false };

const categorySchema = new Schema({
  categoryId: { type: String, required: true, unique: true },
  categoryName: { type: String, required: true },
  description: String,
  createdAt: String,
  updatedAt: String,
}, opts);

const supplierSchema = new Schema({
  supplierId: { type: String, required: true, unique: true },
  supplierName: { type: String, required: true },
  contactPerson: String,
  email: String,
  phone: String,
  address: String,
  createdAt: String,
  updatedAt: String,
}, opts);

const productSchema = new Schema({
  productId: { type: String, required: true, unique: true },
  productName: { type: String, required: true },
  category: { type: String, index: true },  // category name
  description: String,
  supplier: { type: String, index: true },  // supplier name
  quantity: { type: Number, min: 0 },
  price: { type: Number, min: 0 },
  lowStockThreshold: Number,
  imageUrl: String,
  isAvailable: Boolean,
  isFeatured: Boolean,
  createdAt: String,
  updatedAt: String,
}, opts);

const transactionSchema = new Schema({
  transactionId: { type: String, required: true, unique: true },
  productId: { type: String, index: true },  // -> products.productId
  productName: String,
  type: { type: String, enum: ['IN', 'OUT', 'ADJUSTMENT'] },
  quantity: Number,
  previousQuantity: Number,
  newQuantity: Number,
  reason: String,
  referenceType: String,                      // ORDER or MANUAL
  referenceId: String,                        // -> orders.orderId when ORDER
  performedBy: Mixed,
  createdAt: String,
}, opts);

const userSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  fullName: String,
  email: { type: String, required: true, unique: true },
  phone: String,
  address: Mixed,
  passwordHash: String,
  role: { type: String, enum: ['admin', 'customer'] },
  status: { type: String, enum: ['active', 'disabled'] },
  tokenVersion: Number,
  createdAt: String,
  updatedAt: String,
  lastLoginAt: String,
}, opts);

const orderSchema = new Schema({
  orderId: { type: String, required: true, unique: true },
  userId: { type: String, index: true },     // -> users.userId
  customer: Mixed,                            // name/phone/address snapshot at checkout
  items: [Mixed],                             // { productId, productName, unitPrice, quantity, lineTotal }
  subtotal: Number,
  shippingFee: Number,
  total: Number,
  paymentMethod: String,
  paymentStatus: String,
  paymentId: String,                          // -> payments.paymentId
  status: { type: String, index: true },
  statusHistory: [Mixed],
  notes: String,
  idempotencyKey: { type: String, index: true },
  createdAt: String,
  updatedAt: String,
}, opts);

const paymentSchema = new Schema({
  paymentId: { type: String, required: true, unique: true },
  orderId: { type: String, index: true },    // -> orders.orderId
  userId: String,
  method: String,
  amount: Number,
  status: String,
  reference: String,
  simulated: Boolean,
  createdAt: String,
  updatedAt: String,
}, opts);

const cartSchema = new Schema({
  userId: { type: String, required: true, unique: true }, // one cart per customer
  items: [Mixed],                                         // { productId, quantity, addedAt }
  updatedAt: String,
}, opts);

const model = (name, schema, collection) => mongoose.models[name] || mongoose.model(name, schema, collection);

/** Keyed by collection name, the same names the services use. */
export const models = {
  categories: model('Category', categorySchema, 'categories'),
  suppliers: model('Supplier', supplierSchema, 'suppliers'),
  products: model('Product', productSchema, 'products'),
  transactions: model('Transaction', transactionSchema, 'transactions'),
  users: model('User', userSchema, 'users'),
  orders: model('Order', orderSchema, 'orders'),
  payments: model('Payment', paymentSchema, 'payments'),
  carts: model('Cart', cartSchema, 'carts'),
};

/** The field that identifies a document in each collection. */
export const KEYS = {
  categories: 'categoryId',
  suppliers: 'supplierId',
  products: 'productId',
  transactions: 'transactionId',
  users: 'userId',
  orders: 'orderId',
  payments: 'paymentId',
  carts: 'userId',
};
