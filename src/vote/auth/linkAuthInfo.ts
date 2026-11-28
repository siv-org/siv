export const extraAuthInfo = [
  '1764273267967',
  '1764288582801',
  '1778654905486',
  '1778786340160',
  '1783637746011',
  '1790369642916',
  '1790369977097',
  '1795899735841',
]
export const optionalEmail = [
  '1764273267967',
  '1764288582801',
  '1778654905486',
  '1778786340160',
  '1783637746011',
  '1790369642916',
  '1790369977097',
  '1795899735841',
]

export const requiresAdditionalAuthInfo = (electionId: string) =>
  extraAuthInfo.includes(electionId) || optionalEmail.includes(electionId)

export function validateAdditionalAuthInfo(info: unknown): string {
  const { birthday, statusNumber } = (info || {}) as { birthday?: unknown; statusNumber?: unknown }
  if (!birthday) return 'Date of Birth is required'
  if (typeof birthday !== 'string' || !/^\d{8}$/.test(birthday)) return 'Enter a valid Date of Birth'

  const year = Number(birthday.slice(0, 4))
  const month = Number(birthday.slice(4, 6))
  const day = Number(birthday.slice(6, 8))
  const date = new Date(0)
  date.setFullYear(year, month - 1, day)
  date.setHours(0, 0, 0, 0)
  if (
    !year ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date > new Date()
  )
    return 'Enter a valid Date of Birth'

  if (!statusNumber) return 'Status Number is required'
  if (typeof statusNumber !== 'string' || !/^\d{10}$/.test(statusNumber)) return 'Status Number must be 10 digits'
  return ''
}

export function validateAuthNames(firstName: unknown, lastName: unknown): string {
  if (typeof firstName !== 'string' || !firstName.trim()) return 'First Name is required'
  if (typeof lastName !== 'string' || !lastName.trim()) return 'Last Name is required'
  return ''
}
