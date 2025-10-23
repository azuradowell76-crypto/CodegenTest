const cron = require('node-cron');
const { createBackup } = require('../services/backupService');
const logger = require('./logger');

/**
 * 启动定时备份任务
 */
function scheduleBackups() {
    const schedule = process.env.BACKUP_SCHEDULE || '0 2 * * *'; // 默认每天凌晨2点
    
    logger.info('启动定时备份任务', { schedule });
    
    cron.schedule(schedule, async () => {
        try {
            logger.info('开始执行定时备份...');
            
            const result = await createBackup({
                type: 'scheduled',
                createdBy: null // 系统自动备份
            });
            
            logger.info('定时备份完成', {
                filename: result.filename,
                fileSize: result.fileSize
            });
            
        } catch (error) {
            logger.error('定时备份失败:', error);
        }
    }, {
        scheduled: true,
        timezone: "Asia/Shanghai"
    });
    
    logger.info('定时备份任务已启动');
}

/**
 * 停止所有定时任务
 */
function stopScheduledTasks() {
    cron.getTasks().forEach((task, name) => {
        task.stop();
        logger.info(`定时任务已停止: ${name}`);
    });
}

module.exports = {
    scheduleBackups,
    stopScheduledTasks
};
