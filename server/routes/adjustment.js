const express = require('express');
const router = express.Router();
const adjustmentController = require('../controllers/adjustmentController');

// 库存调整路由

// 入库调整
router.post('/in', adjustmentController.stockIn);

// 出库调整
router.post('/out', adjustmentController.stockOut);

// 库存调拨
router.post('/transfer', adjustmentController.transfer);

// 批量调整
router.post('/batch', adjustmentController.batchAdjust);

// 获取调整记录
router.get('/logs', adjustmentController.getAdjustmentLogs);

module.exports = router;

