const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');

// 库存管理路由

// 获取库存列表
router.get('/', inventoryController.getInventoryList);

// 获取库存统计信息
router.get('/stats', inventoryController.getInventoryStats);

// 获取库存预警信息
router.get('/alerts', inventoryController.getInventoryAlerts);

// 获取单个库存详情
router.get('/:id', inventoryController.getInventoryDetail);

// 创建库存记录
router.post('/', inventoryController.createInventory);

// 更新库存信息
router.put('/:id', inventoryController.updateInventory);

// 删除库存记录
router.delete('/:id', inventoryController.deleteInventory);

module.exports = router;

