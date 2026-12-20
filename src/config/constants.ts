export const APP_NAME = 'SalonFlow Pro';
export const APP_SCHEME = 'salonflow';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'sms_access_token',
  REFRESH_TOKEN: 'sms_refresh_token',
  ORGANIZATION_ID: 'sms_active_organization_id',
  BRANCH_ID: 'sms_active_branch_id',
  REMEMBERED_EMAIL: 'sms_remembered_email',
  REMEMBER_EMAIL_ENABLED: 'sms_remember_email_enabled',
  THEME_MODE: 'sms_theme_mode',
  ACCENT_COLOR: 'sms_accent_color',
  CUSTOM_COLOR: 'sms_custom_color',
  FONT_FAMILY: 'sms_font_family',
  BORDER_RADIUS: 'sms_border_radius',
  LAYOUT_DENSITY: 'sms_layout_density',
  SMOOTH_ANIMATIONS: 'sms_smooth_animations',
  BOLD_FOCUS_RINGS: 'sms_bold_focus_rings',
  LOCALE: 'sms_locale',
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
} as const;
