import React, { useState, useMemo } from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees, parseRupeesToPaise } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';
import { calculateSchedule, calculateBullionValuation, LoanCategory, CalculationMethod } from '@shared/finance/loan-engine';

interface Props {
  onClose: () => void;
  onSubmit: (loanData: any) => void;
  isSubmitting?: boolean;
}

export const NewLoanModal: React.FC<Props> = ({
  onClose,
  onSubmit,
  isSubmitting = false,
}) => {
  const [loanType, setLoanType] = useState<LoanCategory>('DAILY');
  const [customerId, setCustomerId] = useState('');
  const [principalRupees, setPrincipalRupees] = useState('20000');
  const [interestPercent, setInterestPercent] = useState('12');
  const [tenure, setTenure] = useState('100');
  const [tenureUnit, setTenureUnit] = useState<'DAYS' | 'WEEKS' | 'MONTHS'>('DAYS');
  const [calculationType, setCalculationType] = useState<CalculationMethod>('FLAT');
  const [repaymentFrequency, setRepaymentFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');

  // Category specific state: Vehicle
  const [vehReg, setVehReg] = useState('');
  const [vehMake, setVehMake] = useState('');
  const [vehModel, setVehModel] = useState('');
  const [vehYear, setVehYear] = useState('');

  // Category specific state: Metal (Gold/Silver)
  const [metalGrams, setMetalGrams] = useState('');
  const [goldRatePerGram, setGoldRatePerGram] = useState('6850');
  const [vaultPacket, setVaultPacket] = useState('');
  const [appraiser, setAppraiser] = useState('');

  // Category specific state: Business
  const [bizName, setBizName] = useState('');
  const [bizType, setBizType] = useState('');
  const [bizGstin, setBizGstin] = useState('');
  const [bizTurnover, setBizTurnover] = useState('');

  // Category specific state: Property
  const [propSurvey, setPropSurvey] = useState('');
  const [propAddress, setPropAddress] = useState('');
  const [propValuation, setPropValuation] = useState('');

  // Calculate bullion appraisal & LTV
  const bullionValuation = useMemo(() => {
    const grams = parseFloat(metalGrams) || 0;
    const ratePaise = (parseFloat(goldRatePerGram) || 0) * 100;
    return calculateBullionValuation([{ netWeightGrams: grams, ratePerGramPaise: ratePaise }], 75);
  }, [metalGrams, goldRatePerGram]);

  // Live Amortization Schedule Preview
  const schedulePreview = useMemo(() => {
    const pPaise = parseRupeesToPaise(principalRupees);
    const rate = parseFloat(interestPercent) || 0;
    const t = parseInt(tenure, 10) || 1;

    try {
      return calculateSchedule({
        principalPaise: pPaise,
        annualRatePercent: rate,
        tenure: t,
        tenureUnit,
        calculationMethod: calculationType,
        repaymentFrequency,
      });
    } catch {
      return null;
    }
  }, [principalRupees, interestPercent, tenure, tenureUnit, calculationType, repaymentFrequency]);

  const handleCategorySelect = (cat: LoanCategory) => {
    setLoanType(cat);
    if (cat === 'DAILY') {
      setTenure('100');
      setTenureUnit('DAYS');
      setRepaymentFrequency('DAILY');
      setCalculationType('FLAT');
      setInterestPercent('12');
      setPrincipalRupees('20000');
    } else if (cat === 'WEEKLY') {
      setTenure('25');
      setTenureUnit('WEEKS');
      setRepaymentFrequency('WEEKLY');
      setCalculationType('FLAT');
      setInterestPercent('14');
      setPrincipalRupees('30000');
    } else if (cat === 'METAL') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('FLAT');
      setInterestPercent('11');
      setPrincipalRupees('50000');
    } else if (cat === 'SILVER') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('FLAT');
      setInterestPercent('12');
      setPrincipalRupees('15000');
    } else if (cat === 'TWO_WHEELER' || cat === 'FOUR_WHEELER') {
      setTenure('24');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('13.5');
      setPrincipalRupees(cat === 'TWO_WHEELER' ? '60000' : '300000');
    } else if (cat === 'BUSINESS') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('15');
      setPrincipalRupees('150000');
    } else if (cat === 'PROPERTY') {
      setTenure('36');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('12');
      setPrincipalRupees('500000');
    } else {
      setTenure('18');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('16');
      setPrincipalRupees('50000');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const principalPaise = parseRupeesToPaise(principalRupees);

    // Statutory 75% LTV Guard for Metal
    if (loanType === 'METAL') {
      if (principalPaise > bullionValuation.maxSanctionLoanPaise) {
        alert(
          `Sanction amount (₹${principalRupees}) exceeds maximum permissible 75% LTV statutory ceiling of ₹${(bullionValuation.maxSanctionLoanPaise / 100).toLocaleString('en-IN')}`
        );
        return;
      }
    }

    const payload: any = {
      customerId: customerId.trim() || 'CUST-DEMO-001',
      loanType,
      principalPaise,
      interestRatePercent: parseFloat(interestPercent) || 0,
      tenure: parseInt(tenure, 10) || 1,
      tenureUnit,
      calculationType,
      repaymentFrequency,
    };

    if (loanType === 'TWO_WHEELER' || loanType === 'FOUR_WHEELER') {
      payload.vehicleCollateral = {
        vehicleType: loanType,
        registrationNumber: vehReg,
        make: vehMake,
        model: vehModel,
        year: parseInt(vehYear, 10) || 2024,
        exShowroomPricePaise: principalPaise * 1.25,
      };
    } else if (loanType === 'METAL') {
      payload.metalCollateral = {
        metalType: 'GOLD',
        ornaments: [
          {
            itemName: 'Gold Ornaments / Jewellery 22K',
            karatOrPurity: '22K',
            grossWeightGrams: (parseFloat(metalGrams) || 0) * 1.05,
            stoneWeightGrams: 0,
            netWeightGrams: parseFloat(metalGrams) || 0,
            ratePerGramPaise: (parseFloat(goldRatePerGram) || 0) * 100,
            itemValuationPaise: bullionValuation.totalValuationPaise,
          },
        ],
        totalGrossGrams: (parseFloat(metalGrams) || 0) * 1.05,
        totalNetGrams: parseFloat(metalGrams) || 0,
        totalValuationPaise: bullionValuation.totalValuationPaise,
        ltvPercent: 75,
        vaultPacketNumber: vaultPacket,
        storageRackNumber: 'RACK-A-01',
        appraiserName: appraiser,
      };
    } else if (loanType === 'BUSINESS') {
      payload.businessDetails = {
        businessName: bizName,
        businessType: bizType,
        gstin: bizGstin,
        annualTurnoverPaise: parseRupeesToPaise(bizTurnover),
        premiseOwnership: 'OWNED',
      };
    } else if (loanType === 'PROPERTY') {
      payload.propertyCollateral = {
        propertyType: 'RESIDENTIAL',
        surveyNumber: propSurvey,
        propertyAddress: propAddress,
        marketValuationPaise: parseRupeesToPaise(propValuation),
        deedType: 'SALE_DEED',
      };
    }

    onSubmit(payload);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32, 41, 56, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: colors.surface,
          borderRadius: `${radii.md}px`,
          maxWidth: '680px',
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: shadows.lg,
          border: `1px solid ${colors.borderStrong}`,
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            backgroundColor: colors.primary,
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: `1px solid ${colors.primaryHover}`,
          }}
        >
          <div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: colors.onPrimary }}>
              Create Loan Application
            </div>
            <div style={{ fontSize: '12px', color: colors.onPrimary, opacity: 0.9, marginTop: '2px' }}>
              Maker-Checker Enforced: Sanctions require Manager Approval before Disbursal
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '20px',
              cursor: 'pointer',
              color: colors.onPrimary,
              fontWeight: '700',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Content Scroll */}
        <form onSubmit={handleSubmit} style={{ padding: '20px', overflowY: 'auto' }}>
          {/* Category Selector Pills */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: '8px' }}>
              Select Loan Product Category *
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {[
                { id: 'DAILY', label: 'Daily Micro', icon: '🗓️' },
                { id: 'WEEKLY', label: 'Weekly Loan', icon: '📅' },
                { id: 'MONTHLY', label: 'Monthly EMI', icon: '🏢' },
                { id: 'TWO_WHEELER', label: 'Two Wheeler', icon: '🛵' },
                { id: 'FOUR_WHEELER', label: 'Four Wheeler', icon: '🚗' },
                { id: 'METAL', label: 'Gold Pawn (75% LTV)', icon: '💎' },
                { id: 'SILVER', label: 'Silver Pawn (70% LTV)', icon: '🥈' },
                { id: 'PERSONAL', label: 'Personal Loan', icon: '👤' },
                { id: 'BUSINESS', label: 'Business MSME', icon: '🏬' },
                { id: 'PROPERTY', label: 'Property Loan', icon: '🏠' },
              ].map((cat) => {
                const isSelected = loanType === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat.id as LoanCategory)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: `${radii.pill}px`,
                      border: `1px solid ${isSelected ? colors.primaryHover : colors.borderStrong}`,
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      color: isSelected ? colors.onPrimary : colors.charcoal,
                      fontSize: '12px',
                      fontWeight: isSelected ? '700' : '600',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{cat.icon}</span> {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Schedule Calculation Hero Card */}
          {schedulePreview && (
            <div
              style={{
                backgroundColor: colors.primarySoft,
                border: `1px solid ${colors.primaryBorder}`,
                borderRadius: `${radii.sm}px`,
                padding: '14px 16px',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: '700', color: colors.primaryText, textTransform: 'uppercase' }}>
                Estimated Repayment Installment
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '4px' }}>
                <span style={{ fontSize: '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                  {formatPaiseToRupees(schedulePreview.installmentAmountPaise, false)}{' '}
                  <span style={{ fontSize: '13px', fontWeight: '500', color: colors.textSecondary }}>
                    / {repaymentFrequency === 'DAILY' ? 'day' : repaymentFrequency === 'WEEKLY' ? 'week' : 'month'}
                  </span>
                </span>
                <span style={{ fontSize: '12px', fontWeight: '600', color: colors.charcoal }}>
                  Total Payable: {formatPaiseToRupees(schedulePreview.totalPayablePaise, false)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '16px', marginTop: '8px', paddingTop: '8px', borderTop: `1px solid ${colors.primaryBorder}`, fontSize: '12px', color: colors.textSecondary }}>
                <span>Principal: {formatPaiseToRupees(parseRupeesToPaise(principalRupees), false)}</span>
                <span>Total Interest: {formatPaiseToRupees(schedulePreview.totalInterestPaise, false)}</span>
                <span>Tenure: {tenure} {tenureUnit.toLowerCase()}</span>
              </div>
            </div>
          )}

          {/* Borrower Account Selection */}
          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '4px' }}>
              Borrower Customer Code / ID *
            </label>
            <input
              type="text"
              placeholder="e.g. CUST-202610-00001 (or Borrower Name)"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Principal & Interest Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '4px' }}>
                Principal Sanction Amount (₹) *
              </label>
              <input
                type="number"
                value={principalRupees}
                onChange={(e) => setPrincipalRupees(e.target.value)}
                required
                min="1000"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  fontSize: '14px',
                  fontWeight: '700',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '4px' }}>
                Interest Rate (% p.a.) *
              </label>
              <input
                type="number"
                step="0.1"
                value={interestPercent}
                onChange={(e) => setInterestPercent(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  fontSize: '14px',
                  fontWeight: '700',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Tenure & Frequency Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: colors.textSecondary, marginBottom: '4px' }}>
                Tenure Value *
              </label>
              <input
                type="number"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                required
                min="1"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: colors.textSecondary, marginBottom: '4px' }}>
                Tenure Unit
              </label>
              <select
                value={tenureUnit}
                onChange={(e) => setTenureUnit(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  fontSize: '13px',
                  boxSizing: 'border-box',
                  backgroundColor: colors.surface,
                }}
              >
                <option value="DAYS">Days</option>
                <option value="WEEKS">Weeks</option>
                <option value="MONTHS">Months</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: colors.textSecondary, marginBottom: '4px' }}>
                Method
              </label>
              <select
                value={calculationType}
                onChange={(e) => setCalculationType(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  fontSize: '13px',
                  boxSizing: 'border-box',
                  backgroundColor: colors.surface,
                }}
              >
                <option value="FLAT">Flat Rate</option>
                <option value="REDUCING">Reducing Balance</option>
                <option value="BULLET">Bullet / Int-Only</option>
              </select>
            </div>
          </div>

          {/* Conditional Category Section */}
          {/* Metal Appraisal */}
          {loanType === 'METAL' && (
            <div style={{ backgroundColor: colors.bg, padding: '14px', borderRadius: `${radii.sm}px`, border: `1px solid ${colors.borderStrong}`, marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '10px' }}>
                💎 Gold Bullion Appraisal & 75% Statutory LTV
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>Net Weight (Grams)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={metalGrams}
                    onChange={(e) => setMetalGrams(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>Rate (₹ / gram 22K)</label>
                  <input
                    type="number"
                    value={goldRatePerGram}
                    onChange={(e) => setGoldRatePerGram(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: colors.surface, padding: '8px 10px', borderRadius: '4px', fontSize: '12px', border: `1px solid ${colors.border}` }}>
                <span>Market Valuation: <strong>{formatPaiseToRupees(bullionValuation.totalValuationPaise, false)}</strong></span>
                <span style={{ color: colors.primaryText, fontWeight: '700' }}>
                  Max 75% LTV Cap: {formatPaiseToRupees(bullionValuation.maxSanctionLoanPaise, false)}
                </span>
              </div>
            </div>
          )}

          {/* Vehicle Collateral */}
          {(loanType === 'TWO_WHEELER' || loanType === 'FOUR_WHEELER') && (
            <div style={{ backgroundColor: colors.bg, padding: '14px', borderRadius: `${radii.sm}px`, border: `1px solid ${colors.borderStrong}`, marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '10px' }}>
                🛵 Vehicle Hypothecation Details
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>Registration Number *</label>
                  <input
                    type="text"
                    value={vehReg}
                    onChange={(e) => setVehReg(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>Make & Model</label>
                  <input
                    type="text"
                    value={`${vehMake} ${vehModel}`}
                    onChange={(e) => setVehModel(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Business Details */}
          {loanType === 'BUSINESS' && (
            <div style={{ backgroundColor: colors.bg, padding: '14px', borderRadius: `${radii.sm}px`, border: `1px solid ${colors.borderStrong}`, marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '10px' }}>
                🏬 Business Enterprise Profile
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>Enterprise Name</label>
                  <input
                    type="text"
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', color: colors.textSecondary }}>GSTIN / MSME Reg</label>
                  <input
                    type="text"
                    value={bizGstin}
                    onChange={(e) => setBizGstin(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: `1px solid ${colors.borderStrong}`, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '16px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '10px 18px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                color: colors.charcoal,
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '10px 22px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.primaryHover}`,
                backgroundColor: colors.primary,
                color: colors.onPrimary,
                fontSize: '13px',
                fontWeight: '700',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.6 : 1,
                boxShadow: shadows.sm,
              }}
            >
              {isSubmitting ? 'Submitting Application...' : 'Submit Application (Maker-Checker)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
