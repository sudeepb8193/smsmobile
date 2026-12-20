import { useRouter } from 'expo-router';
import { SMSButton, SMSSkeletonCard } from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import { FeaturePlaceholderScreen } from '@/features/auth';

export function CustomerHomeScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Welcome to SalonFlow"
      moduleTag="Customer Portal"
      description="Customer home screen placeholder. Service discovery and featured branches arrive in Phase 2+."
    >
      <SMSSkeletonCard style={{ marginBottom: 14 }} />
      <SMSButton title="Start Booking Flow" variant="primary" onPress={() => router.push('/(customer)/book/service')} fullWidth />
    </FeaturePlaceholderScreen>
  );
}

export function CustomerAppointmentsScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="My Appointments"
      moduleTag="Customer Bookings"
      description="Customer upcoming and past appointments placeholder."
    >
      <SMSEmptyState
        title="No Bookings Yet"
        description="Book your next salon session from the booking flow."
        actionLabel="Book Service"
        onAction={() => router.push('/(customer)/book/service')}
      />
    </FeaturePlaceholderScreen>
  );
}

export function BookServiceScreen() {
  const router = useRouter();
  return (
    <FeaturePlaceholderScreen
      title="Choose Service"
      subtitle="Step 1 of 5 • Booking"
      moduleTag="Booking Flow"
      onBackPress={() => router.back()}
      description="Customer booking step 1 placeholder (service & add-ons selection)."
    >
      <SMSButton title="Next: Choose Stylist" onPress={() => router.push('/(customer)/book/staff')} fullWidth />
    </FeaturePlaceholderScreen>
  );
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
