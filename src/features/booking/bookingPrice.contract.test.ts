import { readFileSync } from 'fs';
import path from 'path';

/**
 * A booker is CHARGED the price for their country, but the package list carries only the base price, so the sheet
 * showed one amount and the booking charged another (and the downloadable proof printed the wrong deposit). The sheet
 * now asks the server for each package's effective price, shows that, and prints the proof from what the server declared.
 */
const sheet = readFileSync(path.join(__dirname, 'BookingBottomSheet.tsx'), 'utf8').replace(/\r\n/g, '\n');

describe('booking sheet price', () => {
  it('asks the server for each listed package\'s effective price', () => {
    expect(sheet).toContain("import { getPackageEffectivePrice } from '@/features/geopricing/api'");
    expect(sheet).toMatch(/await getPackageEffectivePrice\(id\)/);
  });

  it('lists the packages with their effective price, not the base price', () => {
    expect(sheet).toMatch(/\{pricedPackages\.map\(\(pkg: any\) => \{/);
    expect(sheet).not.toMatch(/\{packages\.map\(pkg =>/);
  });

  it('a package picked before its effective price arrives takes it when it does', () => {
    expect(sheet).toMatch(/setSelectedPackage\(\(prev: any\) => \(prev && effective\[String\(prev\.id\)\]/);
  });

  it('prints the proof from the amount the server declared', () => {
    expect(sheet).toMatch(/setCharged\(/);
    expect(sheet).toMatch(/const deposit = charged \? charged\.amount :/);
    expect(sheet).toMatch(/const cur = charged\?\.currency \|\| selectedPackage\?\.currency;/);
  });
});
