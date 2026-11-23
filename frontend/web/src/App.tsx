import React, { useState, useEffect } from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';
import { evaluatePermissions } from '@shared/permissions/usePermissions';
import { DEFAULT_ROLE_PERMISSIONS } from '@shared/generated/permission-types';
import { LoansExplorer } from './components/loans/LoansExplorer';
import { SalespersonConfigModule } from './components/users/SalespersonConfigModule';
import { AppHeader } from './components/common/AppHeader';
import { AppSidebar, NavItem } from './components/common/AppSidebar';
import { BottomNavigation } from './components/common/BottomNavigation';
import {
  PrimaryButton,
  SecondaryButton,
  FinancialCard,
  StatusBadge,
  DataTable,
  PageHeader,
  ChartContainer,
  InputField,
  SelectField,
} from './components/common';
import {
  DashboardIcon,
  LoansIcon,
  UsersIcon,
  KycIcon,
  ApprovalsIcon,
  HandoverIcon,
  ReportsIcon,
  WorkflowIcon,
  FormsIcon,
  BullionIcon,
  ShieldIcon,
  PnlIcon,
  AuditIcon,
  LockIcon,
} from './components/icons/BankIcons';

export default function App() {
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    }
  }, [isDark]);

  const isMobile = windowWidth < 768;

  const [currentRole, setCurrentRole] = useState<'SUPER_ADMIN' | 'MANAGER' | 'SALESPERSON'>('SUPER_ADMIN');
  const [isPnlRestricted, setIsPnlRestricted] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'loans_explorer' | 'salespersons' | 'kyc_queue' | 'loan_approvals' | 'handovers' | 'reports' | 'workflows' | 'forms' | 'masters' | 'restrictions' | 'pnl' | 'audit'
  >('dashboard');

  // Workflow Designer State
  const [selectedWorkflow, setSelectedWorkflow] = useState<'CUSTOMER_ONBOARDING' | 'LOAN_DAILY' | 'LOAN_METAL'>('LOAN_DAILY');
  const [simulatedState, setSimulatedState] = useState('PENDING_APPROVAL');

  // Bullion Rates State
  const [goldRate, setGoldRate] = useState(6850);
  const [silverRate, setSilverRate] = useState(92);

  // Form Builder State
  const [customFields, setCustomFields] = useState<Array<{ name: string; label: string; type: string; required: boolean }>>([
    { name: 'businessNature', label: 'Nature of Field Business', type: 'text', required: true },
    { name: 'dailyCashFlow', label: 'Average Daily Cash Flow (₹)', type: 'currency', required: false },
  ]);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('text');

  const permissions = DEFAULT_ROLE_PERMISSIONS[currentRole] || [];
  const restrictions = isPnlRestricted && currentRole === 'MANAGER'
    ? { blockedModules: ['pnl', 'expenses'], presetName: 'NO_PNL_EXPENSES' }
    : null;

  const evaluator = evaluatePermissions({
    role: currentRole,
    permissions,
    restrictions,
    permissionsVersion: 1,
  });

  const canViewPnl = evaluator.hasPermission('pnl:read');

  const addCustomField = () => {
    if (!newFieldName.trim()) return;
    setCustomFields((prev) => [
      ...prev,
      {
        name: newFieldName.toLowerCase().replace(/\s+/g, '_'),
        label: newFieldName,
        type: newFieldType,
        required: false,
      },
    ]);
    setNewFieldName('');
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Portfolio Dashboard', Icon: DashboardIcon, perm: 'dashboard:portfolio' },
    { id: 'loans_explorer', label: 'Loans Explorer', Icon: LoansIcon, perm: 'loans.daily:read' },
    { id: 'salespersons', label: 'Salesperson Config', Icon: UsersIcon, perm: 'users:salespersons' },
    { id: 'kyc_queue', label: 'KYC Verification', Icon: KycIcon, perm: 'documents:verify' },
    { id: 'loan_approvals', label: 'Loan Approvals', Icon: ApprovalsIcon, perm: 'loans.daily:approve' },
    { id: 'handovers', label: 'Cash Handovers', Icon: HandoverIcon, perm: 'handover:accept' },
    { id: 'reports', label: 'PAR & Reports', Icon: ReportsIcon, perm: 'reports:read' },
    { id: 'workflows', label: 'Workflow Designer', Icon: WorkflowIcon, perm: 'workflows:manage' },
    { id: 'forms', label: 'Form Builder', Icon: FormsIcon, perm: 'forms:manage' },
    { id: 'masters', label: 'Bullion Rates', Icon: BullionIcon, perm: 'rates:manage' },
    { id: 'restrictions', label: 'Manager Restrictions', Icon: ShieldIcon, perm: 'restrictions:manage' },
    { id: 'pnl', label: 'Profit & Loss', Icon: PnlIcon, perm: 'pnl:read' },
    { id: 'audit', label: 'Audit Ledger', Icon: AuditIcon, perm: 'audit:read' },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg, #FAF8F2)',
        fontFamily: 'var(--font-sans, "Poppins", sans-serif)',
        color: 'var(--charcoal, #1A1A1A)',
        overflowX: 'hidden',
        paddingBottom: isMobile ? '70px' : '0',
      }}
    >
      {/* 1. App Header with Gold Branding & Theme Switcher */}
      <AppHeader
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        isPnlRestricted={isPnlRestricted}
        onPnlRestrictionToggle={setIsPnlRestricted}
        isDark={isDark}
        onThemeToggle={() => setIsDark(!isDark)}
        isMobile={isMobile}
      />

      {/* 2. Main Executive Grid Layout */}
      <div
        style={{
          display: 'flex',
          maxWidth: '1380px',
          margin: '0 auto',
          padding: isMobile ? '16px' : '28px 24px',
          gap: isMobile ? '16px' : '24px',
          flexDirection: isMobile ? 'column' : 'row',
          flexWrap: isMobile ? 'wrap' : 'nowrap',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* Sidebar Nav (Desktop & Tablet) */}
        <AppSidebar
          navItems={navItems}
          activeTab={activeTab}
          onTabSelect={(id) => setActiveTab(id as any)}
          hasPermission={(perm) => evaluator.hasPermission(perm)}
          currentRole={currentRole}
          isMobile={isMobile}
        />

        {/* Content Pane */}
        <main style={{ flex: 1, minWidth: 0 }}>
          {/* TAB 1: Portfolio Dashboard */}
          {activeTab === 'dashboard' && (
            <div>
              <PageHeader
                title="Executive Portfolio & Recovery Overview"
                subtitle="Live performance metrics, field collections, bullion collateral reserves, and loan accounts."
                badge="REAL-TIME LEDGER"
                action={
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <SecondaryButton onClick={() => setActiveTab('reports')}>
                      View PAR Report
                    </SecondaryButton>
                    <PrimaryButton onClick={() => setActiveTab('loans_explorer')}>
                      Explore Loans →
                    </PrimaryButton>
                  </div>
                }
              />

              {/* Financial KPI Cards Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                <FinancialCard
                  title="Total Active Portfolio"
                  amount={formatPaiseToRupees(1485000000)}
                  subtitle="418 active loan accounts across 4 branches"
                  trend="+12.4% MoM Growth"
                  trendPositive={true}
                  actionText="Loans Explorer"
                  onAction={() => setActiveTab('loans_explorer')}
                  accentColor="var(--gold-deep, #A67C24)"
                />

                <FinancialCard
                  title="Today's Field Collection"
                  amount={formatPaiseToRupees(4850000)}
                  subtitle="Daily Target: ₹50,000.00"
                  trend="↑ 94.2% Achieved"
                  trendPositive={true}
                  actionText="Handovers"
                  onAction={() => setActiveTab('handovers')}
                  accentColor="var(--success, #15803D)"
                />

                <FinancialCard
                  title="Gold Collateral in Custody"
                  amount="1,840.50 g"
                  subtitle="Valuation: ₹1,24,50,000 (75% LTV Cap)"
                  trend="38 Safe Vault Packets"
                  trendPositive={true}
                  actionText="Bullion Rates"
                  onAction={() => setActiveTab('masters')}
                  accentColor="var(--gold-premium, #D4AF37)"
                />

                <FinancialCard
                  title="Portfolio at Risk (PAR > 30)"
                  amount="2.8%"
                  subtitle="Statutory RBI Threshold: < 4.0%"
                  trend="✓ Healthy Portfolio"
                  trendPositive={true}
                  actionText="Aging Buckets"
                  onAction={() => setActiveTab('reports')}
                  accentColor="var(--success, #15803D)"
                />
              </div>

              {/* Recovery Efficiency & Route Distribution */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                <ChartContainer
                  title="Field Route Recovery Performance"
                  subtitle="Real-time collection achievement against daily recovery quotas."
                  headerAction={
                    <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--success, #15803D)' }}>
                      ● 95.8% Overall Branch Target
                    </span>
                  }
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {[
                      { route: 'Route 1 - Madurai Town Hall & Central Market', collected: '₹18,500', target: '₹19,000', pct: 97.4, officer: 'K. Muthuvel' },
                      { route: 'Route 2 - Anna Nagar Market & Commercial', collected: '₹16,200', target: '₹17,000', pct: 95.3, officer: 'P. Senthil' },
                      { route: 'Route 3 - Simmakkal & Goods Shed Area', collected: '₹13,800', target: '₹15,000', pct: 92.0, officer: 'R. Venkatesh' },
                    ].map((r, i) => (
                      <div key={i} style={{ padding: '12px', borderRadius: '10px', backgroundColor: 'var(--surface-muted, #F4F4F2)', border: '1px solid var(--border, rgba(212, 175, 55, 0.15))' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '13px', fontWeight: '600' }}>
                          <span>{r.route}</span>
                          <span style={{ color: 'var(--gold-deep, #A67C24)', fontVariant: 'tabular-nums' }}>
                            {r.collected} / {r.target} ({r.pct}%)
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--border, rgba(0,0,0,0.08))', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ width: `${r.pct}%`, height: '100%', backgroundColor: 'var(--gold-premium, #D4AF37)', borderRadius: '4px' }} />
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)', marginTop: '4px' }}>
                          Field Officer: <b>{r.officer}</b> • Status: <span style={{ color: 'var(--success, #15803D)', fontWeight: '700' }}>Live Route Active</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ChartContainer>

                <div
                  style={{
                    backgroundColor: 'var(--surface, #FFFFFF)',
                    border: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
                    borderRadius: 'var(--radius-lg, 16px)',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
                      Quick Operations
                    </h3>
                    <p style={{ margin: '0 0 16px 0', fontSize: '12px', color: 'var(--text-secondary, #666666)' }}>
                      Direct shortcuts to critical workflows.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <button
                        onClick={() => setActiveTab('kyc_queue')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          borderRadius: '10px',
                          border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                          backgroundColor: 'var(--surface-muted, #F4F4F2)',
                          color: 'var(--charcoal, #1A1A1A)',
                          fontWeight: '600',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        <span>📋 Customer KYC Queue</span>
                        <StatusBadge label="2 Pending" variant="warning" />
                      </button>

                      <button
                        onClick={() => setActiveTab('loan_approvals')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          borderRadius: '10px',
                          border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                          backgroundColor: 'var(--surface-muted, #F4F4F2)',
                          color: 'var(--charcoal, #1A1A1A)',
                          fontWeight: '600',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        <span>⚖️ Loan Approvals (Maker-Checker)</span>
                        <StatusBadge label="2 Applications" variant="gold" />
                      </button>

                      <button
                        onClick={() => setActiveTab('handovers')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 14px',
                          borderRadius: '10px',
                          border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                          backgroundColor: 'var(--surface-muted, #F4F4F2)',
                          color: 'var(--charcoal, #1A1A1A)',
                          fontWeight: '600',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        <span>💵 Cash Handover Verification</span>
                        <StatusBadge label="Match ₹0" variant="success" />
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: '16px', padding: '12px', borderRadius: '10px', backgroundColor: 'var(--gold-soft, rgba(212, 175, 55, 0.1))', border: '1px solid var(--border, rgba(212, 175, 55, 0.25))' }}>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--gold-deep, #A67C24)', letterSpacing: '0.6px' }}>
                      SECURITY STATUS: ENFORCED
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--charcoal, #1A1A1A)', marginTop: '2px' }}>
                      ACID transactions active • Maker-Checker separation enforced.
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Ledger Transactions Table */}
              <div style={{ backgroundColor: 'var(--surface, #FFFFFF)', padding: '24px', borderRadius: 'var(--radius-lg, 16px)', border: '1px solid var(--border, rgba(212, 175, 55, 0.2))' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
                      Recent Real-Time Ledger Transactions
                    </h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #666666)' }}>
                      Live issued receipts, loan repayments, and sanctions.
                    </p>
                  </div>
                  <SecondaryButton onClick={() => setActiveTab('audit')}>
                    View Full Audit Ledger
                  </SecondaryButton>
                </div>

                <DataTable headers={['Receipt No', 'Borrower Account', 'Loan Product', 'Amount', 'Payment Mode', 'Collector', 'Status']}>
                  <tr>
                    <td><code>REC-BR1-000492</code></td>
                    <td><b>M. Murugan</b><br/><span style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>CUST-00042</span></td>
                    <td>Daily Micro Loan (#D-104)</td>
                    <td style={{ fontWeight: '700', fontVariant: 'tabular-nums' }}>₹500.00</td>
                    <td><StatusBadge label="CASH" variant="neutral" dot={false} /></td>
                    <td>sales1 (Route 1)</td>
                    <td><StatusBadge label="VERIFIED" variant="success" /></td>
                  </tr>
                  <tr>
                    <td><code>REC-BR1-000491</code></td>
                    <td><b>P. Lakshmi</b><br/><span style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>CUST-00038</span></td>
                    <td>Weekly Business (#W-209)</td>
                    <td style={{ fontWeight: '700', fontVariant: 'tabular-nums' }}>₹1,200.00</td>
                    <td><StatusBadge label="UPI / GPAY" variant="info" dot={false} /></td>
                    <td>sales1 (Route 1)</td>
                    <td><StatusBadge label="VERIFIED" variant="success" /></td>
                  </tr>
                  <tr>
                    <td><code>REC-BR1-000490</code></td>
                    <td><b>K. Murugesan</b><br/><span style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>CUST-00040</span></td>
                    <td>Gold Pawn (#G-088)</td>
                    <td style={{ fontWeight: '700', fontVariant: 'tabular-nums' }}>₹2,400.00</td>
                    <td><StatusBadge label="CASH" variant="neutral" dot={false} /></td>
                    <td>sales2 (Route 2)</td>
                    <td><StatusBadge label="VERIFIED" variant="success" /></td>
                  </tr>
                </DataTable>
              </div>
            </div>
          )}

          {/* TAB: Loans & Category Explorer */}
          {activeTab === 'loans_explorer' && (
            <LoansExplorer currentRole={currentRole} isMobile={isMobile} />
          )}

          {/* TAB: Salesperson Configuration Module (Super Admin Only) */}
          {activeTab === 'salespersons' && <SalespersonConfigModule />}

          {/* TAB 2: Customer KYC Verification Queue */}
          {activeTab === 'kyc_queue' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Customer KYC Verification Queue"
                subtitle="Demographic documents, live Verhoeff Aadhaar checksum, PAN verification, and Mantra thumbprint templates."
                badge="MAKER-CHECKER GATE"
                action={<StatusBadge label="2 Pending Verification" variant="warning" />}
              />

              <DataTable headers={['Customer / Code', 'Identity & Checks', 'CIBIL & Biometrics', 'Onboarded By', 'Action']}>
                <tr>
                  <td>
                    <div style={{ fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>K. Murugesan</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                      Code: CUST-00042 • 98421-54321
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-disabled, #BDBDBD)', marginTop: '1px' }}>
                      14A, Anna Nagar 2nd St, Madurai
                    </div>
                  </td>
                  <td>
                    <div style={{ color: 'var(--success, #15803D)', fontWeight: '600' }}>✓ Aadhaar: XXXX-XXXX-4034</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                      Verhoeff Valid • Encrypted AES-256
                    </div>
                    <div style={{ color: 'var(--gold-deep, #A67C24)', fontWeight: '600', marginTop: '2px' }}>
                      PAN: ABCDE1234F (Verified)
                    </div>
                  </td>
                  <td>
                    <StatusBadge label="CIBIL: 785 EXCELLENT" variant="success" />
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)', marginTop: '6px' }}>
                      Thumbprint: ISO Template (96% Quality)
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--charcoal, #1A1A1A)' }}>sales1 (Route 1)</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                      Today at 10:15 AM
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <PrimaryButton
                      onClick={() => alert('Customer CUST-00042 KYC approved! Status updated to VERIFIED.')}
                    >
                      Approve KYC ✓
                    </PrimaryButton>
                  </td>
                </tr>
              </DataTable>
            </div>
          )}

          {/* TAB 3: Loan Approvals Queue (Maker-Checker) */}
          {activeTab === 'loan_approvals' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Loan Approvals Queue (Maker-Checker Enforced)"
                subtitle="Branch Manager validation. Originator cannot approve their own loan application."
                badge="CREDIT COMMITTEE"
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div
                  style={{
                    border: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
                    borderRadius: 'var(--radius-md, 14px)',
                    padding: '20px',
                    backgroundColor: 'var(--surface, #FFFFFF)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <StatusBadge label="DAILY MICRO LOAN" variant="gold" />
                      <h3 style={{ margin: '8px 0 4px 0', fontSize: '20px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)' }}>
                        ₹20,000.00 • LN-202610-0012
                      </h3>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary, #666666)' }}>
                        Customer: M. Murugan (CUST-00042) • Tenure: 100 Days • Installment: ₹224/day • Created By: <b>sales1</b>
                      </div>
                    </div>
                    <PrimaryButton
                      onClick={() => alert('Loan LN-202610-0012 approved! Disbursal scheduled.')}
                    >
                      Approve Application ✓
                    </PrimaryButton>
                  </div>
                </div>

                <div
                  style={{
                    border: '1px solid var(--border-strong, rgba(212, 175, 55, 0.4))',
                    borderRadius: 'var(--radius-md, 14px)',
                    padding: '20px',
                    backgroundColor: 'var(--surface, #FFFFFF)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <StatusBadge label="GOLD COLLATERAL LOAN (70% LTV)" variant="warning" />
                      <h3 style={{ margin: '8px 0 4px 0', fontSize: '20px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)' }}>
                        ₹1,20,000.00 • LN-202610-0014
                      </h3>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary, #666666)' }}>
                        Collateral: 25.5g Net 22K Gold • Valuation: ₹1,74,675 • LTV: 68.7% (Ceiling: 75%) • Vault: <b>PKT-GLD-0042</b>
                      </div>
                    </div>
                    <PrimaryButton
                      onClick={() => alert('Gold Loan LN-202610-0014 approved and vault custody verified!')}
                    >
                      Approve & Verify Vault ✓
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Daily Cash Handover Verification */}
          {activeTab === 'handovers' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Daily Cash Handover Verification"
                subtitle="Reconcile physical cash counts submitted by field agents against system collection records."
                badge="TILL RECONCILIATION"
              />

              <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.25))', borderRadius: 'var(--radius-md, 14px)', padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
                      Agent: sales1 (Route 1 - Madurai Town)
                    </h3>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                      Handover Ref: HND-202610-00042 • Submitted at 06:30 PM
                    </div>
                  </div>
                  <StatusBadge label="✓ Exact Match (₹0 Discrepancy)" variant="success" />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px',
                    backgroundColor: 'var(--surface-muted, #F4F4F2)',
                    padding: '16px',
                    borderRadius: '10px',
                    marginBottom: '16px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>System Expected Cash</div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', marginTop: '4px' }}>
                      ₹18,500.00
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>Counted & Submitted</div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', marginTop: '4px' }}>
                      ₹18,500.00
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>Direct UPI Collection</div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--gold-deep, #A67C24)', fontVariant: 'tabular-nums', marginTop: '4px' }}>
                      ₹4,200.00
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary, #666666)', marginBottom: '20px', lineHeight: '20px' }}>
                  <b>Physical Denominations Breakdown:</b> 30x ₹500 (₹15,000) + 10x ₹200 (₹2,000) + 12x ₹100 (₹1,200) + 4x ₹50 (₹200) + 4x ₹20 (₹80) + 2x ₹10 (₹20) = <b>₹18,500.00</b>
                </div>

                <PrimaryButton
                  onClick={() => alert('Cash Handover HND-202610-00042 accepted and vaulted into Branch Till!')}
                >
                  Accept & Vault Cash ✓
                </PrimaryButton>
              </div>
            </div>
          )}

          {/* TAB 5: PAR & Reports */}
          {activeTab === 'reports' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Portfolio at Risk (PAR) & Recovery Analytics"
                subtitle="Overdue aging buckets, recovery rates, and route-wise collection performance."
                badge="RISK & RECOVERY"
              />

              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
                Portfolio Aging Buckets (Paise / INR)
              </h4>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '12px',
                  marginBottom: '24px',
                }}
              >
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', padding: '14px', borderRadius: '10px', backgroundColor: 'var(--success-soft, rgba(21, 128, 61, 0.08))' }}>
                  <div style={{ fontSize: '11px', color: 'var(--success, #15803D)', fontWeight: '700' }}>CURRENT (0 DAYS)</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', margin: '4px 0' }}>₹1,38,20,000</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>93.1% of portfolio</div>
                </div>
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', padding: '14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--warning, #B45309)', fontWeight: '700' }}>PAR 1-30 DAYS</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', margin: '4px 0' }}>₹6,40,000</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>4.3% of portfolio</div>
                </div>
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', padding: '14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--warning, #B45309)', fontWeight: '700' }}>PAR 31-60 DAYS</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', margin: '4px 0' }}>₹2,10,000</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>1.4% of portfolio</div>
                </div>
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', padding: '14px', borderRadius: '10px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--danger, #C62828)', fontWeight: '700' }}>PAR 61-90 DAYS</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)', fontVariant: 'tabular-nums', margin: '4px 0' }}>₹1,10,000</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>0.7% of portfolio</div>
                </div>
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', padding: '14px', borderRadius: '10px', backgroundColor: 'var(--danger-soft, rgba(198, 40, 40, 0.08))' }}>
                  <div style={{ fontSize: '11px', color: 'var(--danger, #C62828)', fontWeight: '700' }}>NPA (&gt;90 DAYS)</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--danger, #C62828)', fontVariant: 'tabular-nums', margin: '4px 0' }}>₹70,000</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #666666)' }}>0.5% (Low NPA)</div>
                </div>
              </div>

              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>
                Route Recovery Efficiency
              </h4>
              <DataTable headers={['Route', 'Active Borrowers', 'Monthly Target', 'Total Collected', 'Recovery Rate']}>
                <tr>
                  <td style={{ fontWeight: '600' }}>Route 1 - Madurai Town</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>148</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>₹5,00,000</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>₹4,85,000</td>
                  <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--success, #15803D)' }}>97.0%</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: '600' }}>Route 2 - Anna Nagar Market</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>132</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>₹4,20,000</td>
                  <td style={{ textAlign: 'right', fontVariant: 'tabular-nums' }}>₹3,98,000</td>
                  <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--success, #15803D)' }}>94.8%</td>
                </tr>
              </DataTable>
            </div>
          )}

          {/* TAB 6: Workflow Designer */}
          {activeTab === 'workflows' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Dynamic Workflow Designer"
                subtitle="Configure versioned states, declarative guards, Maker-Checker rules, and SLA triggers."
                badge="ENGINE CORE"
                action={
                  <SelectField
                    value={selectedWorkflow}
                    onChange={(e) => setSelectedWorkflow(e.target.value as any)}
                    options={[
                      { label: 'Daily Collection Loan', value: 'LOAN_DAILY' },
                      { label: 'Gold & Silver Pawn Loan', value: 'LOAN_METAL' },
                      { label: 'Customer Onboarding', value: 'CUSTOMER_ONBOARDING' },
                    ]}
                  />
                }
              />

              <div
                style={{
                  backgroundColor: 'var(--gold-soft, rgba(212, 175, 55, 0.12))',
                  padding: '16px',
                  borderRadius: 'var(--radius-md, 14px)',
                  border: '1px solid var(--border, rgba(212, 175, 55, 0.25))',
                  marginBottom: '20px',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--gold-deep, #A67C24)', marginBottom: '10px', letterSpacing: '0.6px' }}>
                  SIMULATE WORKFLOW TRANSITION GRAPH
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {['DRAFT', 'PENDING_VERIFICATION', 'PENDING_APPROVAL', 'APPROVED', 'DISBURSED', 'ACTIVE', 'CLOSED'].map((s, idx) => (
                    <React.Fragment key={s}>
                      <button
                        onClick={() => setSimulatedState(s)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '9999px',
                          border: `1px solid ${simulatedState === s ? 'var(--gold-deep, #A67C24)' : 'var(--border, rgba(212, 175, 55, 0.3))'}`,
                          backgroundColor: simulatedState === s ? 'var(--gold-premium, #D4AF37)' : 'var(--surface, #FFFFFF)',
                          color: simulatedState === s ? '#080808' : 'var(--charcoal, #1A1A1A)',
                          fontSize: '11px',
                          fontWeight: '700',
                          cursor: 'pointer',
                        }}
                      >
                        {s}
                      </button>
                      {idx < 6 && <span style={{ color: 'var(--text-secondary, #666666)' }}>→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', borderRadius: 'var(--radius-md, 14px)', padding: '20px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: 'var(--charcoal, #1A1A1A)' }}>
                  Allowed Transitions from: <code>{simulatedState}</code>
                </h4>
                {simulatedState === 'PENDING_APPROVAL' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', borderRadius: '10px' }}>
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--charcoal, #1A1A1A)' }}>Action: Sanction & Approve Loan</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                          Guards: Maker-Checker required • Ceilings: Manager max ₹1,00,000; Super Admin unlimited
                        </div>
                      </div>
                      <StatusBadge label={`Permitted for ${currentRole}`} variant="success" />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', borderRadius: '10px' }}>
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--danger, #C62828)' }}>Action: Reject Application</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '2px' }}>
                          Action: Returns application to DRAFT with required rejection reason note
                        </div>
                      </div>
                      <StatusBadge label={`Permitted for ${currentRole}`} variant="danger" />
                    </div>
                  </div>
                )}
                {simulatedState !== 'PENDING_APPROVAL' && (
                  <div style={{ color: 'var(--text-secondary, #666666)', fontSize: '13px' }}>
                    Transitions from <b>{simulatedState}</b> are evaluated inside an ACID transaction with optimistic concurrency lock (<code>rev</code>).
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: Dynamic Form Builder */}
          {activeTab === 'forms' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Dynamic Form Builder"
                subtitle="Add custom fields stored in indexed customFields subdocument without requiring mobile code redeployments."
                badge="SCHEMA BUILDER"
              />

              {/* Add Field Bar */}
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  marginBottom: '20px',
                  padding: '16px',
                  backgroundColor: 'var(--surface-muted, #F4F4F2)',
                  borderRadius: 'var(--radius-md, 14px)',
                  border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <InputField
                    placeholder="New Field Label (e.g. Shop Ownership Status)"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                  />
                </div>
                <div style={{ width: '180px' }}>
                  <SelectField
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value)}
                    options={[
                      { label: 'Text Input', value: 'text' },
                      { label: 'Numeric', value: 'number' },
                      { label: 'Currency (Paise)', value: 'currency' },
                      { label: 'Date Picker', value: 'date' },
                      { label: 'Dropdown Options', value: 'dropdown' },
                    ]}
                  />
                </div>
                <PrimaryButton onClick={addCustomField}>
                  + Add Custom Field
                </PrimaryButton>
              </div>

              {/* Active Fields Table */}
              <DataTable headers={['Field Key', 'Label', 'Type', 'Mandatory', 'Classification']}>
                <tr>
                  <td><code>fullName</code></td>
                  <td>Borrower Full Name</td>
                  <td>Text</td>
                  <td>Yes</td>
                  <td><StatusBadge label="System Baseline" variant="gold" /></td>
                </tr>
                <tr>
                  <td><code>aadhaarNumber</code></td>
                  <td>Aadhaar (Verhoeff Checksum)</td>
                  <td>Number</td>
                  <td>Yes</td>
                  <td><StatusBadge label="AES-256 Encrypted" variant="gold" /></td>
                </tr>
                {customFields.map((f) => (
                  <tr key={f.name}>
                    <td><code>customFields.{f.name}</code></td>
                    <td>{f.label}</td>
                    <td>{f.type}</td>
                    <td>{f.required ? 'Yes' : 'No'}</td>
                    <td><StatusBadge label="Dynamic Field" variant="success" /></td>
                  </tr>
                ))}
              </DataTable>
            </div>
          )}

          {/* TAB 8: Gold & Silver Rate Master */}
          {activeTab === 'masters' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Gold & Silver Rate Master"
                subtitle="Daily bullion rates drive gold collateral valuations, statutory LTV calculations (75% max), and appraisal sheets."
                badge="BULLION MASTER"
              />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{ padding: '24px', backgroundColor: 'var(--surface, #FFFFFF)', borderRadius: 'var(--radius-md, 14px)', border: '1px solid var(--border-strong, rgba(212, 175, 55, 0.4))' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--gold-deep, #A67C24)', letterSpacing: '0.6px' }}>
                    TODAY'S 22K GOLD RATE (PER GRAM)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px' }}>
                    <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)' }}>₹</span>
                    <input
                      type="number"
                      value={goldRate}
                      onChange={(e) => setGoldRate(Number(e.target.value))}
                      style={{
                        fontSize: '22px',
                        fontWeight: '800',
                        width: '140px',
                        height: '42px',
                        padding: '0 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border, rgba(212, 175, 55, 0.3))',
                        color: 'var(--charcoal, #1A1A1A)',
                        backgroundColor: 'var(--surface-muted, #F4F4F2)',
                        fontVariant: 'tabular-nums',
                        outline: 'none',
                      }}
                    />
                    <PrimaryButton onClick={() => alert(`22K Gold Rate published at ₹${goldRate}/g. Field apps updated.`)}>
                      Publish Rate
                    </PrimaryButton>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '12px' }}>
                    Derived 24K Pure: ₹{Math.round(goldRate * (24 / 22))} • 18K Standard: ₹{Math.round(goldRate * (18 / 22))}
                  </div>
                </div>

                <div style={{ padding: '24px', backgroundColor: 'var(--surface, #FFFFFF)', borderRadius: 'var(--radius-md, 14px)', border: '1px solid var(--border, rgba(212, 175, 55, 0.25))' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary, #666666)', letterSpacing: '0.6px' }}>
                    TODAY'S 999 SILVER RATE (PER GRAM)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px' }}>
                    <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--charcoal, #1A1A1A)' }}>₹</span>
                    <input
                      type="number"
                      value={silverRate}
                      onChange={(e) => setSilverRate(Number(e.target.value))}
                      style={{
                        fontSize: '22px',
                        fontWeight: '800',
                        width: '140px',
                        height: '42px',
                        padding: '0 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border, rgba(212, 175, 55, 0.3))',
                        color: 'var(--charcoal, #1A1A1A)',
                        backgroundColor: 'var(--surface-muted, #F4F4F2)',
                        fontVariant: 'tabular-nums',
                        outline: 'none',
                      }}
                    />
                    <PrimaryButton onClick={() => alert(`Silver Rate published at ₹${silverRate}/g.`)}>
                      Publish Rate
                    </PrimaryButton>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary, #666666)', marginTop: '12px' }}>
                    925 Sterling Silver: ₹{Math.round(silverRate * 0.925)}/g
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: Manager Restrictions */}
          {activeTab === 'restrictions' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Manager Restrictions Engine (Super Admin Only)"
                subtitle="Restrict specific branch managers without mutating base role definitions. Deny-wins principle enforced."
                badge="ACCESS CONTROL"
              />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.25))', padding: '20px', borderRadius: 'var(--radius-md, 14px)' }}>
                  <h4 style={{ margin: '0 0 14px 0', fontSize: '14px', color: 'var(--charcoal, #1A1A1A)' }}>Pre-configured Security Presets</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button
                      style={{
                        padding: '12px 14px',
                        textAlign: 'left',
                        borderRadius: '8px',
                        border: '1px solid var(--border, rgba(212, 175, 55, 0.3))',
                        backgroundColor: 'var(--gold-soft, rgba(212, 175, 55, 0.12))',
                        color: 'var(--charcoal, #1A1A1A)',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      🔒 "No P&L and Expenses" (Hide Net Margins)
                    </button>
                    <button
                      style={{
                        padding: '12px 14px',
                        textAlign: 'left',
                        borderRadius: '8px',
                        border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                        backgroundColor: 'var(--surface, #FFFFFF)',
                        color: 'var(--charcoal, #1A1A1A)',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      📋 "Operations Only (No Financial Statements)"
                    </button>
                    <button
                      style={{
                        padding: '12px 14px',
                        textAlign: 'left',
                        borderRadius: '8px',
                        border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                        backgroundColor: 'var(--surface, #FFFFFF)',
                        color: 'var(--charcoal, #1A1A1A)',
                        fontWeight: '600',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      ⏱️ "Junior Manager (₹50,000 Sanction Ceiling)"
                    </button>
                  </div>
                </div>

                <div style={{ border: '1px solid var(--border, rgba(212, 175, 55, 0.25))', padding: '20px', borderRadius: 'var(--radius-md, 14px)' }}>
                  <h4 style={{ margin: '0 0 14px 0', fontSize: '14px', color: 'var(--charcoal, #1A1A1A)' }}>Enforced Security Properties</h4>
                  <ul style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary, #666666)', lineHeight: '24px', margin: 0 }}>
                    <li>Deny-Wins principle enforced centrally in PermissionsGuard</li>
                    <li>Manager cannot approve own loans (Maker-Checker strictly enforced)</li>
                    <li>Automatic TTL index evicts expired temporary restrictions</li>
                    <li>Realtime cache invalidation increments user <code>permissionsVersion</code></li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: Profit & Loss Statement */}
          {activeTab === 'pnl' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="Profit & Loss Statement"
                subtitle="Financial statement guarded by pnl:read permission check."
                badge="FINANCIAL P&L"
              />

              {canViewPnl ? (
                <div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '12px',
                      margin: '20px 0',
                    }}
                  >
                    <FinancialCard
                      title="Interest Income"
                      amount="+ ₹3,42,000"
                      accentColor="var(--success, #15803D)"
                    />
                    <FinancialCard
                      title="Fees & Charges"
                      amount="+ ₹48,000"
                      accentColor="var(--success, #15803D)"
                    />
                    <FinancialCard
                      title="Branch Expenses"
                      amount="- ₹1,24,000"
                      accentColor="var(--danger, #C62828)"
                    />
                    <FinancialCard
                      title="Net Operating Profit"
                      amount="₹2,66,000"
                      trend="↑ 18.2% Margin"
                      trendPositive={true}
                      accentColor="var(--gold-deep, #A67C24)"
                    />
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '48px 24px', backgroundColor: 'var(--surface-muted, #F4F4F2)', borderRadius: '12px', border: '1px dashed var(--danger, #C62828)' }}>
                  <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔒</div>
                  <h3 style={{ margin: '0 0 8px 0', color: 'var(--danger, #C62828)', fontSize: '18px', fontWeight: '800' }}>
                    403 FORBIDDEN: Access to P&L Restricted
                  </h3>
                  <p style={{ color: 'var(--text-secondary, #666666)', maxWidth: '420px', margin: '0 auto', fontSize: '13px' }}>
                    Your current account does not have authorization to inspect business net profit margins or financial statements.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 11: Audit Ledger */}
          {activeTab === 'audit' && (
            <div
              style={{
                backgroundColor: 'var(--surface, #FFFFFF)',
                padding: '24px',
                borderRadius: 'var(--radius-lg, 16px)',
                border: '1px solid var(--border, rgba(212, 175, 55, 0.2))',
                boxShadow: shadows.sm,
              }}
            >
              <PageHeader
                title="System Audit & Security Activity"
                subtitle="Immutable ledger of all state mutations, Maker-Checker approvals, and unauthorized permission attempts."
                badge="IMMUTABLE LEDGER"
              />

              <div style={{ fontSize: '13px', color: 'var(--text-secondary, #666666)', border: '1px solid var(--border, rgba(212, 175, 55, 0.2))', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border, rgba(212, 175, 55, 0.15))', backgroundColor: 'var(--surface, #FFFFFF)' }}>
                  [2026-10-25 10:30] <b>SUPER_ADMIN</b> assigned preset "NO_PNL_EXPENSES" to manager <code>manager2</code>.
                </div>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border, rgba(212, 175, 55, 0.15))', backgroundColor: 'var(--surface-muted, #F4F4F2)' }}>
                  [2026-10-25 10:14] <b>sales1</b> collected ₹500 (CASH) from customer M. Murugan. Receipt <code>REC-BR1-000492</code> issued.
                </div>
                <div style={{ padding: '14px 18px', backgroundColor: 'var(--surface, #FFFFFF)' }}>
                  [2026-10-25 09:45] <b>manager1</b> approved Daily Loan Application #D-104 (₹15,000). Maker-checker verified.
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      {isMobile && (
        <BottomNavigation
          navItems={navItems}
          activeTab={activeTab}
          onTabSelect={(id) => setActiveTab(id as any)}
          hasPermission={(perm) => evaluator.hasPermission(perm)}
        />
      )}
    </div>
  );
}
