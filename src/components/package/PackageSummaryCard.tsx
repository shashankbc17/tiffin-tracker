import React, { useState } from 'react';
import { PackagePlan, CarryOverStats, RateConfig, DayRecord } from '../../types';
import { calculateCarryOver, formatDate, getIstNow } from '../../services/carryOverEngine';
import {
  CalendarClock,
  Sparkles,
  FastForward,
  ShieldCheck,
  Trash2,
  AlertTriangle,
  X,
  Edit3,
  Clock,
  FileText,
  Wallet,
  PlusCircle,
  History,
  ChevronDown,
  ChevronUp,
  ArrowRightLeft,
} from 'lucide-react';
import { InfoPopover } from '../common/InfoPopover';

interface PackageSummaryCardProps {
  pkg: PackagePlan | null;
  packages?: PackagePlan[];
  selectedPackageId?: string | null;
  onSelectPackage?: (id: string) => void;
  stats: CarryOverStats;
  config: RateConfig;
  records?: Record<string, DayRecord>;
  isEditMode?: boolean;
  onOpenNewPackage: () => void;
  onEditPackage?: () => void;
  onOpenTopUp?: () => void;
  onOpenTransfer?: () => void;
  onRevertTopUp?: (packageId: string, topUpId: string) => void;
  onDeletePackage?: (deleteLogs: boolean) => void;
  onExtractStatement?: () => void;
}

export const PackageSummaryCard: React.FC<PackageSummaryCardProps> = ({
  pkg,
  packages = [],
  selectedPackageId,
  onSelectPackage,
  stats,
  config,
  records = {},
  isEditMode = false,
  onOpenNewPackage,
  onEditPackage,
  onOpenTopUp,
  onOpenTransfer,
  onRevertTopUp,
  onDeletePackage,
  onExtractStatement,
}) => {
  const currency = config.currency || '₹';
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isTopUpHistoryOpen, setIsTopUpHistoryOpen] = useState(true);

  const { dateStr: todayStr, hour: istHour } = getIstNow();
  const isUpcomingDate = Boolean(pkg && todayStr < pkg.startDate);
  
  // Early morning on Day 1 (starts today, but before 8:00 AM IST delivery window)
  const isEarlyMorningFirstDay = Boolean(
    pkg &&
    todayStr === pkg.startDate &&
    stats.effectiveDaysConsumed === 0 &&
    istHour < 8
  );

  const isNotActiveYet = isUpcomingDate || isEarlyMorningFirstDay;

  let daysUntilStart = 0;
  let formattedStartDate = '';
  if (isUpcomingDate && pkg) {
    const d1 = new Date(todayStr + 'T00:00:00');
    const d2 = new Date(pkg.startDate + 'T00:00:00');
    daysUntilStart = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
    formattedStartDate = d2.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }

  if (!pkg) {
    return (
      <div className="ios-card" style={{ textAlign: 'center', padding: '32px 20px' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>📦</div>
        <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>No Active Package</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '18px' }}>
          Subscribe to a meal plan to automatically track meals, rates, and skipped carry-overs.
        </p>
        <button onClick={onOpenNewPackage} className="ios-btn ios-btn-primary">
          <Sparkles size={16} />
          <span>Start New Meal Package</span>
        </button>
      </div>
    );
  }

  const progressPercent = Math.min(100, Math.round((stats.effectiveDaysConsumed / pkg.totalDays) * 100));

  // Financial computations for the active plan
  const planDailyCost =
    (pkg.includesBreakfast ? pkg.breakfastRate : 0) + (pkg.includesLunch ? pkg.lunchRate : 0);
  const planExpectedCost = planDailyCost * (pkg.defaultPersons || 1) * pkg.totalDays;
  const totalPlanBudget = pkg.totalAmountPaid > 0 ? pkg.totalAmountPaid : planExpectedCost;
  const moneySpent = stats.totalSpent;
  const moneyRemaining = Math.max(0, totalPlanBudget - moneySpent);
  const percentFundsLeft =
    totalPlanBudget > 0 ? Math.max(0, Math.min(100, Math.round((moneyRemaining / totalPlanBudget) * 100))) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Multi-Plan Switcher Tabs with Money Left per plan */}
      {packages && packages.length > 1 && (
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px', scrollbarWidth: 'none' }}>
          {packages.map((p) => {
            const isSel = p.id === (pkg?.id || selectedPackageId);
            const pDaily = (p.includesBreakfast ? p.breakfastRate : 0) + (p.includesLunch ? p.lunchRate : 0);
            const pExpected = pDaily * (p.defaultPersons || 1) * p.totalDays;
            const pBudget = p.totalAmountPaid > 0 ? p.totalAmountPaid : pExpected;
            const pStats = p.id === pkg.id ? stats : calculateCarryOver(p, records, config);
            const pLeft = Math.max(0, pBudget - pStats.totalSpent);

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPackage?.(p.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: isSel ? '1.5px solid var(--accent-primary)' : '1px solid var(--glass-border)',
                  background: isSel ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                  color: isSel ? '#34d399' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: isSel ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
              >
                <span>{p.title}</span>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 'var(--radius-full)',
                    background: isSel ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255, 255, 255, 0.08)',
                    color: isSel ? '#a7f3d0' : 'var(--text-muted)',
                  }}
                >
                  {currency}{pLeft.toLocaleString()} left
                </span>
                {p.status === 'active' && (
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Carry-over Highlight Banner */}
      {stats.carryOverDays > 0 && (
        <div className="carryover-banner" style={{ padding: '12px 14px' }}>
          <div 
            style={{ 
              background: 'var(--accent-carryover)', 
              borderRadius: '50%', 
              width: '32px',
              height: '32px',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <FastForward size={16} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#c4b5fd' }}>
              +{stats.carryOverDays} Days Carried Over
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Extended to <strong style={{ color: '#fff' }}>{stats.extendedEndDate}</strong> (was {stats.originalEndDate})
            </div>
          </div>
          <InfoPopover
            title="Carry-Over Extension"
            color="#c4b5fd"
            content={`Whenever you skip a meal or cook is off, that credit extends your subscription end date from ${stats.originalEndDate} to ${stats.extendedEndDate}. No money or meal is wasted!`}
          />
        </div>
      )}

      {/* Main Package Glass Card */}
      <div className="ios-card">
        {/* Coming Soon Countdown Banner if plan has not started yet */}
        {isNotActiveYet && (
          <div 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              marginBottom: '14px', 
              padding: '10px 14px', 
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(245, 158, 11, 0.08) 100%)', 
              borderRadius: 'var(--radius-md)', 
              border: '1px solid rgba(59, 130, 246, 0.3)' 
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} color="#60a5fa" />
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#93c5fd' }}>
                {isEarlyMorningFirstDay ? 'First Delivery This Morning (8:00 AM IST)' : `Starts on ${formattedStartDate}`}
              </div>
            </div>
            <InfoPopover
              title="Subscription Activation Timing"
              color="#60a5fa"
              content={
                isEarlyMorningFirstDay
                  ? 'Your first meal arrives today! Breakfast delivery window runs 8:00 AM to 10:30 AM IST.'
                  : `Your meal plan activates on ${formattedStartDate}. You can view the calendar and plan your meals in advance.`
              }
            />
          </div>
        )}

        {/* Row 1: Status Badge & Action Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '8px' }}>
          <div>
            {isEarlyMorningFirstDay ? (
              <span 
                style={{ 
                  background: 'rgba(245, 158, 11, 0.18)', 
                  color: '#fbbf24', 
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap'
                }}
              >
                <Clock size={12} /> Starts Today 8 AM
              </span>
            ) : isUpcomingDate ? (
              <span 
                style={{ 
                  background: 'rgba(59, 130, 246, 0.18)', 
                  color: '#60a5fa', 
                  border: '1px solid rgba(59, 130, 246, 0.35)',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap'
                }}
              >
                <Clock size={12} /> {daysUntilStart === 1 ? 'Starts Tomorrow' : `Starts ${formattedStartDate}`}
              </span>
            ) : pkg.status === 'completed' ? (
              <span
                style={{
                  background: 'rgba(148, 163, 184, 0.16)',
                  color: '#cbd5e1',
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap',
                }}
              >
                <ShieldCheck size={12} /> Stopped{pkg.endDate ? ` (${pkg.endDate})` : ''}
              </span>
            ) : (
              <span className="badge badge-carryover" style={{ whiteSpace: 'nowrap' }}>
                <ShieldCheck size={12} /> Active Plan
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            {onOpenTransfer && pkg.status !== 'completed' && packages.filter((p) => p.id !== pkg.id && p.status !== 'completed').length > 0 && (
              <button
                type="button"
                onClick={onOpenTransfer}
                title="Stop this plan and move balance to another plan"
                style={{
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(245, 158, 11, 0.42)',
                  color: '#fbbf24',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '4px 9px',
                  borderRadius: 'var(--radius-full)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap',
                }}
              >
                <ArrowRightLeft size={11} />
                <span>Stop &amp; Move</span>
              </button>
            )}

            {onOpenTopUp && pkg.status !== 'completed' && (
              <button 
                type="button"
                onClick={onOpenTopUp}
                title="Top up funds into this plan"
                style={{ 
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.22) 0%, rgba(5, 150, 105, 0.28) 100%)', 
                  border: '1px solid rgba(16, 185, 129, 0.45)', 
                  color: '#34d399',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap'
                }}
              >
                <PlusCircle size={12} />
                <span>+ Top Up</span>
              </button>
            )}

            {isEditMode && (
              <>
                {onEditPackage && (
                  <button 
                    onClick={onEditPackage}
                    title="Edit active plan"
                    style={{ 
                      background: 'rgba(59, 130, 246, 0.18)', 
                      border: '1px solid rgba(59, 130, 246, 0.4)', 
                      color: '#93c5fd',
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-full)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <Edit3 size={11} />
                    <span>Edit Plan</span>
                  </button>
                )}

                <button 
                  onClick={onOpenNewPackage}
                  style={{ 
                    background: 'rgba(255, 255, 255, 0.08)', 
                    border: '1px solid var(--glass-border)', 
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: 500,
                    padding: '4px 9px',
                    borderRadius: 'var(--radius-full)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  + Plan
                </button>

                {onDeletePackage && (
                  <button 
                    onClick={() => setShowDeleteConfirm(true)}
                    title="Delete this plan"
                    style={{ 
                      background: 'rgba(239, 68, 68, 0.15)', 
                      border: '1px solid rgba(239, 68, 68, 0.4)', 
                      color: '#f87171',
                      borderRadius: 'var(--radius-full)',
                      padding: '4px 9px',
                      fontSize: '11px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Row 2: Package Title & Subtitle */}
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2px', lineHeight: 1.25 }}>
            {pkg.title}
          </h3>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {isEarlyMorningFirstDay
              ? `Starts Today, ${pkg.startDate} · First delivery: 8:00 AM – 10:00 AM IST`
              : isUpcomingDate 
              ? `Starts ${pkg.startDate} (${pkg.totalDays} Days · in ${daysUntilStart === 1 ? '1 day' : `${daysUntilStart} days`})`
              : `Started ${pkg.startDate} (${pkg.totalDays} Days)`}
          </div>

          {/* Schedule Badges */}
          {pkg.breakfastDaysOfWeek && pkg.lunchDaysOfWeek && JSON.stringify(pkg.breakfastDaysOfWeek) !== JSON.stringify(pkg.lunchDaysOfWeek) && (
            <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', color: 'var(--accent-breakfast)', background: 'var(--accent-breakfast-subtle)', border: '1px solid rgba(217, 119, 6, 0.25)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                🍳 Breakfast: {pkg.breakfastDaysOfWeek.length} days/wk
              </span>
              <span style={{ fontSize: '11px', color: 'var(--accent-lunch)', background: 'var(--accent-lunch-subtle)', border: '1px solid rgba(5, 150, 105, 0.25)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                🍱 Lunch: {pkg.lunchDaysOfWeek.length} days/wk
              </span>
            </div>
          )}

          {/* Top-Up Active Badge */}
          {pkg.topUps && pkg.topUps.length > 0 && (() => {
            const netAmt = pkg.topUps.reduce((s, t) => s + t.amount, 0);
            const netDays = Math.round(pkg.topUps.reduce((s, t) => s + t.addedDays, 0) * 10) / 10;
            return (
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '11px',
                    color: netAmt >= 0 ? '#34d399' : '#fbbf24',
                    background: netAmt >= 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    border: netAmt >= 0 ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>💰</span>
                  <span>
                    {netAmt >= 0 ? '+' : '-'}{currency}{Math.abs(netAmt).toLocaleString()} Net Top-Up ({netDays >= 0 ? '+' : ''}{netDays} days)
                  </span>
                </span>
              </div>
            );
          })()}
        </div>

        {/* Progress Bar */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Package Progress</span>
            <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
              {stats.effectiveDaysConsumed} / {pkg.totalDays} Days ({progressPercent}%)
            </span>
          </div>
          <div style={{ height: '8px', background: 'var(--metric-card-border)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
            <div 
              style={{ 
                height: '100%', 
                width: `${progressPercent}%`, 
                background: 'linear-gradient(90deg, #10b981, #059669)', 
                borderRadius: 'var(--radius-full)',
                transition: 'width 0.4s ease'
              }} 
            />
          </div>
        </div>

        {/* Money Left in Plan Hero Banner */}
        <div className="plan-funds-banner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="plan-funds-title">
                  💰 Money Left in Plan
                </span>
                <InfoPopover
                  title="Plan Budget & Money Left"
                  color="var(--funds-text-primary)"
                  size={13}
                  content={
                    <div>
                      <div style={{ lineHeight: '1.6' }}>
                        • <strong>Total Plan Value:</strong> {currency}{totalPlanBudget.toLocaleString()}<br />
                        • <strong>Spent So Far:</strong> {currency}{moneySpent.toLocaleString()} (for delivered meals)<br />
                        • <strong>Remaining Balance:</strong> {currency}{moneyRemaining.toLocaleString()}<br />
                        {stats.carriedOverValue > 0 && (
                          <>• <strong>Carry-over Value:</strong> {currency}{stats.carriedOverValue.toLocaleString()} preserved from {stats.carryOverDays} skipped days.</>
                        )}
                      </div>
                    </div>
                  }
                />
              </div>
              <div className="plan-funds-amount">
                {currency}{moneyRemaining.toLocaleString()}
              </div>
              <div className="plan-funds-sub">
                {currency}{moneyRemaining.toLocaleString()} left · {currency}{moneySpent.toLocaleString()} spent of {currency}{totalPlanBudget.toLocaleString()}
              </div>
            </div>

            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <span className="plan-funds-badge" style={{ whiteSpace: 'nowrap' }}>
                {percentFundsLeft}% Remaining
              </span>
              {stats.carriedOverValue > 0 && (
                <span style={{ fontSize: '11px', color: 'var(--accent-carryover)', fontWeight: 600 }}>
                  +{currency}{stats.carriedOverValue.toLocaleString()} carried over
                </span>
              )}
            </div>
          </div>

          {/* Progress bar of funds remaining */}
          <div style={{ height: '6px', background: 'var(--metric-card-border)', borderRadius: 'var(--radius-full)', overflow: 'hidden', marginTop: '8px' }}>
            <div
              style={{
                height: '100%',
                width: `${percentFundsLeft}%`,
                background: 'linear-gradient(90deg, #10b981, #059669)',
                borderRadius: 'var(--radius-full)',
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {/* 4-Grid Key Metrics: Distinct, high-contrast elevated blocks */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {/* Card 1: Remaining */}
          <div className="metric-stat-box">
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Remaining Days
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1, margin: '3px 0' }}>
              {stats.remainingDays}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--accent-primary)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Valid till {stats.extendedEndDate}
            </div>
          </div>

          {/* Card 2: Carry-over */}
          <div className="metric-stat-box">
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Carry-over Days
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-carryover)', lineHeight: 1.1, margin: '3px 0' }}>
              +{stats.carryOverDays}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--accent-carryover)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Worth {currency}{stats.carriedOverValue}
            </div>
          </div>

          {/* Card 3: Breakfasts */}
          <div className="metric-stat-box">
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Breakfasts Served
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-breakfast)', lineHeight: 1.1, margin: '3px 0' }}>
              {stats.breakfastDelivered}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              {stats.breakfastSkipped} skipped
            </div>
          </div>

          {/* Card 4: Lunches */}
          <div className="metric-stat-box">
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Lunches Served
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-lunch)', lineHeight: 1.1, margin: '3px 0' }}>
              {stats.lunchDelivered}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              {stats.lunchSkipped} skipped
            </div>
          </div>
        </div>

        {/* Date Extension Details */}
        <div className="date-extension-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CalendarClock size={16} color="var(--accent-carryover)" />
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Original Expiry:</span>
          </div>
          <div>
            <span style={{ textDecoration: stats.carryOverDays > 0 ? 'line-through' : 'none', color: 'var(--text-muted)', fontWeight: 500 }}>
              {stats.originalEndDate}
            </span>
            {stats.carryOverDays > 0 && (
              <span style={{ marginLeft: '8px', color: 'var(--accent-carryover)', fontWeight: 700 }}>
                → {stats.extendedEndDate}
              </span>
            )}
          </div>
        </div>

        {/* Payment & Top-Up History Ledger */}
        {(() => {
          const topUps = pkg.topUps || [];
          const totalTopUpAmount = topUps.reduce((sum, t) => sum + t.amount, 0);
          const totalTopUpDays = topUps.reduce((sum, t) => sum + t.addedDays, 0);
          const initialDays = Math.max(1, Math.round((pkg.totalDays - totalTopUpDays) * 10) / 10);
          const initialPaid = Math.max(0, Math.round((pkg.totalAmountPaid || 0) - totalTopUpAmount));

          return (
            <div
              style={{
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px solid var(--glass-border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsTopUpHistoryOpen(!isTopUpHistoryOpen)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <History size={15} color="var(--accent-primary)" />
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>
                    Payment &amp; Top-Up History
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      color: 'var(--accent-primary)',
                      background: 'rgba(16, 185, 129, 0.15)',
                      padding: '1px 6px',
                      borderRadius: 'var(--radius-full)',
                      fontWeight: 700,
                    }}
                  >
                    {1 + topUps.length}
                  </span>
                  {isTopUpHistoryOpen ? <ChevronUp size={14} color="var(--text-muted)" /> : <ChevronDown size={14} color="var(--text-muted)" />}
                </button>

                {onOpenTopUp && (
                  <button
                    type="button"
                    onClick={onOpenTopUp}
                    style={{
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      color: '#34d399',
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 8px',
                      borderRadius: 'var(--radius-full)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <PlusCircle size={11} />
                    <span>+ Add Top-Up</span>
                  </button>
                )}
              </div>

              {isTopUpHistoryOpen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Initial Payment Item */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--glass-border)',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        Initial Subscription Deposit
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>
                        📅 Started {pkg.startDate} · {initialDays} Days Plan
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {currency}{initialPaid.toLocaleString()}
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {initialDays} days
                      </div>
                    </div>
                  </div>

                  {/* Top-Up Entries */}
                  {topUps.map((t, idx) => {
                    const isTransferOut = t.amount < 0;
                    return (
                    <div
                      key={t.id || idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: isTransferOut ? 'rgba(245, 158, 11, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                        border: isTransferOut ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)',
                        fontSize: '12px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 700, color: isTransferOut ? '#fbbf24' : '#34d399' }}>
                            {isTransferOut ? 'Balance Transferred' : 'Top-Up Advance'}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>📅 {t.date}</span>
                        </div>
                        {t.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {t.notes}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 800, color: isTransferOut ? '#fbbf24' : '#34d399' }}>
                            {isTransferOut ? '-' : '+'}{currency}{Math.abs(t.amount).toLocaleString()}
                          </div>
                          <div style={{ fontSize: '10.5px', color: 'var(--accent-carryover)', fontWeight: 600 }}>
                            {t.addedDays >= 0 ? '+' : ''}{t.addedDays} days
                          </div>
                        </div>

                        {onRevertTopUp && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Revert entry of ${isTransferOut ? '-' : '+'}${currency}${Math.abs(t.amount).toLocaleString()} (${t.addedDays} days) made on ${t.date}?\n\nThis will restore the previous package budget and validity days.`)) {
                                onRevertTopUp(pkg.id, t.id);
                              }
                            }}
                            title="Revert / Delete this entry"
                            style={{
                              background: 'rgba(239, 68, 68, 0.15)',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              color: '#f87171',
                              borderRadius: '50%',
                              width: '26px',
                              height: '26px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })}

                  {/* Total Cumulative Footer */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 8px',
                      fontSize: '11.5px',
                      color: 'var(--text-muted)',
                      borderTop: '1px dashed var(--glass-border)',
                      marginTop: '2px',
                    }}
                  >
                    <span>Total Deposited ({pkg.totalDays} Days):</span>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {currency}{(pkg.totalAmountPaid || 0).toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Extract Bank-Style PDF Statement Button */}
        {onExtractStatement && (
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--glass-border)' }}>
            <button
              type="button"
              onClick={onExtractStatement}
              className="ios-btn ios-btn-secondary"
              style={{
                width: '100%',
                color: 'var(--accent-primary)',
                borderColor: 'rgba(16, 185, 129, 0.35)',
                fontSize: '13px',
                fontWeight: 600,
                padding: '11px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <FileText size={16} />
              <span>Extract Food Statement (PDF to WhatsApp)</span>
            </button>
          </div>
        )}
      </div>

      {/* Delete / Reset Plan Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '8px', borderRadius: '50%' }}>
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 700 }}>Delete Current Plan?</h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {pkg.title} ({pkg.totalDays} Days)
                </div>
              </div>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
              Made a mistake when setting up this package? You can delete it and start a new one right away.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  onDeletePackage?.(false);
                  setShowDeleteConfirm(false);
                }}
                className="ios-btn"
                style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', width: '100%' }}
              >
                <Trash2 size={16} />
                <span>Delete Plan (Keep Meal History)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onDeletePackage?.(true);
                  setShowDeleteConfirm(false);
                }}
                className="ios-btn"
                style={{ background: 'rgba(239, 68, 68, 0.35)', border: '1px solid #ef4444', color: '#ffffff', width: '100%' }}
              >
                <Trash2 size={16} />
                <span>Delete Plan & Clear All Logs (Fresh Start)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="ios-btn ios-btn-secondary"
                style={{ width: '100%', marginTop: '4px' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
