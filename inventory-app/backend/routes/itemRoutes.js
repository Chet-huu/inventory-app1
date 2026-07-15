const express = require('express');
const router = express.Router();

const {
  listItems,
  getItem,
  createItem,
  updateItem,
  archiveItem,
  getItemHistory,
} = require('../controllers/itemController');
const { getItemQRCode, downloadItemQRCode, resolveScan } = require('../controllers/qrController');
const { protect, restrictTo } = require('../middleware/auth');
const {
  createItemRules,
  updateItemRules,
  mongoIdParamRules,
  listItemsQueryRules,
  scanTokenRules,
} = require('../middleware/validators');

// Every route below requires a valid session — nobody outside an approved
// admin/employee account can hit any of these, including the QR scan route.
router.use(protect);

router.get('/', listItemsQueryRules, listItems);
router.post('/', createItemRules, createItem);
router.get('/:id', mongoIdParamRules, getItem);
router.patch('/:id', updateItemRules, updateItem);
router.delete('/:id', mongoIdParamRules, restrictTo('admin'), archiveItem);

router.get('/:id/history', mongoIdParamRules, getItemHistory);
router.get('/:id/qrcode', mongoIdParamRules, getItemQRCode);
router.get('/:id/qrcode/download', mongoIdParamRules, downloadItemQRCode);

// What the physical/printed QR code actually resolves to when scanned.
// Restricted to admin/employee — anyone else scanning it hits a login wall
// instead of item data. restrictTo() is kept explicit here so this stays
// locked down even if more roles get added down the line.
router.get('/scan/:token', restrictTo('admin', 'employee'), scanTokenRules, resolveScan);

module.exports = router;
