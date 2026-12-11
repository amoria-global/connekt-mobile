import { CLASSIC_ICON_NAME, FESTIVE_ICON_ENDS, festiveIconExpired, restoreClassicIconWhenFestiveEnds } from './seasonalIcon';

function fakeIcons(current: string | null, fail = false) {
  const set = jest.fn(async (name: string | null) => {
    if (fail) throw new Error('refused');
    current = name;
    return name;
  });
  return { module: { supportsAlternateIcons: true, getAppIconName: () => current, setAlternateAppIcon: set }, set };
}

describe('festive icon end date', () => {
  it('is still festive through the whole of 5 January 2027', () => {
    expect(festiveIconExpired(new Date(2026, 11, 25, 12))).toBe(false);
    expect(festiveIconExpired(new Date(2027, 0, 5, 23, 59, 59))).toBe(false);
  });

  it('expires at the start of 6 January 2027', () => {
    expect(festiveIconExpired(new Date(2027, 0, 6, 0, 0, 0))).toBe(true);
    expect(festiveIconExpired(new Date(2027, 5, 1))).toBe(true);
    expect(FESTIVE_ICON_ENDS.getFullYear()).toBe(2027);
  });
});

describe('restoreClassicIconWhenFestiveEnds', () => {
  const after = new Date(2027, 0, 7);

  it('does nothing before the end date', async () => {
    const { module, set } = fakeIcons(null);
    expect(await restoreClassicIconWhenFestiveEnds(new Date(2026, 11, 30), () => module)).toBe(false);
    expect(set).not.toHaveBeenCalled();
  });

  it('switches the festive icon back to the normal one after the end date', async () => {
    const { module, set } = fakeIcons(null);
    expect(await restoreClassicIconWhenFestiveEnds(after, () => module)).toBe(true);
    expect(set).toHaveBeenCalledWith(CLASSIC_ICON_NAME);
  });

  it('does not switch again once the normal icon is showing', async () => {
    const { module, set } = fakeIcons(CLASSIC_ICON_NAME);
    expect(await restoreClassicIconWhenFestiveEnds(after, () => module)).toBe(false);
    expect(set).not.toHaveBeenCalled();
  });

  it('does nothing when this build has no native icon module', async () => {
    expect(await restoreClassicIconWhenFestiveEnds(after, () => null)).toBe(false);
  });

  it('survives the system refusing the switch', async () => {
    const { module } = fakeIcons(null, true);
    expect(await restoreClassicIconWhenFestiveEnds(after, () => module)).toBe(false);
  });
});
