import React from 'react';
import { LockIcon } from '../icons/BankIcons';

export interface NavItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{ size: number; color: string }>;
  perm: string;
}

export interface AppSidebarProps {
  navItems: NavItem[];
  activeTab: string;
  onTabSelect: (tabId: string) => void;
  hasPermission: (perm: string) => boolean;
  currentRole: string;
  isMobile: boolean;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  navItems,
  activeTab,
  onTabSelect,
  hasPermission,
  currentRole,
  isMobile,
}) => {
  return (
    <aside
      style={{
        width: isMobile ? '100%' : '260px',
        maxWidth: '100%',
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--surface, #FFFFFF)',
          borderRadius: 'var(--radius-lg, 16px)',
          border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
          padding: '12px',
          boxShadow: 'var(--shadow-sm, 0 1px 3px rgba(0,0,0,0.04))',
          maxWidth: '100%',
        }}
      >
        {/* Module Header */}
        <div
          style={{
            padding: '6px 12px 10px 12px',
            borderBottom: '1px solid var(--border, rgba(212, 175, 55, 0.15))',
            marginBottom: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              fontWeight: '800',
              color: 'var(--gold-deep, #A67C24)',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            System Modules
          </span>
          <span
            style={{
              fontSize: '10px',
              fontWeight: '700',
              color: 'var(--text-secondary, #666666)',
              backgroundColor: 'var(--surface-muted, #F4F4F2)',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
          >
            {currentRole}
          </span>
        </div>

        {/* Navigation List */}
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'row' : 'column',
            overflowX: isMobile ? 'auto' : 'visible',
            gap: '3px',
            paddingBottom: isMobile ? '4px' : '0',
            maxWidth: '100%',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {navItems.map((item) => {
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
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: isMobile ? 'auto' : '100%',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  height: '40px',
                  padding: '0 12px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? 'var(--gold-soft, rgba(212, 175, 55, 0.12))' : 'transparent',
                  borderLeft: !isMobile && isActive ? '3px solid var(--gold-premium, #D4AF37)' : '3px solid transparent',
                  borderBottom: isMobile && isActive ? '3px solid var(--gold-premium, #D4AF37)' : '3px solid transparent',
                  color: !isAllowed
                    ? 'var(--text-disabled, #BDBDBD)'
                    : isActive
                    ? 'var(--primary-text, #A67C24)'
                    : 'var(--charcoal, #1A1A1A)',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '13px',
                  textAlign: 'left',
                  cursor: isAllowed ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                  outline: 'none',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <IconComponent
                    size={17}
                    color={
                      !isAllowed
                        ? 'var(--text-disabled, #BDBDBD)'
                        : isActive
                        ? 'var(--gold-premium, #D4AF37)'
                        : 'var(--text-secondary, #666666)'
                    }
                  />
                  <span>{item.label}</span>
                </span>
                {!isAllowed && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '10px',
                      color: 'var(--danger, #C62828)',
                      backgroundColor: 'var(--danger-soft, rgba(198, 40, 40, 0.08))',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      marginLeft: '6px',
                      fontWeight: '700',
                    }}
                  >
                    <LockIcon size={9} color="var(--danger, #C62828)" />
                    Locked
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* User Status Footer */}
        {!isMobile && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px',
              backgroundColor: 'var(--surface-muted, #F4F4F2)',
              borderRadius: '10px',
              border: '1px solid var(--border, rgba(212, 175, 55, 0.15))',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #D4AF37 0%, #A67C24 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#080808',
                  fontWeight: '800',
                  fontSize: '13px',
                }}
              >
                {currentRole.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {currentRole === 'SUPER_ADMIN' ? 'Devesh (Owner)' : currentRole === 'MANAGER' ? 'M. Ramesh (Branch)' : 'K. Muthu (Route 1)'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>
                  Coimbatore Central
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

