import { expect, test } from 'bun:test'

import {
  extraAuthInfo,
  optionalEmail,
  requiresAdditionalAuthInfo,
  validateAdditionalAuthInfo,
  validateAuthNames,
} from './linkAuthInfo'

test('requires additional fields only for extra-auth elections', () => {
  for (const id of extraAuthInfo) expect(requiresAdditionalAuthInfo(id)).toBe(true)
  expect(requiresAdditionalAuthInfo('another-election')).toBe(false)
})

test('optional email alone does not require additional fields', () => {
  const id = 'optional-email-only'
  optionalEmail.push(id)
  try {
    expect(requiresAdditionalAuthInfo(id)).toBe(false)
  } finally {
    optionalEmail.pop()
  }
})

test('accepts a real birthday and exactly ten status digits, preserving leading zeroes', () => {
  expect(validateAdditionalAuthInfo({ birthday: '20000229', statusNumber: '0123456789' })).toBe('')
})

test('rejects missing, malformed, impossible, and future birthdays', () => {
  for (const birthday of [
    undefined,
    '',
    20000229,
    '2000-02-29',
    '20010229',
    '19000229',
    '20000431',
    '20001301',
    '20000100',
    '00000101',
    '99991231',
  ]) {
    expect(validateAdditionalAuthInfo({ birthday, statusNumber: '0123456789' })).not.toBe('')
  }
  expect(validateAdditionalAuthInfo(undefined)).toBe('Date of Birth is required')
})

test('rejects missing status numbers, non-digits, and lengths other than ten', () => {
  for (const statusNumber of [
    undefined,
    '',
    1234567890,
    '123456789',
    '12345678901',
    '12345abcde',
    ' 123456789',
    '１２３４５６７８９０',
  ]) {
    expect(validateAdditionalAuthInfo({ birthday: '20000229', statusNumber })).not.toBe('')
  }
})

test('requires non-blank string first and last names without restricting name characters', () => {
  for (const name of [undefined, null, '', '   ', '\t\n', 123, {}, []]) {
    expect(validateAuthNames(name, 'Smith')).toBe('First Name is required')
    expect(validateAuthNames('Alex', name)).toBe('Last Name is required')
  }
  expect(validateAuthNames(' José ', 'O’Neill-Silva')).toBe('')
})
