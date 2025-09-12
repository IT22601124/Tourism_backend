const db = require('../firebase/config');
const { v4: uuidv4 } = require('uuid');

class DestinationController {
  // Create a new destination with multiple images
  static async createDestination(req, res) {
    try {
      
      const destinationData = req.body;
      
      // Handle multiple image uploads
      if (req.files && req.files.length > 0) {
        const imageUrls = req.files.map(file => {
          return `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
        });
        destinationData.imageUrls = imageUrls;
        destinationData.mainImage = imageUrls[0]; // First image as main image
      }
 
      // Generate unique ID if not provided
      if (!destinationData.id) {
        destinationData.id = uuidv4();
      }

      // Add timestamps
      destinationData.createdAt = new Date().toISOString();
      destinationData.updatedAt = new Date().toISOString();
      destinationData.status = destinationData.status || 'active';

      // Validate required fields
      const requiredFields = ['name', 'description', 'location'];
      const missingFields = requiredFields.filter(field => !destinationData[field]);

 

      // Save to Firebase
      const docRef = db.collection('destinations').doc(destinationData.id);
      await docRef.set(destinationData);

      console.log('Destination created successfully:', destinationData.id);

      res.status(201).json({
        success: true,
        message: 'Destination created successfully',
        data: destinationData
      });

    } catch (error) {
      console.error('Error creating destination:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create destination',
        error: error.message
      });
    }
  }

  // Get all destinations
  static async getAllDestinations(req, res) {
    try {
      const { status = 'active', limit = 50 } = req.query;

      let query = db.collection('destinations');
      
      // Temporarily remove the status filter to avoid index requirement
      // if (status !== 'all') {
      //   query = query.where('status', '==', status);
      // }
      
      query = query.orderBy('createdAt', 'desc').limit(parseInt(limit));

      const snapshot = await query.get();
      const destinations = [];

      snapshot.forEach(doc => {
        const data = doc.data();
        // Filter by status in code instead of database query
        if (status === 'all' || data.status === status) {
          destinations.push({
            id: doc.id,
            ...data
          });
        }
      });

      res.status(200).json({
        success: true,
        data: destinations,
        count: destinations.length
      });

    } catch (error) {
      console.error('Error fetching destinations:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch destinations',
        error: error.message
      });
    }
  }

  // Get destination by ID
  static async getDestinationById(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Destination ID is required'
        });
      }

      const docRef = db.collection('destinations').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Destination not found'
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
      console.error('Error fetching destination:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch destination',
        error: error.message
      });
    }
  }

  // Update destination with multiple images
  static async updateDestination(req, res) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Destination ID is required'
        });
      }

      // Handle multiple image uploads if present
      if (req.files && req.files.length > 0) {
        const newImageUrls = req.files.map(file => {
          return `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
        });
        
        // Get existing images
        const docRef = db.collection('destinations').doc(id);
        const existingDoc = await docRef.get();
        
        if (existingDoc.exists) {
          const existingData = existingDoc.data();
          const existingImages = existingData.imageUrls || [];
          
          // Combine existing and new images
          updateData.imageUrls = [...existingImages, ...newImageUrls];
          updateData.mainImage = updateData.mainImage || newImageUrls[0];
        } else {
          updateData.imageUrls = newImageUrls;
          updateData.mainImage = newImageUrls[0];
        }
      }

      // Add updated timestamp
      updateData.updatedAt = new Date().toISOString();

      const docRef = db.collection('destinations').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Destination not found'
        });
      }

      await docRef.update(updateData);
      const updatedDoc = await docRef.get();

      res.status(200).json({
        success: true,
        message: 'Destination updated successfully',
        data: {
          id: updatedDoc.id,
          ...updatedDoc.data()
        }
      });

    } catch (error) {
      console.error('Error updating destination:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update destination',
        error: error.message
      });
    }
  }

  // Delete destination
  static async deleteDestination(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Destination ID is required'
        });
      }

      const docRef = db.collection('destinations').doc(id);
      const doc = await docRef.get();

      if (!doc.exists) {
        return res.status(404).json({
          success: false,
          message: 'Destination not found'
        });
      }

      await docRef.delete();

      res.status(200).json({
        success: true,
        message: 'Destination deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting destination:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete destination',
        error: error.message
      });
    }
  }
}

module.exports = DestinationController;