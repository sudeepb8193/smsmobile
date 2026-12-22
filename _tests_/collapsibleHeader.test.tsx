import { Text, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SmsThemeProvider } from '@/theme';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';

function makeScrollEvent(y: number, contentHeight = 1800, layoutHeight = 700) {
  return {
    nativeEvent: {
      contentOffset: { x: 0, y },
      contentSize: { width: 390, height: contentHeight },
      layoutMeasurement: { width: 390, height: layoutHeight },
    },
  };
}

describe('Collapsible animated scroll header (SMSScreen + SMSInfiniteList)', () => {
  let nowMs = 1000;
  let nowSpy: jest.SpyInstance<number, []>;

  beforeEach(() => {
    nowMs = 1000;
    nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => nowMs);
  });

  afterEach(() => {
    nowSpy.mockRestore();
  });

  it('hides the header on scroll down and restores it on scroll up inside SMSScreen scrollable', async () => {
    await render(
      <SmsThemeProvider>
        <SMSScreen
          scrollable
          header={<AppHeader testID="test-header" title="Staff Leave" />}
        >
          <View style={{ height: 1800 }}>
            <Text>Scrollable body</Text>
          </View>
        </SMSScreen>
      </SmsThemeProvider>,
    );

    const headerContainer = screen.getByTestId('sms-screen-header-container');
    expect(headerContainer.props.accessibilityState).toEqual({ expanded: true });

    const innerHeaderWrapper = screen.getByTestId('test-header').parent;
    expect(innerHeaderWrapper).toBeTruthy();
    await fireEvent(innerHeaderWrapper!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 96 } },
    });

    const scrollView = screen.getByTestId('sms-screen-scroll');

    await fireEvent.scroll(scrollView, makeScrollEvent(0));
    await fireEvent.scroll(scrollView, makeScrollEvent(36));
    await fireEvent.scroll(scrollView, makeScrollEvent(80));

    expect(
      screen.getByTestId('sms-screen-header-container').props.accessibilityState,
    ).toEqual({ expanded: false });
    expect(
      screen.getByTestId('sms-screen-header-container').props.pointerEvents,
    ).toBe('none');

    // Advance past transition cooldown and scroll back up
    nowMs += 450;
    await fireEvent.scroll(scrollView, makeScrollEvent(60));

    expect(
      screen.getByTestId('sms-screen-header-container').props.accessibilityState,
    ).toEqual({ expanded: true });
    expect(
      screen.getByTestId('sms-screen-header-container').props.pointerEvents,
    ).toBe('auto');
  });

  it('keeps the header visible when content does not overflow meaningfully', async () => {
    await render(
      <SmsThemeProvider>
        <SMSScreen
          scrollable
          header={<AppHeader testID="short-header" title="Short Screen" />}
        >
          <View style={{ height: 730 }}>
            <Text>Short body</Text>
          </View>
        </SMSScreen>
      </SmsThemeProvider>,
    );

    const innerHeaderWrapper = screen.getByTestId('short-header').parent;
    await fireEvent(innerHeaderWrapper!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 96 } },
    });

    const scrollView = screen.getByTestId('sms-screen-scroll');
    await fireEvent.scroll(scrollView, makeScrollEvent(0, 730, 700));
    await fireEvent.scroll(scrollView, makeScrollEvent(30, 730, 700));

    expect(
      screen.getByTestId('sms-screen-header-container').props.accessibilityState,
    ).toEqual({ expanded: true });
  });

  it('coordinates header hide/show from SMSInfiniteList scroll events', async () => {
    const items = Array.from({ length: 25 }, (_, i) => ({
      id: `row-${i}`,
      name: `Item ${i}`,
    }));

    await render(
      <SmsThemeProvider>
        <SMSScreen
          scrollable={false}
          header={<AppHeader testID="list-header" title="Staff Directory" />}
        >
          <SMSInfiniteList
            testID="directory-infinite-list"
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Text>{item.name}</Text>}
          />
        </SMSScreen>
      </SmsThemeProvider>,
    );

    const innerHeaderWrapper = screen.getByTestId('list-header').parent;
    await fireEvent(innerHeaderWrapper!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 96 } },
    });

    const flatList = screen.getByTestId('directory-infinite-list');
    await fireEvent.scroll(flatList, makeScrollEvent(0));
    await fireEvent.scroll(flatList, makeScrollEvent(40));
    await fireEvent.scroll(flatList, makeScrollEvent(90));

    expect(
      screen.getByTestId('sms-screen-header-container').props.accessibilityState,
    ).toEqual({ expanded: false });

    nowMs += 450;
    await fireEvent.scroll(flatList, makeScrollEvent(4));

    expect(
      screen.getByTestId('sms-screen-header-container').props.accessibilityState,
    ).toEqual({ expanded: true });
  });

  it('respects collapsibleHeader={false}', async () => {
    await render(
      <SmsThemeProvider>
        <SMSScreen
          scrollable
          collapsibleHeader={false}
          header={<AppHeader testID="fixed-header" title="Fixed Header" />}
        >
          <View style={{ height: 1800 }}>
            <Text>Fixed header body</Text>
          </View>
        </SMSScreen>
      </SmsThemeProvider>,
    );

    expect(screen.queryByTestId('sms-screen-header-container')).toBeNull();
    expect(screen.getByTestId('fixed-header')).toBeTruthy();
  });
});
