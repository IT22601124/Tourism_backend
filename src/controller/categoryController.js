// src/controllers/categoryController.js
const db = require('../firebase/config');
const { v4: uuidv4 } = require('uuid');

class CategoryController {

     static async createCategory(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Image file is required for the category'
        });
        
      }

      const categoryData = req.body;
   
      
      // Construct the image URL
      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
      categoryData.imageUrl = imageUrl;
     
      // Generate unique ID if not provided
      if (!categoryData.id) {
        categoryData.id = uuidv4();
      }
      // Add timestamps
      categoryData.createdAt = new Date().toISOString();
      categoryData.updatedAt = new Date().toISOString();

      
     
      // Save to Firebase
      const docRef = db.collection('categories').doc(categoryData.id);
      await docRef.set(categoryData);

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: categoryData
      });

    } catch (error) {
      console.error('Error creating category:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create category',
        error: error.message
      });
    }
  }

  // Get all categories with package counts
  static async getAllCategories(req, res) {
    try {
      const categoriesSnapshot = await db.collection('categories').orderBy('createdAt', 'asc').get();
      const categories = [];
      categoriesSnapshot.forEach(doc => {
        categories.push({
          id: doc.id,
          ...doc.data()
        });
      });

      // Get package counts for each category
      const categoriesWithCounts = await Promise.all(
        categories.map(async (category) => {
          const snapshot = await db.collection('packages')
            .where('category', '==', category.id)
            .where('status', '==', 'published')
            .get();
          
          return {
            ...category,
            packageCount: snapshot.size
          };
        })
      );

      res.status(200).json({
        success: true,
        data: categoriesWithCounts
      });

    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch categories',
        error: error.message
      });
    }
  }

  // Get category statistics
  static async getCategoryStats(req, res) {
    try {
      const { category } = req.params;

      const snapshot = await db.collection('packages')
        .where('category', '==', category)
        .get();

      let totalPackages = 0;
      let publishedPackages = 0;
      let draftPackages = 0;
      let totalRevenue = 0;

      snapshot.forEach(doc => {
        const data = doc.data();
        totalPackages++;
        
        if (data.status === 'published') {
          publishedPackages++;
        } else if (data.status === 'draft') {
          draftPackages++;
        }
        
        if (data.basePrice) {
          totalRevenue += parseFloat(data.basePrice);
        }
      });

      res.status(200).json({
        success: true,
        data: {
          category,
          totalPackages,
          publishedPackages,
          draftPackages,
          averagePrice: totalPackages > 0 ? (totalRevenue / totalPackages).toFixed(2) : 0
        }
      });

    } catch (error) {
      console.error('Error fetching category stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch category statistics',
        error: error.message
      });
    }
  }
}

module.exports = CategoryController;