import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout, Spin, message } from 'antd';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Sidebar from './components/Sidebar';
import { authService } from './services/authService';

const { Content } = Layout;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const userData = await authService.getCurrentUser();
        setUser(userData.user);
      }
    } catch (error) {
      console.error('认证检查失败:', error);
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData) => {
    setUser(userData.user);
    localStorage.setItem('token', userData.token);
    message.success('登录成功！');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    message.success('已退出登录');
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      <Layout className="main-layout">
        <Sidebar user={user} onLogout={handleLogout} />
        <Layout>
          <Content className="content-area">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/users" element={<div>用户管理页面（待开发）</div>} />
              <Route path="/products" element={<div>商品管理页面（待开发）</div>} />
              <Route path="/sales" element={<div>销售管理页面（待开发）</div>} />
              <Route path="/backup" element={<div>备份管理页面（待开发）</div>} />
              <Route path="/settings" element={<div>系统设置页面（待开发）</div>} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Content>
        </Layout>
      </Layout>
    </div>
  );
}

export default App;
