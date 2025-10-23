// 工具函数库

// 格式化金额显示
function formatCurrency(amount) {
    return '¥' + parseFloat(amount || 0).toFixed(2);
}

// 格式化日期时间
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// 格式化日期
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
}

// 显示消息提示
function showMessage(message, type = 'info', duration = 3000) {
    const toast = document.getElementById('messageToast');
    toast.textContent = message;
    toast.className = `message-toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, duration);
}

// 显示成功消息
function showSuccess(message, duration = 3000) {
    showMessage(message, 'success', duration);
}

// 显示错误消息
function showError(message, duration = 5000) {
    showMessage(message, 'error', duration);
}

// 显示警告消息
function showWarning(message, duration = 4000) {
    showMessage(message, 'warning', duration);
}

// 显示信息消息
function showInfo(message, duration = 3000) {
    showMessage(message, 'info', duration);
}

// 显示加载动画
function showLoading() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

// 隐藏加载动画
function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 节流函数
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 验证条码格式
function validateBarcode(barcode) {
    // 简单的条码验证，支持常见的条码格式
    const barcodeRegex = /^[0-9]{8,13}$/;
    return barcodeRegex.test(barcode);
}

// 验证价格格式
function validatePrice(price) {
    const priceRegex = /^\d+(\.\d{1,2})?$/;
    return priceRegex.test(price) && parseFloat(price) >= 0;
}

// 验证数量格式
function validateQuantity(quantity) {
    return Number.isInteger(Number(quantity)) && Number(quantity) > 0;
}

// 深拷贝对象
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => deepClone(item));
    if (typeof obj === 'object') {
        const clonedObj = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                clonedObj[key] = deepClone(obj[key]);
            }
        }
        return clonedObj;
    }
}

// 本地存储工具
const Storage = {
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('存储数据失败:', error);
            return false;
        }
    },
    
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('读取数据失败:', error);
            return defaultValue;
        }
    },
    
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('删除数据失败:', error);
            return false;
        }
    },
    
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('清空数据失败:', error);
            return false;
        }
    }
};

// 确认对话框
function confirm(message, callback) {
    if (window.confirm(message)) {
        callback();
    }
}

// 简单的模态框
function showModal(title, content, buttons = []) {
    // 这里可以实现一个自定义的模态框
    // 暂时使用浏览器原生的alert/confirm
    if (buttons.length === 0) {
        alert(title + '\n\n' + content);
    } else {
        const result = window.confirm(title + '\n\n' + content);
        if (buttons[0] && buttons[0].callback) {
            buttons[0].callback(result);
        }
    }
}

// 导出到CSV
function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
        showError('没有数据可导出');
        return;
    }
    
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 打印功能
function printContent(content) {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>打印</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .print-header { text-align: center; margin-bottom: 20px; }
                    .print-content { line-height: 1.6; }
                </style>
            </head>
            <body>
                <div class="print-content">${content}</div>
            </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// 键盘快捷键处理
function addKeyboardShortcut(key, callback, ctrlKey = false, altKey = false) {
    document.addEventListener('keydown', (e) => {
        if (e.key === key && e.ctrlKey === ctrlKey && e.altKey === altKey) {
            e.preventDefault();
            callback();
        }
    });
}

// 页面可见性检测
function onPageVisibilityChange(callback) {
    document.addEventListener('visibilitychange', () => {
        callback(!document.hidden);
    });
}
