class LogSystem {
    constructor() {
        this.logs = []; // 仅内存临时存储，不持久化
        this.autoScroll = true; // 默认开启，不可关闭
        this.currentFilter = 'all';
        this.maxLogs = 20; // 最多显示20条日志
        this.stats = {
            total: 0,
            error: 0,
            warning: 0,
            success: 0,
            info: 0
        };
        this.pollingInterval = null;
        this.timeouts = new Set(); // 用于管理所有定时器
        
        this.init();
        this.startPolling();
    }

    init() {
        this.logContainer = document.getElementById('logContainer');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.updateStatus('connecting');
        
        // 初始化时立即尝试获取日志
        this.fetchLogs().then(() => {
            this.updateStatus('connected');
        }).catch(() => {
            this.updateStatus('disconnected');
        });
    }

    // 清理资源
    destroy() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
        }
        this.timeouts.forEach(timeout => clearTimeout(timeout));
        this.timeouts.clear();
    }

    updateStatus(status) {
        const statusDot = this.statusIndicator.querySelector('.status-dot');
        const statusText = this.statusIndicator.querySelector('.status-text');
        
        statusDot.className = `status-dot ${status}`;
        
        switch(status) {
            case 'connected':
                statusText.textContent = '已连接';
                break;
            case 'disconnected':
                statusText.textContent = '连接断开';
                break;
            default:
                statusText.textContent = '连接中...';
        }
    }

    async startPolling() {
        // 更频繁的轮询以实现更好的实时性
        this.pollingInterval = setInterval(async () => {
            try {
                await this.fetchLogs();
                this.updateStatus('connected');
            } catch (error) {
                console.error('获取日志失败:', error);
                this.updateStatus('disconnected');
            }
        }, 1000); // 改为1秒轮询一次
    }

    async fetchLogs() {
        try {
            // 每次获取最新的20条日志进行临时显示
            const response = await fetch('/api/logs?limit=20');
            if (response.ok) {
                const newLogs = await response.json();
                
                if (newLogs.length > 0) {
                    // 直接替换当前日志列表，不保留历史
                    this.logs = newLogs.map(log => ({
                        ...log,
                        isNew: true
                    }));
                    
                    // 重新计算统计信息
                    this.recalculateStats();
                    
                    // 按时间戳排序，确保最新的在前面
                    this.logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                    
                    this.renderLogs();
                    
                    // 1.5秒后移除新日志标记
                    this.logs.forEach(log => {
                        const timeout = setTimeout(() => {
                            log.isNew = false;
                            this.renderLogs();
                        }, 1500);
                        this.timeouts.add(timeout);
                    });
                }
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
        } catch (error) {
            console.log('API暂不可用:', error.message);
            throw error;
        }
    }

    // 重新计算统计信息
    recalculateStats() {
        this.stats = {
            total: this.logs.length,
            error: this.logs.filter(log => log.level === 'error').length,
            warning: this.logs.filter(log => log.level === 'warning').length,
            success: this.logs.filter(log => log.level === 'success').length,
            info: this.logs.filter(log => log.level === 'info').length
        };
        this.updateStatsDisplay();
    }


    // 过滤日志 - 唯一保留的用户交互功能
    filterLogs() {
        const filter = document.getElementById('levelFilter').value;
        this.currentFilter = filter;
        this.renderLogs();
    }

    updateStatsDisplay() {
        document.getElementById('totalCount').textContent = this.stats.total;
        document.getElementById('errorCount').textContent = this.stats.error;
        document.getElementById('warningCount').textContent = this.stats.warning;
    }

    renderLogs() {
        const filteredLogs = this.currentFilter === 'all' 
            ? this.logs 
            : this.logs.filter(log => log.level === this.currentFilter);

        if (filteredLogs.length === 0) {
            this.logContainer.innerHTML = `
                <div class="log-placeholder">
                    <div class="placeholder-icon">📝</div>
                    <p>暂无${this.currentFilter === 'all' ? '' : this.currentFilter}日志</p>
                    <small>脚本推送的日志将在这里显示</small>
                </div>
            `;
            return;
        }

        // 显示过滤后的日志，最多20条
        const displayLogs = filteredLogs.slice(0, this.maxLogs);
        const logsHtml = displayLogs.map(log => this.createLogElement(log)).join('');
        this.logContainer.innerHTML = logsHtml;

        // 自动滚动功能 - 始终滚动到顶部显示最新日志
        if (this.autoScroll) {
            this.logContainer.scrollTop = 0;
        }
    }

    createLogElement(log) {
        const icons = {
            info: 'ℹ️',
            success: '✅',
            warning: '⚠️',
            error: '❌'
        };

        const time = new Date(log.timestamp).toLocaleString('zh-CN', {
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        const newLogClass = log.isNew ? ' new-log' : '';

        return `
            <div class="log-item ${log.level}${newLogClass}">
                <div class="log-icon">${icons[log.level] || 'ℹ️'}</div>
                <div class="log-content">
                    <div class="log-time">
                        ${time}
                        <span class="log-level ${log.level}">${log.level}</span>
                    </div>
                    <div class="log-message">${this.escapeHtml(log.message)}</div>
                </div>
            </div>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

}

// 全局函数 - 只保留日志级别筛选功能
function filterLogs() {
    window.logSystem?.filterLogs();
}

// 初始化系统
document.addEventListener('DOMContentLoaded', () => {
    window.logSystem = new LogSystem();
    
    // 页面卸载时清理资源
    window.addEventListener('beforeunload', () => {
        window.logSystem?.destroy();
    });
});
