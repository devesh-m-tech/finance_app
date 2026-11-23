import React from 'react';
import './common.css';

// 1. PrimaryButton
export interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  icon?: React.ReactNode;
  loading?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  icon,
  loading,
  disabled,
  className = '',
  ...props
}) => {
  return (
    <button
      className={`saf-btn-primary ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#000', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
};

// 2. SecondaryButton
export interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  icon?: React.ReactNode;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  children,
  icon,
  className = '',
  ...props
}) => {
  return (
    <button className={`saf-btn-secondary ${className}`} {...props}>
      {icon}
      <span>{children}</span>
    </button>
  );
};

// 3. InputField
export interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  error,
  helperText,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: '12px', fontWeight: '600', color: 'var(--charcoal, #1A1A1A)', letterSpacing: '0.2px' }}>
          {label}
        </label>
      )}
      <input id={inputId} className={`saf-input-field ${className}`} {...props} />
      {error && <span style={{ fontSize: '11px', color: 'var(--danger, #C62828)', fontWeight: '500' }}>{error}</span>}
      {!error && helperText && <span style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>{helperText}</span>}
    </div>
  );
};

// 4. SelectField
export interface SelectFieldProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: Array<{ label: string; value: string }>;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  error,
  options = [],
  children,
  className = '',
  id,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%' }}>
      {label && (
        <label htmlFor={selectId} style={{ fontSize: '12px', fontWeight: '600', color: 'var(--charcoal, #1A1A1A)' }}>
          {label}
        </label>
      )}
      <select id={selectId} className={`saf-input-field ${className}`} style={{ cursor: 'pointer' }} {...props}>
        {children ? children : options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span style={{ fontSize: '11px', color: 'var(--danger, #C62828)' }}>{error}</span>}
    </div>
  );
};

// 5. DatePicker
export interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ label, error, ...props }) => {
  return <InputField type="date" label={label} error={error} {...props} />;
};

// 6. FinancialCard
export interface FinancialCardProps {
  title: string;
  amount: string;
  subtitle?: string;
  trend?: string;
  trendPositive?: boolean;
  actionText?: string;
  onAction?: () => void;
  accentColor?: string;
  icon?: React.ReactNode;
}

export const FinancialCard: React.FC<FinancialCardProps> = ({
  title,
  amount,
  subtitle,
  trend,
  trendPositive = true,
  actionText,
  onAction,
  accentColor = 'var(--gold-premium, #D4AF37)',
  icon,
}) => {
  return (
    <div className="saf-financial-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <span style={{ fontSize: '11px', fontWeight: '700', color: accentColor, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
          {title}
        </span>
        {icon && <div style={{ color: accentColor, opacity: 0.9 }}>{icon}</div>}
      </div>
      <div style={{ fontSize: '26px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', letterSpacing: '-0.3px' }}>
        {amount}
      </div>
      {(subtitle || trend || actionText) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', fontSize: '12px' }}>
          {subtitle && <span style={{ color: 'var(--text-secondary, #666666)' }}>{subtitle}</span>}
          {trend && (
            <span style={{ fontWeight: '700', color: trendPositive ? 'var(--success, #15803D)' : 'var(--danger, #C62828)' }}>
              {trend}
            </span>
          )}
          {actionText && (
            <button
              onClick={onAction}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary-text, #A67C24)',
                fontWeight: '700',
                cursor: 'pointer',
                padding: 0,
                fontSize: '12px',
              }}
            >
              {actionText} →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// 7. StatusBadge
export interface StatusBadgeProps {
  label: string;
  variant?: 'gold' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  dot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  variant = 'gold',
  dot = true,
}) => {
  const stylesMap: Record<string, { bg: string; color: string; border: string; dotColor: string }> = {
    gold: {
      bg: 'var(--gold-soft, rgba(212, 175, 55, 0.12))',
      color: 'var(--primary-text, #A67C24)',
      border: 'rgba(212, 175, 55, 0.3)',
      dotColor: 'var(--gold-premium, #D4AF37)',
    },
    success: {
      bg: 'var(--success-soft, rgba(21, 128, 61, 0.08))',
      color: 'var(--success, #15803D)',
      border: 'rgba(21, 128, 61, 0.25)',
      dotColor: 'var(--success, #15803D)',
    },
    warning: {
      bg: 'var(--warning-soft, rgba(180, 83, 9, 0.08))',
      color: 'var(--warning, #B45309)',
      border: 'rgba(180, 83, 9, 0.25)',
      dotColor: 'var(--warning, #B45309)',
    },
    danger: {
      bg: 'var(--danger-soft, rgba(198, 40, 40, 0.08))',
      color: 'var(--danger, #C62828)',
      border: 'rgba(198, 40, 40, 0.25)',
      dotColor: 'var(--danger, #C62828)',
    },
    info: {
      bg: 'rgba(212, 175, 55, 0.08)',
      color: 'var(--primary-text, #A67C24)',
      border: 'rgba(212, 175, 55, 0.25)',
      dotColor: 'var(--gold-bright, #F5C542)',
    },
    neutral: {
      bg: 'var(--surface-muted, #F4F4F2)',
      color: 'var(--text-secondary, #666666)',
      border: 'var(--border, rgba(0,0,0,0.1))',
      dotColor: 'var(--text-secondary, #666666)',
    },
  };

  const style = stylesMap[variant] || stylesMap.gold;

  return (
    <span
      className="saf-status-badge"
      style={{
        backgroundColor: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`,
      }}
    >
      {dot && <span className="saf-status-badge-dot" style={{ backgroundColor: style.dotColor }} />}
      <span>{label}</span>
    </span>
  );
};

// 8. DataTable
export interface DataTableProps {
  headers: string[];
  children: React.ReactNode;
}

export const DataTable: React.FC<DataTableProps> = ({ headers, children }) => {
  return (
    <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', borderRadius: 'var(--radius-md, 14px)', overflowX: 'auto', backgroundColor: 'var(--surface, #FFFFFF)' }}>
      <table className="saf-data-table">
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
};

// 9. Modal
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = '580px',
}) => {
  if (!isOpen) return null;

  return (
    <div className="saf-modal-overlay" onClick={onClose}>
      <div
        className="saf-modal-content"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border, rgba(212, 175, 55, 0.15))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
              {title}
            </h3>
            {subtitle && (
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #666666)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: 'var(--text-secondary, #666666)',
              padding: '4px 8px',
              borderRadius: '6px',
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
        {footer && (
          <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border, rgba(212, 175, 55, 0.15))', backgroundColor: 'var(--surface-muted, #F4F4F2)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

// 10. ConfirmationDialog
export interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isDestructive = false,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      maxWidth="440px"
      footer={
        <>
          <SecondaryButton onClick={onCancel}>{cancelLabel}</SecondaryButton>
          <PrimaryButton
            onClick={onConfirm}
            style={isDestructive ? { background: 'var(--danger, #C62828)', color: '#fff', borderColor: 'var(--danger, #C62828)' } : undefined}
          >
            {confirmLabel}
          </PrimaryButton>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: '14px', color: 'var(--charcoal, #1A1A1A)', lineHeight: '22px' }}>
        {message}
      </p>
    </Modal>
  );
};

// 11. EmptyState
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  onAction,
}) => {
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px', backgroundColor: 'var(--surface, #FFFFFF)', borderRadius: 'var(--radius-lg, 16px)', border: '1px dashed var(--border, rgba(212, 175, 55, 0.25))' }}>
      {icon && <div style={{ fontSize: '36px', marginBottom: '12px' }}>{icon}</div>}
      <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
        {title}
      </h4>
      <p style={{ margin: '0 auto 16px auto', fontSize: '13px', color: 'var(--text-secondary, #666666)', maxWidth: '380px' }}>
        {description}
      </p>
      {actionText && onAction && (
        <PrimaryButton onClick={onAction}>{actionText}</PrimaryButton>
      )}
    </div>
  );
};

// 12. LoadingSkeleton
export interface LoadingSkeletonProps {
  height?: string | number;
  width?: string | number;
  borderRadius?: string | number;
  style?: React.CSSProperties;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  height = '20px',
  width = '100%',
  borderRadius = '8px',
  style,
}) => {
  return (
    <div
      style={{
        height,
        width,
        borderRadius,
        backgroundColor: 'var(--surface-muted, #F4F4F2)',
        backgroundImage: 'linear-gradient(90deg, rgba(212, 175, 55, 0.04) 0%, rgba(212, 175, 55, 0.12) 50%, rgba(212, 175, 55, 0.04) 100%)',
        backgroundSize: '200% 100%',
        animation: 'safSkeletonSweep 1.5s infinite linear',
        ...style,
      }}
    />
  );
};

// 13. ToastNotification
export interface ToastNotificationProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose?: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  message,
  type = 'success',
  onClose,
}) => {
  const typeStyles = {
    success: { bg: '#15803D', color: '#FFFFFF' },
    error: { bg: '#C62828', color: '#FFFFFF' },
    info: { bg: '#D4AF37', color: '#080808' },
  }[type];

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        backgroundColor: typeStyles.bg,
        color: typeStyles.color,
        padding: '12px 20px',
        borderRadius: '10px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        zIndex: 10000,
        fontWeight: '600',
        fontSize: '13px',
      }}
    >
      <span>{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '16px' }}
        >
          ✕
        </button>
      )}
    </div>
  );
};

// 14. ChartContainer
export interface ChartContainerProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  children,
  headerAction,
}) => {
  return (
    <div className="saf-chart-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #666666)' }}>
              {subtitle}
            </p>
          )}
        </div>
        {headerAction}
      </div>
      <div>{children}</div>
    </div>
  );
};

// 15. PageHeader
export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  badge?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  action,
  badge,
}) => {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', letterSpacing: '-0.3px' }}>
            {title}
          </h1>
          {badge && <StatusBadge label={badge} variant="gold" />}
        </div>
        {subtitle && (
          <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: 'var(--text-secondary, #666666)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

