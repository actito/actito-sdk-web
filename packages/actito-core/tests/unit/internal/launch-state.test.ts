import { afterEach, describe, expect, test } from '@jest/globals';
import {
  isConfigured,
  isReady,
  isUnlaunching,
  LaunchState,
  setLaunchState,
} from '~/internal/launch-state';

afterEach(() => {
  setLaunchState(LaunchState.NONE);
});

describe('test isConfigured', () => {
  test.each([
    ['NONE', false],
    ['CONFIGURED', true],
    ['LAUNCHING', true],
    ['LAUNCHED', true],
    ['UNLAUNCHING', true],
  ] as const)("when the launch state is '%s', it returns %s", (state, expected) => {
    setLaunchState(LaunchState[state]);

    expect(isConfigured()).toBe(expected);
  });
});

describe('test isReady', () => {
  test.each([
    ['NONE', false],
    ['CONFIGURED', false],
    ['LAUNCHING', false],
    ['LAUNCHED', true],
    ['UNLAUNCHING', false],
  ] as const)("when the launch state is '%s', it returns %s", (state, expected) => {
    setLaunchState(LaunchState[state]);

    expect(isReady()).toBe(expected);
  });
});

describe('test isUnlaunching', () => {
  test.each([
    ['NONE', false],
    ['CONFIGURED', false],
    ['LAUNCHING', false],
    ['LAUNCHED', false],
    ['UNLAUNCHING', true],
  ] as const)("when the launch state is '%s', it returns %s", (state, expected) => {
    setLaunchState(LaunchState[state]);

    expect(isUnlaunching()).toBe(expected);
  });
});
