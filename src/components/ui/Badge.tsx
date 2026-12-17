import React from 'react';

export type BadgeTone =
  | 'neutral'
  | 'forest'
  | 'amber'
  | 'red'
  | 'blue'
  | 'slate'
  | 'demo';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
  title?: string;
}

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-[#F3F1EB] text-[#4B524D] border-[#E2DFD7]',
  forest: 'bg-[#EAF2EE] text-[#1B4D3E] border-[#C4D9CE]',
  amber: 'bg-[#FDF6E7] text-[#8A5A00] border-[#EAD6A4]',
  red: 'bg-[#FDF0EF] text-[#9E2A2B] border-[#ECC7C5]',
  blue: 'bg-[#EEF4FA] text-[#1E4E79] border-[#C8DAEB]',
  slate: 'bg-[#EFEFF2] text-[#3F434A] border-[#D8D9DF]',
  demo: 'bg-[#F7F4EA] text-[#785A12] border-[#E6DCB8] font-mono',
};

export const Badge: React.FC<BadgeProps> = ({ children, tone = 'neutral', className = '', title }) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium leading-4 rounded border whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const DemoBadge: React.FC<{ label?: string; show?: boolean }> = ({
  label = 'DEMO DATA',
  show = true,
}) => {
  if (!show) return null;
  return (
    <Badge tone="demo" title="Demonstration placeholder data — not a verified research finding">
      {label}
    </Badge>
  );
};

export function toneForResearchStatus(status: string): BadgeTone {
  switch (status) {
    case 'Verified':
    case 'Field Validated':
    case 'Validated':
    case 'Verified Source':
    case 'Reviewed':
    case 'Ready for Scale':
      return 'forest';
    case 'Pending Verification':
    case 'Needs Field Validation':
    case 'Queued for Future Engine':
    case 'Uploaded (Manual Review Required)':
    case 'Partial Evidence':
    case 'Stakeholder Reviewed':
    case 'Field Tested':
    case 'Field Pilot':
      return 'amber';
    case 'Rejected':
    case 'Critical':
      return 'red';
    case 'In Research':
    case 'Contacted':
    case 'Interview Scheduled':
    case 'Design & Scoping':
    case 'Prototype':
    case 'High':
      return 'blue';
    default:
      return 'neutral';
  }
}
