import bcrypt from 'bcryptjs'

const COST = 12

export const hashPassword = (password: string) => bcrypt.hash(password, COST)

export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash)

let dummyHash: Promise<string> | undefined

/** Compared against when the email doesn't exist, so response time doesn't reveal which emails are registered. */
export function getDummyHash() {
  dummyHash ??= hashPassword('not-a-real-password')
  return dummyHash
}
