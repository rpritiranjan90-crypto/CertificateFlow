export interface TypographyConfig {
  font_family?: string;
  font_size?: number;
  font_weight?: string;
  font_style?: string;
  color?: string;
  alignment?: 'left' | 'center' | 'right' | 'justify';
  line_height?: number;
  letter_spacing?: number;
}

export type SupportedFieldKey =
  | 'recipient_name'
  | 'course_name'
  | 'date'
  | 'certificate_id'
  | 'organization_name'
  | 'custom_text';

export interface TemplateField {
  id?: string;
  template_id?: string;
  field_key: string;
  field_type: 'text' | 'qr_code' | 'signature' | 'date';
  label?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  typography: TypographyConfig;
  default_text?: string;
  z_index?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CanvasConfig {
  zoom?: number;
  version?: string;
  backgroundColor?: string;
  [key: string]: any;
}

export interface Template {
  id: string;
  project_id: string;
  name: string;
  background_image_path?: string | null;
  background_width?: number | null;
  background_height?: number | null;
  canvas_config?: CanvasConfig;
  status: 'draft' | 'configured' | 'ready';
  fields: TemplateField[];
  created_at: string;
  updated_at: string;
}

export interface TemplateListResponse {
  templates: Template[];
  total: number;
}

export interface TemplateCreatePayload {
  name: string;
}

export interface TemplateUpdatePayload {
  name?: string;
  canvas_config?: CanvasConfig;
  status?: string;
  fields?: Array<{
    field_key: string;
    field_type: string;
    label?: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    typography: TypographyConfig;
    default_text?: string;
    z_index?: number;
  }>;
}

export interface BackgroundUploadResponse {
  template_id: string;
  background_width: number;
  background_height: number;
  has_background: boolean;
}
