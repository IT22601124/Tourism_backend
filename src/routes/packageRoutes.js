
const express = require('express');
const router = express.Router();
const PackageController = require('../controller/packageController');
const upload = require('../middleware/uploads');


router.post('/', upload.single('image'), PackageController.createPackage);
router.get('/search', PackageController.searchPackages);
router.get('/category/:category', PackageController.getPackagesByCategory);
router.get('/', PackageController.getAllPackages);
router.get('/:id', PackageController.getPackageById);
router.put('/:id', PackageController.updatePackage);
router.patch('/:id/status', PackageController.togglePackageStatus);
router.delete('/:id', PackageController.deletePackage);

module.exports = router;