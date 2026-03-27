/**
 * Product Model
 * Defines the schema for products in the e-commerce system
 * @module models/Product
 */

const mongoose = require('mongoose');
const slugify = require('slugify');

const { Schema } = mongoose;

/**
 * Review sub-schema for product reviews
 */
const reviewSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    maxlength: [1000, 'Review comment cannot exceed 1000 characters']
  },
  isVerifiedPurchase: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

/**
 * Variant sub-schema for product variants (size, color, etc.)
 */
const variantSchema = new Schema({
  sku: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  size: {
    type: String,
    required: true
  },
  color: {
    type: String,
    required: true
  },
  colorHex: {
    type: String,
    default: null
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  compareAtPrice: {
    type: Number,
    min: 0,
    default: null
  },
  quantity: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  images: [{
    type: String
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, { _id: true });

/**
 * Product schema definition
 */
const productSchema = new Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters'],
    index: true
  },
  slug: {
    type: String,
    unique: true,
    index: true
  },
  description: {
    type: String,
    required: [true, 'Product description is required'],
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [500, 'Short description cannot exceed 500 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'men',
      'women',
      'accessories',
      'footwear',
      'bags',
      'jewelry',
      'sale'
    ],
    index: true
  },
  subcategory: {
    type: String,
    trim: true,
    index: true
  },
  brand: {
    type: String,
    trim: true,
    maxlength: [100, 'Brand name cannot exceed 100 characters']
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  basePrice: {
    type: Number,
    required: [true, 'Base price is required'],
    min: [0, 'Price cannot be negative']
  },
  compareAtPrice: {
    type: Number,
    min: [0, 'Compare at price cannot be negative'],
    default: null
  },
  costPerItem: {
    type: Number,
    min: 0,
    select: false // Only visible to admin
  },
  variants: [variantSchema],
  images: [{
    url: {
      type: String,
      required: true
    },
    alt: {
      type: String,
      default: ''
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  reviews: [reviewSchema],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  totalQuantity: {
    type: Number,
    default: 0,
    min: 0
  },
  sku: {
    type: String,
    unique: true,
    uppercase: true,
    sparse: true
  },
  barcode: {
    type: String,
    sparse: true
  },
  weight: {
    value: { type: Number, default: 0 },
    unit: { type: String, enum: ['kg', 'g', 'lb', 'oz'], default: 'kg' }
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number,
    unit: { type: String, enum: ['cm', 'm', 'in', 'ft'], default: 'cm' }
  },
  materials: [{
    type: String,
    trim: true
  }],
  careInstructions: {
    type: String,
    maxlength: [2000, 'Care instructions cannot exceed 2000 characters']
  },
  shippingInfo: {
    freeShipping: { type: Boolean, default: false },
    estimatedDays: { type: Number, default: 5 },
    shippingWeight: Number
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  isNewArrival: {
    type: Boolean,
    default: false,
    index: true
  },
  visibility: {
    type: String,
    enum: ['visible', 'hidden', 'draft'],
    default: 'draft'
  },
  seo: {
    title: { type: String, maxlength: 70 },
    description: { type: String, maxlength: 320 },
    keywords: [{ type: String }]
  },
  meta: {
    views: { type: Number, default: 0 },
    sales: { type: Number, default: 0 },
    wishlistCount: { type: Number, default: 0 }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for common queries
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ isNewArrival: 1, isActive: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ basePrice: 1 });
productSchema.index({ rating: -1 });
productSchema.index({ createdAt: -1 });

/**
 * Virtual for discounted price calculation
 */
productSchema.virtual('discountPercentage').get(function() {
  if (this.compareAtPrice && this.compareAtPrice > this.basePrice) {
    return Math.round(((this.compareAtPrice - this.basePrice) / this.compareAtPrice) * 100);
  }
  return 0;
});

/**
 * Virtual for product URL
 */
productSchema.virtual('productUrl').get(function() {
  return `/products/${this.slug}`;
});

/**
 * Pre-save middleware to generate slug and calculate total quantity
 */
productSchema.pre('save', function(next) {
  // Generate slug from name
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }

  // Calculate total quantity from variants
  if (this.variants && this.variants.length > 0) {
    this.totalQuantity = this.variants.reduce((total, variant) => {
      return total + (variant.isActive ? variant.quantity : 0);
    }, 0);
  }

  // Update review stats
  if (this.reviews && this.reviews.length > 0) {
    this.reviewCount = this.reviews.length;
    this.rating = this.reviews.reduce((sum, review) => sum + review.rating, 0) / this.reviewCount;
    this.rating = Math.round(this.rating * 10) / 10; // Round to 1 decimal
  }

  next();
});

/**
 * Static method to find active products
 */
productSchema.statics.findActive = function(filter = {}) {
  return this.find({ ...filter, isActive: true, visibility: 'visible' });
};

/**
 * Static method to search products
 */
productSchema.statics.search = function(query) {
  return this.find(
    { $text: { $search: query }, isActive: true },
    { score: { $meta: 'textScore' } }
  ).sort({ score: { $meta: 'textScore' } });
};

/**
 * Method to check if product is in stock
 */
productSchema.methods.isInStock = function() {
  return this.totalQuantity > 0;
};

/**
 * Method to add a review
 */
productSchema.methods.addReview = async function(reviewData) {
  this.reviews.push(reviewData);
  await this.save();
  return this;
};

/**
 * Method to increment view count
 */
productSchema.methods.incrementViews = async function() {
  this.meta.views += 1;
  await this.save({ validateBeforeSave: false });
};

module.exports = mongoose.model('Product', productSchema);
