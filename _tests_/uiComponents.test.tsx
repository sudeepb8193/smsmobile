import { fireEvent, render, screen } from '@testing-library/react-native';
import { Calendar, LogOut } from 'lucide-react-native';
import { SmsThemeProvider } from '@/theme';
import {
  AppHeader,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSCheckbox,
  SMSConfirmationDialog,
  SMSEmptyState,
  SMSErrorState,
  SMSHeader,
  SMSInput,
  SMSMenuItem,
  SMSSwitch,
  SMSTabs,
  SMSToast,
} from '@/components';

describe('Shared UI Component Library', () => {
  it('renders SMSButton with press handler, loading, and disabled states', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(
      <SmsThemeProvider mode="light">
        <SMSButton title="Book Appointment" onPress={onPress} />
      </SmsThemeProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Book Appointment' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(
      <SmsThemeProvider mode="dark">
        <SMSButton title="Book Appointment" onPress={onPress} disabled />
      </SmsThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Book Appointment' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders SMSInput with label, validation error, and text changes', async () => {
    const onChangeText = jest.fn();
    await render(
      <SMSInput
        label="Email Address"
        value="user@example.com"
        onChangeText={onChangeText}
        error="Invalid email"
      />,
    );

    expect(screen.getByText('Email Address')).toBeTruthy();
    expect(screen.getByText('Invalid email')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Email Address'), 'next@example.com');
    expect(onChangeText).toHaveBeenCalledWith('next@example.com');
  });

  it('renders SMSCard, SMSBadge, SMSEmptyState, and SMSErrorState', async () => {
    const onRetry = jest.fn();
    await render(
      <SMSCard>
        <SMSBadge label="VIP Gold" variant="gold" showDot />
        <SMSEmptyState title="No Bookings" description="Start booking today." />
        <SMSErrorState
          title="Load Failed"
          message="Network unavailable"
          errorCode="NETWORK_ERROR"
          onRetry={onRetry}
        />
      </SMSCard>,
    );

    expect(screen.getByText('VIP Gold')).toBeTruthy();
    expect(screen.getByText('No Bookings')).toBeTruthy();
    expect(screen.getByText('NETWORK_ERROR')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders SMSCheckbox, SMSSwitch, SMSTabs, SMSConfirmationDialog, and SMSToast', async () => {
    const onCheck = jest.fn();
    const onSwitch = jest.fn();
    const onTab = jest.fn();
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const onDismiss = jest.fn();

    await render(
      <>
        <SMSCheckbox checked={false} onChange={onCheck} label="Accept Terms" />
        <SMSSwitch value={true} onValueChange={onSwitch} label="Dark Mode" />
        <SMSTabs
          activeKey="all"
          onChange={onTab}
          items={[
            { key: 'all', label: 'All' },
            { key: 'upcoming', label: 'Upcoming', badgeCount: 2 },
          ]}
        />
        <SMSConfirmationDialog
          visible
          title="Cancel Booking"
          message="Are you sure?"
          destructive
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
        <SMSToast
          visible
          variant="success"
          title="Saved"
          message="Preferences updated"
          durationMs={0}
          onDismiss={onDismiss}
        />
      </>,
    );

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Accept Terms' }));
    expect(onCheck).toHaveBeenCalledWith(true);

    await fireEvent.press(screen.getByRole('tab', { name: /Upcoming/ }));
    expect(onTab).toHaveBeenCalledWith('upcoming');

    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Preferences updated')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders SMSMenuItem with icon badge, badge text, danger tone, and press handling', async () => {
    const onApptPress = jest.fn();
    const onLogoutPress = jest.fn();

    await render(
      <SmsThemeProvider mode="light">
        <SMSMenuItem
          title="Appointments"
          subtitle="Manage salon bookings"
          badge="3"
          icon={({ color, size }) => <Calendar size={size} color={color} />}
          onPress={onApptPress}
        />
        <SMSMenuItem
          title="Sign Out"
          tone="danger"
          icon={({ color, size }) => <LogOut size={size} color={color} />}
          onPress={onLogoutPress}
        />
      </SmsThemeProvider>,
    );

    expect(screen.getByText('Appointments')).toBeTruthy();
    expect(screen.getByText('Manage salon bookings')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Appointments' }));
    expect(onApptPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onLogoutPress).toHaveBeenCalledTimes(1);
  });

  it('renders shared curved gradient AppHeader and SMSHeader with circular back button', async () => {
    const onBackPress = jest.fn();

    const { rerender } = await render(
      <SmsThemeProvider mode="light">
        <AppHeader
          title="Organisations & Setup"
          subtitle="SaaS Platform"
          onBackPress={onBackPress}
        />
      </SmsThemeProvider>,
    );

    expect(screen.getByTestId('app-header')).toBeTruthy();
    expect(screen.getByText('Organisations & Setup')).toBeTruthy();
    expect(screen.getByText('SaaS Platform')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onBackPress).toHaveBeenCalledTimes(1);

    await rerender(
      <SmsThemeProvider mode="dark">
        <SMSHeader title="Settings" variant="surface" onBackPress={onBackPress} />
      </SmsThemeProvider>,
    );

    expect(screen.getByText('Settings')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onBackPress).toHaveBeenCalledTimes(2);
  });
});
