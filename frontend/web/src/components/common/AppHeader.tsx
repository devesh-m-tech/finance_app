import React from 'react';
import { BankCrest } from '../icons/BankIcons';

export interface AppHeaderProps {
  currentRole: 'SUPER_ADMIN' | 'MANAGER' | 'SALESPERSON';
  onRoleChange: (role: 'SUPER_ADMIN' | 'MANAGER' | 'SALESPERSON') => void;
  isPnlRestricted: boolean;
  onPnlRestrictionToggle: (restricted: boolean) => void;
  isDark: boolean;
  onThemeToggle: () => void;
  isMobile: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentRole,
  onRoleChange,
  isPnlRestricted,
  onPnlRestrictionToggle,
  isDark,
  onThemeToggle,
  isMobile,
}) => {
  return (
    <header
      style={{
        backgroundColor: 'var(--surface, #FFFFFF)',
        padding: isMobile ? '12px 16px' : '14px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        flexWrap: 'wrap',
        gap: '12px',
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100%',
      }}
    >
      {/* Brand Identity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <img
          src="/app-logo.png"
          alt="Shri Amudha Finance"
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            objectFit: 'contain',
            boxShadow: '0 2px 8px rgba(212, 175, 55, 0.25)',
          }}
        />
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '17px',
                fontWeight: '800',
                color: 'var(--charcoal, #1A1A1A)',
                letterSpacing: '-0.2px',
              }}
            >
              SHRI AMUDHA FINANCE
            </span>
            <span
              style={{
                background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.2) 0%, rgba(245, 197, 66, 0.1) 100%)',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: '800',
                color: 'var(--gold-deep, #A67C24)',
                border: '1px solid rgba(212, 175, 55, 0.35)',
                letterSpacing: '0.6px',
              }}
            >
              PREMIUM FINTECH CORE
            </span>
          </div>
          <div
            style={{
              fontSize: '11px',
              color: 'var(--text-secondary, #666666)',
              marginTop: '2px',
              fontWeight: '500',
            }}
          >
            Trust • Growth • Financial Security
          </div>
        </div>
      </div>

      {/* Bullion Ticker & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        {!isMobile && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '6px 14px',
              borderRadius: '10px',
              backgroundColor: 'var(--surface-muted, #F4F4F2)',
              border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
              fontSize: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: '#D4AF37', fontWeight: '800' }}>● 22K Gold:</span>
              <span style={{ fontWeight: '700', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums' }}>
                ₹6,850/g
              </span>
            </div>
            <span style={{ color: 'var(--border, rgba(212, 175, 55, 0.3))' }}>|</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: '#9E9E9E', fontWeight: '800' }}>● Silver:</span>
              <span style={{ fontWeight: '700', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums' }}>
                ₹92/g
              </span>
            </div>
          </div>
        )}

        {/* Role Simulator Action */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--surface-muted, #F4F4F2)',
            padding: '4px 10px',
            borderRadius: '10px',
            border: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              fontWeight: '700',
              color: 'var(--gold-deep, #A67C24)',
              letterSpacing: '0.4px',
            }}
          >
            ROLE:
          </span>
          <select
            value={currentRole}
            onChange={(e) => {
              const r = e.target.value as any;
              onRoleChange(r);
              if (r !== 'MANAGER') onPnlRestrictionToggle(false);
            }}
            style={{
              padding: '5px 8px',
              borderRadius: '6px',
              border: '1px solid var(--border, rgba(212, 175, 55, 0.3))',
              fontSize: '12px',
              fontWeight: '600',
              color: 'var(--charcoal, #1A1A1A)',
              backgroundColor: 'var(--surface, #FFFFFF)',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="SUPER_ADMIN">Super Admin (Owner)</option>
            <option value="MANAGER">Branch Manager</option>
            <option value="SALESPERSON">Salesperson (Field)</option>
          </select>

          {currentRole === 'MANAGER' && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '11px',
                fontWeight: '600',
                marginLeft: '4px',
                cursor: 'pointer',
                color: 'var(--charcoal, #1A1A1A)',
              }}
            >
              <input
                type="checkbox"
                checked={isPnlRestricted}
                onChange={(e) => onPnlRestrictionToggle(e.target.checked)}
                style={{ accentColor: '#D4AF37' }}
              />
              No P&L Preset
            </label>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={onThemeToggle}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          style={{
            background: 'var(--surface-muted, #F4F4F2)',
            border: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
            borderRadius: '10px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: '16px',
            transition: 'all 0.2s ease',
          }}
        >
          {isDark ? '☀️' : '🌙'}
        </button>
      </div>
    </header>
  );
};

