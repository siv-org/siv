import { expect, test } from 'bun:test'

import { max_string_length, optionPlaintextToken } from './Ballot'

test('optionPlaintextToken truncates long ASCII values to max_string_length', () => {
  const sample = '1234567890'.repeat(5)
  const truncated = optionPlaintextToken('ignored name', sample)

  expect(truncated).not.toBe(sample) // guards against max_string_length >= sample.length, no-op
  expect(truncated).toBe(sample.slice(0, max_string_length))
  expect(truncated.length).toBe(max_string_length)
})

test('optionPlaintextToken should keep UTF-8 byte length within max_string_length', () => {
  const token = optionPlaintextToken('ignored name', 'é'.repeat(30))
  expect(new TextEncoder().encode(token).length).toBeLessThanOrEqual(max_string_length)
})
