import React from 'react';
import { DemoBadge } from './Badge';
import { usePlatform } from '../../context/PlatformContext';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  showDemoTag?: boolean;
  demoLabel?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  showDemoTag = false,
  demoLabel = 'DEMONSTRATION DATA',
  actions,
}) => {
  const { dataset } = usePlatform();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E2DFD7] mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg font-semibold tracking-[-0.01em] text-[#1A1D1B]">{title}</h1>
          {showDemoTag && <DemoBadge label={demoLabel} show={dataset.settings.showDemoBadges} />}
        </div>
        <p className="text-[13px] text-[#5B625D] mt-0.5">{subtitle}</p>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
};
