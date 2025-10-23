import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Alert, Spin, Typography } from 'antd';
import {
  UserOutlined,
  ShoppingOutlined,
  ShopOutlined,
  DatabaseOutlined,
  DollarOutlined,
  TrophyOutlined
} from '@ant-design/icons';
import api from '../services/authService';

const { Title } = Typography;

const Dashboard = ({ user }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // 根据用户角色获取不同的数据
      if (user.role.name === 'admin') {
        const response = await api.get('/admin/dashboard');
        setDashboardData(response.data.dashboard);
      } else {
        // 普通收银员获取销售统计
        const response = await api.get('/sales/stats');
        setDashboardData({
          sales: response.data.stats,
          period: response.data.period
        });
      }
    } catch (error) {
      console.error('获取仪表板数据失败:', error);
      setError(error.response?.data?.error || '获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <div style={{ marginTop: '16px' }}>加载中...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        message="数据加载失败"
        description={error}
        type="error"
        showIcon
        style={{ margin: '20px 0' }}
      />
    );
  }

  // 管理员仪表板
  if (user.role.name === 'admin' && dashboardData) {
    return (
      <div>
        <Title level={2} style={{ marginBottom: '24px' }}>
          管理员仪表板
        </Title>
        
        <Row gutter={[16, 16]}>
          {/* 用户统计 */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="dashboard-card">
              <Statistic
                title="总用户数"
                value={dashboardData.users?.total || 0}
                prefix={<UserOutlined />}
                valueStyle={{ color: '#1890ff' }}
              />
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                活跃用户: {dashboardData.users?.active || 0}
              </div>
            </Card>
          </Col>

          {/* 商品统计 */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="dashboard-card">
              <Statistic
                title="商品总数"
                value={dashboardData.products?.total || 0}
                prefix={<ShoppingOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                低库存: {dashboardData.products?.lowStock || 0}
              </div>
            </Card>
          </Col>

          {/* 今日销售 */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="dashboard-card">
              <Statistic
                title="今日订单"
                value={dashboardData.sales?.today?.orders || 0}
                prefix={<ShopOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                收入: ¥{(dashboardData.sales?.today?.revenue || 0).toFixed(2)}
              </div>
            </Card>
          </Col>

          {/* 备份统计 */}
          <Col xs={24} sm={12} lg={6}>
            <Card className="dashboard-card">
              <Statistic
                title="备份总数"
                value={dashboardData.backups?.total || 0}
                prefix={<DatabaseOutlined />}
                valueStyle={{ color: '#722ed1' }}
              />
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
                成功: {dashboardData.backups?.successful || 0}
              </div>
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
          {/* 本月销售统计 */}
          <Col xs={24} lg={12}>
            <Card title="本月销售统计" className="dashboard-card">
              <Row gutter={16}>
                <Col span={12}>
                  <Statistic
                    title="订单数量"
                    value={dashboardData.sales?.month?.orders || 0}
                    prefix={<ShopOutlined />}
                  />
                </Col>
                <Col span={12}>
                  <Statistic
                    title="销售收入"
                    value={(dashboardData.sales?.month?.revenue || 0).toFixed(2)}
                    prefix="¥"
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Col>
              </Row>
            </Card>
          </Col>

          {/* 系统状态 */}
          <Col xs={24} lg={12}>
            <Card title="系统状态" className="dashboard-card">
              <div style={{ padding: '16px 0' }}>
                <div style={{ marginBottom: '12px' }}>
                  <span>管理员用户: </span>
                  <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
                    {dashboardData.users?.admins || 0}
                  </span>
                </div>
                <div style={{ marginBottom: '12px' }}>
                  <span>收银员用户: </span>
                  <span style={{ fontWeight: 'bold', color: '#52c41a' }}>
                    {dashboardData.users?.cashiers || 0}
                  </span>
                </div>
                <div style={{ marginBottom: '12px' }}>
                  <span>商品库存总量: </span>
                  <span style={{ fontWeight: 'bold', color: '#faad14' }}>
                    {dashboardData.products?.totalStock || 0}
                  </span>
                </div>
                <div>
                  <span>最后备份时间: </span>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    {dashboardData.backups?.lastBackupTime 
                      ? new Date(dashboardData.backups.lastBackupTime).toLocaleString()
                      : '暂无备份'
                    }
                  </span>
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    );
  }

  // 收银员仪表板
  return (
    <div>
      <Title level={2} style={{ marginBottom: '24px' }}>
        收银员工作台
      </Title>
      
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="dashboard-card">
            <Statistic
              title="今日订单"
              value={dashboardData.sales?.totalOrders || 0}
              prefix={<ShopOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="dashboard-card">
            <Statistic
              title="今日收入"
              value={(dashboardData.sales?.totalRevenue || 0).toFixed(2)}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="dashboard-card">
            <Statistic
              title="平均订单金额"
              value={(dashboardData.sales?.avgOrderValue || 0).toFixed(2)}
              prefix={<TrophyOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
        <Col xs={24}>
          <Card title="支付方式统计" className="dashboard-card">
            <Row gutter={16}>
              <Col xs={24} sm={8}>
                <Statistic
                  title="现金支付"
                  value={(dashboardData.sales?.paymentMethods?.cash || 0).toFixed(2)}
                  prefix="¥"
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title="刷卡支付"
                  value={(dashboardData.sales?.paymentMethods?.card || 0).toFixed(2)}
                  prefix="¥"
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title="移动支付"
                  value={(dashboardData.sales?.paymentMethods?.mobile || 0).toFixed(2)}
                  prefix="¥"
                />
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <Alert
        message="欢迎使用收银系统"
        description={`您好，${user.fullName}！今天是 ${new Date().toLocaleDateString()}，祝您工作愉快！`}
        type="info"
        showIcon
        style={{ marginTop: '16px' }}
      />
    </div>
  );
};

export default Dashboard;
