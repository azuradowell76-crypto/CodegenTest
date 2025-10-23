const express = require('express');
const router = express.Router();
const stocktakingController = require('../controllers/stocktakingController');

// 库存盘点路由

// 获取盘点列表
router.get('/', stocktakingController.getStocktakingList);

// 获取盘点详情
router.get('/:id', stocktakingController.getStocktakingDetail);

// 获取盘点报告
router.get('/:id/report', stocktakingController.getStocktakingReport);

// 创建盘点计划
router.post('/', stocktakingController.createStocktaking);

// 开始盘点
router.post('/:id/start', stocktakingController.startStocktaking);

// 录入盘点数据
router.put('/:id/items/:item_id', stocktakingController.updateStocktakingItem);

// 完成盘点
router.post('/:id/complete', stocktakingController.completeStocktaking);

// 取消盘点
router.post('/:id/cancel', stocktakingController.cancelStocktaking);

module.exports = router;

