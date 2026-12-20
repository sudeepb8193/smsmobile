export type AppRolePortal = 'staff' | 'customer' | 'auth' | 'unauthorized';

export interface StaffTabParams {
  home: undefined;
  calendar: undefined;
  queue: undefined;
  customers: undefined;
  more: undefined;
}

export interface CustomerTabParams {
  home: undefined;
  appointments: undefined;
  rewards: undefined;
  profile: undefined;
}

export interface OnboardingStepParams {
  business: undefined;
  contact: undefined;
  address: undefined;
  regional: undefined;
  hours: undefined;
}
