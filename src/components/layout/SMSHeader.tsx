import { AppHeader, type AppHeaderProps } from './AppHeader';

export type SMSHeaderProps = AppHeaderProps;

/**
 * Standard SMS header backed by the shared curved-gradient `AppHeader`.
 */
export function SMSHeader(props: SMSHeaderProps) {
  return <AppHeader {...props} />;
}
