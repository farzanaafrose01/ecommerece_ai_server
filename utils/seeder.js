/**
 * Database Seeder
 * Seeds the database with sample data
 * @module utils/seeder
 */

require('dotenv').config();

const { connectDB, disconnectDB } = require('../db/connection');
const { User, Product } = require('../models');
const logger = require('./logger');

// Sample users data
const users = [
  {
    name: 'Admin User',
    email: 'admin@noir.com',
    password: 'Admin@123456',
    phoneNumber: '+1 (555) 123-4567',
    role: 'admin',
    isEmailVerified: true,
    addresses: [
      {
        street: '123 Fashion Ave',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA',
        isDefault: true
      }
    ]
  },
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'User@123456',
    phoneNumber: '+1 (555) 987-6543',
    role: 'user',
    isEmailVerified: true,
    addresses: [
      {
        street: '456 Style Street',
        city: 'Los Angeles',
        state: 'CA',
        zipCode: '90001',
        country: 'USA',
        isDefault: true
      }
    ]
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: 'User@123456',
    phoneNumber: '+1 (555) 456-7890',
    role: 'user',
    isEmailVerified: true,
    addresses: [
      {
        street: '789 Trend Blvd',
        city: 'Miami',
        state: 'FL',
        zipCode: '33101',
        country: 'USA',
        isDefault: true
      }
    ]
  }
];

// Sample products data
const products = [
  {
    name: 'Classic Black Suit',
    description: 'A timeless black suit crafted from premium wool blend. Features a tailored fit with notched lapels, two-button closure, and multiple pockets. Perfect for formal occasions and business meetings.',
    shortDescription: 'Premium wool blend black suit for formal occasions',
    category: 'men',
    subcategory: 'suits',
    brand: 'NOIR Atelier',
    tags: ['suit', 'black', 'formal', 'wool', 'classic'],
    basePrice: 899.99,
    compareAtPrice: 1199.99,
    variants: [
      { sku: 'BLK-SUIT-38-BLK', size: '38', color: 'Black', colorHex: '#000000', price: 899.99, quantity: 15 },
      { sku: 'BLK-SUIT-40-BLK', size: '40', color: 'Black', colorHex: '#000000', price: 899.99, quantity: 12 },
      { sku: 'BLK-SUIT-42-BLK', size: '42', color: 'Black', colorHex: '#000000', price: 899.99, quantity: 10 },
      { sku: 'BLK-SUIT-44-BLK', size: '44', color: 'Black', colorHex: '#000000', price: 899.99, quantity: 8 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800', alt: 'Classic Black Suit Front', isPrimary: true },
      { url: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800', alt: 'Classic Black Suit Back' }
    ],
    materials: ['80% Wool', '20% Polyester'],
    careInstructions: 'Dry clean only. Do not wash, bleach, or tumble dry.',
    shippingInfo: { freeShipping: true, estimatedDays: 5 },
    isActive: true,
    isFeatured: true,
    visibility: 'visible',
    seo: {
      title: 'Classic Black Suit | NOIR Fashion',
      description: 'Premium black suit for men. Timeless design crafted from wool blend.'
    }
  },
  {
    name: 'Elegant Evening Gown',
    description: 'A stunning floor-length evening gown in deep navy velvet. Features a sweetheart neckline, fitted bodice, and flowing A-line skirt. The perfect choice for gala events and formal dinners.',
    shortDescription: 'Navy velvet evening gown with sweetheart neckline',
    category: 'women',
    subcategory: 'dresses',
    brand: 'NOIR Atelier',
    tags: ['dress', 'gown', 'evening', 'velvet', 'navy', 'formal'],
    basePrice: 1299.99,
    compareAtPrice: null,
    variants: [
      { sku: 'EVE-GOWN-XS-NVY', size: 'XS', color: 'Navy', colorHex: '#000080', price: 1299.99, quantity: 5 },
      { sku: 'EVE-GOWN-S-NVY', size: 'S', color: 'Navy', colorHex: '#000080', price: 1299.99, quantity: 8 },
      { sku: 'EVE-GOWN-M-NVY', size: 'M', color: 'Navy', colorHex: '#000080', price: 1299.99, quantity: 10 },
      { sku: 'EVE-GOWN-L-NVY', size: 'L', color: 'Navy', colorHex: '#000080', price: 1299.99, quantity: 6 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800', alt: 'Elegant Evening Gown', isPrimary: true }
    ],
    materials: ['100% Velvet', 'Silk lining'],
    careInstructions: 'Professional dry clean only. Handle with care.',
    shippingInfo: { freeShipping: true, estimatedDays: 7 },
    isActive: true,
    isFeatured: true,
    isNewArrival: true,
    visibility: 'visible',
    seo: {
      title: 'Elegant Evening Gown | NOIR Fashion',
      description: 'Luxurious navy velvet evening gown for special occasions.'
    }
  },
  {
    name: 'Leather Crossbody Bag',
    description: 'Handcrafted Italian leather crossbody bag with adjustable strap. Features multiple compartments, gold-tone hardware, and a secure zip closure. Compact yet spacious enough for daily essentials.',
    shortDescription: 'Italian leather crossbody with gold hardware',
    category: 'bags',
    subcategory: 'crossbody',
    brand: 'NOIR Leather',
    tags: ['bag', 'leather', 'crossbody', 'italian', 'accessories'],
    basePrice: 449.99,
    compareAtPrice: 599.99,
    variants: [
      { sku: 'CRS-BAG-BRN', size: 'One Size', color: 'Brown', colorHex: '#8B4513', price: 449.99, quantity: 20 },
      { sku: 'CRS-BAG-BLK', size: 'One Size', color: 'Black', colorHex: '#000000', price: 449.99, quantity: 25 },
      { sku: 'CRS-BAG-TAN', size: 'One Size', color: 'Tan', colorHex: '#D2B48C', price: 449.99, quantity: 15 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800', alt: 'Leather Crossbody Bag', isPrimary: true }
    ],
    materials: ['100% Italian Leather', 'Gold-plated hardware'],
    careInstructions: 'Clean with leather conditioner. Avoid water exposure.',
    shippingInfo: { freeShipping: false, estimatedDays: 3 },
    isActive: true,
    isFeatured: false,
    visibility: 'visible',
    seo: {
      title: 'Leather Crossbody Bag | NOIR Fashion',
      description: 'Handcrafted Italian leather crossbody bag with gold hardware.'
    }
  },
  {
    name: 'Minimalist Sneakers',
    description: 'Clean, minimalist sneakers crafted from premium white leather. Features cushioned insole, durable rubber outsole, and subtle branding. Versatile design pairs with any outfit.',
    shortDescription: 'Premium white leather minimalist sneakers',
    category: 'footwear',
    subcategory: 'sneakers',
    brand: 'NOIR Footwear',
    tags: ['sneakers', 'shoes', 'white', 'leather', 'minimalist', 'casual'],
    basePrice: 299.99,
    compareAtPrice: null,
    variants: [
      { sku: 'MIN-SNK-7-WHT', size: '7', color: 'White', colorHex: '#FFFFFF', price: 299.99, quantity: 12 },
      { sku: 'MIN-SNK-8-WHT', size: '8', color: 'White', colorHex: '#FFFFFF', price: 299.99, quantity: 15 },
      { sku: 'MIN-SNK-9-WHT', size: '9', color: 'White', colorHex: '#FFFFFF', price: 299.99, quantity: 18 },
      { sku: 'MIN-SNK-10-WHT', size: '10', color: 'White', colorHex: '#FFFFFF', price: 299.99, quantity: 14 },
      { sku: 'MIN-SNK-11-WHT', size: '11', color: 'White', colorHex: '#FFFFFF', price: 299.99, quantity: 10 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800', alt: 'Minimalist Sneakers', isPrimary: true }
    ],
    materials: ['Premium Leather', 'Rubber sole'],
    careInstructions: 'Wipe clean with damp cloth. Use leather protector spray.',
    shippingInfo: { freeShipping: true, estimatedDays: 4 },
    isActive: true,
    isNewArrival: true,
    visibility: 'visible',
    seo: {
      title: 'Minimalist Sneakers | NOIR Fashion',
      description: 'Premium white leather minimalist sneakers for everyday wear.'
    }
  },
  {
    name: 'Gold Statement Necklace',
    description: 'Bold 18k gold-plated statement necklace featuring geometric design. Adjustable length with secure lobster clasp. The perfect finishing touch for any elegant ensemble.',
    shortDescription: '18k gold-plated geometric statement necklace',
    category: 'jewelry',
    subcategory: 'necklaces',
    brand: 'NOIR Jewelry',
    tags: ['jewelry', 'necklace', 'gold', 'statement', 'accessories'],
    basePrice: 189.99,
    compareAtPrice: 249.99,
    variants: [
      { sku: 'STMT-NCK-GLD', size: 'One Size', color: 'Gold', colorHex: '#FFD700', price: 189.99, quantity: 30 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800', alt: 'Gold Statement Necklace', isPrimary: true }
    ],
    materials: ['18k Gold-plated brass'],
    careInstructions: 'Store in jewelry box. Avoid contact with perfumes and water.',
    shippingInfo: { freeShipping: false, estimatedDays: 3 },
    isActive: true,
    isFeatured: true,
    visibility: 'visible',
    seo: {
      title: 'Gold Statement Necklace | NOIR Fashion',
      description: 'Bold 18k gold-plated geometric statement necklace.'
    }
  },
  {
    name: 'Cashmere Turtleneck Sweater',
    description: 'Luxuriously soft cashmere turtleneck sweater in charcoal gray. Features ribbed cuffs and hem, relaxed fit, and premium Italian cashmere. An essential piece for your winter wardrobe.',
    shortDescription: 'Italian cashmere turtleneck in charcoal gray',
    category: 'women',
    subcategory: 'sweaters',
    brand: 'NOIR Atelier',
    tags: ['sweater', 'cashmere', 'turtleneck', 'winter', 'luxury'],
    basePrice: 599.99,
    compareAtPrice: null,
    variants: [
      { sku: 'CSH-TURT-XS-GRY', size: 'XS', color: 'Charcoal', colorHex: '#36454F', price: 599.99, quantity: 8 },
      { sku: 'CSH-TURT-S-GRY', size: 'S', color: 'Charcoal', colorHex: '#36454F', price: 599.99, quantity: 12 },
      { sku: 'CSH-TURT-M-GRY', size: 'M', color: 'Charcoal', colorHex: '#36454F', price: 599.99, quantity: 15 },
      { sku: 'CSH-TURT-L-GRY', size: 'L', color: 'Charcoal', colorHex: '#36454F', price: 599.99, quantity: 10 }
    ],
    images: [
      { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800', alt: 'Cashmere Turtleneck Sweater', isPrimary: true }
    ],
    materials: ['100% Italian Cashmere'],
    careInstructions: 'Hand wash cold or dry clean. Lay flat to dry.',
    shippingInfo: { freeShipping: true, estimatedDays: 5 },
    isActive: true,
    isNewArrival: true,
    visibility: 'visible',
    seo: {
      title: 'Cashmere Turtleneck Sweater | NOIR Fashion',
      description: 'Luxurious Italian cashmere turtleneck sweater in charcoal gray.'
    }
  }
];

/**
 * Seed users to database
 */
const seedUsers = async () => {
  try {
    // Clear existing users
    await User.deleteMany();
    logger.info('Existing users cleared');

    // Create users
    const createdUsers = await User.create(users);
    logger.info(`${createdUsers.length} users created`);

    return createdUsers;
  } catch (error) {
    logger.error('Error seeding users:', error.message);
    throw error;
  }
};

/**
 * Seed products to database
 */
const seedProducts = async () => {
  try {
    // Clear existing products
    await Product.deleteMany();
    logger.info('Existing products cleared');

    // Create products
    const createdProducts = await Product.create(products);
    logger.info(`${createdProducts.length} products created`);

    return createdProducts;
  } catch (error) {
    logger.error('Error seeding products:', error.message);
    throw error;
  }
};

/**
 * Main seeder function
 */
const seedData = async () => {
  try {
    // Connect to database
    await connectDB();

    logger.info('Starting database seeding...');

    // Seed data
    await seedUsers();
    await seedProducts();

    logger.info('Database seeding completed successfully!');
    logger.info('=================================');
    logger.info('SAMPLE LOGIN CREDENTIALS:');
    logger.info('=================================');
    logger.info('Admin: admin@noir.com / Admin@123456');
    logger.info('User:  john@example.com / User@123456');
    logger.info('User:  jane@example.com / User@123456');
    logger.info('=================================');

    // Disconnect from database
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

/**
 * Delete all data from database
 */
const deleteData = async () => {
  try {
    await connectDB();

    logger.info('Deleting all data...');

    await User.deleteMany();
    await Product.deleteMany();

    logger.info('All data deleted successfully!');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('Delete failed:', error.message);
    process.exit(1);
  }
};

// Handle command line arguments
if (process.argv[2] === '-d' || process.argv[2] === '--delete') {
  deleteData();
} else {
  seedData();
}

module.exports = { seedData, deleteData };
