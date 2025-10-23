const fs = require('fs').promises;
const path = require('path');
const { backupDatabase } = require('../config/database');
const { allQuery, runQuery } = require('../config/database');
const logger = require('../utils/logger');

const BACKUP_DIR = process.env.BACKUP_DIR || path.join(__dirname, '../backups');

/**
 * 确保备份目录存在
 */
async function ensureBackupDir() {
    try {
        await fs.mkdir(BACKUP_DIR, { recursive: true });
    } catch (error) {
        logger.error('创建备份目录失败:', error);
        throw error;
    }
}

/**
 * 生成备份文件名
 */
function generateBackupFilename(type = 'manual') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    return `cashier_backup_${type}_${timestamp}.db`;
}

/**
 * 创建数据库备份
 */
async function createBackup(options = {}) {
    const { type = 'manual', createdBy = null } = options;
    
    try {
        await ensureBackupDir();
        
        const filename = generateBackupFilename(type);
        const backupPath = path.join(BACKUP_DIR, filename);
        
        // 执行数据库备份
        await backupDatabase(backupPath);
        
        // 获取文件大小
        const stats = await fs.stat(backupPath);
        const fileSize = stats.size;
        
        // 记录备份信息到数据库
        const result = await runQuery(`
            INSERT INTO backup_records (filename, file_path, file_size, backup_type, status, created_by)
            VALUES (?, ?, ?, ?, 'completed', ?)
        `, [filename, backupPath, fileSize, type, createdBy]);
        
        logger.info('备份创建成功', {
            id: result.lastID,
            filename,
            fileSize,
            type,
            createdBy
        });
        
        // 清理旧备份文件
        await cleanupOldBackups();
        
        return {
            id: result.lastID,
            filename,
            filePath: backupPath,
            fileSize,
            type,
            createdAt: new Date().toISOString()
        };
        
    } catch (error) {
        logger.error('创建备份失败:', error);
        
        // 记录失败信息
        if (createdBy) {
            try {
                await runQuery(`
                    INSERT INTO backup_records (filename, file_path, backup_type, status, error_message, created_by)
                    VALUES (?, ?, ?, 'failed', ?, ?)
                `, ['', '', type, error.message, createdBy]);
            } catch (dbError) {
                logger.error('记录备份失败信息时出错:', dbError);
            }
        }
        
        throw error;
    }
}

/**
 * 导出数据为JSON格式
 */
async function exportDataAsJSON() {
    try {
        const exportData = {};
        
        // 导出所有表的数据
        const tables = [
            'users', 'roles', 'permissions', 'role_permissions',
            'categories', 'products', 'sales_orders', 'sales_order_items',
            'stock_movements', 'system_configs'
        ];
        
        for (const table of tables) {
            try {
                const data = await allQuery(`SELECT * FROM ${table}`);
                exportData[table] = data;
                logger.info(`导出表 ${table}: ${data.length} 条记录`);
            } catch (error) {
                logger.warn(`导出表 ${table} 失败:`, error.message);
                exportData[table] = [];
            }
        }
        
        // 添加导出元数据
        exportData._metadata = {
            exportTime: new Date().toISOString(),
            version: '1.0.0',
            source: 'cashier-system'
        };
        
        return exportData;
        
    } catch (error) {
        logger.error('导出JSON数据失败:', error);
        throw error;
    }
}

/**
 * 创建JSON格式备份
 */
async function createJSONBackup(options = {}) {
    const { createdBy = null } = options;
    
    try {
        await ensureBackupDir();
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `cashier_export_${timestamp}.json`;
        const backupPath = path.join(BACKUP_DIR, filename);
        
        // 导出数据
        const exportData = await exportDataAsJSON();
        
        // 写入文件
        await fs.writeFile(backupPath, JSON.stringify(exportData, null, 2), 'utf8');
        
        // 获取文件大小
        const stats = await fs.stat(backupPath);
        const fileSize = stats.size;
        
        // 记录备份信息
        const result = await runQuery(`
            INSERT INTO backup_records (filename, file_path, file_size, backup_type, status, created_by)
            VALUES (?, ?, ?, 'json_export', 'completed', ?)
        `, [filename, backupPath, fileSize, createdBy]);
        
        logger.info('JSON备份创建成功', {
            id: result.lastID,
            filename,
            fileSize
        });
        
        return {
            id: result.lastID,
            filename,
            filePath: backupPath,
            fileSize,
            type: 'json_export',
            createdAt: new Date().toISOString()
        };
        
    } catch (error) {
        logger.error('创建JSON备份失败:', error);
        throw error;
    }
}

/**
 * 获取备份列表
 */
async function getBackupList(limit = 50, offset = 0) {
    try {
        const backups = await allQuery(`
            SELECT br.*, u.username as created_by_username
            FROM backup_records br
            LEFT JOIN users u ON br.created_by = u.id
            ORDER BY br.created_at DESC
            LIMIT ? OFFSET ?
        `, [limit, offset]);
        
        // 检查文件是否仍然存在
        for (const backup of backups) {
            try {
                await fs.access(backup.file_path);
                backup.file_exists = true;
            } catch {
                backup.file_exists = false;
            }
        }
        
        return backups;
        
    } catch (error) {
        logger.error('获取备份列表失败:', error);
        throw error;
    }
}

/**
 * 删除备份文件
 */
async function deleteBackup(backupId, userId) {
    try {
        // 获取备份信息
        const backup = await allQuery('SELECT * FROM backup_records WHERE id = ?', [backupId]);
        if (!backup || backup.length === 0) {
            throw new Error('备份记录不存在');
        }
        
        const backupRecord = backup[0];
        
        // 删除物理文件
        try {
            await fs.unlink(backupRecord.file_path);
            logger.info('备份文件已删除', { filePath: backupRecord.file_path });
        } catch (error) {
            logger.warn('删除备份文件失败（可能已不存在）:', error.message);
        }
        
        // 删除数据库记录
        await runQuery('DELETE FROM backup_records WHERE id = ?', [backupId]);
        
        logger.audit('BACKUP_DELETE', {
            backupId,
            filename: backupRecord.filename,
            deletedBy: userId
        });
        
        return true;
        
    } catch (error) {
        logger.error('删除备份失败:', error);
        throw error;
    }
}

/**
 * 清理旧备份文件
 */
async function cleanupOldBackups() {
    try {
        const retentionDays = parseInt(process.env.BACKUP_RETENTION_DAYS) || 30;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
        
        // 查询需要清理的备份
        const oldBackups = await allQuery(`
            SELECT * FROM backup_records 
            WHERE created_at < ? AND status = 'completed'
        `, [cutoffDate.toISOString()]);
        
        let cleanedCount = 0;
        
        for (const backup of oldBackups) {
            try {
                // 删除物理文件
                await fs.unlink(backup.file_path);
                
                // 删除数据库记录
                await runQuery('DELETE FROM backup_records WHERE id = ?', [backup.id]);
                
                cleanedCount++;
                logger.info('清理旧备份文件', { filename: backup.filename });
                
            } catch (error) {
                logger.warn('清理备份文件失败:', {
                    filename: backup.filename,
                    error: error.message
                });
            }
        }
        
        if (cleanedCount > 0) {
            logger.info(`清理完成，删除了 ${cleanedCount} 个旧备份文件`);
        }
        
        return cleanedCount;
        
    } catch (error) {
        logger.error('清理旧备份失败:', error);
        return 0;
    }
}

/**
 * 获取备份统计信息
 */
async function getBackupStats() {
    try {
        const stats = await allQuery(`
            SELECT 
                COUNT(*) as total_backups,
                SUM(file_size) as total_size,
                COUNT(CASE WHEN backup_type = 'manual' THEN 1 END) as manual_backups,
                COUNT(CASE WHEN backup_type = 'scheduled' THEN 1 END) as scheduled_backups,
                COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_backups
            FROM backup_records
        `);
        
        return stats[0] || {
            total_backups: 0,
            total_size: 0,
            manual_backups: 0,
            scheduled_backups: 0,
            failed_backups: 0
        };
        
    } catch (error) {
        logger.error('获取备份统计失败:', error);
        throw error;
    }
}

module.exports = {
    createBackup,
    createJSONBackup,
    exportDataAsJSON,
    getBackupList,
    deleteBackup,
    cleanupOldBackups,
    getBackupStats
};
