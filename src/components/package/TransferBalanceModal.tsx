import React, { useState, useEffect } from 'react';
import { PackagePlan, RateConfig, DayRecord } from '../../types';
import {
  getIstNow,
  calculateCarryOver,
  transferPlanBalance,
} from '../../services/carryOverEngine';
import {
  X,
  ArrowRightLeft,
  ArrowRight,
  AlertCircle,
  Check,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface TransferBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourcePackage: PackagePlan | null;
  packages: PackagePlan[];
  config: RateConfig;
  records: Record<string, DayRecord>;
  onConfirmTransfer: (
    updatedSource: PackagePlan,
    updatedTarget: PackagePlan,
    clearMealsAfterStopDate: boolean,
    stopDate: string
  ) => void;
}

export const TransferBalanceModal: React.FC<TransferBalanceModalProps> = ({
  isOpen,
  onClose,
  sourcePackage,
  packages,
  config,
  records,
  onConfirmTransfer,
}) => {
  if (!isOpen || !sourcePackage) return null;

  const currency = config.currency || '₹';
  const { dateStr: todayStr } = getIstNow();

  const targetOptions = packages.filter(
    (p) => p.id !== sourcePackage.id && p.status !== 'completed'
  );
  const [targetPkgId, setTargetPkgId] = useState<string>(targetOptions[0]?.id || '');
  const targetPkg = packages.find((p) => p.id === targetPkgId) || targetOptions[0] || null;

  const sourceStats = calculateCarryOver(sourcePackage, records, config);
  const sourceDaily =
    ((sourcePackage.includesBreakfast ? sourcePackage.breakfastRate : 0) +
      (sourcePackage.includesLunch ? sourcePackage.lunchRate : 0)) *
    (sourcePackage.defaultPersons || 1);
  const sourceBudget =
    sourcePackage.totalAmountPaid > 0
      ? sourcePackage.totalAmountPaid
      : sourceDaily * sourcePackage.totalDays;
  const computedRemaining = Math.max(0, sourceBudget - sourceStats.totalSpent);

  const [amountStr, setAmountStr] = useState<string>(String(computedRemaining));
  const [transferDate, setTransferDate] = useState<string>(todayStr);
  const [stopDate, setStopDate] = useState<string>('2026-11-22');
  const [notes, setNotes] = useState<string>(
    `Stopped ${sourcePackage.title} & transferred remaining balance`
  );
  const [clearAfterStop, setClearAfterStop] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && sourcePackage) {
      const sStats = calculateCarryOver(sourcePackage, records, config);
      const sDaily =
        ((sourcePackage.includesBreakfast ? sourcePackage.breakfastRate : 0) +
          (sourcePackage.includesLunch ? sourcePackage.lunchRate : 0)) *
        (sourcePackage.defaultPersons || 1);
      const sBudget =
        sourcePackage.totalAmountPaid > 0
          ? sourcePackage.totalAmountPaid
          : sDaily * sourcePackage.totalDays;
      const rem = Math.max(0, sBudget - sStats.totalSpent);
      setAmountStr(String(rem));
      const firstTarget = packages.find(
        (p) => p.id !== sourcePackage.id && p.status !== 'completed'
      );
      setTargetPkgId(firstTarget?.id || '');
      setStopDate(sourcePackage.endDate || '2026-11-22');
      setValidationError(null);
    }
  }, [isOpen, sourcePackage?.id]);

  const amount = Math.max(0, parseFloat(amountStr) || 0);
  const targetDaily = targetPkg
    ? ((targetPkg.includesBreakfast ? targetPkg.breakfastRate : 0) +
        (targetPkg.includesLunch ? targetPkg.lunchRate : 0)) *
      (targetPkg.defaultPersons || 1)
    : 100;
  const addedDays = targetDaily > 0 ? Math.round((amount / targetDaily) * 10) / 10 : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPkg) {
      setValidationError('No active target plan available to receive the balance.');
      return;
    }
    if (amount <= 0) {
      setValidationError('Please enter a transfer amount greater than 0.');
      return;
    }
    if (!stopDate) {
      setValidationError('Please select the plan stop date.');
      return;
    }

    const { updatedSource, updatedTarget } = transferPlanBalance(
      sourcePackage,
      targetPkg,
      {
        amount,
        date: transferDate,
        stopDate,
        notes: notes.trim() || undefined,
      }
    );

    try {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {}

    onConfirmTransfer(updatedSource, updatedTarget, clearAfterStop, stopDate);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal-sheet"
        onClick={(e) => e.stopPropagation()}
        style={{ maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div className="sheet-handle" />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.18)',
                color: '#fbbf24',
                padding: '8px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowRightLeft size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
                Stop Plan &amp; Transfer Balance
              </h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Close {sourcePackage.title} and move leftover credit
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {validationError && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#fca5a5',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <AlertCircle size={16} color="#f87171" style={{ flexShrink: 0 }} />
            <span>{validationError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          {/* Transfer Target Plan */}
          <div>
            <label
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              Move Remaining Balance To:
            </label>
            {targetOptions.length === 0 ? (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(239, 68, 68, 0.12)',
                  color: '#fca5a5',
                  fontSize: '12px',
                }}
              >
                No other active plan found. Create a Breakfast plan first to transfer funds into it.
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {targetOptions.map((p) => {
                  const isSel = p.id === targetPkg?.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTargetPkgId(p.id)}
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: isSel
                          ? '1.5px solid var(--accent-primary)'
                          : '1px solid var(--glass-border)',
                        background: isSel
                          ? 'rgba(16, 185, 129, 0.18)'
                          : 'rgba(255, 255, 255, 0.04)',
                        color: isSel ? '#34d399' : 'var(--text-secondary)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {isSel && <Check size={14} />}
                      <span>{p.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Transfer Amount */}
          <div
            className="ios-card"
            style={{ padding: '14px', background: 'rgba(255, 255, 255, 0.03)' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
              }}
            >
              <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Amount to Transfer ({currency})
              </label>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Current Left: {currency}{computedRemaining.toLocaleString()}
              </span>
            </div>

            <input
              type="number"
              min="1"
              step="any"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setValidationError(null);
              }}
              className="ios-input"
              style={{ fontSize: '18px', fontWeight: 700, color: '#34d399' }}
              required
            />

            {sourcePackage.includesLunch && computedRemaining >= 120 && (
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setAmountStr(String(computedRemaining))}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    background:
                      amount === computedRemaining
                        ? 'rgba(16, 185, 129, 0.25)'
                        : 'rgba(255, 255, 255, 0.06)',
                    border:
                      amount === computedRemaining
                        ? '1px solid var(--accent-primary)'
                        : '1px solid var(--glass-border)',
                    color: amount === computedRemaining ? '#34d399' : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Full {currency}{computedRemaining.toLocaleString()}
                </button>
                <button
                  type="button"
                  onClick={() => setAmountStr(String(Math.max(0, computedRemaining - 120)))}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    background:
                      amount === computedRemaining - 120
                        ? 'rgba(245, 158, 11, 0.25)'
                        : 'rgba(255, 255, 255, 0.06)',
                    border:
                      amount === computedRemaining - 120
                        ? '1px solid #fbbf24'
                        : '1px solid var(--glass-border)',
                    color: amount === computedRemaining - 120 ? '#fbbf24' : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Deduct 4×₹30 Extra Chapathi → {currency}
                  {(computedRemaining - 120).toLocaleString()}
                </button>
              </div>
            )}
          </div>

          {/* Dates */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ flex: 1 }}>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                Last Active Date (Stop Date)
              </label>
              <input
                type="date"
                value={stopDate}
                onChange={(e) => setStopDate(e.target.value)}
                className="ios-input"
                style={{ fontSize: '13px' }}
                required
              />
            </div>

            <div style={{ flex: 1 }}>
              <label
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  display: 'block',
                  marginBottom: '6px',
                }}
              >
                Transfer Log Date
              </label>
              <input
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="ios-input"
                style={{ fontSize: '13px' }}
                required
              />
            </div>
          </div>

          {/* Live Preview */}
          {targetPkg && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background:
                  'linear-gradient(135deg, rgba(245, 158, 11, 0.1) 0%, rgba(16, 185, 129, 0.12) 100%)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                fontSize: '12px',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  color: '#34d399',
                  marginBottom: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Sparkles size={14} /> Transfer Preview
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div>
                  • <strong>{sourcePackage.title}:</strong> Stopped on {stopDate} · Remaining{' '}
                  {currency}
                  {Math.max(0, computedRemaining - amount).toLocaleString()}
                </div>
                <div>
                  • <strong>{targetPkg.title}:</strong>{' '}
                  <span style={{ color: '#34d399', fontWeight: 700 }}>
                    +{currency}{amount.toLocaleString()} (+{addedDays} days @ {currency}
                    {targetDaily}/day)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Cleanup checkbox */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              id="clearAfterStop"
              checked={clearAfterStop}
              onChange={(e) => setClearAfterStop(e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)', width: '16px', height: '16px' }}
            />
            <label
              htmlFor="clearAfterStop"
              style={{ fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              Clear {sourcePackage.includesLunch ? 'lunch' : 'meal'} skips/marks after {stopDate} so carry-over stays accurate
            </label>
          </div>

          {/* Notes */}
          <div>
            <label
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'block',
                marginBottom: '4px',
              }}
            >
              Transfer Note:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="ios-input"
              style={{ fontSize: '12.5px' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={onClose}
              className="ios-btn ios-btn-secondary"
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!targetPkg || amount <= 0}
              className="ios-btn ios-btn-primary"
              style={{
                flex: 2,
                background: 'linear-gradient(135deg, #f59e0b 0%, #10b981 100%)',
                opacity: !targetPkg || amount <= 0 ? 0.5 : 1,
              }}
            >
              <ArrowRight size={16} />
              <span>
                Stop &amp; Transfer {currency}{amount.toLocaleString()}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

