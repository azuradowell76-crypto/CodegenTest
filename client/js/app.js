// 库存管理系统主应用脚本

class InventoryApp {
    constructor() {
        this.currentTab = 'dashboard';
        this.currentPage = 1;
        this.pageSize = 20;
        this.init();
    }

    // 初始化应用
    init() {
        this.bindEvents();
        this.loadDashboard();
        console.log('📦 库存管理系统已启动');
    }

    // 绑定事件
    bindEvents() {
        // 导航标签切换
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = e.currentTarget.dataset.tab;
                this.switchTab(tab);
            });
        });

        // 调整类型标签切换
        document.querySelectorAll('[data-adjustment-tab]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.adjustmentTab;
                this.switchAdjustmentTab(tab);
            });
        });

        // 表单提交事件
        this.bindFormEvents();
    }

    // 绑定表单事件
    bindFormEvents() {
        // 入库表单
        const stockInForm = document.getElementById('stock-in-form');
        if (stockInForm) {
            stockInForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleStockIn(new FormData(stockInForm));
            });
        }

        // 出库表单
        const stockOutForm = document.getElementById('stock-out-form');
        if (stockOutForm) {
            stockOutForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleStockOut(new FormData(stockOutForm));
            });
        }

        // 调拨表单
        const transferForm = document.getElementById('stock-transfer-form');
        if (transferForm) {
            transferForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleTransfer(new FormData(transferForm));
            });
        }
    }

    // 切换主标签
    switchTab(tab) {
        // 更新导航状态
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

        // 更新内容显示
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tab).classList.add('active');

        this.currentTab = tab;

        // 加载对应内容
        switch (tab) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'inventory':
                this.loadInventory();
                break;
            case 'adjustment':
                this.loadAdjustment();
                break;
            case 'stocktaking':
                this.loadStocktaking();
                break;
            case 'sync':
                this.loadSync();
                break;
        }
    }

    // 切换调整类型标签
    switchAdjustmentTab(tab) {
        // 更新标签状态
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-adjustment-tab="${tab}"]`).classList.add('active');

        // 更新表单显示
        document.querySelectorAll('.adjustment-form').forEach(form => {
            form.classList.remove('active');
        });
        document.getElementById(`adjustment-${tab}`).classList.add('active');
    }

    // 加载仪表盘
    async loadDashboard() {
        try {
            // 加载统计数据
            const stats = await this.apiCall('/api/inventory/stats');
            this.updateDashboardStats(stats.data.overview);

            // 加载预警信息
            const alerts = await this.apiCall('/api/inventory/alerts');
            this.updateAlertList(alerts.data);

            // 加载最近活动
            const logs = await this.apiCall('/api/adjustment/logs?limit=10');
            this.updateActivityList(logs.data.list);

        } catch (error) {
            console.error('加载仪表盘失败:', error);
            this.showMessage('加载仪表盘数据失败', 'error');
        }
    }

    // 更新仪表盘统计
    updateDashboardStats(stats) {
        document.getElementById('total-products').textContent = stats.total_products || 0;
        document.getElementById('total-quantity').textContent = stats.total_quantity || 0;
        document.getElementById('low-stock-count').textContent = stats.low_stock_count || 0;
        document.getElementById('total-value').textContent = `¥${(stats.total_value || 0).toLocaleString()}`;
    }

    // 更新预警列表
    updateAlertList(alerts) {
        const container = document.getElementById('alert-list');
        
        if (!alerts || alerts.length === 0) {
            container.innerHTML = '<div class="alert-item success"><div class="alert-icon"><i class="fas fa-check-circle"></i></div><div class="alert-content"><h4>暂无预警</h4><p>所有商品库存正常</p></div></div>';
            return;
        }

        const html = alerts.map(alert => {
            const alertClass = alert.alert_type === 'out_of_stock' ? 'danger' : 'warning';
            const icon = alert.alert_type === 'out_of_stock' ? 'fas fa-times-circle' : 'fas fa-exclamation-triangle';
            const title = alert.alert_type === 'out_of_stock' ? '缺货预警' : 
                         alert.alert_type === 'low_stock' ? '低库存预警' : '高库存预警';
            
            return `
                <div class="alert-item ${alertClass}">
                    <div class="alert-icon">
                        <i class="${icon}"></i>
                    </div>
                    <div class="alert-content">
                        <h4>${title}</h4>
                        <p>${alert.name} (${alert.sku}) - 当前库存: ${alert.available_quantity}</p>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    // 更新活动列表
    updateActivityList(activities) {
        const container = document.getElementById('activity-list');
        
        if (!activities || activities.length === 0) {
            container.innerHTML = '<div class="loading">暂无活动记录</div>';
            return;
        }

        const html = activities.map(activity => {
            const icon = this.getActivityIcon(activity.change_type);
            const time = new Date(activity.created_at).toLocaleString();
            
            return `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="${icon}"></i>
                    </div>
                    <div class="activity-content">
                        <h4>${activity.product_name} ${this.getChangeTypeText(activity.change_type)}</h4>
                        <p>${activity.reason} - ${time}</p>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }

    // 获取活动图标
    getActivityIcon(changeType) {
        const icons = {
            'in': 'fas fa-plus',
            'out': 'fas fa-minus',
            'adjust': 'fas fa-edit',
            'sync': 'fas fa-sync',
            'stocktaking': 'fas fa-clipboard-check',
            'transfer_in': 'fas fa-arrow-right',
            'transfer_out': 'fas fa-arrow-left'
        };
        return icons[changeType] || 'fas fa-exchange-alt';
    }

    // 获取变动类型文本
    getChangeTypeText(changeType) {
        const texts = {
            'in': '入库',
            'out': '出库',
            'adjust': '调整',
            'sync': '同步',
            'stocktaking': '盘点',
            'transfer_in': '调入',
            'transfer_out': '调出'
        };
        return texts[changeType] || '变动';
    }

    // 加载库存管理
    async loadInventory() {
        try {
            await this.loadInventoryList();
            await this.loadProductOptions();
        } catch (error) {
            console.error('加载库存管理失败:', error);
            this.showMessage('加载库存数据失败', 'error');
        }
    }

    // 加载库存列表
    async loadInventoryList(page = 1, search = '', category = '') {
        try {
            const params = new URLSearchParams({
                page,
                limit: this.pageSize,
                search,
                category
            });

            const response = await this.apiCall(`/api/inventory?${params}`);
            this.updateInventoryTable(response.data.list);
            this.updatePagination('inventory-pagination', response.data.pagination, (p) => this.loadInventoryList(p, search, category));

        } catch (error) {
            console.error('加载库存列表失败:', error);
            this.showMessage('加载库存列表失败', 'error');
        }
    }

    // 更新库存表格
    updateInventoryTable(inventoryList) {
        const tbody = document.getElementById('inventory-tbody');
        
        if (!inventoryList || inventoryList.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="loading">暂无库存数据</td></tr>';
            return;
        }

        const html = inventoryList.map(item => {
            const statusClass = item.stock_status;
            const statusText = {
                'normal': '正常',
                'low': '低库存',
                'high': '高库存',
                'out': '缺货'
            }[statusClass] || '正常';

            const updateTime = new Date(item.updated_at).toLocaleString();

            return `
                <tr>
                    <td>${item.sku}</td>
                    <td>${item.name}</td>
                    <td>${item.category}</td>
                    <td>${item.quantity}</td>
                    <td>${item.available_quantity}</td>
                    <td>${item.reserved_quantity}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>${updateTime}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="app.viewInventoryDetail(${item.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        tbody.innerHTML = html;
    }

    // 加载调整功能
    async loadAdjustment() {
        try {
            await this.loadProductOptions();
            await this.loadAdjustmentLogs();
        } catch (error) {
            console.error('加载调整功能失败:', error);
            this.showMessage('加载调整数据失败', 'error');
        }
    }

    // 加载商品选项
    async loadProductOptions() {
        try {
            const response = await this.apiCall('/api/inventory?limit=1000');
            const products = response.data.list;

            const selects = document.querySelectorAll('select[name="product_id"]');
            selects.forEach(select => {
                const options = products.map(product => 
                    `<option value="${product.product_id}">${product.name} (${product.sku})</option>`
                ).join('');
                select.innerHTML = '<option value="">选择商品</option>' + options;
            });

        } catch (error) {
            console.error('加载商品选项失败:', error);
        }
    }

    // 加载调整记录
    async loadAdjustmentLogs() {
        try {
            const response = await this.apiCall('/api/adjustment/logs?limit=20');
            this.updateAdjustmentLogsTable(response.data.list);

        } catch (error) {
            console.error('加载调整记录失败:', error);
            this.showMessage('加载调整记录失败', 'error');
        }
    }

    // 更新调整记录表格
    updateAdjustmentLogsTable(logs) {
        const tbody = document.getElementById('adjustment-logs-tbody');
        
        if (!logs || logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="loading">暂无调整记录</td></tr>';
            return;
        }

        const html = logs.map(log => {
            const time = new Date(log.created_at).toLocaleString();
            const changeClass = log.change_quantity > 0 ? 'success' : 'danger';
            
            return `
                <tr>
                    <td>${time}</td>
                    <td>${log.product_name} (${log.sku})</td>
                    <td>${log.warehouse_code}</td>
                    <td>${this.getChangeTypeText(log.change_type)}</td>
                    <td>${log.quantity_before}</td>
                    <td>${log.quantity_after}</td>
                    <td class="${changeClass}">${log.change_quantity > 0 ? '+' : ''}${log.change_quantity}</td>
                    <td>${log.reason || '-'}</td>
                    <td>${log.operator}</td>
                </tr>
            `;
        }).join('');

        tbody.innerHTML = html;
    }

    // 处理入库
    async handleStockIn(formData) {
        try {
            const data = Object.fromEntries(formData);
            const response = await this.apiCall('/api/adjustment/in', 'POST', data);
            
            this.showMessage('入库调整成功', 'success');
            document.getElementById('stock-in-form').reset();
            await this.loadAdjustmentLogs();
            
            if (this.currentTab === 'dashboard') {
                await this.loadDashboard();
            }

        } catch (error) {
            console.error('入库调整失败:', error);
            this.showMessage(error.message || '入库调整失败', 'error');
        }
    }

    // 处理出库
    async handleStockOut(formData) {
        try {
            const data = Object.fromEntries(formData);
            const response = await this.apiCall('/api/adjustment/out', 'POST', data);
            
            this.showMessage('出库调整成功', 'success');
            document.getElementById('stock-out-form').reset();
            await this.loadAdjustmentLogs();
            
            if (this.currentTab === 'dashboard') {
                await this.loadDashboard();
            }

        } catch (error) {
            console.error('出库调整失败:', error);
            this.showMessage(error.message || '出库调整失败', 'error');
        }
    }

    // 处理调拨
    async handleTransfer(formData) {
        try {
            const data = Object.fromEntries(formData);
            const response = await this.apiCall('/api/adjustment/transfer', 'POST', data);
            
            this.showMessage('库存调拨成功', 'success');
            document.getElementById('stock-transfer-form').reset();
            await this.loadAdjustmentLogs();
            
            if (this.currentTab === 'dashboard') {
                await this.loadDashboard();
            }

        } catch (error) {
            console.error('库存调拨失败:', error);
            this.showMessage(error.message || '库存调拨失败', 'error');
        }
    }

    // 加载盘点功能
    async loadStocktaking() {
        try {
            await this.loadStocktakingList();
        } catch (error) {
            console.error('加载盘点功能失败:', error);
            this.showMessage('加载盘点数据失败', 'error');
        }
    }

    // 加载盘点列表
    async loadStocktakingList() {
        try {
            const response = await this.apiCall('/api/stocktaking');
            this.updateStocktakingTable(response.data.list);

        } catch (error) {
            console.error('加载盘点列表失败:', error);
            this.showMessage('加载盘点列表失败', 'error');
        }
    }

    // 更新盘点表格
    updateStocktakingTable(stocktakingList) {
        const tbody = document.getElementById('stocktaking-tbody');
        
        if (!stocktakingList || stocktakingList.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="loading">暂无盘点记录</td></tr>';
            return;
        }

        const html = stocktakingList.map(item => {
            const createTime = new Date(item.created_at).toLocaleString();
            const statusText = {
                'planning': '计划中',
                'in_progress': '进行中',
                'completed': '已完成',
                'cancelled': '已取消'
            }[item.status] || item.status;

            const typeText = item.type === 'full' ? '全盘' : '抽盘';

            return `
                <tr>
                    <td>${item.stocktaking_no}</td>
                    <td>${item.title}</td>
                    <td>${typeText}</td>
                    <td><span class="status-badge ${item.status}">${statusText}</span></td>
                    <td>${item.total_items || 0}</td>
                    <td>${item.counted_items || 0}</td>
                    <td>${item.difference_items || 0}</td>
                    <td>${createTime}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="app.viewStocktakingDetail(${item.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        tbody.innerHTML = html;
    }

    // 加载同步功能
    async loadSync() {
        try {
            await this.loadSyncStatus();
        } catch (error) {
            console.error('加载同步功能失败:', error);
            this.showMessage('加载同步数据失败', 'error');
        }
    }

    // 加载同步状态
    async loadSyncStatus() {
        try {
            // 这里应该调用同步状态API，暂时模拟数据
            const mockStatus = {
                service_running: true,
                active_jobs: 2,
                configs: [
                    {
                        id: 1,
                        name: '默认自动同步',
                        type: 'auto',
                        status: 'active',
                        last_sync_time: new Date().toISOString(),
                        sync_interval: 3600,
                        next_sync: '2024-01-01 15:00:00'
                    }
                ]
            };

            this.updateSyncStatus(mockStatus);
            this.updateSyncConfigTable(mockStatus.configs);

        } catch (error) {
            console.error('加载同步状态失败:', error);
            this.showMessage('加载同步状态失败', 'error');
        }
    }

    // 更新同步状态
    updateSyncStatus(status) {
        const container = document.getElementById('sync-status');
        
        const html = `
            <div class="sync-status-item">
                <span class="sync-status-label">服务状态</span>
                <span class="sync-status-value">
                    <span class="status-badge ${status.service_running ? 'active' : 'inactive'}">
                        ${status.service_running ? '运行中' : '已停止'}
                    </span>
                </span>
            </div>
            <div class="sync-status-item">
                <span class="sync-status-label">活跃任务</span>
                <span class="sync-status-value">${status.active_jobs} 个</span>
            </div>
        `;

        container.innerHTML = html;
    }

    // 更新同步配置表格
    updateSyncConfigTable(configs) {
        const tbody = document.getElementById('sync-config-tbody');
        
        if (!configs || configs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="loading">暂无同步配置</td></tr>';
            return;
        }

        const html = configs.map(config => {
            const lastSync = config.last_sync_time ? new Date(config.last_sync_time).toLocaleString() : '-';
            const nextSync = config.next_sync || '-';
            const interval = config.sync_interval ? `${config.sync_interval}秒` : '-';
            const typeText = config.type === 'auto' ? '自动' : '手动';

            return `
                <tr>
                    <td>${config.name}</td>
                    <td>${typeText}</td>
                    <td>${config.source_system || '-'}</td>
                    <td>${interval}</td>
                    <td>${lastSync}</td>
                    <td>${nextSync}</td>
                    <td><span class="status-badge ${config.status}">${config.status === 'active' ? '启用' : '禁用'}</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="app.manualSyncConfig(${config.id})">
                            <i class="fas fa-sync"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        tbody.innerHTML = html;
    }

    // 更新分页
    updatePagination(containerId, pagination, onPageChange) {
        const container = document.getElementById(containerId);
        if (!container || !pagination) return;

        const { page, pages, total } = pagination;
        let html = '';

        // 上一页
        html += `<button ${page <= 1 ? 'disabled' : ''} onclick="(${onPageChange})(${page - 1})">上一页</button>`;

        // 页码
        for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) {
            html += `<button class="${i === page ? 'active' : ''}" onclick="(${onPageChange})(${i})">${i}</button>`;
        }

        // 下一页
        html += `<button ${page >= pages ? 'disabled' : ''} onclick="(${onPageChange})(${page + 1})">下一页</button>`;

        container.innerHTML = html;
    }

    // API调用
    async apiCall(url, method = 'GET', data = null) {
        try {
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                }
            };

            if (data) {
                options.body = JSON.stringify(data);
            }

            const response = await fetch(url, options);
            const result = await response.json();

            if (!result.success) {
                throw new Error(result.message || '请求失败');
            }

            return result;

        } catch (error) {
            console.error('API调用失败:', error);
            throw error;
        }
    }

    // 显示消息
    showMessage(message, type = 'info') {
        const container = document.getElementById('message-container');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;

        container.appendChild(messageDiv);

        // 3秒后自动移除
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.parentNode.removeChild(messageDiv);
            }
        }, 3000);
    }

    // 手动同步
    async manualSync() {
        try {
            this.showMessage('正在执行手动同步...', 'info');
            // 这里应该调用手动同步API
            setTimeout(() => {
                this.showMessage('手动同步完成', 'success');
            }, 2000);

        } catch (error) {
            console.error('手动同步失败:', error);
            this.showMessage('手动同步失败', 'error');
        }
    }

    // 手动同步指定配置
    async manualSyncConfig(configId) {
        try {
            this.showMessage(`正在同步配置 ${configId}...`, 'info');
            // 这里应该调用指定配置的同步API
            setTimeout(() => {
                this.showMessage('同步完成', 'success');
            }, 2000);

        } catch (error) {
            console.error('同步失败:', error);
            this.showMessage('同步失败', 'error');
        }
    }

    // 查看库存详情
    viewInventoryDetail(id) {
        this.showMessage(`查看库存详情 ${id}`, 'info');
        // 这里可以实现详情弹窗
    }

    // 查看盘点详情
    viewStocktakingDetail(id) {
        this.showMessage(`查看盘点详情 ${id}`, 'info');
        // 这里可以实现详情弹窗
    }
}

// 搜索库存
function searchInventory() {
    const search = document.getElementById('search-input').value;
    const category = document.getElementById('category-filter').value;
    app.loadInventoryList(1, search, category);
}

// 创建应用实例
const app = new InventoryApp();

// 全局函数
window.app = app;
window.searchInventory = searchInventory;

