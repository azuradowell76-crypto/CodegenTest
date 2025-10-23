import React from 'react';
import { Layout, Menu, Avatar, Dropdown, Space } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined,
  UserOutlined,
  ShoppingOutlined,
  ShopOutlined,
  DatabaseOutlined,
  SettingOutlined,
  LogoutOutlined,
  DownOutlined
} from '@ant-design/icons';

const { Sider } = Layout;

const Sidebar = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // 根据用户角色显示不同的菜单项
  const getMenuItems = () => {
    const commonItems = [
      {
        key: '/dashboard',
        icon: <DashboardOutlined />,
        label: '仪表板',
      },
      {
        key: '/products',
        icon: <ShoppingOutlined />,
        label: '商品管理',
      },
      {
        key: '/sales',
        icon: <ShopOutlined />,
        label: '销售管理',
      }
    ];

    // 管理员额外菜单
    if (user.role.name === 'admin') {
      return [
        ...commonItems,
        {
          key: '/users',
          icon: <UserOutlined />,
          label: '用户管理',
        },
        {
          key: '/backup',
          icon: <DatabaseOutlined />,
          label: '数据备份',
        },
        {
          key: '/settings',
          icon: <SettingOutlined />,
          label: '系统设置',
        }
      ];
    }

    return commonItems;
  };

  const handleMenuClick = ({ key }) => {
    navigate(key);
  };

  const handleLogout = () => {
    onLogout();
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
    },
    {
      key: 'change-password',
      icon: <SettingOutlined />,
      label: '修改密码',
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <Sider className="sidebar" theme="dark">
      <div style={{ 
        padding: '16px', 
        textAlign: 'center', 
        borderBottom: '1px solid #303030',
        marginBottom: '16px'
      }}>
        <h2 style={{ color: 'white', margin: 0, fontSize: '18px' }}>
          收银系统
        </h2>
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        items={getMenuItems()}
        onClick={handleMenuClick}
        style={{ borderRight: 0 }}
      />

      <div style={{ 
        position: 'absolute', 
        bottom: '16px', 
        left: '16px', 
        right: '16px' 
      }}>
        <Dropdown
          menu={{ items: userMenuItems }}
          trigger={['click']}
          placement="topLeft"
        >
          <div style={{ 
            padding: '8px 12px', 
            background: '#1f1f1f', 
            borderRadius: '6px',
            cursor: 'pointer',
            border: '1px solid #303030'
          }}>
            <Space>
              <Avatar 
                size="small" 
                icon={<UserOutlined />} 
                style={{ backgroundColor: '#1890ff' }}
              />
              <div style={{ color: 'white', fontSize: '14px' }}>
                <div>{user.fullName}</div>
                <div style={{ fontSize: '12px', color: '#999' }}>
                  {user.role.displayName}
                </div>
              </div>
              <DownOutlined style={{ color: '#999', fontSize: '12px' }} />
            </Space>
          </div>
        </Dropdown>
      </div>
    </Sider>
  );
};

export default Sidebar;
