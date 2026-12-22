import { describe, expect, it } from 'vitest';
import { badgeLiftFromRect } from '../src/ui/badgeLift';

describe('Netlify badge lift measurement', () => {
  it('returns no lift when there is no visible badge', () => {
    expect(badgeLiftFromRect(null, 844)).toBe(0);
    expect(badgeLiftFromRect({ top: 780, bottom: 844, left: 193, right: 390, width: 0, height: 64 }, 844)).toBe(0);
    expect(badgeLiftFromRect({ top: 850, bottom: 914, left: 193, right: 390, width: 197, height: 64 }, 844)).toBe(0);
    expect(badgeLiftFromRect({ top: 780, bottom: 844, left: 193, right: 390, width: 197, height: 64 }, 0)).toBe(0);
  });

  it('lifts by the height of the real 197x64 bottom-right badge', () => {
    const rect = { top: 780, bottom: 844, left: 193, right: 390, width: 197, height: 64 };
    expect(badgeLiftFromRect(rect, 844)).toBe(64);
    expect(badgeLiftFromRect({ ...rect, top: 326, bottom: 390 }, 390)).toBe(64);
  });

  it('follows a resized, shifted or partly off-screen badge', () => {
    const tall = { top: 760, bottom: 844, left: 193, right: 390, width: 197, height: 84 };
    expect(badgeLiftFromRect(tall, 844)).toBe(84);
    const raised = { top: 760, bottom: 824, left: 193, right: 390, width: 197, height: 64 };
    expect(badgeLiftFromRect(raised, 844)).toBe(84);
    const halfOff = { top: 820, bottom: 884, left: 193, right: 390, width: 197, height: 64 };
    expect(badgeLiftFromRect(halfOff, 844)).toBe(24);
    const huge = { top: -100, bottom: 900, left: 0, right: 390, width: 390, height: 1000 };
    expect(badgeLiftFromRect(huge, 844)).toBe(200);
  });
});
