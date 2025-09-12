const express = require('express');
const router = express.Router();
const DestinationController = require('../controller/destinationController');
const upload = require('../middleware/uploadArray');

// Create a new destination with multiple images
router.post('/', upload.array('images', 10), DestinationController.createDestination);

// Get all destinations
router.get('/', DestinationController.getAllDestinations);

// Get destination by ID
router.get('/:id', DestinationController.getDestinationById);

// Update destination with additional images
router.put('/:id', upload.array('images', 10), DestinationController.updateDestination);

// Delete destination
router.delete('/:id', DestinationController.deleteDestination);

module.exports = router;