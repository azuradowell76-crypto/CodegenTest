const express = require('express');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const {
    createBackup,
    createJSONBackup,
    getBackupList,
    deleteBackup,
    getBackupStats
} = require('../services/backupService');
const logger = require('../utils/logger');

const router = express.Router();

// 所有备份相关操作都需要认证
router.use(authenticateToken);

/**
 * 创建手动备份
 */
router.post('/create', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const result = await createBackup({
            type: 'manual',
            createdBy: req.user.id
        });

        logger.audit('BACKUP_CREATE', {
            backupId: result.id,
            filename: result.filename,
            type: 'manual',
            createdBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '备份创建成功',
            backup: result
        });

    } catch (error) {
        logger.error('创建备份失败:', error);
        res.status(500).json({
            error: '创建备份失败',
            details: error.message
        });
    }
});

/**
 * 创建JSON格式备份
 */
router.post('/export-json', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const result = await createJSONBackup({
            createdBy: req.user.id
        });

        logger.audit('BACKUP_EXPORT_JSON', {
            backupId: result.id,
            filename: result.filename,
            createdBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: 'JSON备份创建成功',
            backup: result
        });

    } catch (error) {
        logger.error('创建JSON备份失败:', error);
        res.status(500).json({
            error: '创建JSON备份失败',
            details: error.message
        });
    }
});

/**
 * 获取备份列表
 */
router.get('/list', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const backups = await getBackupList(limit, offset);

        res.json({
            backups,
            pagination: {
                page,
                limit,
                total: backups.length
            }
        });

    } catch (error) {
        logger.error('获取备份列表失败:', error);
        res.status(500).json({
            error: '获取备份列表失败',
            details: error.message
        });
    }
});

/**
 * 获取备份统计信息
 */
router.get('/stats', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const stats = await getBackupStats();

        res.json({
            stats: {
                totalBackups: stats.total_backups,
                totalSize: stats.total_size,
                manualBackups: stats.manual_backups,
                scheduledBackups: stats.scheduled_backups,
                failedBackups: stats.failed_backups
            }
        });

    } catch (error) {
        logger.error('获取备份统计失败:', error);
        res.status(500).json({
            error: '获取备份统计失败',
            details: error.message
        });
    }
});

/**
 * 下载备份文件
 */
router.get('/download/:id', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const backupId = parseInt(req.params.id);
        
        // 这里应该从数据库获取备份文件信息
        // 为了简化，我们先返回一个基本的响应
        res.json({
            message: '下载功能待实现',
            backupId
        });

    } catch (error) {
        logger.error('下载备份失败:', error);
        res.status(500).json({
            error: '下载备份失败',
            details: error.message
        });
    }
});

/**
 * 删除备份
 */
router.delete('/:id', requirePermission('system', 'backup'), async (req, res) => {
    try {
        const backupId = parseInt(req.params.id);
        
        await deleteBackup(backupId, req.user.id);

        logger.audit('BACKUP_DELETE', {
            backupId,
            deletedBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '备份删除成功'
        });

    } catch (error) {
        logger.error('删除备份失败:', error);
        res.status(500).json({
            error: '删除备份失败',
            details: error.message
        });
    }
});

/**
 * 恢复数据库（危险操作，需要额外确认）
 */
router.post('/restore/:id', requirePermission('system', 'restore'), async (req, res) => {
    try {
        const backupId = parseInt(req.params.id);
        const { confirmRestore } = req.body;

        if (!confirmRestore) {
            return res.status(400).json({
                error: '请确认恢复操作',
                message: '数据恢复是危险操作，将覆盖当前所有数据，请设置 confirmRestore: true 确认'
            });
        }

        // 这里应该实现数据恢复逻辑
        // 为了安全起见，暂时返回提示信息
        logger.warn('数据恢复请求', {
            backupId,
            requestedBy: req.user.id,
            username: req.user.username,
            ip: req.ip
        });

        res.json({
            message: '数据恢复功能待实现',
            warning: '此操作将覆盖所有当前数据，请谨慎操作'
        });

    } catch (error) {
        logger.error('数据恢复失败:', error);
        res.status(500).json({
            error: '数据恢复失败',
            details: error.message
        });
    }
});

module.exports = router;
