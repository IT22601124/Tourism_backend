// src/controllers/packageController.js (Updated with better error handling)
const db = require('../firebase/config');
const { v4: uuidv4 } = require('uuid');

class PackageController {
  // Create a new package
  static async createPackage(req, res) {
    try {
      console.log('Creating package with data:', JSON.stringify(req.body, null, 2));
      
      const packageData = req.body;
      
      const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
      packageData.imageUrl = imageUrl;
      // Generate unique ID if not provided
      if (!packageData.id) {
        packageData.id = uuidv4();
      }

      // Add timestamps
      packageData.createdAt = new Date().toISOString();
      packageData.updatedAt = new Date().toISOString();
      packageData.status = packageData.status || 'draft';

      // Validate required fields
      const requiredFields = ['title', 'category', 'basePrice', 'packageCode'];
      const missingFields = requiredFields.filter(field => !packageData[field]);
      
      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields',
          missingFields
        });
      }

      // Check if package code already exists
      const existingPackage = await db.collection('packages')
        .where('packageCode', '==', packageData.packageCode)
        .get();
      
      if (!existingPackage.empty) {
        return res.status(400).json({
          success: false,
          message: 'Package code already exists',
          field: 'packageCode'
        });
      }

      // Save to Firebase
      const docRef = db.collection('packages').doc(packageData.id);
      await docRef.set(packageData);

      console.log('Package created successfully:', packageData.id);

      res.status(201).json({
        success: true,
        message: 'Package created successfully',
        data: {
          id: packageData.id,
          ...packageData
        }
      });

    } catch (error) {
      console.error('Error creating package:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create package',
        error: error.message
      });
    }
  }

  // Get all packages
  static async getAllPackages(req, res) {
    try {
      const { category, status, limit = 10, page = 1, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
      
      let query = db.collection('packages');

      // Apply filters
      if (category && category !== 'all') {
        query = query.where('category', '==', category);
      }
      
      if (status && status !== 'all') {
        query = query.where('status', '==', status);
      }

      // Apply sorting
      query = query.orderBy(sortBy, sortOrder);

      // Get total count for pagination
      const totalSnapshot = await query.get();
      const total = totalSnapshot.size;

      // Apply pagination
      const offset = (page - 1) * limit;
      if (offset > 0) {
        query = query.offset(offset);
      }
      query = query.limit(parseInt(limit));

      const snapshot = await query.get();
      const packages = [];

      snapshot.forEach(doc => {
        packages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      res.status(200).json({
        success: true,
        data: packages,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching packages:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch packages',
        error: error.message
      });
    }
  }

  // Get package by ID
  static async getPackageById(req, res) {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Package ID is required'
        });
      }

      const doc = await db.collection('packages').doc(id).get();
      
      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Package not found'
        });
      }

      res.status(200).json({
        success: true,
        data: {
          id: doc.id,
          ...doc.data()
        }
      });

    } catch (error) {
      console.error('Error fetching package:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch package',
        error: error.message
      });
    }
  }

  // Update package
  static async updatePackage(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Package ID is required'
        });
      }

      // Add updated timestamp
      updateData.updatedAt = new Date().toISOString();

      const docRef = db.collection('packages').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Package not found'
        });
      }

      // If updating package code, check if it already exists
      if (updateData.packageCode) {
        const existingPackage = await db.collection('packages')
          .where('packageCode', '==', updateData.packageCode)
          .get();
        
        // Check if any existing package has this code (excluding current package)
        const isDuplicate = existingPackage.docs.some(doc => doc.id !== id);
        
        if (isDuplicate) {
          return res.status(400).json({
            success: false,
            message: 'Package code already exists',
            field: 'packageCode'
          });
        }
      }

      await docRef.update(updateData);

      // Get updated document
      const updatedDoc = await docRef.get();

      res.status(200).json({
        success: true,
        message: 'Package updated successfully',
        data: {
          id: updatedDoc.id,
          ...updatedDoc.data()
        }
      });

    } catch (error) {
      console.error('Error updating package:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update package',
        error: error.message
      });
    }
  }

  // Delete package
  static async deletePackage(req, res) {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Package ID is required'
        });
      }

      const docRef = db.collection('packages').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Package not found'
        });
      }

      await docRef.delete();

      res.status(200).json({
        success: true,
        message: 'Package deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting package:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete package',
        error: error.message
      });
    }
  }

  // Get packages by category
  static async getPackagesByCategory(req, res) {
    try {
      const { category } = req.params;
      const { status = 'draft', limit = 10 } = req.query;

      if (!category) {
        return res.status(400).json({
          success: false,
          message: 'Category is required'
        });
      }

      const query = db.collection('packages')
        .where('category', '==', category)
        .where('status', '==', status)
        .orderBy('createdAt', 'desc')
        .limit(parseInt(limit));

      const snapshot = await query.get();
      const packages = [];

      snapshot.forEach(doc => {
        packages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      res.status(200).json({
        success: true,
        data: packages,
        category,
        count: packages.length
      });

    } catch (error) {
      console.error('Error fetching packages by category:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch packages by category',
        error: error.message
      });
    }
  }

  // Search packages
  static async searchPackages(req, res) {
    try {
      const { q, category, minPrice, maxPrice, duration } = req.query;

      let query = db.collection('packages').where('status', '==', 'published');

      if (category && category !== 'all') {
        query = query.where('category', '==', category);
      }

      const snapshot = await query.get();
      let packages = [];

      snapshot.forEach(doc => {
        packages.push({
          id: doc.id,
          ...doc.data()
        });
      });

      // Client-side filtering (Firebase limitations)
      if (q) {
        const searchTerm = q.toLowerCase();
        packages = packages.filter(pkg => 
          pkg.title.toLowerCase().includes(searchTerm) ||
          pkg.description.toLowerCase().includes(searchTerm) ||
          (pkg.highlights && pkg.highlights.some(h => h.toLowerCase().includes(searchTerm))) ||
          pkg.packageCode.toLowerCase().includes(searchTerm)
        );
      }

      if (minPrice) {
        packages = packages.filter(pkg => parseFloat(pkg.basePrice) >= parseFloat(minPrice));
      }

      if (maxPrice) {
        packages = packages.filter(pkg => parseFloat(pkg.basePrice) <= parseFloat(maxPrice));
      }

      if (duration) {
        packages = packages.filter(pkg => pkg.duration && pkg.duration.days === parseInt(duration));
      }

      res.status(200).json({
        success: true,
        data: packages,
        count: packages.length,
        searchQuery: q || '',
        filters: { category, minPrice, maxPrice, duration }
      });

    } catch (error) {
      console.error('Error searching packages:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search packages',
        error: error.message
      });
    }
  }

  // Toggle package status
  static async togglePackageStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Package ID is required'
        });
      }

      if (!['draft', 'published', 'archived'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Must be one of: draft, published, archived'
        });
      }

      const docRef = db.collection('packages').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Package not found'
        });
      }

      await docRef.update({
        status,
        updatedAt: new Date().toISOString()
      });

      res.status(200).json({
        success: true,
        message: `Package ${status} successfully`,
        data: { id, status }
      });

    } catch (error) {
      console.error('Error toggling package status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update package status',
        error: error.message
      });
    }
  }
}

module.exports = PackageController;