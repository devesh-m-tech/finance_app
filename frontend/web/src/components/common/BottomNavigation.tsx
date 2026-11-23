import React from 'react';
import { NavItem } from './AppSidebar';

export interface BottomNavigationProps {
  navItems: NavItem[];
  activeTab: string;
  onTabSelect: (tabId: string) => void;
  hasPermission: (perm: string) => boolean;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  navItems,
  activeTab,
  onTabSelect,
  hasPermission,
}) => {
  // Show key primary tabs for mobile bottom navigation
  const primaryTabIds = ['dashboard', 'loans_explorer', 'kyc_queue', 'loan_approvals', 'handovers'];
  const primaryTabs = navItems.filter((i) => primaryTabIds.includes(i.id));

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '62px',
        backgroundColor: 'var(--surface, #FFFFFF)',
        borderTop: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        zIndex: 100,
        boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.05)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {primaryTabs.map((item) => {
        const isAllowed = hasPermission(item.perm);
        const isActive = activeTab === item.id;
        const IconComponent = item.Icon;

        return (
          <button
            key={item.id}
            onClick={() => {
              if (isAllowed) onTabSelect(item.id);
            }}
            disabled={!isAllowed}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: isAllowed ? 'pointer' : 'not-allowed',
              opacity: isAllowed ? 1 : 0.4,
              color: isActive ? 'var(--gold-deep, #A67C24)' : 'var(--text-secondary, #666666)',
              position: 'relative',
              gap: '3px',
              padding: '6px 2px',
            }}
          >
            {isActive && (
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  width: '28px',
                  height: '3px',
                  backgroundColor: 'var(--gold-premium, #D4AF37)',
                  borderRadius: '0 0 4px 4px',
                }}
              />
            )}
            <IconComponent
              size={19}
              color={isActive ? 'var(--gold-premium, #D4AF37)' : 'var(--text-secondary, #666666)'}
            />
            <span
              style={{
                fontSize: '10px',
                fontWeight: isActive ? '700' : '500',
                letterSpacing: '-0.2px',
                maxWidth: '68px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.label.split(' ')[0]}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

