import React, { useState } from 'react';
import { colors } from '@shared/theme/colors';
import { radii, shadows, spacing } from '@shared/theme/spacing';

export interface SalespersonItem {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  branch: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string;
  collectionsCount: number;
}

export function SalespersonConfigModule() {
  const [salespersons, setSalespersons] = useState<SalespersonItem[]>([
    {
      id: 'sp-1',
      fullName: 'Muthuvel K.',
      email: 'muthuvel@shriamudha.com',
      mobile: '98421-55019',
      branch: 'Gandhipuram, Coimbatore',
      isActive: true,
      createdAt: '2026-08-14',
      lastLoginAt: 'Today, 10:14 AM',
      collectionsCount: 142,
    },
    {
      id: 'sp-2',
      fullName: 'Senthil Nathan P.',
      email: 'senthil@shriamudha.com',
      mobile: '98432-88192',
      branch: 'R.S. Puram, Coimbatore',
      isActive: true,
      createdAt: '2026-09-02',
      lastLoginAt: 'Yesterday, 05:40 PM',
      collectionsCount: 98,
    },
    {
      id: 'sp-3',
      fullName: 'Venkatesh R.',
      email: 'venkatesh@shriamudha.com',
      mobile: '98425-44102',
      branch: 'Singanallur, Coimbatore',
      isActive: true,
      createdAt: '2026-09-18',
      lastLoginAt: 'Today, 08:30 AM',
      collectionsCount: 115,
    },
    {
      id: 'sp-4',
      fullName: 'Anandhan M.',
      email: 'anandhan@shriamudha.com',
      mobile: '98423-11928',
      branch: 'Town Hall, Coimbatore',
      isActive: false,
      createdAt: '2026-07-20',
      lastLoginAt: '12 days ago',
      collectionsCount: 42,
    },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Configurable Limit State
  const [maxLimit, setMaxLimit] = useState<number | null>(null); // null = unlimited
  const [isConfigLimitModalOpen, setIsConfigLimitModalOpen] = useState(false);
  const [tempLimitValue, setTempLimitValue] = useState<string>('50');
  const [tempUnlimited, setTempUnlimited] = useState<boolean>(true);

  // New Salesperson Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [branch, setBranch] = useState('Gandhipuram, Coimbatore');
  const [sendInvite, setSendInvite] = useState(true);

  // Last Dispatched Email Log
  const [emailModalData, setEmailModalData] = useState<any | null>(null);

  const activeCount = salespersons.filter((s) => s.isActive).length;
  const inactiveCount = salespersons.filter((s) => !s.isActive).length;

  const filtered = salespersons.filter((s) => {
    if (statusFilter === 'ACTIVE' && !s.isActive) return false;
    if (statusFilter === 'INACTIVE' && s.isActive) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.mobile.includes(q) ||
        s.branch.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleToggleStatus = (id: string) => {
    setSalespersons((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const nextState = !s.isActive;
          return { ...s, isActive: nextState };
        }
        return s;
      })
    );
  };

  const handleResetPassword = (sp: SalespersonItem) => {
    const activationToken = Math.random().toString(36).substring(2, 12);
    setEmailModalData({
      to: sp.email,
      name: sp.fullName,
      subject: 'Shri Amudha Finance - Password Reset Link',
      type: 'RESET',
      token: activationToken,
      downloadLink: 'https://play.google.com/store/apps/details?id=com.shriamudha.mobile',
    });
  };

  const handleAddSalesperson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !mobile.trim()) {
      alert('Please fill all mandatory fields (Name, Email, Mobile).');
      return;
    }

    if (maxLimit !== null && salespersons.length >= maxLimit) {
      alert(`Capacity limit of ${maxLimit} salespersons reached. Please increase the limit to proceed.`);
      return;
    }

    const newId = `sp-${Date.now()}`;
    const token = Math.random().toString(36).substring(2, 14);
    const newRecord: SalespersonItem = {
      id: newId,
      fullName: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: mobile.trim(),
      branch,
      isActive: true,
      createdAt: new Date().toISOString().slice(0, 10),
      lastLoginAt: 'Invitation Pending',
      collectionsCount: 0,
    };

    setSalespersons([newRecord, ...salespersons]);
    setIsAddModalOpen(false);

    if (sendInvite) {
      setEmailModalData({
        to: newRecord.email,
        name: newRecord.fullName,
        subject: 'Welcome to Shri Amudha Small Finance - Salesperson Account Activation',
        type: 'INVITATION',
        token,
        downloadLink: 'https://play.google.com/store/apps/details?id=com.shriamudha.mobile',
      });
    }

    setName('');
    setEmail('');
    setMobile('');
  };

  const handleSaveConfigLimit = () => {
    if (tempUnlimited) {
      setMaxLimit(null);
    } else {
      const parsed = parseInt(tempLimitValue, 10);
      setMaxLimit(isNaN(parsed) || parsed < 1 ? null : parsed);
    }
    setIsConfigLimitModalOpen(false);
  };

  return (
    <div
      style={{
        backgroundColor: colors.surface,
        padding: '24px',
        borderRadius: `${radii.lg}px`,
        border: `1px solid ${colors.border}`,
        boxShadow: shadows.sm,
      }}
    >
      {/* Title & Actions Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: colors.charcoal }}>
              Salesperson Configuration Module
            </h2>
            <span
              style={{
                backgroundColor: colors.primarySoft,
                color: colors.primaryText,
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: '700',
              }}
            >
              SUPER ADMIN ONLY
            </span>
          </div>
          <p style={{ color: colors.textSecondary, fontSize: '13px', margin: '4px 0 0 0' }}>
            Configure field agent accounts, assign access permissions, manage capacity limits, and auto-dispatch Google Play Store invitations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setIsConfigLimitModalOpen(true)}
            style={{
              padding: '8px 14px',
              backgroundColor: colors.bg,
              border: `1px solid ${colors.border}`,
              borderRadius: `${radii.md}px`,
              fontSize: '13px',
              fontWeight: '600',
              color: colors.charcoal,
              cursor: 'pointer',
            }}
          >
            ⚙️ Configure Capacity Limit
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            style={{
              padding: '8px 16px',
              backgroundColor: colors.primary,
              border: 'none',
              borderRadius: `${radii.md}px`,
              fontSize: '13px',
              fontWeight: '700',
              color: colors.onPrimary,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>➕</span> Add Salesperson & Send Invite
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div style={{ padding: '16px', border: `1px solid ${colors.border}`, borderRadius: `${radii.md}px` }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: colors.textSecondary }}>TOTAL SALESPERSONS</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: colors.charcoal, marginTop: '4px' }}>
            {salespersons.length}
          </div>
          <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '4px' }}>Registered Field Agents</div>
        </div>

        <div style={{ padding: '16px', border: `1px solid ${colors.border}`, borderRadius: `${radii.md}px` }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: colors.textSecondary }}>ACTIVE ACCOUNTS</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: colors.success, marginTop: '4px' }}>
            {activeCount}
          </div>
          <div style={{ fontSize: '11px', color: colors.success, marginTop: '4px' }}>Authorized to Collect Cash</div>
        </div>

        <div style={{ padding: '16px', border: `1px solid ${colors.border}`, borderRadius: `${radii.md}px` }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: colors.textSecondary }}>DEACTIVATED ACCOUNTS</div>
          <div style={{ fontSize: '24px', fontWeight: '800', color: colors.warning, marginTop: '4px' }}>
            {inactiveCount}
          </div>
          <div style={{ fontSize: '11px', color: colors.warning, marginTop: '4px' }}>Access Blocked Immediately</div>
        </div>

        <div
          style={{
            padding: '16px',
            backgroundColor: colors.primarySoft,
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.primaryBorder}`,
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: '700', color: colors.primaryText }}>SYSTEM CAPACITY LIMIT</div>
          <div style={{ fontSize: '20px', fontWeight: '800', color: colors.charcoal, marginTop: '4px' }}>
            {maxLimit === null ? 'UNLIMITED' : `${salespersons.length} / ${maxLimit}`}
          </div>
          <div style={{ fontSize: '11px', color: colors.charcoal, marginTop: '4px' }}>
            {maxLimit === null ? 'No hardcoded limit (Admin Configurable)' : 'Configured Limit Active'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 12px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${statusFilter === st ? colors.primary : colors.border}`,
                backgroundColor: statusFilter === st ? colors.primary : colors.surface,
                color: statusFilter === st ? colors.onPrimary : colors.charcoal,
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              {st === 'ALL' ? 'All Salespersons' : st === 'ACTIVE' ? 'Active Only' : 'Inactive Only'}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="🔍 Search by name, email, mobile, branch..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            padding: '8px 14px',
            borderRadius: `${radii.sm}px`,
            border: `1px solid ${colors.border}`,
            fontSize: '13px',
            width: '280px',
            outline: 'none',
          }}
        />
      </div>

      {/* Salespersons Table */}
      <div style={{ overflowX: 'auto', border: `1px solid ${colors.border}`, borderRadius: `${radii.md}px` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: colors.bg, borderBottom: `1px solid ${colors.border}` }}>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Salesperson Name</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Login Email</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Mobile No</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Branch</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Account Created</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary }}>Status</th>
              <th style={{ padding: '12px 16px', fontWeight: '700', color: colors.textSecondary, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((sp) => (
              <tr key={sp.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '12px 16px', fontWeight: '600', color: colors.charcoal }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '16px',
                        backgroundColor: colors.primarySoft,
                        color: colors.primaryText,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        fontSize: '12px',
                      }}
                    >
                      {sp.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div>{sp.fullName}</div>
                      <div style={{ fontSize: '11px', color: colors.textSecondary }}>{sp.collectionsCount} collections recorded</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', color: colors.charcoal }}>{sp.email}</td>
                <td style={{ padding: '12px 16px', color: colors.charcoal }}>{sp.mobile}</td>
                <td style={{ padding: '12px 16px', color: colors.textSecondary }}>{sp.branch}</td>
                <td style={{ padding: '12px 16px', color: colors.textSecondary }}>{sp.createdAt}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '3px 8px',
                      borderRadius: '10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      backgroundColor: sp.isActive ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                      color: sp.isActive ? colors.success : colors.danger,
                    }}
                  >
                    {sp.isActive ? '● ACTIVE' : '○ DEACTIVATED'}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => handleToggleStatus(sp.id)}
                      title={sp.isActive ? 'Deactivate account (blocks login)' : 'Activate account'}
                      style={{
                        padding: '4px 8px',
                        borderRadius: `${radii.sm}px`,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: sp.isActive ? colors.surface : colors.primarySoft,
                        color: sp.isActive ? colors.danger : colors.primaryText,
                        fontSize: '11px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      {sp.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleResetPassword(sp)}
                      title="Send Password Reset Invitation"
                      style={{
                        padding: '4px 8px',
                        borderRadius: `${radii.sm}px`,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surface,
                        color: colors.charcoal,
                        fontSize: '11px',
                        fontWeight: '600',
                        cursor: 'pointer',
                      }}
                    >
                      🔑 Reset Password
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Add New Salesperson & Send Invitation */}
      {isAddModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: colors.surface,
              borderRadius: `${radii.lg}px`,
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: shadows.md,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: colors.charcoal }}>
                ➕ Add New Salesperson Account
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSalesperson}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. S. Ramanathan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                  Login Email Address (Must be unique) *
                </label>
                <input
                  type="email"
                  required
                  placeholder="ramanathan@shriamudha.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                  Mobile Number (10 digits) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="9842100000"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '4px' }}>
                  Assigned Branch
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    fontSize: '13px',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="Gandhipuram, Coimbatore">Gandhipuram Main Branch</option>
                  <option value="R.S. Puram, Coimbatore">R.S. Puram Flower Market Branch</option>
                  <option value="Singanallur, Coimbatore">Singanallur MSME Branch</option>
                  <option value="Town Hall, Coimbatore">Town Hall Commercial Branch</option>
                </select>
              </div>

              <div
                style={{
                  padding: '12px',
                  backgroundColor: colors.bg,
                  borderRadius: `${radii.sm}px`,
                  marginBottom: '16px',
                  border: `1px solid ${colors.border}`,
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={sendInvite}
                    onChange={(e) => setSendInvite(e.target.checked)}
                  />
                  <span>
                    <b>Auto-send email invitation</b> with Google Play Store link and secure activation token
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    background: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: `${radii.sm}px`,
                    border: 'none',
                    backgroundColor: colors.primary,
                    color: colors.onPrimary,
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  Create & Dispatch Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Configurable Salesperson Capacity Limit */}
      {isConfigLimitModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: colors.surface,
              borderRadius: `${radii.lg}px`,
              maxWidth: '460px',
              width: '100%',
              padding: '24px',
              boxShadow: shadows.md,
            }}
          >
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '700', color: colors.charcoal }}>
              ⚙️ Configure Salesperson Limit
            </h3>
            <p style={{ color: colors.textSecondary, fontSize: '13px', marginBottom: '16px' }}>
              Set an organizational quota or allow unlimited salespersons. There is no hardcoded limit.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '12px' }}>
                <input
                  type="radio"
                  name="limitMode"
                  checked={tempUnlimited}
                  onChange={() => setTempUnlimited(true)}
                />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Unlimited Salespersons (Default)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="limitMode"
                  checked={!tempUnlimited}
                  onChange={() => setTempUnlimited(false)}
                />
                <span style={{ fontSize: '14px', fontWeight: '600' }}>Specify Custom Capacity Limit:</span>
              </label>
            </div>

            {!tempUnlimited && (
              <div style={{ marginBottom: '16px' }}>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={tempLimitValue}
                  onChange={(e) => setTempLimitValue(e.target.value)}
                  placeholder="e.g. 50"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${colors.border}`,
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
                <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '4px' }}>
                  Current active salesperson count: {salespersons.length}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setIsConfigLimitModalOpen(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.border}`,
                  background: 'none',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveConfigLimit}
                style={{
                  padding: '8px 20px',
                  borderRadius: `${radii.sm}px`,
                  border: 'none',
                  backgroundColor: colors.primary,
                  color: colors.onPrimary,
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Save Configuration
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Email Invitation Preview & Dispatch Confirmation */}
      {emailModalData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: colors.surface,
              borderRadius: `${radii.lg}px`,
              maxWidth: '560px',
              width: '100%',
              padding: '24px',
              boxShadow: shadows.md,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px' }}>✉️</span>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: colors.charcoal }}>
                  Email Invitation Dispatched Successfully
                </h3>
              </div>
              <button
                onClick={() => setEmailModalData(null)}
                style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                backgroundColor: colors.bg,
                padding: '16px',
                borderRadius: `${radii.md}px`,
                border: `1px solid ${colors.border}`,
                fontSize: '12px',
                lineHeight: '20px',
                fontFamily: 'monospace',
                marginBottom: '16px',
              }}
            >
              <div><b>TO:</b> {emailModalData.to} ({emailModalData.name})</div>
              <div><b>SUBJECT:</b> {emailModalData.subject}</div>
              <div><b>STATUS:</b> <span style={{ color: colors.success, fontWeight: '700' }}>✓ DELIVERED</span></div>
              <hr style={{ borderColor: colors.border, margin: '8px 0' }} />
              <div>Dear {emailModalData.name},</div>
              <div style={{ marginTop: '6px' }}>
                You have been invited by the Super Admin to Shri Amudha Small Finance.
              </div>
              <div style={{ marginTop: '6px' }}>
                <b>1. Google Play Store Download:</b><br />
                <a href={emailModalData.downloadLink} target="_blank" rel="noreferrer" style={{ color: '#2563EB' }}>
                  {emailModalData.downloadLink}
                </a>
              </div>
              <div style={{ marginTop: '6px' }}>
                <b>2. Secure Password Activation Link (Valid for 7 days):</b><br />
                <span style={{ color: '#059669', wordBreak: 'break-all' }}>
                  https://finance.shriamudha.com/activate?token={emailModalData.token}&email={encodeURIComponent(emailModalData.to)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setEmailModalData(null)}
                style={{
                  padding: '8px 20px',
                  borderRadius: `${radii.sm}px`,
                  border: 'none',
                  backgroundColor: colors.primary,
                  color: colors.onPrimary,
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
