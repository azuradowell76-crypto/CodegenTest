// 销售报表统计系统前端应用
new Vue({
    el: '#app',
    data() {
        return {
            // 当前激活的菜单
            activeMenu: 'overview',
            
            // 加载状态
            loading: false,
            
            // 数据存储
            overview: {},
            dailyData: [],
            weeklyData: [],
            monthlyData: [],
            hotProductsData: [],
            categoryData: [],
            trendData: [],
            
            // 查询参数
            dateRange: [],
            hotProductsDays: 30,
            
            // 图表实例
            trendChart: null,
            categoryChart: null,
            salesTrendChart: null
        };
    },
    
    filters: {
        // 货币格式化
        currency(value) {
            if (!value && value !== 0) return '¥0.00';
            return '¥' + parseFloat(value).toLocaleString('zh-CN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
    },
    
    mounted() {
        this.initApp();
    },
    
    methods: {
        // 初始化应用
        async initApp() {
            console.log('📊 销售报表统计系统启动中...');
            
            // 设置默认日期范围（最近7天）
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - 7);
            this.dateRange = [startDate, endDate];
            
            // 加载初始数据
            await this.loadOverviewData();
            await this.loadTrendData();
            
            console.log('✅ 系统初始化完成');
        },
        
        // 菜单选择处理
        async handleMenuSelect(key) {
            this.activeMenu = key;
            
            // 根据选择的菜单加载对应数据
            switch (key) {
                case 'overview':
                    await this.loadOverviewData();
                    await this.loadTrendData();
                    break;
                case 'daily':
                    await this.loadDailyReport();
                    break;
                case 'weekly':
                    await this.loadWeeklyReport();
                    break;
                case 'monthly':
                    await this.loadMonthlyReport();
                    break;
                case 'hot-products':
                    await this.loadHotProducts();
                    break;
                case 'category':
                    await this.loadCategoryData();
                    break;
                case 'trend':
                    await this.loadSalesTrendData();
                    break;
            }
        },
        
        // 刷新数据
        async refreshData() {
            this.$message.info('正在刷新数据...');
            await this.handleMenuSelect(this.activeMenu);
            this.$message.success('数据刷新完成');
        },
        
        // 加载销售概览数据
        async loadOverviewData() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/overview');
                
                if (response.data.status === 'success') {
                    this.overview = response.data.data;
                } else {
                    this.$message.error('加载概览数据失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载概览数据失败:', error);
                this.$message.error('加载概览数据失败，请检查网络连接');
                
                // 使用模拟数据
                this.overview = {
                    today: { today_revenue: 18597, today_orders: 3, today_customers: 3 },
                    yesterday: { yesterday_revenue: 21446, yesterday_orders: 4, yesterday_customers: 4 },
                    thisMonth: { month_revenue: 18597, month_orders: 3, month_customers: 3 }
                };
            } finally {
                this.loading = false;
            }
        },
        
        // 加载日销售报表
        async loadDailyReport() {
            try {
                this.loading = true;
                let params = {};
                
                if (this.dateRange && this.dateRange.length === 2) {
                    params.startDate = this.formatDate(this.dateRange[0]);
                    params.endDate = this.formatDate(this.dateRange[1]);
                }
                
                const response = await axios.get('/api/reports/daily', { params });
                
                if (response.data.status === 'success') {
                    this.dailyData = response.data.data;
                } else {
                    this.$message.error('加载日报表失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载日报表失败:', error);
                this.$message.error('加载日报表失败，请检查网络连接');
                
                // 使用模拟数据
                this.dailyData = [
                    { report_date: '2024-10-23', order_count: 3, customer_count: 3, total_revenue: 18597, avg_order_value: 6199, total_discount: 300 },
                    { report_date: '2024-10-22', order_count: 4, customer_count: 4, total_revenue: 21446, avg_order_value: 5361.5, total_discount: 950 }
                ];
            } finally {
                this.loading = false;
            }
        },
        
        // 加载周销售报表
        async loadWeeklyReport() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/weekly');
                
                if (response.data.status === 'success') {
                    this.weeklyData = response.data.data;
                } else {
                    this.$message.error('加载周报表失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载周报表失败:', error);
                this.$message.error('加载周报表失败，请检查网络连接');
                
                // 使用模拟数据
                this.weeklyData = [
                    { week_label: '2024年第43周', order_count: 7, total_revenue: 40043, avg_order_value: 5720.43 },
                    { week_label: '2024年第42周', order_count: 4, total_revenue: 23897, avg_order_value: 5974.25 }
                ];
            } finally {
                this.loading = false;
            }
        },
        
        // 加载月销售报表
        async loadMonthlyReport() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/monthly');
                
                if (response.data.status === 'success') {
                    this.monthlyData = response.data.data;
                } else {
                    this.$message.error('加载月报表失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载月报表失败:', error);
                this.$message.error('加载月报表失败，请检查网络连接');
                
                // 使用模拟数据
                this.monthlyData = [
                    { month_label: '2024年10月', order_count: 11, total_revenue: 63940, avg_order_value: 5812.73 },
                    { month_label: '2024年09月', order_count: 3, total_revenue: 11636, avg_order_value: 3878.67 }
                ];
            } finally {
                this.loading = false;
            }
        },
        
        // 加载热销商品数据
        async loadHotProducts() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/hot-products', {
                    params: { days: this.hotProductsDays }
                });
                
                if (response.data.status === 'success') {
                    this.hotProductsData = response.data.data;
                } else {
                    this.$message.error('加载热销商品失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载热销商品失败:', error);
                this.$message.error('加载热销商品失败，请检查网络连接');
                
                // 使用模拟数据
                this.hotProductsData = [
                    { name: 'iPhone 15 Pro', category: '手机', price: 7999, total_sold: 2, total_revenue: 15998, order_count: 2, profit_margin: 31.25 },
                    { name: 'MacBook Air M2', category: '笔记本', price: 8999, total_revenue: 17998, order_count: 2, profit_margin: 27.78 },
                    { name: 'AirPods Pro', category: '耳机', price: 1899, total_sold: 2, total_revenue: 3798, order_count: 2, profit_margin: 57.87 }
                ];
            } finally {
                this.loading = false;
            }
        },
        
        // 加载分类数据
        async loadCategoryData() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/category');
                
                if (response.data.status === 'success') {
                    this.categoryData = response.data.data;
                    this.$nextTick(() => {
                        this.renderCategoryChart();
                    });
                } else {
                    this.$message.error('加载分类数据失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载分类数据失败:', error);
                this.$message.error('加载分类数据失败，请检查网络连接');
                
                // 使用模拟数据
                this.categoryData = [
                    { category: '手机', total_revenue: 23997, total_sold: 3 },
                    { category: '笔记本', total_revenue: 26997, total_sold: 2 },
                    { category: '耳机', total_revenue: 6097, total_sold: 3 }
                ];
                this.$nextTick(() => {
                    this.renderCategoryChart();
                });
            } finally {
                this.loading = false;
            }
        },
        
        // 加载趋势数据
        async loadTrendData() {
            try {
                const response = await axios.get('/api/reports/trend');
                
                if (response.data.status === 'success') {
                    this.trendData = response.data.data;
                } else {
                    console.warn('加载趋势数据失败:', response.data.message);
                    // 使用模拟数据
                    this.trendData = [
                        { date: '2024-10-21', revenue: 13885, order_count: 4 },
                        { date: '2024-10-22', revenue: 21446, order_count: 4 },
                        { date: '2024-10-23', revenue: 18597, order_count: 3 }
                    ];
                }
                
                this.$nextTick(() => {
                    this.renderTrendChart();
                });
            } catch (error) {
                console.error('加载趋势数据失败:', error);
                // 使用模拟数据
                this.trendData = [
                    { date: '2024-10-21', revenue: 13885, order_count: 4 },
                    { date: '2024-10-22', revenue: 21446, order_count: 4 },
                    { date: '2024-10-23', revenue: 18597, order_count: 3 }
                ];
                this.$nextTick(() => {
                    this.renderTrendChart();
                });
            }
        },
        
        // 加载销售趋势数据
        async loadSalesTrendData() {
            try {
                this.loading = true;
                const response = await axios.get('/api/reports/trend', {
                    params: { days: 30 }
                });
                
                if (response.data.status === 'success') {
                    this.trendData = response.data.data;
                    this.$nextTick(() => {
                        this.renderSalesTrendChart();
                    });
                } else {
                    this.$message.error('加载销售趋势失败: ' + response.data.message);
                }
            } catch (error) {
                console.error('加载销售趋势失败:', error);
                this.$message.error('加载销售趋势失败，请检查网络连接');
                
                // 使用模拟数据并渲染图表
                this.trendData = [
                    { date: '2024-10-21', revenue: 13885, order_count: 4, customer_count: 4 },
                    { date: '2024-10-22', revenue: 21446, order_count: 4, customer_count: 4 },
                    { date: '2024-10-23', revenue: 18597, order_count: 3, customer_count: 3 }
                ];
                this.$nextTick(() => {
                    this.renderSalesTrendChart();
                });
            } finally {
                this.loading = false;
            }
        },
        
        // 渲染趋势图表
        renderTrendChart() {
            const chartDom = document.getElementById('trendChart');
            if (!chartDom) return;
            
            if (this.trendChart) {
                this.trendChart.dispose();
            }
            
            this.trendChart = echarts.init(chartDom);
            
            const dates = this.trendData.map(item => item.date);
            const revenues = this.trendData.map(item => parseFloat(item.revenue || 0));
            const orders = this.trendData.map(item => parseInt(item.order_count || 0));
            
            const option = {
                title: {
                    text: '销售趋势',
                    left: 'center',
                    textStyle: {
                        fontSize: 16,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'cross'
                    },
                    formatter: function(params) {
                        let result = params[0].name + '<br/>';
                        params.forEach(param => {
                            if (param.seriesName === '销售额') {
                                result += param.marker + param.seriesName + ': ¥' + param.value.toLocaleString() + '<br/>';
                            } else {
                                result += param.marker + param.seriesName + ': ' + param.value + '<br/>';
                            }
                        });
                        return result;
                    }
                },
                legend: {
                    data: ['销售额', '订单数'],
                    top: 30
                },
                grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '3%',
                    top: '15%',
                    containLabel: true
                },
                xAxis: {
                    type: 'category',
                    boundaryGap: false,
                    data: dates
                },
                yAxis: [
                    {
                        type: 'value',
                        name: '销售额(¥)',
                        position: 'left',
                        axisLabel: {
                            formatter: '¥{value}'
                        }
                    },
                    {
                        type: 'value',
                        name: '订单数',
                        position: 'right',
                        axisLabel: {
                            formatter: '{value}单'
                        }
                    }
                ],
                series: [
                    {
                        name: '销售额',
                        type: 'line',
                        yAxisIndex: 0,
                        data: revenues,
                        smooth: true,
                        itemStyle: {
                            color: '#409EFF'
                        },
                        areaStyle: {
                            color: {
                                type: 'linear',
                                x: 0, y: 0, x2: 0, y2: 1,
                                colorStops: [
                                    { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
                                    { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
                                ]
                            }
                        }
                    },
                    {
                        name: '订单数',
                        type: 'line',
                        yAxisIndex: 1,
                        data: orders,
                        smooth: true,
                        itemStyle: {
                            color: '#67C23A'
                        }
                    }
                ]
            };
            
            this.trendChart.setOption(option);
            
            // 响应式处理
            window.addEventListener('resize', () => {
                if (this.trendChart) {
                    this.trendChart.resize();
                }
            });
        },
        
        // 渲染分类图表
        renderCategoryChart() {
            const chartDom = document.getElementById('categoryChart');
            if (!chartDom) return;
            
            if (this.categoryChart) {
                this.categoryChart.dispose();
            }
            
            this.categoryChart = echarts.init(chartDom);
            
            const data = this.categoryData.map(item => ({
                name: item.category,
                value: parseFloat(item.total_revenue || 0)
            }));
            
            const option = {
                title: {
                    text: '商品分类销售占比',
                    left: 'center',
                    textStyle: {
                        fontSize: 16,
                        fontWeight: 'normal'
                    }
                },
                tooltip: {
                    trigger: 'item',
                    formatter: '{a} <br/>{b}: ¥{c} ({d}%)'
                },
                legend: {
                    orient: 'vertical',
                    left: 'left',
                    top: 'middle'
                },
                series: [
                    {
                        name: '销售额',
                        type: 'pie',
                        radius: ['40%', '70%'],
                        center: ['60%', '50%'],
                        avoidLabelOverlap: false,
                        itemStyle: {
                            borderRadius: 10,
                            borderColor: '#fff',
                            borderWidth: 2
                        },
                        label: {
                            show: false,
                            position: 'center'
                        },
                        emphasis: {
                            label: {
                                show: true,
                                fontSize: '18',
                                fontWeight: 'bold'
                            }
                        },
                        labelLine: {
                            show: false
                        },
                        data: data
                    }
                ]
            };
            
            this.categoryChart.setOption(option);
            
            // 响应式处理
            window.addEventListener('resize', () => {
                if (this.categoryChart) {
                    this.categoryChart.resize();
                }
            });
        },
        
        // 渲染销售趋势图表
        renderSalesTrendChart() {
            const chartDom = document.getElementById('salesTrendChart');
            if (!chartDom) return;
            
            if (this.salesTrendChart) {
                this.salesTrendChart.dispose();
            }
            
            this.salesTrendChart = echarts.init(chartDom);
            
            const dates = this.trendData.map(item => item.date);
            const revenues = this.trendData.map(item => parseFloat(item.revenue || 0));
            const orders = this.trendData.map(item => parseInt(item.order_count || 0));
            const customers = this.trendData.map(item => parseInt(item.customer_count || 0));
            
            const option = {
                title: {
                    text: '销售趋势分析',
                    left: 'center',
                    textStyle: {
                        fontSize: 18,
                        fontWeight: 'bold'
                    }
                },
                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'cross'
                    }
                },
                legend: {
                    data: ['销售额', '订单数', '客户数'],
                    top: 40
                },
                grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '3%',
                    top: '20%',
                    containLabel: true
                },
                xAxis: {
                    type: 'category',
                    boundaryGap: false,
                    data: dates
                },
                yAxis: [
                    {
                        type: 'value',
                        name: '销售额(¥)',
                        position: 'left'
                    },
                    {
                        type: 'value',
                        name: '数量',
                        position: 'right'
                    }
                ],
                series: [
                    {
                        name: '销售额',
                        type: 'line',
                        yAxisIndex: 0,
                        data: revenues,
                        smooth: true,
                        itemStyle: { color: '#409EFF' },
                        areaStyle: {
                            color: {
                                type: 'linear',
                                x: 0, y: 0, x2: 0, y2: 1,
                                colorStops: [
                                    { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
                                    { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
                                ]
                            }
                        }
                    },
                    {
                        name: '订单数',
                        type: 'line',
                        yAxisIndex: 1,
                        data: orders,
                        smooth: true,
                        itemStyle: { color: '#67C23A' }
                    },
                    {
                        name: '客户数',
                        type: 'line',
                        yAxisIndex: 1,
                        data: customers,
                        smooth: true,
                        itemStyle: { color: '#E6A23C' }
                    }
                ]
            };
            
            this.salesTrendChart.setOption(option);
            
            // 响应式处理
            window.addEventListener('resize', () => {
                if (this.salesTrendChart) {
                    this.salesTrendChart.resize();
                }
            });
        },
        
        // 导出日报表
        exportDaily() {
            let params = {};
            if (this.dateRange && this.dateRange.length === 2) {
                params.startDate = this.formatDate(this.dateRange[0]);
                params.endDate = this.formatDate(this.dateRange[1]);
            }
            
            const queryString = new URLSearchParams(params).toString();
            const url = `/api/reports/export/daily?${queryString}`;
            
            // 创建下载链接
            const link = document.createElement('a');
            link.href = url;
            link.download = `daily_sales_report_${params.startDate || 'latest'}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.$message.success('正在下载日销售报表...');
        },
        
        // 导出热销商品
        exportHotProducts() {
            const params = { days: this.hotProductsDays };
            const queryString = new URLSearchParams(params).toString();
            const url = `/api/reports/export/hot-products?${queryString}`;
            
            // 创建下载链接
            const link = document.createElement('a');
            link.href = url;
            link.download = `hot_products_report_${this.hotProductsDays}days.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.$message.success('正在下载热销商品报表...');
        },
        
        // 格式化日期
        formatDate(date) {
            if (!date) return '';
            const d = new Date(date);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }
    },
    
    // 组件销毁时清理图表
    beforeDestroy() {
        if (this.trendChart) {
            this.trendChart.dispose();
        }
        if (this.categoryChart) {
            this.categoryChart.dispose();
        }
        if (this.salesTrendChart) {
            this.salesTrendChart.dispose();
        }
    }
});
