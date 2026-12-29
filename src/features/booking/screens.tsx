import { useRouter } from 'expo-router';
import { SMSButton, SMSSkeletonCard } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';
import {
  PortalAppointmentsScreen,
  PortalNewBookingScreen,
} from '@/features/appointments';

export function CustomerHomeScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Welcome to SalonFlow"
      moduleTag="Customer Portal"
      description="Discover services and book your next salon appointment in real time."
    >
      <SMSSkeletonCard style={{ marginBottom: 14 }} />
      <SMSButton
        title="Book Appointment"
        variant="primary"
        onPress={() => router.push('/(customer)/book/service')}
        fullWidth
      />
    </FeaturePlaceholderScreen>
  );
}

export function CustomerAppointmentsScreen() {
  return <PortalAppointmentsScreen />;
}

export function BookServiceScreen() {
  return <PortalNewBookingScreen />;
}

export function BookStaffScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Choose Stylist"
      subtitle="Step 2 of 5 • Booking"
      moduleTag="Booking Flow"
      onBackPress={() => router.back()}
      description="Customer booking step 2 placeholder (stylist preference)."
    >
      <SMSButton title="Next: Choose Slot" onPress={() => router.push('/(customer)/book/slot')} fullWidth />
    </FeaturePlaceholderScreen>
  );
}

export function BookSlotScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Choose Date & Time"
      subtitle="Step 3 of 5 • Booking"
      moduleTag="Booking Flow"
      onBackPress={() => router.back()}
      description="Customer booking step 3 placeholder (available time slots)."
    >
      <SMSButton title="Next: Confirm" onPress={() => router.push('/(customer)/book/confirm')} fullWidth />
    </FeaturePlaceholderScreen>
  );
}

export function BookConfirmScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Confirm Booking"
      subtitle="Step 4 of 5 • Booking"
      moduleTag="Booking Flow"
      onBackPress={() => router.back()}
      description="Customer booking step 4 placeholder (booking summary & policies)."
    >
      <SMSButton title="Next: Payment" onPress={() => router.push('/(customer)/book/pay')} fullWidth />
    </FeaturePlaceholderScreen>
  );
}

export function BookPayScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Booking Payment"
      subtitle="Step 5 of 5 • Booking"
      moduleTag="Booking Flow"
      onBackPress={() => router.back()}
      description="Customer booking step 5 placeholder (deposit / checkout)."
    >
      <SMSButton title="Back to Appointments" variant="secondary" onPress={() => router.replace('/(customer)/(tabs)/appointments')} fullWidth />
    </FeaturePlaceholderScreen>
  );
}
