import { CFModal, CFButton } from '@/components/ui';
import { TemplateField } from '../../types/template';

interface LivePreviewModalProps {
  open: boolean;
  onClose: () => void;
  backgroundUrl: string | null;
  bgWidth: number;
  bgHeight: number;
  fields: TemplateField[];
  templateName: string;
}

const SAMPLE_VALUES: Record<string, string> = {
  recipient_name: 'Jane Eleanor Doe',
  course_name: 'Advanced Full Stack Web Development',
  date: 'September 4, 2026',
  certificate_id: 'CF-2026-89412',
  organization_name: 'CertificateFlow Global Academy',
  custom_text: 'For successfully completing all requirements with distinction.',
};

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  open,
  onClose,
  backgroundUrl,
  bgWidth,
  bgHeight,
  fields,
  templateName,
}) => {
  return (
    <CFModal
      isOpen={open}
      onClose={onClose}
      title="Live Certificate Preview"
      subtitle={`Sample recipient values rendered on "${templateName}" to test layout and typographic balance.`}
      maxWidth="4xl"
      footer={
        <div className="w-full flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono">
            Canvas Dimensions: {bgWidth || 1200} × {bgHeight || 800}px
          </span>
          <CFButton variant="glass" size="sm" onClick={onClose}>
            Close Preview
          </CFButton>
        </div>
      }
    >
      <div className="flex justify-center p-4 bg-[#08090D] rounded-cf-lg border border-surface-border overflow-hidden">
        <div
          className="relative w-full max-w-3xl cf-certificate-3d rounded-cf-md overflow-hidden border border-white/10"
          style={{
            aspectRatio: `${bgWidth || 1200} / ${bgHeight || 800}`,
            backgroundColor: backgroundUrl ? 'transparent' : '#FFFFFF',
          }}
        >
          {backgroundUrl && (
            <img
              src={backgroundUrl}
              alt="Certificate Background"
              className="w-full h-full object-cover absolute top-0 left-0 select-none pointer-events-none"
            />
          )}

          {/* Substituted Dynamic Text Fields */}
          {fields.map((f, idx) => {
            const sampleText =
              SAMPLE_VALUES[f.field_key] || f.default_text || f.label || f.field_key;
            const widthScale = 100 / (bgWidth || 1200);
            const heightScale = 100 / (bgHeight || 800);

            const leftPercent = f.x * widthScale;
            const topPercent = f.y * heightScale;

            return (
              <div
                key={f.id || idx}
                style={{
                  position: 'absolute',
                  left: `${leftPercent}%`,
                  top: `${topPercent}%`,
                  transform:
                    f.typography.alignment === 'center'
                      ? 'translate(-50%, -50%)'
                      : f.typography.alignment === 'right'
                      ? 'translate(-100%, -50%)'
                      : 'translate(0, -50%)',
                  fontFamily: `"${f.typography.font_family || 'Inter'}", sans-serif`,
                  fontSize: `clamp(10px, ${(f.typography.font_size || 24) * 0.75}px, ${
                    f.typography.font_size || 24
                  }px)`,
                  fontWeight: f.typography.font_weight || 'normal',
                  fontStyle: f.typography.font_style || 'normal',
                  color: f.typography.color || '#000000',
                  textAlign: f.typography.alignment || 'left',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  zIndex: f.z_index || idx,
                }}
              >
                {sampleText}
              </div>
            );
          })}
        </div>
      </div>
    </CFModal>
  );
};
